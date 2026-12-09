import { describe, expect, it } from "vitest";
import { activityFaqs, type FaqInput } from "@/lib/faqs";

const tbc = {
  title: "Tube Riding",
  price: null,
  price_unit: null,
  duration: null,
  max_guests: null,
  inclusions: [] as string[],
  exclusions: [] as string[],
  area: "east",
  location_name: null,
};

const input = (over: Partial<FaqInput["item"]> = {}, rest: Partial<FaqInput> = {}): FaqInput => ({
  item: { ...tbc, ...over },
  mode: "request",
  soon: false,
  parts: [],
  pairing: null,
  ...rest,
});

const answer = (faqs: ReturnType<typeof activityFaqs>, question: RegExp) => faqs.find((f) => question.test(f.question))?.answer;

describe("activity FAQs", () => {
  it("never invent a value that was not supplied", () => {
    const faqs = activityFaqs(input());
    expect(answer(faqs, /How much/)).toBe("The price is still to be confirmed. A planner confirms it when you request to book.");
    expect(answer(faqs, /How long/)).toBe("The duration is still to be confirmed.");
    expect(answer(faqs, /How many/)).toContain("still to be confirmed");
    expect(answer(faqs, /included/)).toContain("still to be confirmed");
    expect(JSON.stringify(faqs)).not.toMatch(/€|\d+ (hours|minutes)/);
  });

  it("use supplied values", () => {
    const faqs = activityFaqs(
      input({ price: 90, price_unit: "per_person", duration: "4 hours", max_guests: 8, inclusions: ["water", "a guide"], exclusions: ["lunch"], location_name: "Le Pouce" }),
    );
    expect(answer(faqs, /How much/)).toBe("From €90 per person. Prices are in euros.");
    expect(answer(faqs, /How long/)).toBe("4 hours.");
    expect(answer(faqs, /How many/)).toBe("Up to 8 guests.");
    expect(answer(faqs, /included/)).toBe("Included: water, a guide. Not included: lunch.");
    expect(answer(faqs, /Where/)).toBe("Le Pouce, on the East coast.");
  });

  it("explain booking by mode", () => {
    expect(answer(activityFaqs(input()), /How do I book/)).toContain("Nothing is charged until then");
    expect(answer(activityFaqs(input({}, { mode: "instant" })), /How do I book/)).toContain("30% deposit");
  });

  it("describe transport with only the two vehicles", () => {
    const text = answer(activityFaqs(input()), /add transport/)!;
    expect(text).toContain("Toyota Voxy (4 to 5 passengers)");
    expect(text).toContain("Toyota Hiace 15-seater van (15 passengers)");
    expect(text).not.toMatch(/suv|saloon|minivan|meet and greet/i);
  });

  it("claim a package saving only when there is one", () => {
    const pairing = (saving: string | null) => ({ pairing: { with: "thrill" as const, titles: ["Tube Riding", "Parasailing"], saving } });
    expect(answer(activityFaqs(input({}, pairing(null))), /combine/)).not.toContain("saves");
    expect(answer(activityFaqs(input({}, pairing("10%"))), /combine/)).toContain("saves 10% on the two");
  });

  it("mention a part of the activity with its price still to be confirmed", () => {
    const faqs = activityFaqs(input({}, { parts: [{ name: "Mauritian Street Food Experience" }] }));
    expect(answer(faqs, /Street Food/)).toContain("still to be confirmed");
  });

  it("keep a coming-soon activity to a few honest questions", () => {
    const faqs = activityFaqs(input({}, { soon: true }));
    expect(faqs.map((f) => f.question)).toEqual([
      "Can I book Tube Riding yet?",
      "Where will it take place?",
      "How will I know when it opens?",
      "What can I book in the meantime?",
    ]);
    expect(JSON.stringify(faqs)).not.toMatch(/deposit|€|price/i);
  });
});
