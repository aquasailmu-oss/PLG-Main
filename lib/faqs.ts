// The questions a guest is likely to ask about an activity, answered from that
// activity's own data. Nothing is invented: where a value has not been supplied
// the answer says it is still to be confirmed, and it updates once it is filled in.
import type { BookingMode } from "./booking-mode";
import { formatPrice } from "./money";
import { UNIT_LABEL } from "./pricing";
import { AIRPORT_NAME } from "./transport/config";
import { FLEET } from "./transport/fleet";
import { coastLabel } from "./tbc";
import type { Item } from "./types";

export type Faq = { question: string; answer: string };

type FaqItem = Pick<
  Item,
  "title" | "price" | "price_unit" | "duration" | "max_guests" | "inclusions" | "exclusions" | "area" | "location_name"
>;

export type FaqInput = {
  item: FaqItem;
  mode: BookingMode;
  /** not open for booking yet */
  soon: boolean;
  /** features that are part of this activity but have no price yet, such as the street food experience */
  parts: { name: string }[];
  /** the other half of a package: thrills for a cruise, cruises for a thrill */
  pairing: { with: "thrill" | "cruise"; titles: string[]; saving: string | null } | null;
};

const list = (items: string[]) => items.join(", ");

function where(item: FaqItem): string | null {
  const coast = item.area ? coastLabel(item.area) : null;
  if (item.location_name && coast) return `${item.location_name}, on the ${coast}.`;
  if (item.location_name) return `${item.location_name}.`;
  return coast ? `On the ${coast}.` : null;
}

export function activityFaqs({ item, mode, soon, parts, pairing }: FaqInput): Faq[] {
  const { title } = item;
  const place = where(item);

  if (soon) {
    return [
      { question: `Can I book ${title} yet?`, answer: `Not yet. ${title} is coming soon. Speak to a planner and we will tell you when it opens.` },
      ...(place ? [{ question: "Where will it take place?", answer: place }] : []),
      { question: "How will I know when it opens?", answer: "Use Speak to a Planner on this page and ask to be told. A planner will get in touch." },
      { question: "What can I book in the meantime?", answer: "Every other activity is on the Activities page. Pick any of them, and add private transport or an airport transfer if you need to." },
    ];
  }

  const faqs: Faq[] = [];

  faqs.push({
    question: `How do I book ${title}?`,
    answer:
      mode === "instant"
        ? "Choose your date and the number of guests, then reserve on this page. You pay a 30% deposit when you book and the balance 7 days before the date. If your date is within 7 days, the full amount is paid when you book."
        : item.price !== null
          ? "Choose your date and the number of guests, then pay the 30% deposit to send your request. A planner confirms your date. If we cannot take it, your deposit is refunded in full. The balance is due 7 days before the date."
          : "Choose your date and the number of guests and send a request. A planner confirms availability and the price, then emails you a secure payment link. Nothing is charged until then.",
  });

  faqs.push({
    question: "How much does it cost?",
    answer:
      item.price !== null && item.price_unit !== null
        ? `From ${formatPrice(item.price)} ${UNIT_LABEL[item.price_unit]}. Prices are in euros.`
        : "The price is still to be confirmed. A planner confirms it when you request to book.",
  });

  faqs.push({
    question: "How long does it last?",
    answer: item.duration ? `${item.duration}.` : "The duration is still to be confirmed.",
  });

  faqs.push({
    question: "How many people can come?",
    answer: item.max_guests
      ? `Up to ${item.max_guests} guests.`
      : "The maximum group size is still to be confirmed. Tell us how many of you there are when you book.",
  });

  faqs.push({
    question: "What is included?",
    answer: item.inclusions.length
      ? `Included: ${list(item.inclusions)}.${item.exclusions.length ? ` Not included: ${list(item.exclusions)}.` : ""}`
      : "What is included, and what is not, is still to be confirmed. Ask a planner and we will tell you.",
  });

  faqs.push({
    question: "Where does it take place?",
    answer: place ?? "The location is still to be confirmed.",
  });

  if (pairing) {
    const names = list(pairing.titles);
    faqs.push({
      question: `Can I combine ${title} with another activity?`,
      answer:
        (pairing.with === "thrill"
          ? `Yes. You can add one Thrills on the Water activity (${names}) and book the two together.`
          : `Yes. You can pair it with a cruise (${names}) and book the two together.`) +
        (pairing.saving ? ` Booking them together saves ${pairing.saving} on the two.` : ""),
    });
  }

  for (const part of parts) {
    faqs.push({
      question: `What about the ${part.name}?`,
      answer: `The ${part.name} is available within this experience. Its price, and whether it is included, are still to be confirmed.`,
    });
  }

  const [voxy, hiace] = FLEET;
  faqs.push({
    question: "Can I add transport?",
    answer: `Yes. Tick "Add private transport" when you book, choose a vehicle and tell us where to collect you. The vehicle collects you, takes you to where the activity starts and brings you back to the same place or another you choose. You can choose the ${voxy.name} (${voxy.capacity}) or the ${hiace.name} (${hiace.capacity}). Where a journey has no price yet, the booking panel says so and a planner confirms it.`,
  });

  faqs.push({
    question: "Can I add an airport transfer?",
    answer: `Yes. Tick "Add an airport transfer" when you book, or book one on its own on the Transport page. It can be an arrival, a departure or a return, to and from ${AIRPORT_NAME}.`,
  });

  faqs.push({
    question: "What if my plans change?",
    answer: "Please read our cancellation policy on the Cancellation page, and speak to a planner as soon as you know.",
  });

  faqs.push({
    question: "I have another question.",
    answer: "Use Speak to a Planner on this page, or send us a message from the Contact page.",
  });

  return faqs;
}
