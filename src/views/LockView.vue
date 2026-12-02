<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { session } from '../stores/session';
import {
  createPinRecord,
  isValidPinFormat,
  loadPinRecord,
  savePinRecord,
  verifyPin,
  type PinRecord,
} from '../lib/pin';
import { t } from '../i18n';
import Icon from '../components/Icon.vue';

const MIN = 4;
const MAX = 6;

const router = useRouter();
const route = useRoute();

const record = ref<PinRecord | null>(loadPinRecord());
const setupMode = computed(() => record.value === null);
const step = ref<'choose' | 'confirm'>('choose');
const input = ref('');
const firstPin = ref('');
const message = ref('');
const busy = ref(false);

const title = computed(() => {
  if (!setupMode.value) return t('lock.enterTitle');
  return step.value === 'confirm' ? t('lock.confirmTitle') : t('lock.setupTitle');
});
const subtitle = computed(() => {
  if (!setupMode.value) return t('lock.enterText');
  return step.value === 'choose' ? t('lock.setupText') : '';
});
const canSubmit = computed(() => input.value.length >= MIN && !busy.value);
const buttonLabel = computed(() => (setupMode.value ? t('common.continue') : t('lock.unlock')));

function press(digit: string) {
  if (busy.value || input.value.length >= MAX) return;
  message.value = '';
  input.value += digit;
  if (input.value.length === MAX) void submit();
}

function backspace() {
  message.value = '';
  input.value = input.value.slice(0, -1);
}

async function submit() {
  if (!canSubmit.value) return;
  busy.value = true;
  try {
    if (setupMode.value) await handleSetup();
    else await handleUnlock();
  } finally {
    busy.value = false;
  }
}

async function handleSetup() {
  if (step.value === 'choose') {
    if (!isValidPinFormat(input.value)) {
      message.value = t('lock.invalid');
      input.value = '';
      return;
    }
    firstPin.value = input.value;
    input.value = '';
    step.value = 'confirm';
    return;
  }
  if (input.value !== firstPin.value) {
    message.value = t('lock.mismatch');
    input.value = '';
    firstPin.value = '';
    step.value = 'choose';
    return;
  }
  const created = await createPinRecord(input.value);
  savePinRecord(created);
  record.value = created;
  unlock();
}

async function handleUnlock() {
  if (!record.value) return;
  const ok = await verifyPin(input.value, record.value);
  if (ok) {
    unlock();
  } else {
    message.value = t('lock.wrong');
    input.value = '';
  }
}

function unlock() {
  session.unlocked = true;
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
  void router.replace(target);
}
</script>

<template>
  <div class="lock">
    <Icon name="lock" :size="40" />
    <h1>{{ title }}</h1>
    <p class="muted">{{ subtitle }}</p>

    <div class="pin-dots" aria-hidden="true">
      <span v-for="n in MAX" :key="n" :class="{ 'is-filled': n <= input.length }" />
    </div>
    <p v-if="message" class="field__error" role="alert">{{ message }}</p>

    <div class="keypad">
      <button v-for="d in ['1', '2', '3', '4', '5', '6', '7', '8', '9']" :key="d" type="button" @click="press(d)">
        {{ d }}
      </button>
      <span aria-hidden="true" />
      <button type="button" @click="press('0')">0</button>
      <button type="button" class="is-ghost" :aria-label="t('common.delete')" @click="backspace">
        <Icon name="backspace" />
      </button>
    </div>

    <button type="button" class="btn btn--primary" :disabled="!canSubmit" @click="submit">
      {{ buttonLabel }}
    </button>
  </div>
</template>
