<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { data, loadAll, saveService } from '../stores/data';
import { showToast } from '../stores/toast';
import { eurosToCents } from '../lib/money';
import { newId } from '../lib/ids';
import { t } from '../i18n';
import EmptyState from '../components/EmptyState.vue';
import FormField from '../components/FormField.vue';
import Icon from '../components/Icon.vue';

const props = defineProps<{ id?: string }>();
const router = useRouter();

const isEdit = computed(() => !!props.id);
const existing = computed(() => (props.id ? data.services.find((s) => s.id === props.id) ?? null : null));
const notFound = computed(() => isEdit.value && data.loaded && !existing.value);

const form = reactive({ name: '', priceEuros: '', durationMin: '60', active: true });
let filled = false;
watch(
  existing,
  (s) => {
    if (!s || filled) return;
    filled = true;
    Object.assign(form, {
      name: s.name,
      priceEuros: (s.priceCents / 100).toFixed(2),
      durationMin: String(s.durationMin),
      active: s.active,
    });
  },
  { immediate: true },
);

const submitted = ref(false);
const saving = ref(false);

const errors = computed(() => {
  const e: Record<string, string> = {};
  if (!form.name.trim()) e.name = 'validation.required';
  if (eurosToCents(form.priceEuros) === null) e.priceEuros = 'validation.invalidAmount';
  const d = Number(form.durationMin);
  if (!Number.isInteger(d) || d < 5 || d > 480 || d % 5 !== 0) e.durationMin = 'validation.durationStep';
  return e;
});
const shown = computed(() => (submitted.value ? errors.value : {}));

function goBack() {
  if (window.history.state?.back) router.back();
  else void router.replace({ name: 'services' });
}

async function save() {
  submitted.value = true;
  const priceCents = eurosToCents(form.priceEuros);
  if (Object.keys(errors.value).length > 0 || priceCents === null || saving.value) return;
  saving.value = true;
  try {
    await saveService({
      id: props.id ?? newId('sv'),
      name: form.name.trim(),
      priceCents,
      durationMin: Number(form.durationMin),
      active: form.active,
    });
    showToast(t('services.saved'));
    void router.replace({ name: 'services' });
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <button type="button" class="icon-btn" :aria-label="t('common.back')" @click="goBack">
      <Icon name="back" />
    </button>
    <h1>{{ isEdit ? t('services.editTitle') : t('services.newTitle') }}</h1>
    <span style="width: 48px" aria-hidden="true" />
  </header>

  <EmptyState v-if="notFound" :title="t('errors.loadFailed')" />

  <form v-else novalidate @submit.prevent="save">
    <FormField id="service-name" :label="t('services.name')" :error="shown.name">
      <input id="service-name" v-model="form.name" class="input" autocomplete="off" />
    </FormField>

    <div class="field-row">
      <FormField id="service-price" :label="`${t('services.price')} (€)`" :error="shown.priceEuros">
        <input id="service-price" v-model="form.priceEuros" class="input" inputmode="decimal" placeholder="0.00" />
      </FormField>
      <FormField id="service-duration" :label="`${t('services.duration')} (${t('common.minutes')})`" :error="shown.durationMin" hint="5–480">
        <input id="service-duration" v-model="form.durationMin" class="input" type="number" inputmode="numeric" step="5" min="5" max="480" />
      </FormField>
    </div>

    <label class="card" style="display: flex; align-items: center; gap: 12px; margin-bottom: 14px">
      <input v-model="form.active" type="checkbox" style="width: 22px; height: 22px" />
      <span>{{ t('services.active') }}</span>
    </label>

    <div class="sticky-actions">
      <button type="submit" class="btn btn--primary btn--block" :disabled="saving">{{ t('common.save') }}</button>
    </div>
  </form>
</template>
