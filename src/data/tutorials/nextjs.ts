import type { Tutorial } from '../../types';

export const NEXTJS: Record<string, Tutorial> = {
  'nextjs/app-router': {
    goal: 'Build pages with the App Router, and know which code runs on the server and which in the browser.',
    steps: [
      {
        title: 'Folders are routes',
        body: `In the \`app\` directory, a folder is a part of the URL, and its \`page.tsx\` makes it a page. \`app/page.tsx\` is \`/\`.

A folder in square brackets is dynamic: \`app/blog/[slug]/page.tsx\` answers \`/blog/hello\`. In recent versions, \`params\` is a promise, so await it.

A folder in parentheses, such as \`(marketing)\`, groups files without appearing in the URL.`,
        code: {
          lang: 'tsx',
          caption: 'app/blog/[slug]/page.tsx',
          src: `type Props = { params: Promise<{ slug: string }> };

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  return <h1>{post.title}</h1>;
}`,
        },
      },
      {
        title: 'Layouts and special files',
        body: `- \`layout.tsx\`: UI shared by all pages below it. It stays mounted while you navigate.
- \`template.tsx\`: the same, but mounted again on every navigation.
- \`loading.tsx\`: shown at once while the segment streams in.
- \`error.tsx\`: shown when something throws. It must be a Client Component.
- \`not-found.tsx\`: shown when you call \`notFound()\`.`,
        code: {
          lang: 'tsx',
          caption: 'app/layout.tsx',
          src: `export const metadata = { title: 'Quest Log', description: 'Track your quests' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Nav />{children}</body>
    </html>
  );
}`,
        },
      },
      {
        title: 'Server Components',
        body: `Components in \`app\` are Server Components by default. They run on the server, can be \`async\`, can read the database directly, and send no JavaScript to the browser.

They cannot use state, effects or event handlers: \`useState\` there is an error.`,
        code: {
          lang: 'tsx',
          caption: 'app/quests/page.tsx',
          src: `import { db } from '@/lib/db';

export default async function QuestsPage() {
  const quests = await db.quest.findMany();
  return <ul>{quests.map((q) => <li key={q.id}>{q.title}</li>)}</ul>;
}`,
        },
      },
      {
        title: 'Client Components',
        body: `Put \`"use client"\` at the top of a file that needs interaction. Keep these components small and low in the tree, such as one button, so most of the page stays on the server.

A Client Component cannot import a Server Component, but it can show one that is passed in as \`children\` or another prop.`,
        code: {
          lang: 'tsx',
          caption: 'app/ui/expand.tsx',
          src: `'use client';
import { useState } from 'react';

export function Expand({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>Details</button>
      {open && children}
    </section>
  );
}
// <Expand><ServerPart /></Expand>  in a Server Component`,
        },
        tryIt: 'Take a page marked `"use client"`, move only the interactive part into its own file, and remove the directive from the page.',
      },
      {
        title: 'Links and the current path',
        body: '`<Link>` from `next/link` navigates without a full reload and loads the next page in advance. To highlight the current page, read `usePathname` from `next/navigation` in a Client Component.',
        code: {
          lang: 'tsx',
          src: `'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLink({ href, label }: { href: string; label: string }) {
  const active = usePathname() === href;
  return <Link href={href} aria-current={active ? 'page' : undefined}>{label}</Link>;
}`,
        },
      },
      {
        title: 'Images, metadata and variables',
        body: `\`next/image\` resizes images, serves modern formats and loads them lazily. It needs a width and height, which also prevents layout shifts.

Export \`metadata\` from a page or layout to set the title and description.

Environment variables stay on the server, unless they start with \`NEXT_PUBLIC_\`.`,
        code: {
          lang: 'tsx',
          src: `import Image from 'next/image';

<Image src="/hero.png" alt="A knight" width={1200} height={600} priority />

process.env.DATABASE_URL            // server only
process.env.NEXT_PUBLIC_API_URL     // also in the browser`,
        },
      },
    ],
    mistakes: [
      'Adding `"use client"` to every file.',
      'Forgetting to await `params`.',
      'Importing a Server Component into a Client Component.',
    ],
    recap: [
      'Folders are routes, `page.tsx` renders, `layout.tsx` wraps.',
      'Server Components are the default and send no JavaScript.',
      '`"use client"` is for state, effects and events.',
      '`loading.tsx`, `error.tsx` and `not-found.tsx` handle the other states.',
    ],
  },
  'nextjs/data-actions': {
    goal: 'Load data on the server, and change it with Server Actions that are safe.',
    steps: [
      {
        title: 'Fetching in components',
        body: `In an async Server Component, \`await fetch(url)\` or a database call runs on the server while rendering. No effect, no loading state.

Independent requests should run at the same time with \`Promise.all\`. Awaiting them one after another adds up their times.

Since Next.js 15, \`fetch\` results are not cached by default. Ask for caching when you want it.`,
        code: {
          lang: 'tsx',
          src: `export default async function Dashboard() {
  const [user, quests] = await Promise.all([getUser(), getQuests()]);
  return <h1>{user.name}: {quests.length} quests</h1>;
}

await fetch(url);                                       // fresh each time
await fetch(url, { next: { revalidate: 60, tags: ['quests'] } });   // cached for a minute`,
        },
      },
      {
        title: 'Server Actions',
        body: `A Server Action is an async function marked \`"use server"\`. At the top of a file, the directive makes every exported async function an action.

Give it to a form: \`<form action={createPost}>\`. It receives a \`FormData\` object with the submitted fields. The form works even before the JavaScript has loaded.`,
        code: {
          lang: 'tsx',
          caption: 'app/posts/actions.ts',
          src: `'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function createPost(formData: FormData) {
  const title = String(formData.get('title'));
  await db.post.create({ data: { title } });
  revalidatePath('/posts');
  redirect('/posts');
}

// <form action={createPost}><input name="title" /><button>Save</button></form>`,
        },
      },
      {
        title: 'Every action is a public endpoint',
        body: `Anyone can call an action with any data, not only through your form. So in each one:

- Check the session: is this user signed in, and may they do this?
- Validate the input, for example with Zod.

In current Next.js, \`cookies()\` from \`next/headers\` is asynchronous, so await it.`,
        code: {
          lang: 'ts',
          src: `'use server';
const NewPost = z.object({ title: z.string().min(1, 'Title is required').max(200) });

export async function createPost(_prev: State, formData: FormData): Promise<State> {
  const session = await getSession((await cookies()).get('session')?.value);
  if (!session) return { error: 'Please log in' };

  const parsed = NewPost.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await db.post.create({ data: { ...parsed.data, userId: session.userId } });
  revalidatePath('/posts');
  return { error: null };
}`,
        },
      },
      {
        title: 'Showing state in the form',
        body: `For expected problems, such as a missing title, return an error and show it. Throw only for the unexpected.

- \`useActionState\` holds what the action returned.
- \`useFormStatus\` tells a component inside the form whether it is being sent.
- \`useOptimistic\` shows the expected result while the action is still running.`,
        code: {
          lang: 'tsx',
          src: `'use client';
function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>;
}

export function PostForm() {
  const [state, action] = useActionState(createPost, { error: null });
  return (
    <form action={action}>
      <input name="title" />
      {state.error && <p role="alert">{state.error}</p>}
      <Submit />
    </form>
  );
}`,
        },
        tryIt: 'Submit an empty title and check that the error appears without losing the page.',
      },
      {
        title: 'Refreshing cached data',
        body: `After a change, cached pages are out of date. \`revalidatePath('/posts')\` refreshes one route. \`revalidateTag('quests')\` refreshes everything that was fetched with that label, wherever it is used. The exact options differ between versions, so check the docs for yours.`,
      },
      {
        title: 'Route Handlers',
        body: 'A `route.ts` file in `app` answers HTTP requests with functions named after the methods. Use one when the caller is not your own form: a webhook from another service, a mobile app, a public API.',
        code: {
          lang: 'ts',
          caption: 'app/api/health/route.ts',
          src: `export async function GET() {
  return Response.json({ ok: true });
}

// app/api/webhooks/stripe/route.ts
export async function POST(request: Request) {
  const body = await request.text();
  const event = verify(body, request.headers.get('stripe-signature'));
  await handle(event);
  return new Response(null, { status: 200 });
}`,
        },
      },
    ],
    mistakes: [
      'Trusting a Server Action because only your form calls it.',
      'Awaiting independent requests one after another.',
      'Forgetting to revalidate after a change.',
    ],
    recap: [
      'Fetch in async Server Components, in parallel where possible.',
      'Server Actions handle forms and receive `FormData`.',
      'Check the session and validate the input in every action.',
      'Route Handlers are for webhooks and other clients.',
    ],
  },
  'nextjs/t3': {
    goal: 'Add a typed database, a typed API, login and ready-made components to a Next.js app.',
    steps: [
      {
        title: 'The idea',
        body: `The T3 stack joins tools that share TypeScript types from the database to the button. \`create-t3-app\` sets it up. Vercel, the company behind Next.js, is the easiest place to host it.

It also checks environment variables with \`@t3-oss/env-nextjs\`: if one is missing, the build fails with a clear message instead of the app failing later.`,
        code: {
          lang: 'ts',
          caption: 'src/env.js',
          src: `// npm create t3-app@latest
export const env = createEnv({
  server: { DATABASE_URL: z.string().url(), AUTH_SECRET: z.string().min(32) },
  client: { NEXT_PUBLIC_APP_URL: z.string().url() },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
});`,
        },
      },
      {
        title: 'The database: Prisma or Drizzle',
        body: `With Prisma, you describe tables in \`schema.prisma\`. \`prisma migrate dev\` creates and applies the SQL migration, and \`prisma generate\` creates the typed client.

With Drizzle, the schema is TypeScript itself and queries look like SQL. Nothing needs to be generated for the types.`,
        code: {
          lang: 'ts',
          src: `// Prisma
const posts = await prisma.post.findMany({ where: { authorId: id }, take: 10 });

// Drizzle
export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  authorId: text('author_id').notNull(),
});
const rows = await db.select().from(posts).where(eq(posts.authorId, id)).limit(10);`,
        },
      },
      {
        title: 'tRPC: an API without a contract file',
        body: `tRPC lets the frontend call backend functions with full type safety and no code generation. Queries read data, and mutations change it. \`.input()\` validates at runtime with Zod and gives the type to both sides.

\`AppRouter\` is the type of your whole router. The client imports only that type, not the code.

It fits when frontend and backend are both TypeScript in one repository. For a public API, use REST.`,
        code: {
          lang: 'ts',
          caption: 'server/api/routers/post.ts',
          src: `export const postRouter = createTRPCRouter({
  byId: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(({ ctx, input }) => ctx.db.post.findUnique({ where: { id: input.id } })),

  create: protectedProcedure
    .input(z.object({ title: z.string().min(1) }))
    .mutation(({ ctx, input }) =>
      ctx.db.post.create({ data: { ...input, authorId: ctx.session.user.id } })),
});

export type AppRouter = typeof appRouter;`,
        },
      },
      {
        title: 'Context and protected procedures',
        body: `\`ctx\` holds data for one request, usually the database client and the session. A \`protectedProcedure\` checks \`ctx.session\` first and refuses visitors.

In React, tRPC wraps TanStack Query, so you get its caching, loading states and invalidation.`,
        code: {
          lang: 'tsx',
          src: `const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
  return next({ ctx: { ...ctx, session: ctx.session } });
});

// in a component
const utils = api.useUtils();
const { data } = api.post.byId.useQuery({ id });
const create = api.post.create.useMutation({ onSuccess: () => utils.post.invalidate() });`,
        },
        tryIt: `Rename a field in a procedure's result and see TypeScript mark every component that used the old name.`,
      },
      {
        title: 'Login with Auth.js',
        body: `Auth.js (formerly NextAuth) handles sign-in with OAuth, email or credentials. With a provider such as GitHub, users sign in with their existing account and you store no password.

In a Server Component, call \`auth()\` to get the session. Keep \`AUTH_SECRET\` on the server: the prefix \`NEXT_PUBLIC_\` would put it in browser code.`,
        code: {
          lang: 'tsx',
          caption: 'auth.ts',
          src: `import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

export const { handlers, auth, signIn, signOut } = NextAuth({ providers: [GitHub] });

// app/page.tsx
export default async function Page() {
  const session = await auth();
  return session ? <p>Hi {session.user?.name}</p> : <a href="/api/auth/signin">Log in</a>;
}`,
        },
      },
      {
        title: 'Tailwind and shadcn/ui',
        body: `Tailwind styles elements with utility classes in the markup. shadcn/ui gives you accessible components, but not as a package: the command copies their code into your project, so you own it and can change it.

Its \`cn()\` helper joins conditional class names and resolves Tailwind conflicts, so the last one wins.`,
        code: {
          lang: 'tsx',
          src: `// npx shadcn@latest add button
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

<Button variant="outline" className={cn('w-full', isActive && 'bg-green-600')}>
  Join quest
</Button>`,
        },
      },
    ],
    mistakes: [
      'Using `publicProcedure` for something that changes data.',
      'Choosing tRPC for an API that other companies will call.',
      'Giving a secret the `NEXT_PUBLIC_` prefix.',
    ],
    recap: [
      'T3 carries types from the database to the interface.',
      'Prisma generates a client; Drizzle uses TypeScript directly.',
      'tRPC: queries read, mutations write, `protectedProcedure` requires a login.',
      'Auth.js handles sign-in; shadcn/ui components live in your repository.',
    ],
  },
};
