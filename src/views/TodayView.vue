<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll, quickAction } from '../stores/data';
import { dateKeyOf, greetingKey, toDateKey, toDateTimeKey } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import SettingsMenu from '../components/SettingsMenu.vue';
import HelpSheet from '../components/HelpSheet.vue';
import AppointmentCard from '../components/AppointmentCard.vue';
import SummaryCard from '../components/SummaryCard.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const now = new Date();
const todayKey = toDateKey(now);
const nowKey = toDateTimeKey(now);

const dateLabel = computed(() =>
  new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now),
);
const greeting = computed(() => t(greetingKey(now.getHours())));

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

const helpOpen = ref(false);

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
      <button type="button" class="icon-btn" :aria-label="t('a11y.help')" :title="t('a11y.help')" @click="helpOpen = true">
        <Icon name="help" />
      </button>
      <SettingsMenu />
    </div>
  </header>

  <HelpSheet :open="helpOpen" @close="helpOpen = false" />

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
    <section class="summary-grid" :aria-label="t('a11y.summary')">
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
      @action="(type) => quickAction(a, type)"
    />
  </template>

</template>
