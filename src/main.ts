import { mount } from 'svelte';
import App from './App.svelte';
import { installArt } from './lib/art/install';
import { startUpdates } from './lib/storage/updates.svelte';

installArt();
startUpdates();

const app = mount(App, { target: document.getElementById('app')! });

export default app;
