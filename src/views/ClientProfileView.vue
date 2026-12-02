<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { data, deleteClient, loadAll, saveAppointment } from '../stores/data';
import { showToast } from '../stores/toast';
import { computeClientStats } from '../lib/clientStats';
import { applyQuickAction, type QuickAction } from '../lib/quickActions';
import { suggestNextVisitKey } from '../lib/reminder';
import type { Appointment } from '../lib/types';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import AppointmentCard from '../components/AppointmentCard.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import Icon from '../components/Icon.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const now = new Date();

const client = computed(() => data.clients.find((c) => c.id === props.id && !c.deletedAt) ?? null);
const notFound = computed(() => data.loaded && !client.value);
const stats = computed(() => (client.value ? computeClientStats(client.value, data.appointments, now) : null));
const history = computed(() =>
  data.appointments
    .filter((a) => a.clientId === props.id && !a.deletedAt)
    .sort((a, b) => b.start.localeCompare(a.start)),
);

// "Book again": suggested date and the service of the last completed visit.
const repeatQuery = computed(() => {
  const s = stats.value;
  if (!s || !s.lastVisit || !s.lastServiceId) return null;
  return {
    clientId: props.id,
    serviceId: s.lastServiceId,
    date: suggestNextVisitKey(s.lastVisit, now),
  };
});

const fmtDate = (d: Date) => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
const lastVisitText = computed(() => (stats.value?.lastVisit ? fmtDate(stats.value.lastVisit) : t('client.never')));
const initials = computed(() => (client.value?.name ?? '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase());
const phoneHref = computed(() => (client.value ? `tel:${client.value.phone.replace(/[^+\d]/g, '')}` : ''));
const whatsappHref = computed(() =>
  client.value?.whatsapp ? `https://wa.me/${client.value.whatsapp.replace(/\D/g, '')}` : '',
);
const instagramHref = computed(() =>
  client.value?.instagram ? `https://instagram.com/${client.value.instagram.replace(/^@/, '')}` : '',
);
const consentText = computed(() =>
  client.value?.consentGiven && client.value.consentDate
    ? `${t('client.consentDate')}: ${client.value.consentDate}`
    : t('client.consentMissing'),
);

const confirmOpen = ref(false);
const clientNameOf = (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—';
const serviceNameOf = (id: string) => data.services.find((s) => s.id === id)?.name ?? '—';

const QUICK_DONE: Record<QuickAction, string> = {
  complete: 'quick.done.complete',
  paid: 'quick.done.paid',
  no_show: 'quick.done.no_show',
};

async function onQuick(a: Appointment, action: QuickAction) {
  try {
    await saveAppointment(applyQuickAction(a, action));
    showToast(t(QUICK_DONE[action]));
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  }
}

function goBack() {
  if (window.history.state?.back) router.back();
  else void router.replace({ name: 'clients' });
}

async function remove() {
  confirmOpen.value = false;
  try {
    await deleteClient(props.id);
    showToast(t('client.deleted'));
    void router.replace({ name: 'clients' });
  } catch {
    showToast(t('errors.deleteFailed'), 'error');
  }
}

onMounted(() => loadAll());
</script>

<template>
  <header class="page-header">
    <button type="button" class="icon-btn" :aria-label="t('common.back')" @click="goBack">
      <Icon name="back" />
    </button>
    <div class="page-header__actions">
      <RouterLink
        v-if="client"
        class="icon-btn"
        :aria-label="t('common.edit')"
        :to="{ name: 'client-edit', params: { id: client.id } }"
      >
        <Icon name="edit" />
      </RouterLink>
    </div>
  </header>

  <EmptyState v-if="notFound" :title="t('client.notFound')" />

  <template v-else-if="client && stats">
    <section class="profile-hero">
      <span class="client-card__avatar" aria-hidden="true">{{ initials }}</span>
      <h2>{{ client.name }}</h2>
      <p class="muted">{{ consentText }}</p>
    </section>

    <section class="stat-row">
      <div class="summary-card">
        <span class="summary-card__label">{{ t('client.visits') }}</span>
        <strong class="summary-card__value">{{ stats.visits }}</strong>
      </div>
      <div class="summary-card summary-card--accent">
        <span class="summary-card__label">{{ t('client.totalSpent') }}</span>
        <strong class="summary-card__value">{{ formatEUR(stats.totalSpentCents, intlLocale()) }}</strong>
      </div>
      <div class="summary-card">
        <span class="summary-card__label">{{ t('client.lastVisit') }}</span>
        <strong class="summary-card__value">{{ lastVisitText }}</strong>
      </div>
    </section>

    <p v-if="stats.noShows > 0" class="summary-line">
      <span>{{ t('client.noShows') }}: {{ stats.noShows }}</span>
    </p>

    <div class="stack">
      <RouterLink
        v-if="repeatQuery"
        class="btn btn--primary btn--block"
        :to="{ name: 'appointment-new', query: repeatQuery }"
      >
        <Icon name="calendar" :size="20" />
        {{ t('client.repeat') }}
      </RouterLink>
      <RouterLink class="btn btn--ghost btn--block" :to="{ name: 'appointment-new', query: { clientId: client.id } }">
        <Icon name="plus" :size="20" />
        {{ t('client.newAppointment') }}
      </RouterLink>
    </div>

    <section class="card" style="margin-top: 16px">
      <ul class="detail-list">
        <li>
          <Icon name="phone" />
          <div><span>{{ t('client.phone') }}</span><a :href="phoneHref">{{ client.phone }}</a></div>
        </li>
        <li v-if="client.email">
          <Icon name="mail" />
          <div><span>{{ t('client.email') }}</span><a :href="`mailto:${client.email}`">{{ client.email }}</a></div>
        </li>
        <li v-if="client.instagram">
          <Icon name="instagram" />
          <div><span>{{ t('client.instagram') }}</span><a :href="instagramHref" target="_blank" rel="noopener">{{ client.instagram }}</a></div>
        </li>
        <li v-if="client.whatsapp">
          <Icon name="whatsapp" />
          <div><span>{{ t('client.whatsapp') }}</span><a :href="whatsappHref" target="_blank" rel="noopener">{{ client.whatsapp }}</a></div>
        </li>
        <li v-if="client.birthday">
          <Icon name="gift" />
          <div><span>{{ t('client.birthday') }}</span>{{ client.birthday }}</div>
        </li>
        <li v-if="client.notes">
          <Icon name="note" />
          <div><span>{{ t('client.notes') }}</span>{{ client.notes }}</div>
        </li>
      </ul>
    </section>

    <h2 class="section-title">{{ t('client.history') }}</h2>
    <EmptyState v-if="history.length === 0" :title="t('client.noHistory')" />
    <AppointmentCard
      v-for="a in history"
      :key="a.id"
      :appointment="a"
      :client-name="clientNameOf(a.clientId)"
      :service-name="serviceNameOf(a.serviceId)"
      :detail="a.procedureNotes"
      @action="(type) => onQuick(a, type)"
    />

    <button type="button" class="btn btn--ghost btn--block" style="margin-top: 16px" @click="confirmOpen = true">
      <Icon name="trash" :size="18" />
      {{ t('client.deleteButton') }}
    </button>

    <ConfirmDialog
      :open="confirmOpen"
      :title="t('client.deleteTitle')"
      :message="t('client.deleteMessage')"
      :confirm-label="t('common.delete')"
      danger
      @confirm="remove"
      @cancel="confirmOpen = false"
    />
  </template>
</template>
