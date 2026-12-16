import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';
import type {} from '@telixon/web-components/vue';
import { createApp } from 'vue';
import PhoneField from './PhoneField.vue';

installAllRegions();
defineTelixonElements();

createApp(PhoneField).mount('#app');
