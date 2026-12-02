<script setup lang="ts">
import { computed } from 'vue';
import type { Client } from '../lib/types';
import type { ClientStats } from '../lib/clientStats';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';

const props = defineProps<{ client: Client; stats: ClientStats }>();

const initials = computed(() =>
  props.client.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
);

const lastVisit = computed(() =>
  props.stats.lastVisit
    ? new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(
        props.stats.lastVisit,
      )
    : t('client.never'),
);
</script>

<template>
  <RouterLink class="client-card" :to="{ name: 'client-profile', params: { id: client.id } }">
    <span class="client-card__avatar" aria-hidden="true">{{ initials }}</span>
    <div class="client-card__main">
      <div class="client-card__name">{{ client.name }}</div>
      <div class="client-card__phone">{{ client.phone }}</div>
      <div class="client-card__meta">{{ t('client.lastVisit') }}: {{ lastVisit }}</div>
      <div class="client-card__meta">
        {{ t('client.visits') }}: {{ stats.visits }} · {{ t('client.totalSpent') }}:
        <strong>{{ formatEUR(stats.totalSpentCents, intlLocale()) }}</strong>
      </div>
    </div>
  </RouterLink>
</template>
