<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { t, tList } from '../i18n';
import Icon from './Icon.vue';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const items = (key: string): string[] => tList(key);

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close');
}

watch(
  () => props.open,
  (isOpen) => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
  },
);
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="sheet-backdrop" @click.self="emit('close')">
      <section class="sheet" role="dialog" aria-modal="true" :aria-label="t('help.title')">
        <header class="sheet__header">
          <h2>{{ t('help.title') }}</h2>
          <button type="button" class="icon-btn" :aria-label="t('help.close')" @click="emit('close')">
            <Icon name="x" />
          </button>
        </header>

        <div class="sheet__body">
          <p class="sheet__intro">{{ t('help.intro') }}</p>

          <h3 class="sheet__h">{{ t('help.forWhomTitle') }}</h3>
          <p>{{ t('help.forWhomBody') }}</p>

          <h3 class="sheet__h">{{ t('help.masterTitle') }}</h3>
          <ul class="checklist"><li v-for="(i, n) in items('help.master')" :key="n">{{ i }}</li></ul>

          <h3 class="sheet__h">{{ t('help.clientTitle') }}</h3>
          <ul class="checklist"><li v-for="(i, n) in items('help.client')" :key="n">{{ i }}</li></ul>

          <h3 class="sheet__h">{{ t('help.doneTitle') }}</h3>
          <ul class="checklist"><li v-for="(i, n) in items('help.done')" :key="n">{{ i }}</li></ul>

          <h3 class="sheet__h">{{ t('help.nextTitle') }}</h3>
          <ul class="checklist"><li v-for="(i, n) in items('help.next')" :key="n">{{ i }}</li></ul>

          <h3 class="sheet__h">{{ t('help.laterTitle') }}</h3>
          <ul class="checklist"><li v-for="(i, n) in items('help.later')" :key="n">{{ i }}</li></ul>

          <h3 class="sheet__h">{{ t('help.howTitle') }}</h3>
          <ol><li v-for="(i, n) in items('help.how')" :key="n">{{ i }}</li></ol>

          <p class="muted sheet__status">{{ t('help.status') }}</p>
        </div>
      </section>
    </div>
  </Teleport>
</template>
