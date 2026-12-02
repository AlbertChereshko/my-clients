<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll, quickAction } from '../stores/data';
import { addDays, dateKeyOf, toDateKey } from '../lib/dates';
import { countsByDay, monthGrid, weekDays } from '../lib/calendar';
import { intlLocale, t } from '../i18n';
import AppointmentCard from '../components/AppointmentCard.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

type Mode = 'day' | 'week' | 'month';
const MODES: Mode[] = ['day', 'week', 'month'];
const MODE_KEY = 'mc.calendarMode';

function startOfToday(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

function readMode(): Mode {
  try {
    const v = localStorage.getItem(MODE_KEY) as Mode | null;
    if (v && MODES.includes(v)) return v;
  } catch {
    // storage unavailable
  }
  return 'week';
}

const mode = ref<Mode>(readMode());
const selected = ref<Date>(startOfToday());
const todayKey = toDateKey(new Date());
const selectedKey = computed(() => toDateKey(selected.value));
const locale = computed(() => intlLocale());

function setMode(m: Mode) {
  mode.value = m;
  try {
    localStorage.setItem(MODE_KEY, m);
  } catch {
    // ignore
  }
}

function shift(dir: -1 | 1) {
  const s = selected.value;
  if (mode.value === 'month') selected.value = new Date(s.getFullYear(), s.getMonth() + dir, 1);
  else selected.value = addDays(s, dir * (mode.value === 'week' ? 7 : 1));
}

function pick(d: Date) {
  selected.value = d;
  if (mode.value === 'month') setMode('day');
}

const title = computed(() => {
  const s = selected.value;
  if (mode.value === 'month') return new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(s);
  if (mode.value === 'week') {
    const days = weekDays(s);
    const f = new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short' });
    return `${f.format(days[0])} – ${f.format(days[6])}`;
  }
  return new Intl.DateTimeFormat(locale.value, { weekday: 'long', day: 'numeric', month: 'long' }).format(s);
});

const counts = computed(() => countsByDay(data.appointments));
const strip = computed(() => weekDays(selected.value));
const grid = computed(() => monthGrid(selected.value));
const weekdayLabels = computed(() =>
  weekDays(selected.value).map((d) => new Intl.DateTimeFormat(locale.value, { weekday: 'short' }).format(d)),
);
const dayLabel = (d: Date) => new Intl.DateTimeFormat(locale.value, { weekday: 'short', day: 'numeric' }).format(d);

const dayAppointments = computed(() =>
  data.appointments
    .filter((a) => !a.deletedAt && dateKeyOf(a.start) === selectedKey.value)
    .sort((a, b) => a.start.localeCompare(b.start)),
);
const clientName = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';
const serviceName = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';
const selectedLabel = computed(() =>
  new Intl.DateTimeFormat(locale.value, { weekday: 'long', day: 'numeric', month: 'long' }).format(selected.value),
);
const dots = (d: Date) => Array.from({ length: Math.min(counts.value.get(toDateKey(d)) ?? 0, 3) }, (_, i) => i);
const isOtherMonth = (d: Date) => d.getMonth() !== selected.value.getMonth();

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <div class="cal-title">
      <p class="page-header__sub">{{ t('calendar.title') }}</p>
      <h1>{{ title }}</h1>
    </div>
    <div class="page-header__actions">
      <button type="button" class="icon-btn" :aria-label="t('calendar.prev')" @click="shift(-1)">
        <Icon name="back" />
      </button>
      <button type="button" class="icon-btn icon-btn--flip" :aria-label="t('calendar.next')" @click="shift(1)">
        <Icon name="back" />
      </button>
    </div>
  </header>

  <div class="segmented cal-mode" role="group" :aria-label="t('calendar.title')">
    <button
      v-for="m in MODES"
      :key="m"
      type="button"
      :class="{ 'is-active': mode === m }"
      :aria-pressed="mode === m"
      @click="setMode(m)"
    >
      {{ t(`calendar.mode.${m}`) }}
    </button>
  </div>

  <div class="row-end">
    <button type="button" class="btn btn--ghost btn--small" @click="selected = startOfToday()">
      {{ t('calendar.today') }}
    </button>
  </div>

  <!-- Month grid -->
  <section v-if="mode === 'month'" class="cal-section" :aria-label="t('a11y.month')">
    <div class="cal-grid">
      <span v-for="(w, i) in weekdayLabels" :key="i" class="cal-weekday">{{ w }}</span>
      <button
        v-for="d in grid"
        :key="toDateKey(d)"
        type="button"
        class="cal-cell"
        :class="{
          'is-out': isOtherMonth(d),
          'is-today': toDateKey(d) === todayKey,
          'is-selected': toDateKey(d) === selectedKey,
        }"
        :aria-label="toDateKey(d)"
        @click="pick(d)"
      >
        <span class="cal-cell__num">{{ d.getDate() }}</span>
        <span class="cal-cell__dots" aria-hidden="true">
          <i v-for="n in dots(d)" :key="n" />
        </span>
      </button>
    </div>
  </section>

  <!-- Week strip -->
  <section v-if="mode === 'week'" class="cal-section" :aria-label="t('a11y.week')">
    <div class="cal-grid cal-grid--week">
      <button
        v-for="d in strip"
        :key="toDateKey(d)"
        type="button"
        class="cal-cell"
        :class="{
          'is-today': toDateKey(d) === todayKey,
          'is-selected': toDateKey(d) === selectedKey,
        }"
        :aria-label="toDateKey(d)"
        @click="pick(d)"
      >
        <span class="cal-cell__wd">{{ dayLabel(d).split(' ')[0] }}</span>
        <span class="cal-cell__num">{{ d.getDate() }}</span>
        <span class="cal-cell__dots" aria-hidden="true">
          <i v-for="n in dots(d)" :key="n" />
        </span>
      </button>
    </div>
  </section>

  <!-- Appointments of the selected day -->
  <h2 class="section-title">
    {{ selectedLabel }}
  </h2>

  <EmptyState v-if="data.loaded && dayAppointments.length === 0" :title="t('calendar.emptyTitle')" :text="t('calendar.emptyText')" />

  <AppointmentCard
    v-for="a in dayAppointments"
    :key="a.id"
    :appointment="a"
    :client-name="clientName(a.clientId)"
    :service-name="serviceName(a.serviceId)"
    @action="(type) => quickAction(a, type)"
  />

</template>
