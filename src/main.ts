import { createApp } from 'vue';
import { registerSW } from 'virtual:pwa-register';
import App from './App.vue';
import { router } from './router';
import { loadTheme } from './lib/theme';
import './styles/theme.css';
import './styles/main.css';

loadTheme();
registerSW({ immediate: true });

createApp(App).use(router).mount('#app');
