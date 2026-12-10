export type ItemType = "activity" | "service" | "stay";
export type PriceUnit = "per_person" | "per_group" | "per_transfer" | "per_day" | "per_night" | "per_hour";
export type CategoryKind = "collection" | "subcategory" | "moment" | "stays" | "transport" | "services";
export type ListingStatus = "live" | "coming_soon";

export type BookingStatus =
  | "requested"
  | "awaiting_payment"
  | "deposit_paid"
  | "paid"
  | "completed"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "created"
  | "capturing"
  | "pending"
  | "paid"
  | "failed"
  | "partially_refunded"
  | "refunded"
  | "review"
  | "void";

export type PaymentPurpose = "deposit" | "balance" | "full";

export type Category = {
  id: string;
  slug: string;
  name: string;
  kind: CategoryKind;
  description: string;
  sort_order: number;
  parent_id: string | null;
  status: ListingStatus;
};

export type ItemImage = { id: string; path: string; alt: string; sort_order: number };
export type Faq = { id: string; question: string; answer: string; sort_order: number };
export type Availability = { id: string; date: string; capacity: number };

export type AddOn = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number | null; // null = TBC: shown, but cannot be selected
  price_unit: "per_booking" | "per_person" | null;
  subcategory_id: string | null; // listed under this sub-category too
  is_published: boolean;
  is_placeholder: boolean;
  sort_order: number;
};

export type Item = {
  id: string;
  type: ItemType;
  slug: string;
  title: string;
  summary: string;
  description: string;
  price: number | null;
  currency: "EUR";
  price_unit: PriceUnit | null;
  duration: string | null;
  max_guests: number | null;
  category_id: string;
  youtube_url: string | null;
  inclusions: string[];
  exclusions: string[];
  location_name: string | null;
  area: string | null;
  is_published: boolean;
  /** true = request to book, false = instant book, null = TBC (treated as request) */
  request_only: boolean | null;
  enquiry_only: boolean;
  subcategory_id: string | null;
  status: ListingStatus;
  is_placeholder: boolean;
  sort_order: number;
  updated_at: string;
};

export type ItemCard = Item & { category: Category; subcategory: Category | null; images: ItemImage[]; moments: string[] };

/** The one place the package discount lives. Both null = TBC. */
export type PackageRule = {
  host_subcategory_id: string;
  addon_subcategory_id: string;
  discount_type: "percent" | "fixed" | null;
  discount_value: number | null;
};

export type ItemDetail = ItemCard & { faqs: Faq[]; add_ons: AddOn[]; blackouts: string[] };

export type Offer = {
  id: string;
  item_id: string;
  headline: string;
  description: string;
  badge: string | null;
  price_from: number | null;
  valid_from: string | null;
  valid_to: string | null;
  is_published: boolean;
  is_placeholder: boolean;
  sort_order: number;
};

export type Contact = { name: string; email: string; phone?: string };

/** One line of the bill, in euros. amount null = to be confirmed; negative = a saving. */
export type OrderLine = {
  kind: "activity" | "package" | "saving" | "addon" | "transport" | "airport";
  label: string;
  amount: number | null;
  /** transport only: the price in rupees, for information */
  note?: string;
};

export type Booking = {
  id: string;
  reference: string;
  item_id: string;
  package_item_id: string | null;
  customer_id: string;
  parent_booking_id: string | null;
  date: string;
  end_date: string | null;
  guests: number;
  total: number | null;
  deposit: number | null;
  currency: "EUR";
  status: BookingStatus;
  /** pending: the deposit is paid and a planner has yet to confirm the date */
  confirmation: "pending" | "confirmed" | "declined";
  payment_intent_id: string | null;
  lines: OrderLine[];
  /** pickup and drop-off for private transport, when chosen */
  transport: import("./transport/selection").TransportChoice | null;
  airport: import("./transport/selection").AirportChoice | null;
  contact: Contact;
  hotel: string | null;
  pickup_time: string | null;
  notes: string | null;
  admin_notes: string | null;
  hold_expires_at: string | null;
  created_at: string;
};

export type Payment = {
  id: string;
  booking_id: string;
  purpose: PaymentPurpose;
  amount: number;
  currency: "EUR";
  status: PaymentStatus;
  provider: string | null;
  provider_order_id: string | null;
  provider_capture_id: string | null;
  refunded_amount: number;
  receipt_number: string | null;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Enquiry = {
  id: string;
  kind: "contact" | "item";
  item_id: string | null;
  contact: Contact;
  date_from: string | null;
  date_to: string | null;
  guests: number | null;
  message: string;
  status: "new" | "handled";
  created_at: string;
};
