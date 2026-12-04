<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { session } from '../stores/session';
import { showToast } from '../stores/toast';
import { applyTheme, currentTheme, type ThemeName } from '../lib/theme';
import { LANGS, locale, setLang, t, type Lang } from '../i18n';
import { resetData, switchDataMode } from '../stores/data';
import { loadDataMode, type DataMode } from '../lib/dataMode';
import { biometricAvailable, disableBiometric, enableBiometric, hasBiometric } from '../lib/biometric';
import { removePinRecord } from '../lib/pin';
import { clearProfile, GOOGLE_CLIENT_ID, loadProfile, renderGoogleButton, saveProfile, type Profile } from '../lib/auth';
import Icon from './Icon.vue';
import ConfirmDialog from './ConfirmDialog.vue';

const router = useRouter();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const googleEl = ref<HTMLElement | null>(null);
const profile = ref<Profile | null>(loadProfile());
const theme = ref<ThemeName>(currentTheme());
const fingerprintSupported = ref(false);
const fingerprintOn = ref(hasBiometric());
const busy = ref(false);
const dataMode = ref<DataMode>(loadDataMode());
const pendingMode = ref<DataMode | null>(null);

const THEMES: { code: ThemeName; label: () => string }[] = [
  { code: 'rose', label: () => t('settings.themeLight') },
  { code: 'noir', label: () => t('settings.themeDark') },
];

const DATA_MODES: { code: DataMode; label: () => string }[] = [
  { code: 'demo', label: () => t('settings.dataMode.demo') },
  { code: 'empty', label: () => t('settings.dataMode.empty') },
];

const initials = computed(() =>
  (profile.value?.name ?? '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase(),
);

function setTheme(name: ThemeName) {
  theme.value = name;
  applyTheme(name);
}

function chooseLang(code: Lang) {
  setLang(code);
  // Demo texts are rebuilt in the new language. The empty base is left alone.
  if (dataMode.value === 'demo') void resetData('demo');
}

function askDataMode(mode: DataMode) {
  if (mode !== dataMode.value) pendingMode.value = mode;
}

async function confirmDataMode() {
  const mode = pendingMode.value;
  pendingMode.value = null;
  if (!mode) return;
  await switchDataMode(mode);
  dataMode.value = mode;
  open.value = false;
  showToast(t('settings.dataMode.done'));
}

async function renderSignIn() {
  await nextTick();
  if (!googleEl.value || !GOOGLE_CLIENT_ID) return;
  void renderGoogleButton(googleEl.value, (p) => {
    saveProfile(p);
    profile.value = p;
    showToast(t('settings.account'));
  });
}

watch(open, (isOpen) => {
  if (isOpen && !profile.value) void renderSignIn();
});

function signOut() {
  clearProfile();
  profile.value = null;
  if (open.value) void renderSignIn();
}

function changePin() {
  open.value = false;
  removePinRecord();
  session.unlocked = false;
  void router.replace({ name: 'lock' });
}

async function toggleFingerprint() {
  if (busy.value) return;
  busy.value = true;
  try {
    if (fingerprintOn.value) {
      disableBiometric();
      fingerprintOn.value = false;
    } else {
      await enableBiometric();
      fingerprintOn.value = true;
    }
  } catch {
    showToast(t('settings.fingerprintFailed'), 'error');
  } finally {
    busy.value = false;
  }
}

function onDocClick(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false;
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false;
}

onMounted(async () => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
  fingerprintSupported.value = await biometricAvailable();
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
});
</script>

<template>
  <div ref="root" class="settings">
    <button
      type="button"
      class="icon-btn"
      :aria-label="t('a11y.moreMenu')"
      :aria-expanded="open"
      aria-haspopup="true"
      @click="open = !open"
    >
      <Icon name="gear" />
    </button>

    <div v-if="open" class="settings__panel" role="menu" :aria-label="t('settings.title')">
      <section class="settings__section">
        <h3 class="settings__title">{{ t('settings.appearance') }}</h3>
        <div class="segmented" role="group" :aria-label="t('settings.appearance')">
          <button
            v-for="th in THEMES"
            :key="th.code"
            type="button"
            :class="{ 'is-active': theme === th.code }"
            :aria-pressed="theme === th.code"
            @click="setTheme(th.code)"
          >
            {{ th.label() }}
          </button>
        </div>
      </section>

      <section class="settings__section">
        <h3 class="settings__title">{{ t('settings.language') }}</h3>
        <div class="lang-grid" role="group" :aria-label="t('settings.language')">
          <button
            v-for="l in LANGS"
            :key="l.code"
            type="button"
            class="lang-btn"
            :class="{ 'is-active': locale === l.code }"
            :aria-pressed="locale === l.code"
            :lang="l.code"
            @click="chooseLang(l.code)"
          >
            {{ l.label }}
          </button>
        </div>
      </section>

      <section class="settings__section">
        <h3 class="settings__title">{{ t('settings.dataMode.title') }}</h3>
        <div class="segmented" role="group" :aria-label="t('settings.dataMode.title')">
          <button
            v-for="m in DATA_MODES"
            :key="m.code"
            type="button"
            :class="{ 'is-active': dataMode === m.code }"
            :aria-pressed="dataMode === m.code"
            @click="askDataMode(m.code)"
          >
            {{ m.label() }}
          </button>
        </div>
      </section>

      <section class="settings__section">
        <h3 class="settings__title">{{ t('settings.account') }}</h3>
        <div v-if="profile" class="profile">
          <img v-if="profile.picture" class="profile__photo" :src="profile.picture" alt="" referrerpolicy="no-referrer" />
          <span v-else class="profile__photo profile__photo--initials" aria-hidden="true">{{ initials }}</span>
          <div class="profile__info">
            <strong class="profile__name">{{ profile.name }}</strong>
            <span class="profile__email">{{ profile.email }}</span>
          </div>
        </div>
        <div v-if="profile" class="stack">
          <button type="button" class="btn btn--ghost btn--block" @click="signOut">{{ t('settings.signOut') }}</button>
        </div>
        <div v-else-if="GOOGLE_CLIENT_ID">
          <div ref="googleEl" class="google-slot" />
        </div>
        <p v-else class="muted settings__note">{{ t('settings.notConfigured') }}</p>
        <p class="muted settings__note">{{ t('settings.syncSoon') }}</p>
      </section>

      <section class="settings__section">
        <h3 class="settings__title">{{ t('settings.security') }}</h3>
        <button type="button" class="btn btn--ghost btn--block" @click="changePin">{{ t('settings.changePin') }}</button>
        <div class="toggle-row">
          <span>{{ t('settings.fingerprint') }}</span>
          <button
            v-if="fingerprintSupported"
            type="button"
            class="switch"
            :class="{ 'is-on': fingerprintOn }"
            role="switch"
            :aria-checked="fingerprintOn"
            :disabled="busy"
            @click="toggleFingerprint"
          >
            {{ fingerprintOn ? t('settings.fingerprintOn') : t('settings.fingerprintOff') }}
          </button>
        </div>
        <p v-if="!fingerprintSupported" class="muted settings__note">{{ t('settings.fingerprintUnavailable') }}</p>
      </section>
    </div>

    <ConfirmDialog
      :open="pendingMode !== null"
      :title="t('settings.dataMode.confirmTitle')"
      :message="t('settings.dataMode.confirmMessage')"
      :confirm-label="t('settings.dataMode.confirm')"
      danger
      @confirm="confirmDataMode"
      @cancel="pendingMode = null"
    />
  </div>
</template>
