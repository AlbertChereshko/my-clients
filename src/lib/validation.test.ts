import { describe, expect, it } from 'vitest';
import { validateDraft, type AppointmentDraft } from './validation';

const draft: AppointmentDraft = {
  clientId: 'c1', serviceId: 's1', date: '2026-12-02', time: '10:00', durationMin: '60',
  priceEuros: '45', discountType: 'none', discountInput: '', status: 'planned',
  paymentStatus: 'unpaid', paymentMethod: null, paidEuros: '', notes: '  hi  ', procedureNotes: '',
};

describe('validateDraft', () => {
  it('builds values for a valid draft and computes the final price', () => {
    const { errors, values } = validateDraft({ ...draft, discountType: 'percent', discountInput: '10' });
    expect(errors).toEqual({});
    expect(values?.priceCents).toBe(4500);
    expect(values?.discountCents).toBe(450);
    expect(values?.finalCents).toBe(4050);
    expect(values?.start).toBe('2026-12-02T10:00');
    expect(values?.notes).toBe('hi');
  });

  it('supports a fixed euro discount', () => {
    const { values } = validateDraft({ ...draft, discountType: 'eur', discountInput: '5,50' });
    expect(values?.discountValue).toBe(550);
    expect(values?.finalCents).toBe(3950);
  });

  it('rejects a percentage above 100', () => {
    const { errors } = validateDraft({ ...draft, discountType: 'percent', discountInput: '120' });
    expect(errors.discountInput).toBe('validation.percentRange');
  });

  it('rejects a euro discount above the price', () => {
    const { errors } = validateDraft({ ...draft, discountType: 'eur', discountInput: '60' });
    expect(errors.discountInput).toBe('validation.discountTooHigh');
  });

  it('rejects durations that are not multiples of 5', () => {
    expect(validateDraft({ ...draft, durationMin: '62' }).errors.durationMin).toBe('validation.durationStep');
  });

  it('requires a payment method once something is paid', () => {
    const { errors } = validateDraft({ ...draft, paymentStatus: 'paid', paymentMethod: null });
    expect(errors.paymentMethod).toBe('validation.paymentMethodRequired');
  });

  it('keeps a partial payment strictly below the final price', () => {
    const tooHigh = validateDraft({ ...draft, paymentStatus: 'partial', paymentMethod: 'cash', paidEuros: '45' });
    expect(tooHigh.errors.paidEuros).toBe('validation.paidTooHigh');
    const ok = validateDraft({ ...draft, paymentStatus: 'partial', paymentMethod: 'cash', paidEuros: '20' });
    expect(ok.values?.paidCents).toBe(2000);
  });

  it('clears payment method for unpaid appointments', () => {
    const { values } = validateDraft({ ...draft, paymentStatus: 'unpaid', paymentMethod: 'card' });
    expect(values?.paymentMethod).toBeNull();
  });
});
