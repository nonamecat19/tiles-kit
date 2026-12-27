import { mount } from 'svelte';
import '@tiles-kit/svelte/css';
import App from './App.svelte';

mount(App, { target: document.querySelector('#app')! });
