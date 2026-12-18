import type { Tutorial } from '../../types';

export const VUE: Record<string, Tutorial> = {
  'vue/vue-basics': {
    goal: 'Write Vue 3 components with the Composition API: reactive state, templates, props and events.',
    steps: [
      {
        title: 'A single-file component',
        body: `A \`.vue\` file has up to three parts: \`<script setup>\` for the logic, \`<template>\` for the HTML and \`<style>\` for the CSS. With \`scoped\`, the styles apply only to this component.

\`ref()\` makes a value reactive. In the script you read and write it through \`.value\`. In the template you use it directly: \`{{ count }}\`.`,
        code: {
          lang: 'vue',
          caption: 'Counter.vue',
          src: `<script setup lang="ts">
import { ref } from 'vue';
const count = ref(0);
function add() { count.value++; }
</script>

<template>
  <button @click="add">Clicked {{ count }} times</button>
</template>

<style scoped>
button { font-weight: bold; }
</style>`,
        },
      },
      {
        title: 'ref or reactive',
        body: `\`ref()\` wraps any value in an object with \`.value\`. \`reactive()\` makes an object itself deeply reactive, so there is no \`.value\`.

The catch with \`reactive()\`: if you destructure it, the variables lose their connection and no longer update. When in doubt, use \`ref\`.`,
        code: {
          lang: 'ts',
          src: `const state = reactive({ count: 0, name: 'Ada' });
state.count++;                       // updates the page

const { count } = state;             // a plain number now: not reactive
const { count: live } = toRefs(state);   // stays reactive`,
        },
      },
      {
        title: 'Template directives',
        body: `- \`:src="url"\` is short for \`v-bind:src\` and binds an attribute to an expression.
- \`@click="save"\` is short for \`v-on:click\`.
- \`v-model\` keeps an input and a value in sync, in both directions.
- \`v-if\` adds or removes an element, while \`v-show\` only switches its CSS \`display\`. Use \`v-show\` for things that toggle often.
- \`v-for\` repeats an element. Give each one a \`:key\`, so Vue can track, reuse and reorder them correctly.`,
        code: {
          lang: 'vue',
          src: `<input v-model="query" placeholder="Search" />
<img :src="hero.image" :alt="hero.name" />

<p v-if="results.length === 0">Nothing found</p>
<ul v-else>
  <li v-for="item in results" :key="item.id">{{ item.name }}</li>
</ul>`,
        },
      },
      {
        title: 'Computed and watch',
        body: `\`computed()\` derives a value from others and caches it until one of them changes. Use it for anything you can calculate.

\`watch()\` runs code when a value changes, for side effects such as saving or fetching. \`onMounted\` runs once, after the component is in the page.`,
        code: {
          lang: 'ts',
          src: `const query = ref('');
const items = ref<Item[]>([]);
const results = computed(() => items.value.filter((i) => i.name.includes(query.value)));

watch(query, (value) => localStorage.setItem('query', value));
onMounted(async () => { items.value = await loadItems(); });`,
        },
        tryIt: 'Build a filterable list with `v-model`, `computed` and `v-for`.',
      },
      {
        title: 'Props, events and slots',
        body: `Data goes down as props, and messages go up as events. A child never changes a prop: the data flow would become hard to follow, and Vue warns you. It emits an event, and the parent decides.

Slots let the parent put its own content into the child's layout.`,
        code: {
          lang: 'vue',
          caption: 'QuestCard.vue',
          src: `<script setup lang="ts">
defineProps<{ title: string; done?: boolean }>();
const emit = defineEmits<{ complete: [] }>();
</script>

<template>
  <article>
    <h2>{{ title }}</h2>
    <slot />
    <button :disabled="done" @click="emit('complete')">Complete</button>
  </article>
</template>

<!-- parent: <QuestCard title="Slay" @complete="finish"><p>A dragon!</p></QuestCard> -->`,
        },
      },
      {
        title: 'Composables, provide and element refs',
        body: `A composable is a function that uses Vue's reactivity and can be shared, like a custom hook in React. By convention, its name starts with \`use\`.

\`provide\` and \`inject\` pass data to deeply nested components without handing it through every level.

To reach a DOM element, create a ref with the same name as the element's \`ref\` attribute.`,
        code: {
          lang: 'ts',
          caption: 'useMouse.ts',
          src: `export function useMouse() {
  const x = ref(0), y = ref(0);
  const move = (e: MouseEvent) => { x.value = e.pageX; y.value = e.pageY; };
  onMounted(() => window.addEventListener('mousemove', move));
  onUnmounted(() => window.removeEventListener('mousemove', move));
  return { x, y };
}

// <input ref="box" />
const box = ref<HTMLInputElement | null>(null);
onMounted(() => box.value?.focus());`,
        },
      },
    ],
    mistakes: [
      'Forgetting `.value` in the script.',
      'Destructuring a `reactive()` object.',
      'Changing a prop inside the child.',
    ],
    recap: [
      '`ref` values need `.value` in the script, not in the template.',
      '`computed` derives and caches; `watch` runs side effects.',
      'Props go down, events go up, slots pass content.',
      'Composables share reactive logic.',
    ],
  },
  'vue/pinia-router': {
    goal: 'Add pages and shared state to a Vue app.',
    steps: [
      {
        title: 'A Pinia store',
        body: `Pinia is Vue's official state library and replaced Vuex. Install it with \`app.use(createPinia())\`, and define stores with \`defineStore\`.

A store has state (the data), getters (derived values, like \`computed\`) and actions (functions). Actions may be async and change the state directly. There are no separate mutations, as there were in Vuex.`,
        code: {
          lang: 'ts',
          caption: 'stores/cart.ts',
          src: `import { defineStore } from 'pinia';

export const useCart = defineStore('cart', {
  state: () => ({ items: [] as Item[] }),
  getters: {
    total: (state) => state.items.reduce((sum, i) => sum + i.price, 0),
  },
  actions: {
    add(item: Item) { this.items.push(item); },
    async load() { this.items = await fetch('/api/cart').then((r) => r.json()); },
  },
});`,
        },
      },
      {
        title: 'Using a store',
        body: 'Call the store function inside a component. Destructuring state directly would lose the reactivity, so use `storeToRefs` for state and getters. Actions can be destructured normally.',
        code: {
          lang: 'ts',
          src: `import { storeToRefs } from 'pinia';

const cart = useCart();
const { items, total } = storeToRefs(cart);
const { add } = cart;

onMounted(() => cart.load());`,
        },
        tryIt: 'Show the cart total in the header and on the cart page, and check that both update together.',
      },
      {
        title: 'Routes',
        body: `Vue Router maps paths to components. \`:id\` is a dynamic part. \`/:pathMatch(.*)*\` catches everything else, which makes it the 404 page. \`<RouterView />\` marks where the matched component appears.

Load page components lazily with an \`import()\`, so visitors download a page's code only when they open it.`,
        code: {
          lang: 'ts',
          caption: 'router.ts',
          src: `import { createRouter, createWebHistory } from 'vue-router';
import Home from './pages/Home.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/users/:id', component: () => import('./pages/User.vue') },
    { path: '/dashboard', component: () => import('./pages/Dashboard.vue'), meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', component: () => import('./pages/NotFound.vue') },
  ],
});`,
        },
      },
      {
        title: 'Moving around',
        body: `\`<RouterLink to="/about">\` changes the page without a reload and marks the active link. In code, \`router.push\` adds a history entry, and \`router.replace\` swaps the current one, so the Back button does not return to it.

\`useRoute()\` gives you the current route.`,
        code: {
          lang: 'ts',
          src: `import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const id = computed(() => route.params.id);      // stays right when /users/1 becomes /users/2
function saved() { router.push('/dashboard'); }
function loggedOut() { router.replace('/login'); }`,
        },
      },
      {
        title: 'Navigation guards',
        body: `A guard runs before each navigation and can redirect. Mark protected routes with a \`meta\` field and check it in one place. Return a path to redirect, or nothing to continue.

This makes the app pleasant to use. The real protection is still on the server.`,
        code: {
          lang: 'ts',
          src: `router.beforeEach((to) => {
  const auth = useAuth();
  if (to.meta.requiresAuth && !auth.user) {
    return { path: '/login', query: { next: to.fullPath } };
  }
});`,
        },
      },
      {
        title: 'What belongs in a store',
        body: `Keep state in the component as long as only that component needs it. Put it in a store when distant parts share it: the signed-in user, a cart, a theme.

The Vue DevTools browser extension shows your components, the routes and every store, and lets you follow each change over time.`,
        code: {
          lang: 'ts',
          caption: 'main.ts',
          src: `createApp(App).use(createPinia()).use(router).mount('#app');`,
        },
      },
    ],
    mistakes: [
      'Destructuring a store without `storeToRefs`.',
      'Reading `route.params.id` once, so the page does not follow the URL.',
      'Putting every form field in a global store.',
    ],
    recap: [
      'Pinia stores have state, getters and actions; actions change state directly.',
      '`storeToRefs` keeps destructured state reactive.',
      'Lazy routes make the first load smaller.',
      'Guards redirect before a page opens, based on `meta`.',
    ],
  },
  'vue/nuxt': {
    goal: 'Build a full-stack Vue app with server rendering, file-based routes and API endpoints.',
    steps: [
      {
        title: 'Pages and layouts',
        body: `Nuxt is to Vue what Next.js is to React. A file in \`pages/\` becomes a route: \`pages/users/[id].vue\` answers \`/users/5\`. \`app.vue\` shows the current page with \`<NuxtPage />\`, and layouts live in \`layouts/\`. Link with \`<NuxtLink>\`.

Components, composables and utils are imported automatically, so you can use \`ref\` or your own \`<QuestCard>\` without an import line.`,
        code: {
          lang: 'vue',
          caption: 'pages/users/[id].vue',
          src: `<script setup lang="ts">
const route = useRoute();
const { data: user, error } = await useFetch(\`/api/users/\${route.params.id}\`);
</script>

<template>
  <p v-if="error">No such user</p>
  <h1 v-else>{{ user?.name }}</h1>
  <NuxtLink to="/users">All users</NuxtLink>
</template>`,
        },
      },
      {
        title: 'Loading data',
        body: `The first page is rendered on the server and then made interactive in the browser (hydration). If you call \`$fetch\` directly in the setup, it runs twice: on the server and again in the browser.

\`useFetch\` runs once, sends the result along with the page, and combines identical requests. It is a short form of \`useAsyncData\` with \`$fetch\`. Use \`useAsyncData\` for anything else, such as an SDK.

Inside event handlers, such as a click, plain \`$fetch\` is right.`,
        code: {
          lang: 'ts',
          src: `const { data, status, refresh } = await useFetch('/api/quests');

const { data: posts } = await useAsyncData('posts', () => cms.getPosts());

async function save() {
  await $fetch('/api/quests', { method: 'POST', body: { title: 'Slay' } });
  await refresh();
}`,
        },
      },
      {
        title: 'API routes',
        body: `Files in \`server/api/\` become endpoints: \`server/api/hello.ts\` answers \`/api/hello\`. A method in the name limits it: \`users.post.ts\` answers only POST. Nitro, Nuxt's server engine, runs them almost anywhere.`,
        code: {
          lang: 'ts',
          caption: 'server/api/users.post.ts',
          src: `import { z } from 'zod';

const NewUser = z.object({ name: z.string().min(1) });

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, NewUser.parse);
  const user = await createUser(body);
  setResponseStatus(event, 201);
  return user;
});`,
        },
        tryIt: 'Create `server/api/time.get.ts` that returns the current time, and show it on a page with `useFetch`.',
      },
      {
        title: 'Configuration and secrets',
        body: 'Put settings in `runtimeConfig`. Values at the top level exist only on the server. Only those under `public` reach the browser. Environment variables with the prefix `NUXT_` override them.',
        code: {
          lang: 'ts',
          caption: 'nuxt.config.ts',
          src: `export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/image'],
  runtimeConfig: {
    stripeKey: '',                       // NUXT_STRIPE_KEY, server only
    public: { siteName: 'Quest Log' },   // also in the browser
  },
});
// const config = useRuntimeConfig();  config.stripeKey`,
        },
      },
      {
        title: 'Choosing how to render',
        body: '`nuxt build` gives you a server, and `nuxt generate` a fully static site. With `routeRules` you choose per route: static pages, cached ones, or rendering only in the browser.',
        code: {
          lang: 'ts',
          src: `export default defineNuxtConfig({
  routeRules: {
    '/': { prerender: true },
    '/blog/**': { isr: 3600 },           // rebuilt at most once an hour
    '/admin/**': { ssr: false },         // browser only
  },
});`,
        },
      },
      {
        title: 'Shared state, middleware and modules',
        body: `A plain \`ref\` outside a component would be shared between all visitors on the server. \`useState\` is the safe version for state that several components share.

Route middleware runs before a page is rendered, for example to require a login.

Modules are ready-made integrations: Nuxt UI (components), Content (Markdown), Image.`,
        code: {
          lang: 'ts',
          src: `const user = useState<User | null>('user', () => null);

// middleware/auth.ts
export default defineNuxtRouteMiddleware(() => {
  if (!useState<User | null>('user').value) return navigateTo('/login');
});

// in a page
definePageMeta({ middleware: 'auth' });`,
        },
      },
    ],
    mistakes: [
      'Calling `$fetch` for page data in `<script setup>`.',
      'Putting a secret under `runtimeConfig.public`.',
      'Sharing state through a module-level `ref`.',
    ],
    recap: [
      'Files in `pages/` are routes, and files in `server/api/` are endpoints.',
      'Use `useFetch` for page data, `$fetch` in event handlers.',
      '`runtimeConfig` keeps secrets on the server.',
      '`routeRules` picks SSR, static or cached per route.',
    ],
  },
};
