import type { Appointment, Client, Service, AppointmentStatus, PaymentStatus, PaymentMethod, DiscountType } from '../lib/types';
import { addDays, toDateKey } from '../lib/dates';
import { calcDiscountCents, calcFinalCents } from '../lib/money';
import type { Lang } from '../i18n/index';

// Demo data is generated relative to "today", so the dashboard always has something to show.
// Fictional names and phone numbers.

const services: Service[] = [
  { id: 'svc-1', name: 'Classic manicure', priceCents: 3500, durationMin: 60, active: true },
  { id: 'svc-2', name: 'Gel manicure', priceCents: 4500, durationMin: 75, active: true },
  { id: 'svc-3', name: 'Pedicure', priceCents: 4000, durationMin: 60, active: true },
  { id: 'svc-4', name: 'Lash extensions (classic)', priceCents: 6500, durationMin: 120, active: true },
  { id: 'svc-5', name: 'Brow shaping', priceCents: 1800, durationMin: 30, active: true },
  { id: 'svc-6', name: 'Facial cleansing', priceCents: 5500, durationMin: 60, active: true },
];

// Visible demo text in each UI language. Names of people stay as they are.
const SERVICE_NAMES: Record<Lang, string[]> = {
  en: ['Classic manicure', 'Gel manicure', 'Pedicure', 'Lash extensions (classic)', 'Brow shaping', 'Facial cleansing'],
  ru: ['Классический маникюр', 'Маникюр с гель-лаком', 'Педикюр', 'Наращивание ресниц (классика)', 'Коррекция бровей', 'Чистка лица'],
  uk: ['Класичний манікюр', 'Манікюр з гель-лаком', 'Педикюр', 'Нарощування вій (класика)', 'Корекція брів', 'Чищення обличчя'],
  de: ['Klassische Maniküre', 'Gel-Maniküre', 'Pediküre', 'Wimpernverlängerung (Classic)', 'Augenbrauen-Styling', 'Gesichtsreinigung'],
};

const CLIENT_NOTES: Record<Lang, Record<string, string>> = {
  en: { 'cl-1': 'Prefers nude shades. Allergic to latex gloves.', 'cl-3': 'Comes every 4 weeks.', 'cl-6': 'Sensitive skin.' },
  ru: { 'cl-1': 'Любит нюдовые оттенки. Аллергия на латексные перчатки.', 'cl-3': 'Приходит раз в 4 недели.', 'cl-6': 'Чувствительная кожа.' },
  uk: { 'cl-1': 'Любить нюдові відтінки. Алергія на латексні рукавички.', 'cl-3': 'Приходить раз на 4 тижні.', 'cl-6': 'Чутлива шкіра.' },
  de: { 'cl-1': 'Bevorzugt Nude-Töne. Allergisch gegen Latexhandschuhe.', 'cl-3': 'Kommt alle 4 Wochen.', 'cl-6': 'Empfindliche Haut.' },
};

function localizedServices(lang: Lang): Service[] {
  return services.map((s, i) => ({ ...s, name: SERVICE_NAMES[lang][i] ?? s.name }));
}

function localizedClients(lang: Lang): Client[] {
  return clients.map((c) => ({ ...c, notes: CLIENT_NOTES[lang][c.id] ?? c.notes }));
}

const clients: Client[] = [
  client('cl-1', 'Ana Kovačić', '+385 91 555 0101', 'ana.k@example.com', '@ana.nails', '+385915550101', '1992-03-14', 'Prefers nude shades. Allergic to latex gloves.', true),
  client('cl-2', 'Ivana Marić', '+385 98 555 0102', '', '@ivana.lashes', '+385985550102', '1988-07-02', '', true),
  client('cl-3', 'Petra Novak', '+385 95 555 0103', 'petra.novak@example.com', '', '+385955550103', null, 'Comes every 4 weeks.', true),
  client('cl-4', 'Marta Horvat', '+385 91 555 0104', '', '@marta.h', '', '1995-11-20', '', true),
  client('cl-5', 'Lucija Babić', '+385 97 555 0105', '', '', '+385975550105', null, '', false),
  client('cl-6', 'Sara Jurić', '+385 99 555 0106', 'sara.j@example.com', '@sara.beauty', '+385995550106', '1999-05-08', 'Sensitive skin.', true),
  client('cl-7', 'Nina Perić', '+385 92 555 0107', '', '', '+385925550107', null, '', true),
  client('cl-8', 'Tea Knez', '+385 91 555 0108', 'tea.knez@example.com', '', '', '1990-09-30', '', true),
];

function client(
  id: string, name: string, phone: string, email: string, instagram: string, whatsapp: string,
  birthday: string | null, notes: string, consentGiven: boolean,
): Client {
  return {
    id, name, phone, email, instagram, whatsapp, birthday, notes, consentGiven,
    consentDate: consentGiven ? '2026-01-15' : null,
    deletedAt: null,
  };
}

// [dayOffset, time, clientIndex, serviceIndex, status, paymentStatus, method, discountType, discountInput]
type Row = [number, string, number, number, AppointmentStatus, PaymentStatus, PaymentMethod | null, DiscountType, number];

