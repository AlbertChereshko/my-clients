<script setup lang="ts">
import { computed } from 'vue';
import type { Appointment } from '../lib/types';
import { timeOf } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import StatusBadge from './StatusBadge.vue';
import Icon from './Icon.vue';

const props = withDefaults(
  defineProps<{
    appointment: Appointment;
    clientName: string;
    serviceName: string;
    detail?: string;
    showActions?: boolean;
  }>(),
  { detail: '', showActions: true },
);
defineEmits<{ action: [type: 'complete' | 'paid' | 'no_show'] }>();

const a = computed(() => props.appointment);
const showPayment = computed(() => a.value.status !== 'cancelled' && a.value.status !== 'no_show');
const canPay = computed(() => showPayment.value && a.value.paymentStatus !== 'paid');
const hasActions = computed(
  () => props.showActions && (a.value.status === 'planned' || (a.value.status === 'completed' && canPay.value)),
);
</script>

<template>
  <article class="appt" :class="`appt--${appointment.status}`">
    <RouterLink class="appt-card" :to="{ name: 'appointment-edit', params: { id: appointment.id } }">
      <div class="appt-card__time">
        <strong>{{ timeOf(appointment.start) }}</strong>
        <span>{{ appointment.durationMin }} {{ t('common.minutes') }}</span>
      </div>

      <div class="appt-card__body">
        <div class="appt-card__client">{{ clientName }}</div>
        <div class="appt-card__service">{{ serviceName }}</div>
        <div v-if="detail" class="appt-card__detail">{{ detail }}</div>
        <div class="appt-card__badges">
          <StatusBadge kind="status" :value="appointment.status" />
          <StatusBadge v-if="showPayment" kind="payment" :value="appointment.paymentStatus" />
        </div>
      </div>

      <div class="appt-card__price">
        <strong>{{ formatEUR(appointment.finalCents, intlLocale()) }}</strong>
        <s v-if="appointment.discountCents > 0">{{ formatEUR(appointment.priceCents, intlLocale()) }}</s>
      </div>
    </RouterLink>

    <div v-if="hasActions" class="appt-actions">
      <button
        v-if="appointment.status === 'planned'"
        type="button"
        class="btn btn--ghost btn--small"
        @click="$emit('action', 'complete')"
      >
        <Icon name="check" :size="18" />
        {{ t('quick.complete') }}
      </button>
      <button v-if="canPay" type="button" class="btn btn--ghost btn--small" @click="$emit('action', 'paid')">
        <Icon name="wallet" :size="18" />
        {{ t('quick.paid') }}
      </button>
      <button
        v-if="appointment.status === 'planned'"
        type="button"
        class="btn btn--ghost btn--small"
        @click="$emit('action', 'no_show')"
      >
        <Icon name="x" :size="18" />
        {{ t('quick.noShow') }}
      </button>
    </div>
  </article>
</template>
