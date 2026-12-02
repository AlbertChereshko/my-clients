<script setup lang="ts">
import { toasts } from '../stores/toast';
</script>

<template>
  <div class="toast-host" aria-live="polite">
    <div v-for="toast in toasts" :key="toast.id" class="toast" :class="`toast--${toast.tone}`">
      {{ toast.message }}
    </div>
  </div>
</template>
