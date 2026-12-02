<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../i18n';

// kind "status" = appointment status, kind "payment" = payment status. Two separate dimensions.
const props = defineProps<{ kind: 'status' | 'payment'; value: string }>();
const label = computed(() => t(`${props.kind}.${props.value}`));
</script>

<template>
  <span class="badge" :class="`badge--${value}`">
    <span class="badge__dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>
