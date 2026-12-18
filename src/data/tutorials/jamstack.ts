import type { Tutorial } from '../../types';

export const JAMSTACK: Record<string, Tutorial> = {
  'jamstack/astro': {
    goal: 'Build fast, content-heavy sites with Astro that send almost no JavaScript.',
    steps: [
      {
        title: 'Pages without JavaScript',
        body: `Astro renders components to HTML and sends no JavaScript by default. By default the output is static: every page is built in advance.

An \`.astro\` file has two parts. The code between the \`---\` fences runs at build time or on the server, never in the browser, so it may fetch data or read files. Below it is the template. Files in \`src/pages\` are the routes.`,
        code: {
          lang: 'astro',
          caption: 'src/pages/index.astro',
          src: `---
const res = await fetch('https://api.example.com/quests');
const quests = await res.json();
---
<html lang="en">
  <body>
    <h1>Quests</h1>
    <ul>{quests.map((q) => <li>{q.title}</li>)}</ul>
  </body>
</html>`,
        },
      },
      {
        title: 'Components and layouts',
        body: `Props arrive in \`Astro.props\`. \`<slot />\` shows whatever is placed inside the component, which is how layouts work. A \`<style>\` tag is scoped to its component.

Files in \`public/\`, such as \`robots.txt\`, are copied as they are.`,
        code: {
          lang: 'astro',
          caption: 'src/layouts/Base.astro',
          src: `---
interface Props { title: string }
const { title } = Astro.props;
---
<html lang="en">
  <head><title>{title}</title></head>
  <body>
    <h1>{title}</h1>
    <slot />
  </body>
</html>

<style>
  h1 { color: darkred; }   /* only in this component */
</style>`,
        },
      },
      {
        title: 'Small scripts and islands',
        body: `For a small interaction, such as a menu button, a plain \`<script>\` is enough. Astro bundles it, and no framework is needed.

For more, use a component from React, Vue, Svelte or Solid, all possible in one site. \`npx astro add react\` sets it up. Without a directive, it is only HTML. A \`client:\` directive makes it an island: an interactive part in a static page.

- \`client:load\`: at once.
- \`client:idle\`: when the browser has nothing else to do.
- \`client:visible\`: when it scrolls into view.
- \`client:only="react"\`: only in the browser, with no HTML from the server.`,
        code: {
          lang: 'astro',
          src: `---
import Search from '../components/Search.jsx';
import Comments from '../components/Comments.jsx';
---
<Search client:load />
<Comments client:visible />`,
        },
        tryIt: 'Add a React counter without a directive, try to click it, then add `client:visible`.',
      },
      {
        title: 'Content collections',
        body: `A collection is a set of Markdown or MDX files with a schema. Astro checks each file's front matter and gives you types. Define it in \`src/content.config.ts\`, and read it with \`getCollection('blog')\`.`,
        code: {
          lang: 'ts',
          caption: 'src/content.config.ts',
          src: `import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({ title: z.string(), date: z.coerce.date(), draft: z.boolean().default(false) }),
});

export const collections = { blog };`,
        },
      },
      {
        title: 'Dynamic routes',
        body: '`src/pages/blog/[slug].astro` makes one page per post. Because a static site is built in advance, Astro needs the list of pages: `getStaticPaths()` returns it.',
        code: {
          lang: 'astro',
          caption: 'src/pages/blog/[slug].astro',
          src: `---
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---
<h1>{post.data.title}</h1>
<Content />`,
        },
      },
      {
        title: 'When a page must be dynamic',
        body: `Some pages need a request, such as a login. Add an adapter for your host (Node, Vercel, Netlify, Cloudflare) and set \`prerender = false\` on those pages. They are then rendered on demand.

Server islands go smaller: with \`server:defer\`, one component is rendered later on the server, while the rest of the page stays static and cached.`,
        code: {
          lang: 'astro',
          src: `---
import UserMenu from '../components/UserMenu.astro';
export const prerender = false;     // only if this whole page is dynamic
---
<UserMenu server:defer>
  <span slot="fallback">Loading…</span>
</UserMenu>`,
        },
      },
    ],
    mistakes: [
      'Expecting a React component to be interactive without a `client:` directive.',
      'Using `client:load` on everything.',
      'Using `window` inside the `---` fences.',
    ],
    recap: [
      'Astro sends HTML and no JavaScript by default.',
      'Islands become interactive on load, when idle or when visible.',
      'Content collections give typed, checked Markdown.',
      '`getStaticPaths()` lists the pages of a dynamic route.',
    ],
  },
  'jamstack/cms': {
    goal: 'Let editors publish without a developer, through a headless CMS.',
    steps: [
      {
        title: 'Headless means content by API',
        body: `A traditional CMS such as WordPress stores content and also draws the pages. A headless CMS only manages content and returns it through an API, usually as JSON. Your frontend decides how it looks.

The two are decoupled, so you can redesign the site without touching the content, and use the same content in an app. Editors publish without a code deploy.

The name Jamstack comes from JavaScript, APIs and Markup.`,
        code: {
          lang: 'ts',
          src: `const res = await fetch('https://cms.example.com/api/posts?populate=author');
const { data } = await res.json();
data.map((post) => post.title);`,
        },
      },
      {
        title: 'Which kind',
        body: `- Hosted: Sanity, Contentful. Nothing to run.
- Self-hosted and open source: Strapi, Payload. Full control, and you look after the server.
- Git-based: Decap, Keystatic. Content is stored as files in your repository. Simple, with history for free.`,
      },
      {
        title: 'Modelling content',
        body: `A content type (or schema) defines the fields of one kind of content. Make authors and categories their own types, and reference them. Then a new photo of an author is changed once, not in fifty posts.

Model what the content is, not how it looks: \`summary\`, not \`grey text on the left\`.`,
        code: {
          lang: 'ts',
          caption: 'schemas/post.ts (Sanity)',
          src: `export default defineType({
  name: 'post',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title' } }),
    defineField({ name: 'author', type: 'reference', to: [{ type: 'author' }] }),
    defineField({ name: 'body', type: 'array', of: [{ type: 'block' }] }),
  ],
});`,
        },
        tryIt: 'Draw the content types for a recipe site. Which fields are references?',
      },
      {
        title: 'Querying, rich text and images',
        body: `Sanity uses the query language GROQ, and also offers GraphQL. Its rich text format is Portable Text: JSON that you render with your own components, so editors cannot break your design.

Store images in the CMS instead of your repository. Its asset service resizes them and serves modern formats from a CDN. The CDN also keeps the content itself close to your visitors.`,
        code: {
          lang: 'ts',
          src: `const posts = await client.fetch(\`
  *[_type == "post" && defined(slug.current)] | order(publishedAt desc)[0...10] {
    title,
    "slug": slug.current,
    "author": author->name
  }
\`);

urlFor(post.image).width(800).format('webp').url();`,
        },
      },
      {
        title: 'Getting changes live',
        body: `A static site must be rebuilt when content changes. The CMS sends a webhook when someone publishes, and your host starts a build. That works well for posts that change a few times a day.

Verify the webhook's signature, so only your CMS can start it.

The downside appears on very large sites, where a full build takes long. Then rebuild only the pages that changed, or render on demand.`,
        code: {
          lang: 'ts',
          caption: 'api/revalidate.ts',
          src: `export async function POST(request: Request) {
  const body = await request.text();
  if (!isValidSignature(body, request.headers.get('x-signature'), process.env.WEBHOOK_SECRET)) {
    return new Response('Invalid signature', { status: 401 });
  }
  await fetch(process.env.BUILD_HOOK_URL!, { method: 'POST' });
  return Response.json({ ok: true });
}`,
        },
      },
      {
        title: 'Drafts and tokens',
        body: `Preview mode shows editors their unpublished drafts on the real site, before everyone sees them.

Reading drafts needs an API token. Keep it on the server or in the build environment. A write token in browser code would be a disaster: any visitor could change or delete your content.`,
        code: {
          lang: 'ts',
          src: `const client = createClient({
  projectId: 'abc123',
  dataset: 'production',
  useCdn: !preview,
  perspective: preview ? 'drafts' : 'published',
  token: preview ? process.env.SANITY_READ_TOKEN : undefined,   // server only
});`,
        },
      },
    ],
    mistakes: [
      'Putting a CMS token in frontend code.',
      `Copying the author's name into every post instead of referencing it.`,
      'Accepting webhooks without checking the signature.',
    ],
    recap: [
      'A headless CMS delivers content through an API; the frontend is separate.',
      'Model types and link them with references.',
      'A webhook triggers a rebuild when something is published.',
      'Previews show drafts, with the token kept on the server.',
    ],
  },
  'jamstack/serverless': {
    goal: 'Add backend features to a static site with functions that run on demand.',
    steps: [
      {
        title: 'Functions on demand',
        body: `You write a function, and the platform runs it when a request arrives: AWS Lambda, or functions on Netlify, Vercel and Cloudflare. You pay per call and for execution time.

That suits traffic that comes in bursts: form submissions, webhooks, small APIs. With no visitors, it costs nothing.`,
        code: {
          lang: 'ts',
          caption: 'netlify/functions/hello.ts',
          src: `export default async (request: Request) => {
  const name = new URL(request.url).searchParams.get('name') ?? 'traveller';
  return Response.json({ message: \`Hello, \${name}\` });
};`,
        },
      },
      {
        title: 'Stateless and short-lived',
        body: `Each call may run in a new instance, so keep nothing in memory or on disk. The local file system is temporary, and what you write may be gone by the next call.

A cold start is the extra waiting while a fresh instance is prepared. Keep bundles small, and avoid heavy work while the module loads.

Functions also have a time limit. A job of twenty minutes belongs in a queue with a background worker.`,
      },
      {
        title: 'Where state lives',
        body: `Keep data in managed services:

- A database such as Supabase or Neon.
- Cloudflare D1: serverless SQL, based on SQLite.
- Cloudflare Workers KV: a key-value store that is eventually consistent, so a change takes a moment to reach every location.
- Upstash: Redis over HTTP.

A classic problem: a hundred instances open a hundred database connections and exhaust the limit. Use a pooler, or a driver that works over HTTP.`,
        code: {
          lang: 'ts',
          caption: 'a Cloudflare Worker with D1',
          src: `export default {
  async fetch(request: Request, env: Env) {
    const { results } = await env.DB
      .prepare('SELECT id, title FROM quests WHERE done = ?')
      .bind(0)
      .all();
    return Response.json(results);
  },
};`,
        },
      },
      {
        title: 'Edge functions',
        body: `Edge functions run in many locations, close to the user, which lowers latency. Cloudflare Workers run in V8 isolates, which are light and start almost instantly.

The price is a smaller set of APIs: many Node modules are missing. And if your database is in one region, each query still travels there.`,
      },
      {
        title: 'A safe contact form',
        body: `A public form needs protection:

- Validate the input on the server.
- Stop spam with a honeypot (a hidden field that only bots fill in), rate limiting or a CAPTCHA.
- Keep the email service's key in the platform's environment variables.
- If the form is on another origin, answer with the right \`Access-Control-*\` headers, also for the \`OPTIONS\` preflight.`,
        code: {
          lang: 'ts',
          src: `const cors = { 'Access-Control-Allow-Origin': 'https://mysite.com', 'Access-Control-Allow-Headers': 'Content-Type' };

export default async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const { email, message, website } = await request.json();
  if (website) return Response.json({ ok: true }, { headers: cors });   // honeypot: a bot
  if (!email?.includes('@') || !message) return Response.json({ error: 'Invalid' }, { status: 400, headers: cors });
  await sendEmail({ apiKey: process.env.EMAIL_API_KEY!, email, message });
  return Response.json({ ok: true }, { headers: cors });
};`,
        },
        tryIt: 'Deploy this form and send it once from your site and once with `curl`. Which checks still protect you?',
      },
      {
        title: 'Webhooks, schedules and lock-in',
        body: `Services repeat webhooks when they get no quick answer, so make the handler idempotent: processing the same event twice must do no harm.

Cron triggers, or scheduled functions, run code on a timetable.

Features that exist on only one platform make moving expensive: vendor lock-in. Keep your logic in ordinary modules, and let the function be a thin layer around it.`,
        code: {
          lang: 'toml',
          caption: 'wrangler.toml',
          src: `name = "quest-api"
main = "src/index.ts"
compatibility_date = "2026-01-01"

[triggers]
crons = ["0 6 * * *"]      # every day at 06:00 UTC`,
        },
      },
    ],
    mistakes: [
      'Storing files or counters in the function itself.',
      'Opening a new database connection on every call without a pooler.',
      'Running long jobs in a function with a time limit.',
    ],
    recap: [
      'Functions run on demand, are stateless, and are billed by use.',
      'Cold starts are shorter with small bundles.',
      'Keep state in managed databases or key-value stores.',
      'Edge functions are close to users, with fewer Node APIs.',
    ],
  },
};
