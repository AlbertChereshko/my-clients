<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../i18n';
import EmptyState from '../components/EmptyState.vue';

const props = defineProps<{ kind: 'calendar' | 'finance' }>();
const heading = computed(() => t(`nav.${props.kind}`));
</script>

<template>
  <header class="page-header">
    <h1>{{ heading }}</h1>
  </header>
  <EmptyState :title="t(`${kind}.comingTitle`)" :text="t(`${kind}.comingText`)" />
</template>
