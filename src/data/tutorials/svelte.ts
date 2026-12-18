import type { Tutorial } from '../../types';

export const SVELTE: Record<string, Tutorial> = {
  'svelte/svelte-basics': {
    goal: 'Build interactive components with Svelte 5 and its runes.',
    steps: [
      {
        title: 'A compiler, not a runtime',
        body: `React ships a library that compares virtual pages in the browser. Svelte does the work at build time: it compiles your components into small, direct JavaScript. The bundles are small and there is little overhead.

A \`.svelte\` file holds a script, markup and styles. Styles are scoped to the component by default.`,
        code: {
          lang: 'svelte',
          caption: 'Counter.svelte',
          src: `<script lang="ts">
  let count = $state(0);
  const double = $derived(count * 2);
</script>

<button onclick={() => count++}>Clicked {count} times</button>
<p>Doubled: {double}</p>

<style>
  button { font-weight: bold; }   /* only this component's buttons */
</style>`,
        },
      },
      {
        title: 'Runes',
        body: `Runes are special functions that start with \`$\`:

- \`$state\` declares reactive state. Arrays and objects are deeply reactive, so \`todos.push(item)\` updates the page.
- \`$derived\` calculates a value from other state. Keep it free of side effects.
- \`$effect\` runs code when the values it reads change. Return a function to clean up before the next run and when the component goes away.
- \`$inspect\` logs a value whenever it changes, during development only.`,
        code: {
          lang: 'ts',
          src: `let todos = $state([{ id: 1, text: 'Pack', done: false }]);
const open = $derived(todos.filter((t) => !t.done).length);

$effect(() => {
  const timer = setInterval(() => console.log(open), 1000);
  return () => clearInterval(timer);
});

$inspect(todos);`,
        },
      },
      {
        title: 'Props and children',
        body: `Props come from \`$props()\`. Whatever a parent nests inside your component arrives as \`children\`, and you show it with \`{@render children()}\`.

Props flow down. If the parent should be able to bind to one with \`bind:\`, mark it with \`$bindable()\`.`,
        code: {
          lang: 'svelte',
          caption: 'Card.svelte',
          src: `<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, open = $bindable(true), children }:
    { title: string; open?: boolean; children: Snippet } = $props();
</script>

<h2>{title}</h2>
<button onclick={() => (open = !open)}>Toggle</button>
{#if open}{@render children()}{/if}

<!-- <Card title="Bag" bind:open={bagOpen}><p>Potions</p></Card> -->`,
        },
      },
      {
        title: 'Template logic',
        body: `- \`{#if user}…{:else}…{/if}\` shows one of two branches.
- \`{#each items as item (item.id)}\` repeats. The part in parentheses is the key, so Svelte keeps the right DOM node for each item.
- \`{#await promise}\` shows something while waiting, then the result or the error.`,
        code: {
          lang: 'svelte',
          src: `{#if user}<p>Hi {user.name}</p>{:else}<a href="/login">Log in</a>{/if}

<ul>
  {#each todos as todo (todo.id)}
    <li>{todo.text}</li>
  {/each}
</ul>

{#await loadQuests()}
  <p>Loading…</p>
{:then quests}
  <p>{quests.length} quests</p>
{:catch error}
  <p>{error.message}</p>
{/await}`,
        },
      },
      {
        title: 'Events, bindings and classes',
        body: `Events are plain attributes in Svelte 5: \`onclick={handle}\`. The older \`on:click\` still works, but is no longer the recommended form.

\`bind:value\` keeps an input and a variable in sync, both ways. \`class:active={isActive}\` adds a class when the condition is true.`,
        code: {
          lang: 'svelte',
          src: `<script>
  let name = $state('');
  let isActive = $state(false);
</script>

<input bind:value={name} placeholder="Name" />
<p class:active={isActive}>Hello {name}</p>
<button onclick={() => (isActive = !isActive)}>Toggle</button>`,
        },
        tryIt: 'Build a to-do list with `$state`, a keyed `{#each}`, and a `$derived` count of the open items.',
      },
      {
        title: 'Sharing state between components',
        body: 'Runes also work outside components, in files named `.svelte.js` or `.svelte.ts`. That is how you share state without a store library. Export an object or functions, not a bare `$state` variable that you reassign.',
        code: {
          lang: 'ts',
          caption: 'cart.svelte.ts',
          src: `export const cart = $state({ items: [] as string[] });

export function add(item: string) {
  cart.items.push(item);
}
// in any component:  import { add, cart } from './cart.svelte';`,
        },
      },
    ],
    mistakes: [
      'Using `$effect` to calculate a value that could be `$derived`.',
      'Leaving out the key in `{#each}` when items can move.',
      'Using runes in an ordinary `.ts` file.',
    ],
    recap: [
      'Svelte compiles components to small JavaScript.',
      '`$state` holds, `$derived` calculates, `$effect` reacts, `$props` receives.',
      'Arrays and objects in `$state` are deeply reactive.',
      'Share state through `.svelte.ts` files.',
    ],
  },
  'svelte/sveltekit': {
    goal: 'Build a full app with SvelteKit: routes, loading data, forms and deployment.',
    steps: [
      {
        title: 'Files are routes',
        body: `SvelteKit uses Vite for building. Folders in \`src/routes\` are the URL, and files that start with \`+\` have a role:

- \`+page.svelte\`: the page.
- \`+layout.svelte\`: UI shared by the pages below it.
- \`+page.server.ts\`: loads data on the server and handles forms.
- \`+server.ts\`: an API endpoint.
- \`+error.svelte\`: the error page for this route and its children.

Square brackets are dynamic: \`src/routes/blog/[slug]/+page.svelte\` answers \`/blog/hello\`.`,
        code: {
          lang: 'svelte',
          caption: 'src/routes/+layout.svelte',
          src: `<script>
  let { children } = $props();
</script>

<nav><a href="/">Home</a> <a href="/blog">Blog</a></nav>
{@render children()}`,
        },
      },
      {
        title: 'Loading data',
        body: `A \`load\` function runs before the page is shown, and its result arrives as the \`data\` prop.

In \`+page.server.ts\`, it runs only on the server, so it may use the database and secrets. In \`+page.ts\`, it is universal: it runs on the server for the first visit and in the browser afterwards.

A \`load\` in \`+layout.server.ts\` gives its data to the layout and every page below it.`,
        code: {
          lang: 'ts',
          caption: 'src/routes/blog/[slug]/+page.server.ts',
          src: `import { error } from '@sveltejs/kit';

export async function load({ params }) {
  const post = await db.getPost(params.slug);
  if (!post) error(404, 'No such post');
  return { post };
}

// +page.svelte
//   let { data } = $props();
//   <h1>{data.post.title}</h1>`,
        },
      },
      {
        title: 'Form actions',
        body: `Forms post to actions in \`+page.server.ts\`. They work without any JavaScript in the browser. Add \`use:enhance\`, and the form is sent in the background without a full reload. This is called progressive enhancement.

Return validation errors with \`fail(400, …)\`, and move on with \`redirect(303, …)\`. Give actions names when a page has several, and address them with \`?/name\`.`,
        code: {
          lang: 'ts',
          caption: 'src/routes/quests/+page.server.ts',
          src: `import { fail, redirect } from '@sveltejs/kit';

export const actions = {
  create: async ({ request, locals }) => {
    const title = String((await request.formData()).get('title') ?? '');
    if (!title) return fail(400, { error: 'Title is required' });
    const quest = await db.createQuest({ title, userId: locals.user.id });
    redirect(303, \`/quests/\${quest.id}\`);
  },
};

// <form method="POST" action="?/create" use:enhance>
//   <input name="title" /> {#if form?.error}<p>{form.error}</p>{/if}`,
        },
        tryIt: 'Switch off JavaScript in DevTools and check that your form still works.',
      },
      {
        title: 'Hooks and locals',
        body: '`hooks.server.ts` has a `handle` function that runs on every request. It is the right place to read the session. Put the user in `event.locals`, and every `load` function and action can use it.',
        code: {
          lang: 'ts',
          caption: 'src/hooks.server.ts',
          src: `export async function handle({ event, resolve }) {
  const id = event.cookies.get('session');
  event.locals.user = id ? await getUserBySession(id) : null;

  if (event.url.pathname.startsWith('/admin') && !event.locals.user) {
    return new Response(null, { status: 303, headers: { location: '/login' } });
  }
  return resolve(event);
}`,
        },
      },
      {
        title: 'Endpoints and refreshing',
        body: `\`+server.ts\` exports functions named after HTTP methods, for webhooks or other clients.

After a change made in the browser, \`invalidateAll()\` runs the \`load\` functions again. \`invalidate(url)\` runs only those that depend on that address.`,
        code: {
          lang: 'ts',
          caption: 'src/routes/api/quests/+server.ts',
          src: `import { json } from '@sveltejs/kit';

export async function GET() {
  return json(await db.listQuests());
}

// in a component
import { invalidateAll } from '$app/navigation';
await fetch('/api/quests/5', { method: 'DELETE' });
await invalidateAll();`,
        },
      },
      {
        title: 'Prerendering and adapters',
        body: `\`export const prerender = true\` renders a page once, at build time. That suits pages that are the same for everyone.

An adapter prepares the app for a platform: Node, Vercel, Netlify or Cloudflare. For a fully static site, use \`adapter-static\`.`,
        code: {
          lang: 'js',
          caption: 'svelte.config.js',
          src: `import adapter from '@sveltejs/adapter-static';

export default { kit: { adapter: adapter() } };
// src/routes/+layout.ts:  export const prerender = true;`,
        },
      },
    ],
    mistakes: [
      'Reading the database in `+page.ts`, which also runs in the browser.',
      'Throwing for a validation error instead of returning `fail`.',
      'Checking the login in every page instead of in a hook.',
    ],
    recap: [
      '`+page.svelte` renders, `+page.server.ts` loads and handles forms.',
      'Form actions work without JavaScript; `use:enhance` improves them.',
      '`handle` puts the user in `event.locals`.',
      'The adapter decides where the app can run.',
    ],
  },
  'svelte/svelte-data': {
    goal: 'Add a database, login and tests to a SvelteKit app.',
    steps: [
      {
        title: 'Set up Drizzle',
        body: `Database code must stay on the server: in \`+page.server.ts\`, \`+server.ts\`, hooks, or in \`$lib/server\`, which SvelteKit refuses to send to the browser. \`$lib\` is an alias for \`src/lib\`.

Drizzle is a TypeScript ORM whose queries look like SQL. \`sv add drizzle\` sets it up in your project, and \`drizzle-kit\` creates and applies the migrations.`,
        code: {
          lang: 'ts',
          caption: 'src/lib/server/db/schema.ts',
          src: `// npx sv add drizzle
// npx drizzle-kit generate && npx drizzle-kit migrate
import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const quests = pgTable('quests', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});`,
        },
      },
      {
        title: 'Environment variables',
        body: `Four modules separate secret from public, and fixed from changeable:

- \`$env/static/private\`: secrets, inlined at build time. If browser code imports it, the build fails, which protects you.
- \`$env/dynamic/private\`: secrets read while the app runs.
- \`$env/static/public\` and \`$env/dynamic/public\`: values with the prefix \`PUBLIC_\`, which the browser may see.`,
        code: {
          lang: 'ts',
          src: `import { DATABASE_URL } from '$env/static/private';
import { env } from '$env/dynamic/private';          // env.DATABASE_URL at runtime
import { PUBLIC_SITE_NAME } from '$env/static/public';`,
        },
      },
      {
        title: 'Reading and writing',
        body: 'Query in `load`, write in an action. Ask for only the columns the page needs.',
        code: {
          lang: 'ts',
          caption: 'src/routes/quests/+page.server.ts',
          src: `import { desc } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { quests } from '$lib/server/db/schema';

export async function load() {
  return {
    quests: await db.select({ id: quests.id, title: quests.title })
      .from(quests).orderBy(desc(quests.createdAt)).limit(20),
  };
}

export const actions = {
  default: async ({ request }) => {
    const title = String((await request.formData()).get('title'));
    await db.insert(quests).values({ title });
  },
};`,
        },
      },
      {
        title: 'Sessions',
        body: `Store passwords as salted hashes with argon2, bcrypt or scrypt.

After a login, create a random session id, save it in the database, and put only that id in a cookie. The cookie then holds no user data, and you can end a session by deleting its row. \`httpOnly\` keeps JavaScript from reading it.

Check it on every request in the \`handle\` hook. Elsewhere, read it with \`event.cookies.get('session')\`.`,
        code: {
          lang: 'ts',
          src: `import { verify } from '@node-rs/argon2';

if (!user || !(await verify(user.passwordHash, password))) {
  return fail(400, { error: 'Wrong email or password' });
}
const id = crypto.randomUUID();
await db.insert(sessions).values({ id, userId: user.id, expiresAt: inThirtyDays() });
cookies.set('session', id, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 });
redirect(303, '/');`,
        },
        tryIt: 'Log in, delete the row from the sessions table, reload, and check that you are logged out.',
      },
      {
        title: 'Unit and component tests',
        body: `Vitest is the natural choice, because it uses your Vite setup. Pure functions in \`$lib\` are the best place to start: no browser, no database.

For components, \`@testing-library/svelte\` finds elements the way users do.`,
        code: {
          lang: 'ts',
          src: `import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { formatGold } from '$lib/format';
import Counter from '$lib/Counter.svelte';

it('formats gold', () => expect(formatGold(1200)).toBe('1,200 gold'));

it('counts clicks', async () => {
  render(Counter);
  await userEvent.click(screen.getByRole('button'));
  expect(screen.getByRole('button')).toHaveTextContent('1');
});`,
        },
      },
      {
        title: 'End-to-end tests',
        body: '`sv create` offers Playwright for tests in real browsers. Use it for whole journeys, such as logging in and creating a quest. It tests routes, actions and the database together.',
        code: {
          lang: 'ts',
          caption: 'e2e/quests.test.ts',
          src: `import { expect, test } from '@playwright/test';

test('creates a quest', async ({ page }) => {
  await page.goto('/quests');
  await page.getByLabel('Title').fill('Find the sword');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('Find the sword')).toBeVisible();
});`,
        },
      },
    ],
    mistakes: [
      'Importing the database in a file that the browser loads.',
      'Putting user data in the cookie instead of a session id.',
      'Forgetting the `PUBLIC_` prefix, or adding it to a secret.',
    ],
    recap: [
      'Keep database code in server files or `$lib/server`.',
      '`$env/static/private` is inlined at build time, `$env/dynamic/private` is read at runtime.',
      'Cookies hold a session id and are `httpOnly`.',
      'Vitest for functions and components, Playwright for journeys.',
    ],
  },
};
