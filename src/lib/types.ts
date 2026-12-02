// Money is always stored in integer cents (EUR). Dates are local strings:
// "YYYY-MM-DDTHH:mm" (Europe/Zagreb for this user), no timezone offset.

export type AppointmentStatus = 'planned' | 'completed' | 'cancelled' | 'no_show';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'other';
export type DiscountType = 'none' | 'percent' | 'eur';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  instagram: string;
  whatsapp: string;
  birthday: string | null; // YYYY-MM-DD
  notes: string;
  consentGiven: boolean;
  consentDate: string | null; // YYYY-MM-DD, when consent was recorded
  deletedAt: string | null; // soft delete keeps money history intact
}

export interface Service {
  id: string;
  name: string;
  priceCents: number; // default price, copied into each appointment
  durationMin: number;
  active: boolean; // hidden services stay in history but are not offered for new bookings
}

export interface Appointment {
  id: string;
  clientId: string;
  serviceId: string;
  start: string; // "YYYY-MM-DDTHH:mm"
  durationMin: number;
  // Snapshot at booking time: changing the service price later does not rewrite history.
  priceCents: number;
  discountType: DiscountType;
  // percent: integer 0..100; eur: value in cents; none: 0
  discountValue: number;
  discountCents: number;
  finalCents: number;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paidCents: number;
  notes: string;
  procedureNotes: string; // what was done: colour, formula, products
  deletedAt: string | null;
}
