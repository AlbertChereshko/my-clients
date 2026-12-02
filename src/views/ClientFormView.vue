<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { data, loadAll, saveClient } from '../stores/data';
import { showToast } from '../stores/toast';
import type { Client } from '../lib/types';
import { toDateKey } from '../lib/dates';
import { newId } from '../lib/ids';
import { t } from '../i18n';
import FormField from '../components/FormField.vue';
import Icon from '../components/Icon.vue';
import { onMounted } from 'vue';

const props = defineProps<{ id?: string }>();
const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!props.id);
const existing = computed(() => (props.id ? data.clients.find((c) => c.id === props.id) ?? null : null));

const form = reactive({
  name: '',
  phone: '',
  email: '',
  instagram: '',
  whatsapp: '',
  birthday: '',
  notes: '',
  consent: false,
});
let filled = false;
watch(
  existing,
  (c) => {
    if (!c || filled) return;
    filled = true;
    Object.assign(form, {
      name: c.name,
      phone: c.phone,
      email: c.email,
      instagram: c.instagram,
      whatsapp: c.whatsapp,
      birthday: c.birthday ?? '',
      notes: c.notes,
      consent: c.consentGiven,
    });
  },
  { immediate: true },
);

const submitted = ref(false);
const saving = ref(false);

const errors = computed(() => {
  const e: Partial<Record<keyof typeof form, string>> = {};
  if (!form.name.trim()) e.name = 'validation.required';
  const digits = form.phone.replace(/\D/g, '');
  if (!form.phone.trim()) e.phone = 'validation.required';
  else if (digits.length < 6) e.phone = 'validation.invalidPhone';
  if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'validation.invalidEmail';
  return e;
});
const shown = computed(() => (submitted.value ? errors.value : {}));

function goBackOrHome(savedId: string) {
  const returnTo = typeof route.query.returnTo === 'string' ? route.query.returnTo : '';
  if (returnTo.startsWith('/')) {
    const url = new URL(returnTo, window.location.origin);
    url.searchParams.set('clientId', savedId);
    void router.replace(url.pathname + url.search);
  } else {
    void router.replace({ name: 'client-profile', params: { id: savedId } });
  }
}

async function save() {
  submitted.value = true;
  if (Object.keys(errors.value).length > 0 || saving.value) return;
  saving.value = true;

  const previous = existing.value;
  const keepDate = previous?.consentGiven && form.consent ? previous.consentDate : null;
  const client: Client = {
    id: props.id ?? newId('cl'),
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    instagram: form.instagram.trim(),
    whatsapp: form.whatsapp.trim(),
    birthday: form.birthday || null,
    notes: form.notes.trim(),
    consentGiven: form.consent,
    consentDate: form.consent ? keepDate ?? toDateKey(new Date()) : null,
    deletedAt: null,
  };

  try {
    const saved = await saveClient(client);
    showToast(t('client.saved'));
    goBackOrHome(saved.id);
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  } finally {
    saving.value = false;
  }
}

function goBack() {
  if (window.history.state?.back) router.back();
  else void router.replace({ name: 'clients' });
}

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <button type="button" class="icon-btn" :aria-label="t('common.back')" @click="goBack">
      <Icon name="back" />
    </button>
    <h1>{{ isEdit ? t('client.editTitle') : t('client.newTitle') }}</h1>
    <span style="width: 48px" aria-hidden="true" />
  </header>

  <form novalidate @submit.prevent="save">
    <FormField id="client-name" :label="t('client.name')" :error="shown.name">
      <input id="client-name" v-model="form.name" class="input" autocomplete="name" />
    </FormField>

    <FormField id="client-phone" :label="t('client.phone')" :error="shown.phone">
      <input id="client-phone" v-model="form.phone" class="input" type="tel" inputmode="tel" placeholder="+385 91 000 0000" />
    </FormField>

    <FormField id="client-email" :label="`${t('client.email')} (${t('common.optional')})`" :error="shown.email">
      <input id="client-email" v-model="form.email" class="input" type="email" inputmode="email" />
    </FormField>

    <div class="field-row">
      <FormField id="client-instagram" :label="t('client.instagram')">
        <input id="client-instagram" v-model="form.instagram" class="input" placeholder="@name" />
      </FormField>
      <FormField id="client-whatsapp" :label="t('client.whatsapp')">
        <input id="client-whatsapp" v-model="form.whatsapp" class="input" type="tel" inputmode="tel" />
      </FormField>
    </div>

    <FormField id="client-birthday" :label="`${t('client.birthday')} (${t('common.optional')})`">
      <input id="client-birthday" v-model="form.birthday" class="input" type="date" />
    </FormField>

    <FormField id="client-notes" :label="`${t('client.notes')} (${t('common.optional')})`">
      <textarea id="client-notes" v-model="form.notes" class="textarea" />
    </FormField>

    <label class="check" style="margin-bottom: 14px">
      <input v-model="form.consent" type="checkbox" />
      <span>{{ t('client.consent') }}</span>
    </label>

    <div class="sticky-actions">
      <button type="submit" class="btn btn--primary btn--block" :disabled="saving">{{ t('common.save') }}</button>
    </div>
  </form>
</template>
