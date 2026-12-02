<script setup lang="ts">
import { t } from '../i18n';

defineProps<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}>();
defineEmits<{ confirm: []; cancel: [] }>();
</script>

<template>
  <div v-if="open" class="dialog-backdrop" @click.self="$emit('cancel')">
    <div class="dialog" role="dialog" aria-modal="true" :aria-label="title">
      <h2 class="dialog__title">{{ title }}</h2>
      <p class="dialog__message">{{ message }}</p>
      <div class="dialog__actions">
        <button type="button" class="btn btn--ghost" @click="$emit('cancel')">{{ t('common.cancel') }}</button>
        <button
          type="button"
          class="btn"
          :class="danger ? 'btn--danger' : 'btn--primary'"
          @click="$emit('confirm')"
        >
          {{ confirmLabel ?? t('common.confirm') }}
        </button>
      </div>
    </div>
  </div>
</template>
