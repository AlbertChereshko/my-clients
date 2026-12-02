<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { session } from '../stores/session';
import { showToast } from '../stores/toast';
import {
  createPinRecord,
  isValidPinFormat,
  loadPinRecord,
  PIN_LENGTH,
  removePinRecord,
  savePinRecord,
  verifyPin,
  type PinRecord,
} from '../lib/pin';
import { biometricAvailable, hasBiometric, unlockWithBiometric } from '../lib/biometric';
import { t } from '../i18n';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import Icon from '../components/Icon.vue';

const router = useRouter();
const route = useRoute();

const record = ref<PinRecord | null>(loadPinRecord());
const setupMode = computed(() => record.value === null);
const step = ref<'choose' | 'confirm'>('choose');
const input = ref('');
const firstPin = ref('');
const message = ref('');
const busy = ref(false);
const fingerprintReady = ref(false);
const confirmReset = ref(false);

const title = computed(() => {
  if (!setupMode.value) return t('lock.enterTitle');
  return step.value === 'confirm' ? t('lock.confirmTitle') : t('lock.setupTitle');
});
const subtitle = computed(() => {
  if (!setupMode.value) return t('lock.enterText');
  return step.value === 'choose' ? t('lock.setupText') : '';
});
const buttonLabel = computed(() => (setupMode.value ? t('common.continue') : t('lock.unlock')));
const dots = Array.from({ length: PIN_LENGTH }, (_, i) => i);
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function press(digit: string) {
  if (busy.value || input.value.length >= PIN_LENGTH) return;
  message.value = '';
  input.value += digit;
  if (input.value.length === PIN_LENGTH) void submit();
}

function backspace() {
  message.value = '';
  input.value = input.value.slice(0, -1);
}

async function submit() {
  if (busy.value || input.value.length !== PIN_LENGTH) return;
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

async function useFingerprint() {
  if (busy.value) return;
  busy.value = true;
  const ok = await unlockWithBiometric();
  busy.value = false;
  if (ok) unlock();
}

function resetPin() {
  confirmReset.value = false;
  removePinRecord();
  record.value = null;
  step.value = 'choose';
  input.value = '';
  message.value = '';
  showToast(t('settings.pinChanged'));
}

function unlock() {
  session.unlocked = true;
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
  void router.replace(target);
}

onMounted(async () => {
  fingerprintReady.value = !setupMode.value && hasBiometric() && (await biometricAvailable());
  if (fingerprintReady.value) void useFingerprint();
});
</script>

<template>
  <div class="lock">
    <Icon name="lock" :size="40" />
    <h1>{{ title }}</h1>
    <p class="muted lock__text">{{ subtitle }}</p>

    <div class="pin-dots" aria-hidden="true">
      <span v-for="n in dots" :key="n" :class="{ 'is-filled': n < input.length }" />
    </div>
    <p v-if="message" class="field__error" role="alert">{{ message }}</p>

    <div class="keypad">
      <button v-for="d in keys" :key="d" type="button" @click="press(d)">{{ d }}</button>
      <button
        v-if="fingerprintReady"
        type="button"
        class="is-ghost"
        :aria-label="t('lock.fingerprintButton')"
        @click="useFingerprint"
      >
        <Icon name="fingerprint" :size="30" />
      </button>
      <span v-else aria-hidden="true" />
      <button type="button" @click="press('0')">0</button>
      <button type="button" class="is-ghost" :aria-label="t('common.delete')" @click="backspace">
        <Icon name="backspace" />
      </button>
    </div>

    <button type="button" class="btn btn--primary" :disabled="busy || input.length !== PIN_LENGTH" @click="submit">
      {{ buttonLabel }}
    </button>

    <button v-if="!setupMode" type="button" class="link-btn" @click="confirmReset = true">
      {{ t('lock.forgotPin') }}
    </button>

    <ConfirmDialog
      :open="confirmReset"
      :title="t('lock.resetTitle')"
      :message="t('lock.resetMessage')"
      :confirm-label="t('common.confirm')"
      @confirm="resetPin"
      @cancel="confirmReset = false"
    />
  </div>
</template>
