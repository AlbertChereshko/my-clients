<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { data, deleteAppointment, loadAll, saveAppointment } from '../stores/data';
import { showToast } from '../stores/toast';
import type { Appointment, PaymentMethod, PaymentStatus, AppointmentStatus, DiscountType } from '../lib/types';
import { previewTotals, validateDraft, type AppointmentDraft } from '../lib/validation';
import { findConflicts } from '../lib/conflicts';
import { dateKeyOf, timeOf, toDateKey } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { newId } from '../lib/ids';
import { intlLocale, t } from '../i18n';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import FormField from '../components/FormField.vue';
import Icon from '../components/Icon.vue';

const props = defineProps<{ id?: string }>();
const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!props.id);
const existing = computed(() => (props.id ? data.appointments.find((a) => a.id === props.id) ?? null : null));
const notFound = computed(() => isEdit.value && data.loaded && !existing.value);

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'bank_transfer', 'other'];
const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'partial', 'paid'];
const APPOINTMENT_STATUSES: AppointmentStatus[] = ['planned', 'completed', 'cancelled'];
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
});

// Pre-fill from links: /appointments/new?clientId=...&date=YYYY-MM-DD
if (!isEdit.value) {
  if (typeof route.query.date === 'string') draft.date = route.query.date;
  if (typeof route.query.clientId === 'string') draft.clientId = route.query.clientId;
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
    });
  },
  { immediate: true },
);

const clientSearch = ref('');
const pickerOpen = ref(false);
const submitted = ref(false);
const saving = ref(false);
const confirmDelete = ref(false);

const activeClients = computed(() => data.clients.filter((c) => !c.deletedAt));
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

const conflicts = computed(() => {
  const v = validation.value.values;
  if (!v) return [];
  return findConflicts(data.appointments, { start: v.start, durationMin: v.durationMin, excludeId: props.id });
});
const clientName = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';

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
  void router.push({ name: 'client-new', query: { returnTo: route.fullPath } });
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
    deletedAt: null,
  };

  try {
    await saveAppointment(appointment);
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
          <strong>{{ selectedClient.name }}</strong>
          <small class="muted"> · {{ selectedClient.phone }}</small>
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
      <FormField id="time" :label="t('appointment.time')" :error="shown.time">
        <input id="time" v-model="draft.time" class="input" type="time" />
      </FormField>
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
        {{ formatEUR(totals.finalCents, intlLocale()) }}
      </span>
      <small v-if="totals.discountCents > 0">−{{ formatEUR(totals.discountCents, intlLocale()) }}</small>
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
      <div id="appointment-status" class="segmented" role="group">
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

    <div v-if="conflicts.length > 0" class="warning" role="status">
      <strong>{{ t('appointment.conflictWarning') }}</strong>
      <div v-for="c in conflicts" :key="c.id">
        {{ timeOf(c.start) }} · {{ clientName(c.clientId) }}
      </div>
    </div>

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
