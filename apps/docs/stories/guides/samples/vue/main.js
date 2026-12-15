import { createApp } from 'vue';
import { masonry } from '@tile-kit/themes';
import { applyTheme } from '@tile-kit/themes/dom';
import '@tile-kit/core/css';
import App from './App.vue';

applyTheme(document.body, { theme: masonry, mode: 'light', page: true });
createApp(App).mount('#app');
