<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { data, deleteAppointment, loadAll, saveAppointment } from '../stores/data';
import { showToast } from '../stores/toast';
import type { Appointment, PaymentMethod, PaymentStatus, AppointmentStatus, DiscountType } from '../lib/types';
import { previewTotals, validateDraft, type AppointmentDraft } from '../lib/validation';
import { findConflicts } from '../lib/conflicts';
import { freeSlots } from '../lib/slots';
import { whatsappUrl } from '../lib/reminder';
import { dateKeyOf, timeOf, toDateKey } from '../lib/dates';
import { formatEURExact } from '../lib/money';
import { newId } from '../lib/ids';
import { intlLocale, t } from '../i18n';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import FormField from '../components/FormField.vue';
import Icon from '../components/Icon.vue';

const DRAFT_KEY = 'mc.draft';

const props = defineProps<{ id?: string }>();
const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!props.id);
const existing = computed(() => (props.id ? data.appointments.find((a) => a.id === props.id) ?? null : null));
const notFound = computed(() => isEdit.value && data.loaded && !existing.value);

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'bank_transfer', 'other'];
const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'partial', 'paid'];
const APPOINTMENT_STATUSES: AppointmentStatus[] = ['planned', 'completed', 'cancelled', 'no_show'];
const DISCOUNT_TYPES: DiscountType[] = ['none', 'percent', 'eur'];

const draft = reactive<AppointmentDraft>({
  clientId: '',
  serviceId: '',
  date: toDateKey(new Date()),
  time: '10:00',
  durationMin: '60',
  priceEuros: '',
  discountType: 'none',
  discountInput: '',
  status: 'planned',
  paymentStatus: 'unpaid',
  paymentMethod: null,
  paidEuros: '',
  notes: '',
  procedureNotes: '',
});

// Back from "New client": restore what was typed so far.
if (!isEdit.value && route.query.restore === '1') {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw) Object.assign(draft, JSON.parse(raw) as AppointmentDraft);
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // storage unavailable: start with an empty form
  }
}

// Pre-fill from links: /appointments/new?clientId=&serviceId=&date=YYYY-MM-DD
if (!isEdit.value) {
  if (typeof route.query.date === 'string') draft.date = route.query.date;
  if (typeof route.query.clientId === 'string') draft.clientId = route.query.clientId;
  if (typeof route.query.serviceId === 'string') {
    draft.serviceId = route.query.serviceId;
    onServiceChange();
  }
}

// Fill the form once when editing and the appointment has loaded.
let filled = false;
watch(
  existing,
  (a) => {
    if (!a || filled) return;
    filled = true;
    Object.assign(draft, {
      clientId: a.clientId,
      serviceId: a.serviceId,
      date: dateKeyOf(a.start),
      time: timeOf(a.start),
      durationMin: String(a.durationMin),
      priceEuros: (a.priceCents / 100).toFixed(2),
      discountType: a.discountType,
      discountInput:
        a.discountType === 'percent' ? String(a.discountValue) : a.discountType === 'eur' ? (a.discountValue / 100).toFixed(2) : '',
      status: a.status,
      paymentStatus: a.paymentStatus,
      paymentMethod: a.paymentMethod,
      paidEuros: a.paymentStatus === 'partial' ? (a.paidCents / 100).toFixed(2) : '',
      notes: a.notes,
      procedureNotes: a.procedureNotes,
    });
  },
  { immediate: true },
);

const clientSearch = ref('');
const pickerOpen = ref(false);
const submitted = ref(false);
const saving = ref(false);
const confirmDelete = ref(false);

// Completed visits per client, used to show regulars first in the picker.
const visitCounts = computed(() => {
  const map = new Map<string, number>();
  for (const a of data.appointments) {
    if (!a.deletedAt && a.status === 'completed') map.set(a.clientId, (map.get(a.clientId) ?? 0) + 1);
  }
  return map;
});

