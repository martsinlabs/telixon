import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';
import type {} from '@telixon/web-components/vue';
import { createApp } from 'vue';
import App from './App.vue';

// The page offers every region, installed once before the elements come to life.
installAllRegions();
defineTelixonElements();

createApp(App).mount('#app');