// Sample procedure notes for a few visits (colour, formula, products).
const PROCEDURE_NOTES: Record<Lang, Record<number, string>> = {
  en: {
    0: 'Gel, shade 12 nude, base + 2 coats',
    1: 'Lash set C 0.10, 2D, 120 min',
    15: 'Classic manicure, cuticle care, clear base',
  },
  ru: {
    0: 'Гель, нюд 12, база + 2 слоя',
    1: 'Набор C 0.10, 2D, 120 мин',
    15: 'Классический маникюр, уход за кутикулой, прозрачная база',
  },
  uk: {
    0: 'Гель, нюд 12, база + 2 шари',
    1: 'Набір C 0.10, 2D, 120 хв',
    15: 'Класичний манікюр, догляд за кутикулою, прозора база',
  },
  de: {
    0: 'Gel, Nude 12, Base + 2 Schichten',
    1: 'Set C 0.10, 2D, 120 Min.',
    15: 'Klassische Maniküre, Nagelhautpflege, klare Base',
  },
};

const rows: Row[] = [
  // Today
  [0, '09:00', 0, 1, 'completed', 'paid', 'card', 'none', 0],
  [0, '11:00', 1, 3, 'planned', 'unpaid', null, 'percent', 10],
  [0, '14:30', 2, 2, 'planned', 'partial', 'cash', 'none', 0],
  [0, '16:00', 4, 4, 'cancelled', 'unpaid', null, 'none', 0],
  // Past
  [-1, '10:00', 3, 0, 'completed', 'paid', 'bank_transfer', 'eur', 500],
  [-2, '13:00', 0, 0, 'completed', 'paid', 'cash', 'none', 0],
  [-4, '09:30', 5, 3, 'completed', 'unpaid', null, 'none', 0],
  [-6, '15:00', 1, 2, 'completed', 'paid', 'card', 'percent', 5],
  [-9, '10:00', 0, 1, 'completed', 'paid', 'card', 'none', 0],
  [-12, '11:30', 6, 0, 'cancelled', 'unpaid', null, 'none', 0],
  [-15, '09:00', 2, 4, 'completed', 'paid', 'cash', 'none', 0],
  [-18, '12:00', 0, 5, 'completed', 'paid', 'card', 'none', 0],
  [-25, '14:00', 3, 3, 'completed', 'paid', 'other', 'none', 0],
  [-31, '10:00', 7, 0, 'completed', 'paid', 'cash', 'none', 0],
  [-45, '16:00', 6, 2, 'completed', 'paid', 'card', 'none', 0],
  [-60, '09:00', 0, 0, 'completed', 'paid', 'card', 'none', 0],
  [-70, '10:30', 7, 4, 'completed', 'paid', 'cash', 'none', 0],
  [-80, '09:00', 5, 1, 'completed', 'paid', 'card', 'none', 0],
  [-120, '09:00', 0, 0, 'completed', 'paid', 'cash', 'none', 0],
  // Upcoming
  [1, '10:00', 3, 1, 'planned', 'unpaid', null, 'none', 0],
  [2, '13:00', 4, 5, 'planned', 'unpaid', null, 'none', 0],
  [3, '11:00', 0, 3, 'planned', 'unpaid', null, 'eur', 500],
  [5, '15:30', 1, 1, 'planned', 'unpaid', null, 'none', 0],
  [7, '09:30', 5, 0, 'planned', 'unpaid', null, 'none', 0],
  // Missed visit: not revenue, not a conflict, counted as no-show
  [-3, '15:00', 1, 4, 'no_show', 'unpaid', null, 'none', 0],
];

export interface DemoData {
  clients: Client[];
  services: Service[];
  appointments: Appointment[];
}

/** Clean base: no clients, services or appointments. */
export function createEmptyData(): DemoData {
  return { clients: [], services: [], appointments: [] };
}

export function createDemoData(now: Date = new Date(), lang: Lang = 'en'): DemoData {
  const svc = localizedServices(lang);
  const cls = localizedClients(lang);
  const appointments: Appointment[] = rows.map((r, i) => {
    const [dayOffset, time, ci, si, status, paymentStatus, method, discountType, discountInput] = r;
    const service = svc[si];
    const client = cls[ci];
    const day = toDateKey(addDays(now, dayOffset));

    const priceCents = service.priceCents;
    const discountValue = discountType === 'percent' ? discountInput : discountType === 'eur' ? discountInput : 0;
    const discountCents = calcDiscountCents(priceCents, discountType, discountValue);
    const finalCents = calcFinalCents(priceCents, discountCents);
    const paidCents =
      paymentStatus === 'paid' ? finalCents : paymentStatus === 'partial' ? Math.round(finalCents / 2) : 0;

    return {
      id: `ap-${String(i + 1).padStart(3, '0')}`,
      clientId: client.id,
      serviceId: service.id,
      start: `${day}T${time}`,
      durationMin: service.durationMin,
      priceCents,
      discountType,
      discountValue,
      discountCents,
      finalCents,
      status,
      paymentStatus,
      paymentMethod: paymentStatus === 'unpaid' ? null : method,
      paidCents,
      notes: '',
      procedureNotes: PROCEDURE_NOTES[lang][i] ?? '',
      deletedAt: null,
    };
  });

  return { clients: cls, services: svc, appointments };
}