const activeClients = computed(() =>
  data.clients
    .filter((c) => !c.deletedAt)
    .sort((a, b) => (visitCounts.value.get(b.id) ?? 0) - (visitCounts.value.get(a.id) ?? 0) || a.name.localeCompare(b.name)),
);
const activeServices = computed(() => data.services.filter((s) => s.active));
const selectedClient = computed(() => activeClients.value.find((c) => c.id === draft.clientId) ?? null);
const clientMatches = computed(() => {
  const q = clientSearch.value.trim().toLowerCase();
  if (!q) return activeClients.value.slice(0, 6);
  const digits = q.replace(/\s/g, '');
  return activeClients.value
    .filter((c) => c.name.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(digits))
    .slice(0, 8);
});

const totals = computed(() => previewTotals(draft.priceEuros, draft.discountType, draft.discountInput));
const validation = computed(() => validateDraft(draft));
const shown = computed(() => (submitted.value ? validation.value.errors : {}));

const slots = computed(() =>
  draft.date ? freeSlots(draft.date, Number(draft.durationMin), data.appointments, props.id) : [],
);

const conflicts = computed(() => {
  const v = validation.value.values;
  if (!v) return [];
  return findConflicts(data.appointments, { start: v.start, durationMin: v.durationMin, excludeId: props.id });
});
const clientName = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';

// WhatsApp reminder for a saved, still planned appointment.
const reminderHref = computed(() => {
  const a = existing.value;
  const c = selectedClient.value;
  if (!a || !c || a.status !== 'planned') return '';
  const serviceName = data.services.find((s) => s.id === a.serviceId)?.name ?? '';
  const text = t('reminder.text', {
    name: c.name.split(' ')[0],
    service: serviceName,
    date: dateKeyOf(a.start),
    time: timeOf(a.start),
  });
  return whatsappUrl(c.whatsapp || c.phone, text);
});

function onServiceChange() {
  const s = data.services.find((x) => x.id === draft.serviceId);
  if (!s) return;
  draft.durationMin = String(s.durationMin);
  draft.priceEuros = (s.priceCents / 100).toFixed(2);
}

function pickClient(id: string) {
  draft.clientId = id;
  pickerOpen.value = false;
  clientSearch.value = '';
}

function openNewClient() {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore: the draft is simply not restored
  }
  const returnTo = router.resolve({ path: route.path, query: { ...route.query, restore: '1' } }).fullPath;
  void router.push({ name: 'client-new', query: { returnTo } });
}

function goBack() {
  if (window.history.state?.back) router.back();
  else void router.replace({ name: 'today' });
}

async function save() {
  submitted.value = true;
  const v = validation.value.values;
  if (!v || saving.value) return;
  saving.value = true;

  const appointment: Appointment = {
    id: props.id ?? newId('ap'),
    clientId: draft.clientId,
    serviceId: draft.serviceId,
    start: v.start,
    durationMin: v.durationMin,
    priceCents: v.priceCents,
    discountType: v.discountType,
    discountValue: v.discountValue,
    discountCents: v.discountCents,
    finalCents: v.finalCents,
    status: v.status,
    paymentStatus: v.paymentStatus,
    paymentMethod: v.paymentMethod,
    paidCents: v.paidCents,
    notes: v.notes,
    procedureNotes: v.procedureNotes,
    deletedAt: null,
  };

  try {
    await saveAppointment(appointment);
    sessionStorage.removeItem(DRAFT_KEY);
    showToast(t('appointment.saved'));
    goBack();
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  } finally {
    saving.value = false;
  }
}

