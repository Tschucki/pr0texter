import '../css/app.css';

import { createInertiaApp } from '@inertiajs/vue3';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import type { DefineComponent } from 'vue';
import { createApp, h } from 'vue';
import { route, ZiggyVue } from 'ziggy-js';
import { initializeTheme } from './composables/useAppearance';
import { watchInstallability } from './pwa/install';
import { readLaunchCommand } from './pwa/launch';
import { registerServiceWorker } from './pwa/serviceWorker';

// @routes liefert nur die Routenliste, die Funktion selbst kommt aus dem Bundle.
globalThis.route = route;

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

readLaunchCommand();
createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(`./pages/${name}.vue`, import.meta.glob<DefineComponent>('./pages/**/*.vue')),
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(App, props) })
            .use(plugin)
            .use(ZiggyVue)
            .mount(el);
    },
    progress: {
        color: '#ee4d2e',
    },
});

// This will set light / dark mode on page load...
initializeTheme();

watchInstallability();
// Mit laufendem Vite-Server gibt es nichts zwischenzuspeichern, ein alter Worker räumt sich dort selbst weg.
if (import.meta.env.PROD) window.addEventListener('load', registerServiceWorker, { once: true });
