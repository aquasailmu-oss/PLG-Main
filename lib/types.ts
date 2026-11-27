export type ItemType = "activity" | "service" | "stay" | "vehicle";
export type PriceUnit = "per_person" | "per_group" | "per_transfer" | "per_day" | "per_night" | "per_hour";
export type CategoryKind = "collection" | "moment" | "stays" | "transport" | "services";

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
};

export type ItemImage = { id: string; path: string; alt: string; sort_order: number };
export type Faq = { id: string; question: string; answer: string; sort_order: number };
export type Availability = { id: string; date: string; capacity: number };

export type AddOn = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  price_unit: "per_booking" | "per_person";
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
  price_unit: PriceUnit;
  duration: string | null;
  max_guests: number | null;
  category_id: string;
  youtube_url: string | null;
  inclusions: string[];
  exclusions: string[];
  location_name: string | null;
  area: string | null;
  is_published: boolean;
  request_only: boolean;
  enquiry_only: boolean;
  is_placeholder: boolean;
  sort_order: number;
  updated_at: string;
};

export type ItemCard = Item & { category: Category; images: ItemImage[]; moments: string[] };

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

export type BookingAddOn = { slug: string; name: string; amount: number };

export type Booking = {
  id: string;
  reference: string;
  item_id: string;
  customer_id: string;
  parent_booking_id: string | null;
  date: string;
  end_date: string | null;
  guests: number;
  total: number | null;
  deposit: number | null;
  currency: "EUR";
  status: BookingStatus;
  payment_intent_id: string | null;
  add_ons: BookingAddOn[];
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
