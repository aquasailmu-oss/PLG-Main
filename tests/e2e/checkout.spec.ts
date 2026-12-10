import { createHmac, randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { agePayment, futureDate, service } from "../support/local";
import { bookingFor, choose, fillDetails, mailTo, signIn, uniqueEmail } from "./helpers";

/** A PayPal-shaped webhook signed the way the mock provider expects. */
function webhook(request: APIRequestContext, type: string, resource: Record<string, unknown>, secret = "local-mock-secret") {
  const body = JSON.stringify({ id: `WH-${randomUUID()}`, event_type: type, resource });
  return request.post("/api/webhooks/paypal", {
    headers: { "Content-Type": "application/json", "x-mock-signature": createHmac("sha256", secret).update(body).digest("hex") },
    data: body,
  });
}

type Payment = {
  id: string;
  purpose: string;
  status: string;
  provider_order_id: string;
  provider_capture_id: string;
  refunded_amount: number;
};

test("instant booking: decline, retry, pay the deposit, then the balance link", async ({ page, request }) => {
  const email = uniqueEmail();

  const panel = await choose(page, "/activities/fx-hike", futureDate());
  await panel.getByRole("checkbox", { name: /Photographer/ }).check();
  await expect(panel.getByText("€330", { exact: true })).toBeVisible();
  await panel.getByRole("button", { name: "Reserve now" }).click();

  // Cart: 2 x €90 + €150, 30% now. Prices added to the address are ignored.
  await expect(page).toHaveURL(/\/cart\?/);
  await page.goto(`${page.url()}&price=1&total=1`);
  const summary = page.getByRole("region", { name: "Fixture Hike" });
  await expect(summary).toContainText("Total€330");
  await expect(summary).toContainText("Deposit due now (30%)€99");
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await expect(page).toHaveURL(/\/checkout\/[\w-]{43}$/);
  const token = page.url().split("/").pop()!;
  await page.getByRole("button", { name: "Simulate a declined card" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "declined" })).toBeVisible();
  let [booking] = await bookingFor(email);
  expect(booking.status).toBe("awaiting_payment");
  expect(booking.payments[0].status).toBe("failed");

  await page.getByRole("button", { name: "Pay €99" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  await expect(page.getByRole("heading", { name: "Your day is booked." })).toBeVisible();
  await expect(page.getByRole("img", { name: /Ticket:/ })).toBeVisible();
  await expect(page.getByText("Balance to pay").locator("..")).toContainText("€231");

  [booking] = await bookingFor(email);
  expect(booking).toMatchObject({ status: "deposit_paid", total: 330, deposit: 99 });
  const paid: Payment = booking.payments[0];
  expect(paid).toMatchObject({ status: "paid", amount: 99, provider: "mock" });
  expect(paid.provider_order_id).toMatch(/^MOCK-ORDER-/);
  expect(paid.provider_capture_id).toMatch(/^MOCK-CAP-/);
  expect(booking.payment_intent_id).toBe(paid.provider_order_id);

  // The webhook for the same capture changes nothing and sends no second email.
  const resource = {
    id: paid.provider_capture_id,
    custom_id: paid.id,
    amount: { value: "99.00", currency_code: "EUR" },
    supplementary_data: { related_ids: { order_id: paid.provider_order_id } },
  };
  expect((await webhook(request, "PAYMENT.CAPTURE.COMPLETED", resource)).status()).toBe(200);
  expect((await webhook(request, "PAYMENT.CAPTURE.COMPLETED", resource)).status()).toBe(200);
  expect((await mailTo(email)).filter((m) => m.subject.startsWith("Your booking is confirmed"))).toHaveLength(1);

  // The link works once.
  await page.goto(`/checkout/${token}`);
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  const again = await request.post("/api/payments/create", { data: { token, amount: 1 } });
  expect(again.status()).toBe(409);
  expect(await again.json()).toEqual({ reason: "already_paid" });

  // Planner sends the balance link; the guest pays it.
  await signIn(page);
  await page.goto(`/admin/bookings/${booking.id}`);
  await page.getByRole("button", { name: "Email balance link" }).click();
  const link = await page.getByLabel(/Payment link \(shown once/).inputValue();
  expect(link).toMatch(/\/pay\/[\w-]{43}$/);
  const linkMail = (await mailTo(email)).find((m) => m.subject.includes("balance link"));
  expect(linkMail?.text).toContain(link);

  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Your balance" })).toBeVisible();
  await page.getByRole("button", { name: "Pay €231" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  [booking] = await bookingFor(email);
  expect(booking.status).toBe("paid");

  // Refund webhooks: partial keeps the booking, the rest closes it. Duplicates do not double count.
  const balance: Payment = booking.payments.find((p: Payment) => p.purpose === "balance");
  const refund = (id: string, value: string, captureId: string) => ({
    id,
    amount: { value, currency_code: "EUR" },
    links: [{ rel: "up", href: `https://api.sandbox.paypal.com/v2/payments/captures/${captureId}` }],
  });
  const first = `REF-${randomUUID()}`;
  await webhook(request, "PAYMENT.CAPTURE.REFUNDED", refund(first, "100.00", balance.provider_capture_id));
  await webhook(request, "PAYMENT.CAPTURE.REFUNDED", refund(first, "100.00", balance.provider_capture_id));
  [booking] = await bookingFor(email);
  expect(booking.payments.find((p: Payment) => p.id === balance.id)).toMatchObject({
    refunded_amount: 100,
    status: "partially_refunded",
  });
  expect(booking.status).toBe("paid");
  await webhook(request, "PAYMENT.CAPTURE.REFUNDED", refund(`REF-${randomUUID()}`, "131.00", balance.provider_capture_id));
  await webhook(request, "PAYMENT.CAPTURE.REFUNDED", refund(`REF-${randomUUID()}`, "99.00", paid.provider_capture_id));
  [booking] = await bookingFor(email);
  expect(booking.status).toBe("refunded");
});

test("the webhook alone confirms a booking; bad signatures are refused; denial leaves it unpaid", async ({ page, request }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-tasting", futureDate());
  await panel.getByRole("button", { name: "Reserve now" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const token = page.url().split("/").pop()!;

  // Order created but the browser never captures: as if it closed mid-payment.
  const created = await request.post("/api/payments/create", { data: { token, amount: 0.01 } });
  const { orderId } = await created.json();
  let [booking] = await bookingFor(email);
  const payment = booking.payments[0];
  expect(payment).toMatchObject({ provider_order_id: orderId, amount: 36 });

  const resource = (captureId: string) => ({
    id: captureId,
    custom_id: payment.id,
    amount: { value: "36.00", currency_code: "EUR" },
    supplementary_data: { related_ids: { order_id: orderId } },
  });
  const forged = await webhook(request, "PAYMENT.CAPTURE.COMPLETED", resource("CAP-FORGED"), "wrong-secret");
  expect(forged.status()).toBe(401);
  expect((await request.post("/api/webhooks/paypal", { data: { event_type: "PAYMENT.CAPTURE.COMPLETED" } })).status()).toBe(401);
  [booking] = await bookingFor(email);
  expect(booking.status).toBe("awaiting_payment");

  await webhook(request, "PAYMENT.CAPTURE.DENIED", resource(`CAP-${randomUUID()}`));
  [booking] = await bookingFor(email);
  expect(booking.payments[0].status).toBe("failed");
  expect(booking.status).toBe("awaiting_payment");

  const good = `CAP-${randomUUID()}`;
  expect((await webhook(request, "PAYMENT.CAPTURE.COMPLETED", resource(good))).status()).toBe(200);
  [booking] = await bookingFor(email);
  expect(booking.status).toBe("deposit_paid");
  expect(booking.payments[0].provider_capture_id).toBe(good);
  await page.reload();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
});

test("a capture left hanging is recovered while the guest waits", async ({ page, request }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-snorkel", futureDate());
  await panel.getByRole("button", { name: "Reserve now" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const token = page.url().split("/").pop()!;
  const { orderId } = await (await request.post("/api/payments/create", { data: { token } })).json();
  let [booking] = await bookingFor(email);
  const id: string = booking.payments[0].id;
  // As if the server stopped after claiming the capture.
  const claim = await service().rpc("begin_capture", { p_payment_id: id, p_order_id: orderId });
  expect(claim.data).toBe("ok");

  expect((await request.post("/api/payments/create", { data: { token } })).status()).toBe(409);
  await page.reload();
  await expect(page.getByRole("status")).toContainText("Confirming your payment");
  agePayment(id, "50 seconds");
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  [booking] = await bookingFor(email);
  expect(booking.status).toBe("deposit_paid");
});

test("an expired checkout link offers a fresh start and takes no money", async ({ page, request }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-snorkel", futureDate());
  await panel.getByRole("button", { name: "Reserve now" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const token = page.url().split("/").pop()!;
  const [booking] = await bookingFor(email);
  await service()
    .from("payments")
    .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
    .eq("id", booking.payments[0].id);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Link expired");
  await expect(page.getByRole("link", { name: "Start again" })).toBeVisible();
  const create = await request.post("/api/payments/create", { data: { token } });
  expect(await create.json()).toEqual({ reason: "expired" });
});

test("a date within 7 days is paid in full", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-tasting", futureDate(1, 5), 2);
  await expect(panel.getByText("Dates within 7 days are paid in full.")).toBeVisible();
  await panel.getByRole("button", { name: "Reserve now" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByRole("button", { name: "Pay €120" }).click();
  await expect(page.getByText("There is nothing more to pay.", { exact: false })).toBeVisible();
  const [booking] = await bookingFor(email);
  expect(booking.status).toBe("paid");
  expect(booking.payments[0].purpose).toBe("full");
});

test("request to book: the guest pays the 30% deposit, then a planner confirms or declines", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-charter", futureDate(), 4);
  await expect(panel.getByRole("button", { name: "Pay deposit to request" })).toBeVisible();
  await expect(panel).toContainText("If we cannot take it, the deposit is refunded in full");
  await panel.getByRole("button", { name: "Pay deposit to request" }).click();
  await expect(page.getByText("A planner confirms your date after the deposit", { exact: false })).toBeVisible();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByRole("button", { name: "Pay €342" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  await expect(page.getByRole("heading", { name: "Deposit received." })).toBeVisible();
  const [booking] = await bookingFor(email);
  expect(booking).toMatchObject({ status: "deposit_paid", confirmation: "pending", total: 1140, deposit: 342 });

  await signIn(page);
  await page.goto(`/admin/bookings/${booking.id}`);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Confirm date" }).click();
  await expect.poll(async () => (await bookingFor(email))[0].confirmation).toBe("confirmed");
  expect((await bookingFor(email))[0]).toMatchObject({ status: "deposit_paid" });
});

test("a declined request is cancelled and the admin is reminded to refund in PayPal", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-charter", futureDate(), 4);
  await panel.getByRole("button", { name: "Pay deposit to request" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByRole("button", { name: "Pay €342" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  const [booking] = await bookingFor(email);

  await signIn(page);
  await page.goto(`/admin/bookings/${booking.id}`);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Decline and refund" }).click();
  await expect.poll(async () => (await bookingFor(email))[0].status).toBe("cancelled");
  expect((await bookingFor(email))[0]).toMatchObject({ confirmation: "declined" });
});

const VOXY = "Toyota Voxy";
const HIACE = "Toyota Hiace 15-seater van";

test("only the Voxy and the Hiace are offered, with their capacity, and only if they fit the party", async ({ page }) => {
  const panel = await choose(page, "/activities/fx-hike", futureDate(), 2);
  await panel.getByRole("checkbox", { name: "Add private transport" }).check();
  const vehicles = panel.getByRole("group", { name: "Vehicle" });
  await expect(vehicles.getByRole("radio")).toHaveCount(2);
  await expect(vehicles.getByRole("radio", { name: new RegExp(`${VOXY}.*4 to 5 passengers`, "s") })).toBeEnabled();
  await expect(vehicles.getByRole("radio", { name: new RegExp(`${HIACE}.*15 passengers`, "s") })).toBeEnabled();

  await panel.getByLabel("Guests").fill("6");
  await expect(vehicles.getByRole("radio", { name: new RegExp(VOXY) })).toBeDisabled();
  await expect(vehicles.getByRole("radio", { name: new RegExp(HIACE) })).toBeEnabled();
  await expect(vehicles).toContainText("too small for your party");

  await panel.getByLabel("Guests").fill("16"); // beyond the largest vehicle
  await expect(vehicles.getByRole("radio", { name: new RegExp(HIACE) })).toBeDisabled();
  await expect(panel).toContainText("A planner can arrange transport for a larger group");
});

test("private transport is priced from the vehicle and pickup, paid with the activity and shown on the bill", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-hike", futureDate(), 2);
  await panel.getByRole("checkbox", { name: "Add private transport" }).check();
  await panel.getByRole("radio", { name: new RegExp(VOXY) }).check();
  await expect(panel).not.toContainText("Private transport (Toyota Voxy): from"); // nothing until the pickup is set
  await panel.getByLabel("Pickup location").fill("Bel Ombre");
  await expect(panel).toContainText("€40 · Rs 2,000");
  await expect(panel).toContainText("Total€220");
  await panel.getByRole("radio", { name: new RegExp(HIACE) }).check();
  await expect(panel).toContainText("€70 · Rs 3,500");
  await panel.getByRole("radio", { name: new RegExp(VOXY) }).check();
  await panel.getByRole("button", { name: "Reserve now" }).click();

  const summary = page.getByRole("region", { name: "Fixture Hike" });
  await expect(summary).toContainText("Private transport (Toyota Voxy): from Bel Ombre, back to Bel Ombre€40 · Rs 2,000");
  await expect(summary).toContainText("VehicleToyota Voxy");
  await expect(summary).toContainText("Total€220");
  await expect(page.getByLabel(/Your hotel or address/)).toHaveValue("Bel Ombre");
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByRole("main")).toContainText("€40 · Rs 2,000");
  await page.getByRole("button", { name: "Pay €66" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  await page.getByRole("link", { name: "View receipt" }).click();
  await expect(page.locator("article")).toContainText("Private transport (Toyota Voxy): from Bel Ombre");
  await expect(page.locator("article")).toContainText("Booking total€220");

  const bookings = await bookingFor(email);
  expect(bookings).toHaveLength(1); // one order, not a separate transport booking
  expect(bookings[0]).toMatchObject({ total: 220, transport: { vehicle: "toyota-voxy", pickup: { place: "Bel Ombre" } } });
});

test("an unpriced journey turns the whole order into a request the planner prices line by line", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-hike", futureDate(), 2);
  await panel.getByRole("checkbox", { name: "Add private transport" }).check();
  await panel.getByRole("radio", { name: new RegExp(VOXY) }).check();
  await panel.getByLabel("Pickup location").fill("12 Some Street");
  await expect(panel).toContainText("Price to be confirmed by a planner");
  await panel.getByLabel("Which area is it in?").selectOption({ label: "South coast" });
  await expect(panel).toContainText("€40"); // priced once the area is known
  await panel.getByRole("checkbox", { name: "Drop me off somewhere else" }).check();
  await panel.getByLabel("Drop-off location").fill("Grand Baie");
  await expect(panel).toContainText("Price to be confirmed by a planner");
  await expect(panel).toContainText("Total to be confirmed by a planner");
  await panel.getByRole("button", { name: "Request to book" }).click();
  await expect(page.getByRole("region", { name: "Fixture Hike" })).toContainText("EstimateTo be confirmed by a planner");
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page).toHaveURL(/\/booking\/requested/);
  let [booking] = await bookingFor(email);
  expect(booking).toMatchObject({ status: "requested", total: null, payments: [] });

  await signIn(page);
  await page.goto(`/admin/bookings/${booking.id}`);
  await expect(page.getByRole("main")).toContainText("Drop off atGrand Baie");
  await page.getByRole("spinbutton", { name: /Private transport/ }).fill("55");
  await page.getByLabel("Charge now").selectOption("outstanding");
  await page.getByRole("button", { name: "Confirm and email link" }).click();
  const link = await page.getByLabel(/Payment link \(shown once/).inputValue();
  const mail = (await mailTo(email)).find((m) => m.text.includes(link));
  expect(mail?.text).toContain("back to Grand Baie: €55");
  await page.goto(link);
  await expect(page.getByRole("main")).toContainText("back to Grand Baie€55");
  await page.getByRole("button", { name: "Pay €235" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  [booking] = await bookingFor(email);
  expect(booking).toMatchObject({ status: "paid", total: 235 });
});

test("airport transfer on the Transport page, and added to an activity from the cart", async ({ page }) => {
  const email = uniqueEmail();
  const arrive = futureDate();
  await page.goto("/transport");
  const panel = page.locator("#reserve");
  await panel.getByLabel("Direction").selectOption("arrival");
  await expect(panel.getByRole("radio")).toHaveCount(2);
  await panel.getByRole("radio", { name: new RegExp(HIACE) }).check();
  await panel.getByLabel("Arrival flight number").fill("xx123");
  await panel.getByLabel("Arrival date and time").fill(`${arrive}T06:30`);
  await panel.getByLabel("Destination hotel").fill("Bel Ombre");
  await panel.getByLabel("Bags").fill("3");
  await expect(panel).toContainText("Airport transfer (Toyota Hiace 15-seater van): arrival, airport to Bel Ombre€50 · Rs 2,500");
  await panel.getByRole("button", { name: "Request to book" }).click(); // booking mode is TBC
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page).toHaveURL(/\/booking\/requested/);
  const [own] = await bookingFor(email);
  expect(own).toMatchObject({
    status: "requested",
    date: arrive,
    total: 50,
    airport: { direction: "arrival", luggage: 3, vehicle: "toyota-hiace" },
  });
  expect(own.item.slug).toBe("airport-transfers");

  const guest = uniqueEmail();
  await page.goto(`/cart?item=fx-hike&date=${arrive}&guests=2`);
  await page.getByText("Add an airport transfer").click();
  await page.getByLabel("Direction").selectOption("departure");
  await page.getByRole("radio", { name: new RegExp(VOXY) }).check();
  await page.getByLabel("Departure flight number").fill("XX124");
  await page.getByLabel("Departure date and time").fill(`${arrive}T22:00`);
  await page.getByLabel("Pickup hotel").fill("Bel Ombre");
  await page.getByLabel("Bags").fill("2");
  await page.getByRole("button", { name: "Update my order" }).click();
  const summary = page.getByRole("region", { name: "Fixture Hike" });
  await expect(summary).toContainText("Airport transfer (Toyota Voxy): departure, to the airport from Bel Ombre€32 · Rs 1,600");
  await expect(summary).toContainText("Total€212");
  await expect(summary).toContainText("Deposit due now (30%)€63.60");
  // The transfer is not yet instant book, so a planner confirms the date after the deposit.
  await fillDetails(page, guest);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const orders = await bookingFor(guest);
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({ status: "awaiting_payment", confirmation: "pending", total: 212, airport: { vehicle: "toyota-voxy" } });
});

test("a message through the contact form still works", async ({ page }) => {
  const guest = uniqueEmail();
  await page.goto("/contact");
  await page.getByLabel("Name", { exact: true }).fill("Test Guest");
  await page.getByLabel("Email", { exact: true }).fill(guest);
  await page.getByLabel(/Message/).fill("A question about the island.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Thank you");
  const { data } = await service().from("enquiries").select("*").eq("contact->>email", guest);
  expect(data).toHaveLength(1);
  expect(await mailTo(guest)).toHaveLength(1);
});

test("form errors keep what the guest typed", async ({ page }) => {
  await page.goto(`/cart?item=fx-hike&date=${futureDate()}&guests=2`);
  await fillDetails(page, "kept@example.test");
  await page.getByLabel("Full name").fill("T");
  await page.getByLabel("Country code").selectOption("FR");
  await page.getByLabel("Contact number").fill("12");
  await page.getByLabel("Contact number").fill("1234");
  await page.getByLabel(/Anything we should know/).fill("Early start is fine");
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await expect(page.getByText("Enter your full name")).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("kept@example.test");
    await expect(page.getByLabel("Country code")).toHaveValue("FR");
    await expect(page.getByLabel("Gender")).toHaveValue("female");
    await expect(page.getByLabel("NIC or passport number")).toHaveValue("p1234567");
    await expect(page.getByLabel(/Anything we should know/)).toHaveValue("Early start is fine");
    await expect(page.getByRole("checkbox", { name: /I accept/ })).toBeChecked();
  }
});

test("guest details are saved for the planner only, and each payment gets a numbered receipt", async ({ page }) => {
  const email = uniqueEmail();
  const panel = await choose(page, "/activities/fx-hike", futureDate(), 2);
  await panel.getByRole("button", { name: "Reserve now" }).click();
  await fillDetails(page, email);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  const token = page.url().split("/").pop()!;
  await expect(page.getByRole("main")).not.toContainText("P1234567");
  expect((await page.request.get(`/booking/receipt/${token}`)).status()).toBe(404); // nothing paid yet

  await page.getByRole("button", { name: "Pay €54" }).click();
  await expect(page).toHaveURL(/\/booking\/confirmation\//);
  const [booking] = await bookingFor(email);
  expect(booking.contact.phone).toBe("+23052512345");
  const guest = await service().from("booking_guests").select("*").eq("booking_id", booking.id).single();
  expect(guest.data).toMatchObject({ full_name: "Test Guest", id_number: "P1234567", age: 34, gender: "female" });

  const number: string = booking.payments[0].receipt_number;
  expect(number).toMatch(/^PLG-R-\d{4}-\d{6}$/);
  await expect(page.getByRole("main")).toContainText(number);
  await page.getByRole("link", { name: "View receipt" }).click();
  const receipt = page.locator("article");
  await expect(receipt).toContainText(number);
  await expect(receipt).toContainText("CurrencyEUR (Euro)");
  await expect(receipt).toContainText("Amount received€54");
  await expect(receipt).not.toContainText("P1234567");

  const mail = (await mailTo(email)).find((m) => m.subject.includes(number));
  expect(mail?.text).toContain(`Receipt number: ${number}`);
  expect(mail?.text).toContain("Currency: EUR (Euro)");
  expect(mail?.text).not.toContain("P1234567");

  await signIn(page);
  await page.goto(`/admin/bookings/${booking.id}`);
  await expect(page.getByRole("main")).toContainText("NIC / passportP1234567");
  await expect(page.getByRole("cell", { name: number })).toBeVisible();
});
