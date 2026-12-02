<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../i18n';

const props = defineProps<{ label: string; id: string; error?: string; hint?: string }>();
const errorText = computed(() => (props.error ? t(props.error) : ''));
</script>

<template>
  <div class="field" :class="{ 'field--invalid': !!error }">
    <label class="field__label" :for="id">{{ label }}</label>
    <slot />
    <p v-if="hint && !error" class="field__hint">{{ hint }}</p>
    <p v-if="error" class="field__error" role="alert">{{ errorText }}</p>
  </div>
</template>
