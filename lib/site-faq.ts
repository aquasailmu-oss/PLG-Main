// The site-wide questions. Every answer describes what the website does today or says that
// something is not yet decided: add nothing the owner has not confirmed.
export const FAQ_GROUPS: { id: string; title: string; faqs: [string, string][] }[] = [
  {
    id: "booking",
    title: "Booking",
    faqs: [
      [
        "How do I book an activity?",
        "Open the activity, choose your date and number of guests, and send your request from the same page.",
      ],
      [
        "Why do some details say TBC?",
        "TBC means to be confirmed. We show it where a price, duration or other detail has not been set yet, rather than guess.",
      ],
      [
        "Do I pay a deposit?",
        "Where an activity has a confirmed price, you pay a 30% deposit with your request. Where it does not, nothing is charged until a planner confirms the price and emails you a payment link.",
      ],
      [
        "What if you cannot take my date?",
        "If you paid a deposit and we cannot take the date, the deposit is refunded in full.",
      ],
      [
        "When is the balance due?",
        "7 days before the date. If your date is within 7 days, the full amount is paid when you book.",
      ],
      [
        "What details will you ask me for?",
        "The full name, email address, contact number, NIC or passport number, age and gender of the person booking.",
      ],
    ],
  },
  {
    id: "payment",
    title: "Payment",
    faqs: [
      ["Which currency are prices in?", "Prices are shown and charged in euros (EUR)."],
      [
        "How do I pay?",
        "Online through PayPal. Card details are entered with PayPal and are never seen or stored by this website.",
      ],
      [
        "Will I get a receipt?",
        "Yes. Once your payment is confirmed we email a receipt with its receipt number and the currency paid.",
      ],
      [
        "Can I cancel?",
        "Our cancellation terms are not published yet. To cancel, reply to your confirmation email or speak to a planner, quoting your booking reference.",
      ],
    ],
  },
  {
    id: "transport",
    title: "Transport and what is coming",
    faqs: [
      [
        "Can you collect me from my hotel?",
        "You can add private transport to any activity, in a Toyota Voxy (4 to 5 passengers) or a Toyota Hiace 15-seater van. Enter your pickup location; if that journey has no price yet, a planner confirms it.",
      ],
      [
        "Do you offer airport transfers?",
        "Yes, for Sir Seewoosagur Ramgoolam International Airport: arrival, departure or both. Book them on the Transport page.",
      ],
      ["Can I book a stay?", "Not yet. Stays are coming soon."],
      ["Can I book Dolphin Watching?", "Not yet. Dolphin Watching is coming soon."],
    ],
  },
];
