import { createRouter, createWebHistory } from 'vue-router';
import { session } from './stores/session';

import TodayView from './views/TodayView.vue';
import LockView from './views/LockView.vue';
import AppointmentFormView from './views/AppointmentFormView.vue';
import ClientsView from './views/ClientsView.vue';
import ClientProfileView from './views/ClientProfileView.vue';
import ClientFormView from './views/ClientFormView.vue';
import PlaceholderView from './views/PlaceholderView.vue';
import CalendarView from './views/CalendarView.vue';
import ServicesView from './views/ServicesView.vue';
import ServiceFormView from './views/ServiceFormView.vue';

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/lock', name: 'lock', component: LockView, meta: { public: true } },
    { path: '/', name: 'today', component: TodayView },
    { path: '/calendar', name: 'calendar', component: CalendarView },
    { path: '/appointments/new', name: 'appointment-new', component: AppointmentFormView },
    { path: '/appointments/:id', name: 'appointment-edit', component: AppointmentFormView, props: true },
    { path: '/clients', name: 'clients', component: ClientsView },
    { path: '/clients/new', name: 'client-new', component: ClientFormView },
    { path: '/clients/:id', name: 'client-profile', component: ClientProfileView, props: true },
    { path: '/clients/:id/edit', name: 'client-edit', component: ClientFormView, props: true },
    { path: '/services', name: 'services', component: ServicesView },
    { path: '/services/new', name: 'service-new', component: ServiceFormView },
    { path: '/services/:id/edit', name: 'service-edit', component: ServiceFormView, props: true },
    { path: '/finance', name: 'finance', component: PlaceholderView, props: { kind: 'finance' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  if (!session.unlocked && !to.meta.public) {
    return { name: 'lock', query: { redirect: to.fullPath } };
  }
  if (session.unlocked && to.name === 'lock') {
    return '/';
  }
  return true;
});
