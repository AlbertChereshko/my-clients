<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll, saveAppointment } from '../stores/data';
import { showToast } from '../stores/toast';
import type { Appointment } from '../lib/types';
import { applyQuickAction, type QuickAction } from '../lib/quickActions';
import { dateKeyOf, greetingKey, toDateKey, toDateTimeKey } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { currentTheme, toggleTheme, type ThemeName } from '../lib/theme';
import { intlLocale, t } from '../i18n';
import AppointmentCard from '../components/AppointmentCard.vue';
import SummaryCard from '../components/SummaryCard.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const now = new Date();
const todayKey = toDateKey(now);
const nowKey = toDateTimeKey(now);
const theme = ref<ThemeName>(currentTheme());

const dateLabel = new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
const greeting = t(greetingKey(now.getHours()));

const todays = computed(() =>
  data.appointments
    .filter((a) => !a.deletedAt && dateKeyOf(a.start) === todayKey)
    .sort((a, b) => a.start.localeCompare(b.start)),
);
// Cancelled and no-show appointments are listed but do not count in any summary.
const active = computed(() => todays.value.filter((a) => a.status !== 'cancelled' && a.status !== 'no_show'));
const expectedCents = computed(() => active.value.reduce((sum, a) => sum + a.finalCents, 0));
const completedCount = computed(() => active.value.filter((a) => a.status === 'completed').length);
const unpaidCount = computed(() => active.value.filter((a) => a.paymentStatus !== 'paid').length);
// Planned appointments whose start time has already passed: they need a status.
const overdueCount = computed(() => todays.value.filter((a) => a.status === 'planned' && a.start < nowKey).length);

const clientName = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';
const serviceName = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';

const QUICK_DONE: Record<QuickAction, string> = {
  complete: 'quick.done.complete',
  paid: 'quick.done.paid',
  no_show: 'quick.done.no_show',
};

async function onQuick(a: Appointment, action: QuickAction) {
  try {
    await saveAppointment(applyQuickAction(a, action));
    showToast(t(QUICK_DONE[action]));
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  }
}

function onToggleTheme() {
  theme.value = toggleTheme();
}

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <div>
      <p class="page-header__sub">{{ dateLabel }}</p>
      <h1>{{ greeting }}</h1>
    </div>
    <div class="page-header__actions">
      <RouterLink class="icon-btn" :aria-label="t('today.services')" :title="t('today.services')" :to="{ name: 'services' }">
        <Icon name="list" />
      </RouterLink>
      <button
        type="button"
        class="icon-btn"
        :aria-label="t('today.theme')"
        :title="t('today.theme')"
        @click="onToggleTheme"
      >
        <Icon name="palette" />
      </button>
    </div>
  </header>

  <div v-if="data.error" class="card error-card">
    <p>{{ t(data.error) }}</p>
    <button type="button" class="btn btn--primary btn--small" @click="loadAll(true)">{{ t('common.retry') }}</button>
  </div>

  <template v-else-if="data.loading && !data.loaded">
    <div class="summary-grid">
      <div class="skeleton" /><div class="skeleton" />
      <div class="skeleton" /><div class="skeleton" />
    </div>
  </template>

  <template v-else>
    <section class="summary-grid" aria-label="Summary">
      <SummaryCard :label="t('today.summaryAppointments')" :value="String(active.length)" :hint="t('today.hintAppointments')" />
      <SummaryCard
        :label="t('today.summaryExpected')"
        :value="formatEUR(expectedCents, intlLocale())"
        :hint="t('today.hintExpected')"
        tone="accent"
      />
      <SummaryCard :label="t('today.summaryCompleted')" :value="String(completedCount)" :hint="t('today.hintCompleted')" />
      <SummaryCard :label="t('today.summaryUnpaid')" :value="String(unpaidCount)" :hint="t('today.hintUnpaid')" />
    </section>

    <div v-if="overdueCount > 0" class="banner" role="status">
      <span>{{ t('today.pastOpen', { count: overdueCount }) }}</span>
    </div>

    <h2 class="section-title">{{ t('today.scheduleTitle') }}</h2>

    <EmptyState v-if="todays.length === 0" :title="t('today.emptyTitle')" :text="t('today.emptyText')" />

    <AppointmentCard
      v-for="a in todays"
      :key="a.id"
      :appointment="a"
      :client-name="clientName(a.clientId)"
      :service-name="serviceName(a.serviceId)"
      @action="(type) => onQuick(a, type)"
    />
  </template>

  <RouterLink class="fab" :to="{ name: 'appointment-new' }">
    <Icon name="plus" />
    {{ t('today.newAppointment') }}
  </RouterLink>
</template>