async function remove() {
  confirmDelete.value = false;
  if (!props.id) return;
  try {
    await deleteAppointment(props.id);
    showToast(t('appointment.deleted'));
    void router.replace({ name: 'today' });
  } catch {
    showToast(t('errors.deleteFailed'), 'error');
  }
}

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <button type="button" class="icon-btn" :aria-label="t('common.back')" @click="goBack">
      <Icon name="back" />
    </button>
    <h1>{{ isEdit ? t('appointment.editTitle') : t('appointment.newTitle') }}</h1>
    <button
      v-if="isEdit"
      type="button"
      class="icon-btn"
      :aria-label="t('appointment.deleteTitle')"
      @click="confirmDelete = true"
    >
      <Icon name="trash" />
    </button>
    <span v-else style="width: 48px" aria-hidden="true" />
  </header>

  <EmptyState v-if="notFound" :title="t('appointment.notFound')" />

  <form v-else novalidate @submit.prevent="save">
    <!-- Client -->
    <FormField id="client-search" :label="t('appointment.client')" :error="shown.clientId">
      <div v-if="selectedClient" class="picked-client">
        <span>
          <strong class="picked-client__name">{{ selectedClient.name }}</strong>
          <span class="picked-client__phone">{{ selectedClient.phone }}</span>
        </span>
        <button type="button" class="btn btn--ghost btn--small" @click="pickerOpen = true">{{ t('common.edit') }}</button>
      </div>

      <template v-if="!selectedClient || pickerOpen">
        <div class="search">
          <Icon name="search" :size="20" />
          <input
            id="client-search"
            v-model="clientSearch"
            type="search"
            :placeholder="t('appointment.searchClient')"
            autocomplete="off"
          />
        </div>
        <ul class="option-list">
          <li v-for="c in clientMatches" :key="c.id">
            <button type="button" @click="pickClient(c.id)">
              <span>{{ c.name }}</span>
              <small>{{ c.phone }}</small>
            </button>
          </li>
        </ul>
        <p v-if="clientMatches.length === 0" class="field__hint">{{ t('appointment.noClientFound') }}</p>
        <button type="button" class="btn btn--ghost btn--small" style="margin-top: 10px" @click="openNewClient">
          <Icon name="plus" :size="18" />
          {{ t('appointment.newClient') }}
        </button>
      </template>
    </FormField>

    <!-- Service -->
    <FormField id="service" :label="t('appointment.service')" :error="shown.serviceId">
      <select id="service" v-model="draft.serviceId" class="select" @change="onServiceChange">
        <option value="" disabled>—</option>
        <option v-for="s in activeServices" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
    </FormField>

    <!-- Date and time -->
    <div class="field-row">
      <FormField id="date" :label="t('appointment.date')" :error="shown.date">
        <input id="date" v-model="draft.date" class="input" type="date" />
      </FormField>
      <FormField id="time" :label="t('appointment.time')" :error="shown.time" :hint="t('appointment.otherTime')">
        <input id="time" v-model="draft.time" class="input" type="time" />
      </FormField>
    </div>

    <div class="slot-block">
      <span class="slot-block__label">{{ t('appointment.freeTimes') }}</span>
      <div v-if="slots.length > 0" class="slot-chips" role="group" :aria-label="t('appointment.freeTimes')">
        <button
          v-for="s in slots"
          :key="s"
          type="button"
          class="slot-chip"
          :class="{ 'is-active': draft.time === s }"
          :aria-pressed="draft.time === s"
          @click="draft.time = s"
        >
          {{ s }}
        </button>
      </div>
      <p v-else class="slot-block__hint">{{ t('appointment.noSlots') }}</p>
    </div>

    <FormField id="duration" :label="`${t('appointment.duration')} (${t('common.minutes')})`" :error="shown.durationMin" hint="5–480, steps of 5">
      <input id="duration" v-model="draft.durationMin" class="input" type="number" inputmode="numeric" step="5" min="5" max="480" />
    </FormField>

    <!-- Price and discount -->
    <FormField id="price" :label="`${t('appointment.price')} (€)`" :error="shown.priceEuros">
      <input id="price" v-model="draft.priceEuros" class="input" inputmode="decimal" placeholder="0.00" />
    </FormField>

    <FormField id="discount-type" :label="t('appointment.discount')">
      <div id="discount-type" class="segmented" role="group">
        <button
          v-for="d in DISCOUNT_TYPES"
          :key="d"
          type="button"
          :class="{ 'is-active': draft.discountType === d }"
          :aria-pressed="draft.discountType === d"
          @click="draft.discountType = d"
        >
          {{ t(`discount.${d}`) }}
        </button>
      </div>
    </FormField>

    <FormField
      v-if="draft.discountType !== 'none'"
      id="discount-value"
      :label="t('appointment.discountValue')"
      :error="shown.discountInput"
      :hint="draft.discountType === 'percent' ? '0–100 %' : '€'"
    >
      <input id="discount-value" v-model="draft.discountInput" class="input" inputmode="decimal" />
    </FormField>

    <div v-if="totals" class="totals">
      <span>
        <small>{{ t('appointment.finalPrice') }}</small>
        {{ formatEURExact(totals.finalCents, intlLocale()) }}
      </span>
      <small v-if="totals.discountCents > 0">−{{ formatEURExact(totals.discountCents, intlLocale()) }}</small>
    </div>

    <!-- Payment -->
    <FormField id="payment-status" :label="t('appointment.paymentStatus')">
      <div id="payment-status" class="segmented" role="group">
        <button
          v-for="p in PAYMENT_STATUSES"
          :key="p"
          type="button"
          :class="{ 'is-active': draft.paymentStatus === p }"
          :aria-pressed="draft.paymentStatus === p"
          @click="draft.paymentStatus = p"
        >
          {{ t(`payment.${p}`) }}
        </button>
      </div>
    </FormField>

    <FormField v-if="draft.paymentStatus === 'partial'" id="paid" :label="t('appointment.paidAmount')" :error="shown.paidEuros">
      <input id="paid" v-model="draft.paidEuros" class="input" inputmode="decimal" placeholder="0.00" />
    </FormField>

    <FormField
      v-if="draft.paymentStatus !== 'unpaid'"
      id="payment-method"
      :label="t('appointment.paymentMethod')"
      :error="shown.paymentMethod"
    >
      <div id="payment-method" class="segmented" role="group">
        <button
          v-for="m in PAYMENT_METHODS"
          :key="m"
          type="button"
          :class="{ 'is-active': draft.paymentMethod === m }"
          :aria-pressed="draft.paymentMethod === m"
          @click="draft.paymentMethod = m"
        >
          {{ t(`method.${m}`) }}
        </button>
      </div>
    </FormField>

    <!-- Appointment status -->
    <FormField id="appointment-status" :label="t('appointment.appointmentStatus')">
      <div id="appointment-status" class="segmented segmented--wrap" role="group">
        <button
          v-for="s in APPOINTMENT_STATUSES"
          :key="s"
          type="button"
          :class="{ 'is-active': draft.status === s }"
          :aria-pressed="draft.status === s"
          @click="draft.status = s"
        >
          {{ t(`status.${s}`) }}
        </button>
      </div>
    </FormField>

    <FormField id="notes" :label="`${t('appointment.notes')} (${t('common.optional')})`">
      <textarea id="notes" v-model="draft.notes" class="textarea" />
    </FormField>

    <FormField
      id="procedure"
      :label="`${t('appointment.procedure')} (${t('common.optional')})`"
      :hint="t('appointment.procedureHint')"
    >
      <textarea id="procedure" v-model="draft.procedureNotes" class="textarea" />
    </FormField>

    <div v-if="conflicts.length > 0" class="warning" role="status">
      <strong>{{ t('appointment.conflictWarning') }}</strong>
      <div v-for="c in conflicts" :key="c.id">
        {{ timeOf(c.start) }} · {{ clientName(c.clientId) }}
      </div>
    </div>

    <a
      v-if="reminderHref"
      class="btn btn--ghost btn--block"
      style="margin-bottom: 12px"
      :href="reminderHref"
      target="_blank"
      rel="noopener"
    >
      <Icon name="whatsapp" :size="18" />
      {{ t('appointment.remind') }}
    </a>

    <div class="sticky-actions">
      <button type="submit" class="btn btn--primary btn--block" :disabled="saving">{{ t('common.save') }}</button>
    </div>
  </form>

  <ConfirmDialog
    :open="confirmDelete"
    :title="t('appointment.deleteTitle')"
    :message="t('appointment.deleteMessage')"
    :confirm-label="t('common.delete')"
    danger
    @confirm="remove"
    @cancel="confirmDelete = false"
  />
</template>
