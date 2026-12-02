<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { data, loadAll } from '../stores/data';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const services = computed(() =>
  [...data.services].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)),
);

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <RouterLink class="icon-btn" :aria-label="t('common.back')" :to="{ name: 'today' }">
      <Icon name="back" />
    </RouterLink>
    <h1>{{ t('services.title') }}</h1>
    <RouterLink class="icon-btn" :aria-label="t('services.add')" :to="{ name: 'service-new' }">
      <Icon name="plus" />
    </RouterLink>
  </header>

  <p class="muted" style="margin: 0 0 14px">{{ t('services.hint') }}</p>

  <EmptyState v-if="services.length === 0" :title="t('services.emptyTitle')" :text="t('services.emptyText')" />

  <ul v-else class="stack" style="list-style: none; padding: 0; margin: 0">
    <li v-for="s in services" :key="s.id">
      <RouterLink class="card service-row" :class="{ 'service-row--hidden': !s.active }" :to="{ name: 'service-edit', params: { id: s.id } }">
        <div>
          <div class="service-row__name">
            {{ s.name }}
            <span v-if="!s.active" class="muted">· {{ t('services.hidden') }}</span>
          </div>
          <div class="service-row__meta">{{ s.durationMin }} {{ t('common.minutes') }}</div>
        </div>
        <strong>{{ formatEUR(s.priceCents, intlLocale()) }}</strong>
      </RouterLink>
    </li>
  </ul>
</template>
