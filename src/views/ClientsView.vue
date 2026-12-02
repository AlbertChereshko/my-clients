<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { data, loadAll } from '../stores/data';
import { computeClientStats, matchesFilter, type ClientFilter } from '../lib/clientStats';
import { t } from '../i18n';
import ClientCard from '../components/ClientCard.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const now = new Date();
const search = ref('');
const filter = ref<ClientFilter>('all');

const filters: { key: ClientFilter; label: string }[] = [
  { key: 'all', label: t('client.filterAll') },
  { key: 'recent', label: t('client.filterRecent') },
  { key: 'frequent', label: t('client.filterFrequent') },
  { key: 'inactive', label: t('client.filterInactive') },
];

const hasAnyClients = computed(() => data.clients.some((c) => !c.deletedAt));

const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  const digits = q.replace(/\s/g, '');
  return data.clients
    .filter((c) => !c.deletedAt)
    .map((client) => ({ client, stats: computeClientStats(client, data.appointments, now) }))
    .filter(({ client, stats }) => {
      const matchesSearch =
        !q ||
        client.name.toLowerCase().includes(q) ||
        client.phone.replace(/\s/g, '').includes(digits) ||
        client.instagram.toLowerCase().includes(q);
      return matchesSearch && matchesFilter(filter.value, stats, now);
    })
    .sort(
      (a, b) =>
        (b.stats.lastVisit?.getTime() ?? 0) - (a.stats.lastVisit?.getTime() ?? 0) ||
        a.client.name.localeCompare(b.client.name),
    );
});

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <div>
      <h1>{{ t('client.title') }}</h1>
      <p v-if="data.loaded" class="page-header__sub">{{ t('client.resultsCount', { count: rows.length }) }}</p>
    </div>
    <RouterLink class="btn btn--primary btn--small" :to="{ name: 'client-new' }">
      <Icon name="plus" :size="18" />
      {{ t('client.addNew') }}
    </RouterLink>
  </header>

  <div v-if="data.error" class="card error-card">
    <p>{{ t(data.error) }}</p>
    <button type="button" class="btn btn--primary btn--small" @click="loadAll(true)">{{ t('common.retry') }}</button>
  </div>

  <template v-else-if="data.loading && !data.loaded">
    <div class="skeleton" /><div class="skeleton" />
  </template>

  <template v-else-if="!hasAnyClients">
    <EmptyState :title="t('client.emptyTitle')" :text="t('client.emptyText')">
      <RouterLink class="btn btn--primary" :to="{ name: 'client-new' }">{{ t('client.addNew') }}</RouterLink>
    </EmptyState>
  </template>

  <template v-else>
    <div class="search">
      <Icon name="search" :size="20" />
      <input v-model="search" type="search" :placeholder="t('client.search')" :aria-label="t('client.search')" />
    </div>

    <div class="chips" role="group" :aria-label="t('a11y.filter')">
      <button
        v-for="f in filters"
        :key="f.key"
        type="button"
        class="chip"
        :class="{ 'is-active': filter === f.key }"
        :aria-pressed="filter === f.key"
        @click="filter = f.key"
      >
        {{ f.label }}
      </button>
    </div>

    <EmptyState v-if="rows.length === 0" :title="t('client.noResults')" />

    <ClientCard v-for="row in rows" :key="row.client.id" :client="row.client" :stats="row.stats" />
  </template>
</template>
