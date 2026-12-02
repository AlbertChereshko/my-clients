<script setup lang="ts">
import { computed } from 'vue';
import type { Appointment } from '../lib/types';
import { timeOf } from '../lib/dates';
import { formatEUR } from '../lib/money';
import { intlLocale, t } from '../i18n';
import StatusBadge from './StatusBadge.vue';

const props = defineProps<{ appointment: Appointment; clientName: string; serviceName: string }>();

const showPayment = computed(
  () => props.appointment.status !== 'cancelled' && props.appointment.paymentStatus !== 'paid',
);
</script>

<template>
  <RouterLink
    class="appt-card"
    :class="`appt-card--${appointment.status}`"
    :to="{ name: 'appointment-edit', params: { id: appointment.id } }"
  >
    <div class="appt-card__time">
      <strong>{{ timeOf(appointment.start) }}</strong>
      <span>{{ appointment.durationMin }} {{ t('common.minutes') }}</span>
    </div>

    <div class="appt-card__body">
      <div class="appt-card__client">{{ clientName }}</div>
      <div class="appt-card__service">{{ serviceName }}</div>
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
</template>
