<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll } from '../stores/data';
import { dateKeyOf, greetingKey, toDateKey } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { currentTheme, toggleTheme, type ThemeName } from '../lib/theme';
import { intlLocale, t } from '../i18n';
import AppointmentCard from '../components/AppointmentCard.vue';
import SummaryCard from '../components/SummaryCard.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const now = new Date();
const todayKey = toDateKey(now);
const theme = ref<ThemeName>(currentTheme());

const dateLabel = new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
const greeting = t(greetingKey(now.getHours()));

const todays = computed(() =>
  data.appointments
    .filter((a) => !a.deletedAt && dateKeyOf(a.start) === todayKey)
    .sort((a, b) => a.start.localeCompare(b.start)),
);
// Cancelled appointments are shown in the list but do not count in any summary.
const active = computed(() => todays.value.filter((a) => a.status !== 'cancelled'));
const expectedCents = computed(() => active.value.reduce((sum, a) => sum + a.finalCents, 0));
const completedCount = computed(() => active.value.filter((a) => a.status === 'completed').length);
const unpaidCount = computed(() => active.value.filter((a) => a.paymentStatus !== 'paid').length);

const clientName = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';
const serviceName = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';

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
    <button
      type="button"
      class="icon-btn"
      :aria-label="t('today.theme')"
      :title="t('today.theme')"
      @click="onToggleTheme"
    >
      <Icon name="palette" />
    </button>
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

    <h2 class="section-title">{{ t('today.scheduleTitle') }}</h2>

    <EmptyState v-if="todays.length === 0" :title="t('today.emptyTitle')" :text="t('today.emptyText')" />

    <AppointmentCard
      v-for="a in todays"
      :key="a.id"
      :appointment="a"
      :client-name="clientName(a.clientId)"
      :service-name="serviceName(a.serviceId)"
    />
  </template>

  <RouterLink class="fab" :to="{ name: 'appointment-new' }">
    <Icon name="plus" />
    {{ t('today.newAppointment') }}
  </RouterLink>
</template>
