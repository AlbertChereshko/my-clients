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

          <p class="muted sheet__status">
            {{ t('help.status') }}
            <svg class="cherry-cake" viewBox="0 0 44 30" width="44" height="30" aria-hidden="true">
              <path d="M5 16h34v3a10 10 0 0 1-10 10H15A10 10 0 0 1 5 19z" fill="#e8b76a"/>
              <path d="M5 16c3-5 6 0 9-4 3-4 6 1 9-3 3-4 6 1 9-3 3 2 5 1 8-1v6H5z" fill="#fff4e0"/>
              <path d="M15 9Q16 3 22 2M29 9Q30 3 36 2" fill="none" stroke="#5b7f3a" stroke-width="1.6" stroke-linecap="round"/>
              <circle cx="15" cy="12" r="5.5" fill="#c8102e"/>
              <circle cx="29" cy="12" r="5.5" fill="#c8102e"/>
              <circle cx="13.2" cy="10.4" r="1.4" fill="#fff" opacity=".6"/>
              <circle cx="27.2" cy="10.4" r="1.4" fill="#fff" opacity=".6"/>
            </svg>
          </p>
        </div>
      </section>
    </div>
  </Teleport>
</template>
