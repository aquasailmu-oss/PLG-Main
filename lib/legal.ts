// PLACEHOLDER legal text. It describes how the site behaves; the owner and a
// lawyer must supply the real terms before launch.

export const LEGAL: Record<string, { title: string; sections: [string, string][] }> = {
  terms: {
    title: "Terms",
    sections: [
      ["Who we are", "PrimaLuxGo Co ltd, Mauritius. Registration, address and tourism licence number: to be added."],
      ["Prices", "Prices are shown and charged in euros (EUR). Sample prices are marked on the page and are not offers."],
      [
        "Booking and payment",
        "Fixed activities and transport are reserved with a 30% deposit paid on this site; the balance is due 7 days before the date. Bookings made within 7 days are paid in full. Where a planner must confirm a date, the 30% deposit is paid with the request and refunded in full if we cannot take it. Requests without a confirmed price are charged only after a planner confirms them and sends a payment link.",
      ],
      ["Liability, operators and insurance", "To be added after legal review."],
    ],
  },
  privacy: {
    title: "Privacy",
    sections: [
      [
        "What we collect",
        "Your name, email address, phone number, hotel and the details of your booking or enquiry, so that we can arrange it. When you book, also the NIC or passport number, age and gender of the person booking, to identify them. If you ask to hear when stays launch, your email address, used once for that and then removed.",
      ],
      [
        "Payments",
        "Payments are processed by PayPal. Card details are entered with PayPal and are never seen or stored by this website.",
      ],
      [
        "Services we use",
        "Supabase (database), Vercel (hosting), PayPal (payments) and Resend (email). Videos load from YouTube only after you press play.",
      ],
      ["Retention and your rights", "To be added after legal review, including how to ask for a copy or deletion of your data."],
    ],
  },
  cancellation: {
    title: "Cancellation",
    sections: [
      ["Notice periods and refunds", "To be added. No cancellation terms are promised until this page is approved."],
      ["Weather", "To be added: what happens when sea or air conditions do not allow a trip."],
      ["How to cancel", "Reply to your confirmation email or speak to a planner, quoting your booking reference."],
    ],
  },
};
