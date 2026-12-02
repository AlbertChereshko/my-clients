<script setup lang="ts">
import { t } from '../i18n';
import Icon from './Icon.vue';
</script>

<template>
  <nav class="bottom-nav" :aria-label="t('app.name')">
    <RouterLink to="/" class="bottom-nav__item" exact-active-class="is-active">
      <Icon name="home" />
      <span>{{ t('nav.today') }}</span>
    </RouterLink>
    <RouterLink to="/calendar" class="bottom-nav__item" active-class="is-active">
      <Icon name="calendar" />
      <span>{{ t('nav.calendar') }}</span>
    </RouterLink>
    <RouterLink to="/appointments/new" class="bottom-nav__item bottom-nav__item--fab" :aria-label="t('nav.new')">
      <span class="bottom-nav__fab"><Icon name="plus" :size="26" /></span>
      <span>{{ t('nav.new') }}</span>
    </RouterLink>
    <RouterLink to="/clients" class="bottom-nav__item" active-class="is-active">
      <Icon name="users" />
      <span>{{ t('nav.clients') }}</span>
    </RouterLink>
    <RouterLink to="/finance" class="bottom-nav__item" active-class="is-active">
      <Icon name="chart" />
      <span>{{ t('nav.finance') }}</span>
    </RouterLink>
  </nav>
</template>
