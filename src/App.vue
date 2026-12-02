<script setup lang="ts">
import { onMounted } from 'vue';
import BottomNav from './components/BottomNav.vue';
import ToastHost from './components/ToastHost.vue';
import { session } from './stores/session';
</script>

<template>
  <div class="app-shell">
    <main class="app-main">
      <RouterView />
    </main>
    <BottomNav v-if="session.unlocked" />
    <ToastHost />
  </div>
</template>
