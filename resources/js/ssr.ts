import { createInertiaApp } from '@inertiajs/vue3';
import createServer from '@inertiajs/vue3/server';
import { renderToString } from '@vue/server-renderer';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createSSRApp, type DefineComponent, h } from 'vue';
import { type Config, route as ziggyRoute } from 'ziggy-js';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createServer((page) =>
    createInertiaApp({
        page,
        render: renderToString,
        title: (title) => `${title} - ${appName}`,
        resolve: (name) => resolvePageComponent(`./pages/${name}.vue`, import.meta.glob<DefineComponent>('./pages/**/*.vue')),
        setup({ App, props, plugin }) {
            const app = createSSRApp({ render: () => h(App, props) });

            const ziggy = page.props.ziggy as Config & { location: string };
            const config = { ...ziggy, location: new URL(ziggy.location) } as unknown as Config;
            const route = ((name: string, params?: any, absolute?: boolean) => ziggyRoute(name, params, absolute, config)) as typeof ziggyRoute;

            app.config.globalProperties.route = route;
            globalThis.route = route;

            app.use(plugin);

            return app;
        },
    }),
);
