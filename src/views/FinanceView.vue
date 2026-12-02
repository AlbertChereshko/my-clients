<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll } from '../stores/data';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import { periodRange, PERIODS, summarize, type Period } from '../lib/finance';
import EmptyState from '../components/EmptyState.vue';
import SummaryCard from '../components/SummaryCard.vue';

const period = ref<Period>('month');
const now = new Date();
const range = computed(() => periodRange(period.value, now));
const summary = computed(() => summarize(data.appointments, range.value));
const money = (c: number) => formatEUR(c, intlLocale());

const rangeLabel = computed(() => {
  const f = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
  const last = new Date(range.value.to.getTime() - 1);
  return `${f.format(range.value.from)} – ${f.format(last)}`;
});

const maxBar = computed(() => Math.max(1, ...summary.value.series.map((s) => s.earnedCents)));
// Long month views would overlap, so only every fifth day (and the first) is labelled.
const barLabel = (key: string) => {
  if (range.value.granularity === 'month') {
    return new Intl.DateTimeFormat(intlLocale(), { month: 'narrow' }).format(new Date(`${key}-01T12:00`));
  }
  const day = Number(key.slice(8, 10));
  return summary.value.series.length <= 7 || day === 1 || day % 5 === 0 ? String(day) : '';
};
const serviceName = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';
const methodLabel = (m: string) => t(`method.${m}`);

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <div class="cal-title">
      <p class="page-header__sub">{{ rangeLabel }}</p>
      <h1>{{ t('finance.title') }}</h1>
    </div>
  </header>

  <div class="segmented" role="group" :aria-label="t('finance.title')">
    <button
      v-for="p in PERIODS"
      :key="p"
      type="button"
      :class="{ 'is-active': period === p }"
      :aria-pressed="period === p"
      @click="period = p"
    >
      {{ t(`finance.periods.${p}`) }}
    </button>
  </div>

  <EmptyState
    v-if="data.loaded && summary.completedCount === 0"
    :title="t('finance.emptyTitle')"
    :text="t('finance.emptyText')"
  />

  <template v-else-if="data.loaded">
    <section class="summary-grid fin-grid" style="margin-top: 14px">
      <SummaryCard :label="t('finance.earned')" :value="money(summary.earnedCents)" tone="accent" />
      <SummaryCard :label="t('finance.received')" :value="money(summary.receivedCents)" />
      <SummaryCard :label="t('finance.completed')" :value="String(summary.completedCount)" />
      <SummaryCard :label="t('finance.avgCheck')" :value="money(summary.avgCheckCents)" />
      <SummaryCard :label="t('finance.discounts')" :value="money(summary.discountCents)" />
      <SummaryCard :label="t('finance.unpaid')" :value="money(summary.unpaidCents)" />
    </section>

    <h2 class="section-title">{{ t('finance.chart') }}</h2>
    <div class="card chart" role="img" :aria-label="t('finance.chart')">
      <div class="chart__bars">
        <div v-for="s in summary.series" :key="s.key" class="chart__col">
          <div
            class="chart__bar"
            :class="{ 'is-empty': s.earnedCents === 0 }"
            :style="{ height: `${Math.round((s.earnedCents / maxBar) * 100)}%` }"
            :title="money(s.earnedCents)"
          />
          <span class="chart__label">{{ barLabel(s.key) }}</span>
        </div>
      </div>
    </div>

    <h2 class="section-title">{{ t('finance.byService') }}</h2>
    <ul class="card fin-list">
      <li v-for="s in summary.byService" :key="s.serviceId">
        <div class="fin-list__main">
          <span class="fin-list__name">{{ serviceName(s.serviceId) }}</span>
          <span class="fin-list__meta">{{ t('finance.visitsCount', { count: s.count }) }}</span>
        </div>
        <strong class="fin-list__value">{{ money(s.earnedCents) }}</strong>
      </li>
    </ul>

    <h2 class="section-title">{{ t('finance.byMethod') }}</h2>
    <ul class="card fin-list">
      <li v-for="m in summary.byMethod" :key="m.method">
        <div class="fin-list__main">
          <span class="fin-list__name">{{ methodLabel(m.method) }}</span>
        </div>
        <strong class="fin-list__value">{{ money(m.receivedCents) }}</strong>
      </li>
    </ul>
  </template>
</template>
