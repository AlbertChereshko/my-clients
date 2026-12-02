import type { AppointmentStatus, DiscountType, PaymentMethod, PaymentStatus } from './types';
import { calcDiscountCents, calcFinalCents, eurosToCents } from './money';

export interface AppointmentDraft {
  clientId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMin: string;
  priceEuros: string;
  discountType: DiscountType;
  discountInput: string; // "10" for percent, "5,50" for euro
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paidEuros: string;
  notes: string;
  procedureNotes: string;
}

export type DraftField =
  | 'clientId'
  | 'serviceId'
  | 'date'
  | 'time'
  | 'durationMin'
  | 'priceEuros'
  | 'discountInput'
  | 'paidEuros'
  | 'paymentMethod';

export type DraftErrors = Partial<Record<DraftField, string>>; // values are i18n keys

export interface Totals {
  priceCents: number;
  discountType: DiscountType;
  discountValue: number;
  discountCents: number;
  finalCents: number;
}

/** Live preview of final price, used while typing. Returns null while input is incomplete. */
export function previewTotals(
  priceEuros: string,
  discountType: DiscountType,
  discountInput: string,
): Totals | null {
  const priceCents = eurosToCents(priceEuros);
  if (priceCents === null) return null;

  let discountValue = 0;
  if (discountType === 'percent') {
    discountValue = Number(discountInput.trim() || '0');
    if (!Number.isFinite(discountValue)) return null;
  } else if (discountType === 'eur') {
    const cents = eurosToCents(discountInput || '0');
    if (cents === null) return null;
    discountValue = cents;
  }

  const discountCents = calcDiscountCents(priceCents, discountType, discountValue);
  return {
    priceCents,
    discountType,
    discountValue,
    discountCents,
    finalCents: calcFinalCents(priceCents, discountCents),
  };
}

export interface ValidAppointmentValues extends Totals {
  start: string;
  durationMin: number;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paidCents: number;
  notes: string;
  procedureNotes: string;
}

export function validateDraft(d: AppointmentDraft): {
  errors: DraftErrors;
  values: ValidAppointmentValues | null;
} {
  const errors: DraftErrors = {};

  if (!d.clientId) errors.clientId = 'validation.required';
  if (!d.serviceId) errors.serviceId = 'validation.required';
  if (!d.date) errors.date = 'validation.required';
  if (!/^\d{2}:\d{2}$/.test(d.time)) errors.time = 'validation.invalidTime';

  const duration = Number(d.durationMin);
  if (!Number.isInteger(duration) || duration < 5 || duration > 480 || duration % 5 !== 0) {
    errors.durationMin = 'validation.durationStep';
  }

  const totals = previewTotals(d.priceEuros, d.discountType, d.discountInput);
  if (!totals) {
    errors.priceEuros = 'validation.invalidAmount';
  } else {
    if (d.discountType === 'percent' && (totals.discountValue < 0 || totals.discountValue > 100)) {
      errors.discountInput = 'validation.percentRange';
    }
    if (d.discountType === 'eur' && totals.discountValue > totals.priceCents) {
      errors.discountInput = 'validation.discountTooHigh';
    }
  }

  let paidCents = 0;
  if (d.paymentStatus === 'paid' && totals) paidCents = totals.finalCents;
  if (d.paymentStatus === 'partial') {
    const cents = eurosToCents(d.paidEuros);
    if (cents === null || cents <= 0) {
      errors.paidEuros = 'validation.invalidAmount';
    } else if (totals && cents >= totals.finalCents) {
      errors.paidEuros = 'validation.paidTooHigh';
    } else {
      paidCents = cents;
    }
  }

  if (d.paymentStatus !== 'unpaid' && !d.paymentMethod) {
    errors.paymentMethod = 'validation.paymentMethodRequired';
  }

  if (Object.keys(errors).length > 0 || !totals) {
    return { errors, values: null };
  }

  return {
    errors,
    values: {
      ...totals,
      start: `${d.date}T${d.time}`,
      durationMin: duration,
      status: d.status,
      paymentStatus: d.paymentStatus,
      paymentMethod: d.paymentStatus === 'unpaid' ? null : d.paymentMethod,
      paidCents,
      notes: d.notes.trim(),
      procedureNotes: d.procedureNotes.trim(),
    },
  };
}
