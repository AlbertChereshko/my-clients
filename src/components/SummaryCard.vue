<script setup lang="ts">
defineProps<{ label: string; value: string; hint?: string; tone?: 'default' | 'accent' }>();
</script>

<template>
  <div class="summary-card" :class="{ 'summary-card--accent': tone === 'accent' }">
    <span class="summary-card__label">{{ label }}</span>
    <strong class="summary-card__value">{{ value }}</strong>
    <span v-if="hint" class="summary-card__hint">{{ hint }}</span>
  </div>
</template>
