import type { Tutorial } from '../../types';

export const FRONTEND: Record<string, Tutorial> = {
  'frontend/components': {
    goal: 'Build a screen out of React components: write JSX, pass props, render lists and conditions, and keep components pure.',
    steps: [
      {
        title: 'Start a project and mount it',
        body: `Create React App is deprecated. For a client-side React and TypeScript app, start with Vite: it sets up the project in seconds and reloads instantly while you edit.

\`createRoot\` (React 18 and later) takes a DOM element and renders your top component into it. \`<StrictMode>\` is a development helper: it renders components twice on purpose, so impure rendering and missing effect cleanup show up early. It does nothing in production.`,
        code: {
          lang: 'tsx',
          caption: 'src/main.tsx',
          src: `// npm create vite@latest my-app -- --template react-ts
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`,
        },
      },
      {
        title: 'JSX is JavaScript',
        body: `A component is a function that returns JSX. JSX looks like HTML, but the build step compiles it to plain function calls that create elements. That explains its rules:

- Component names start with an uppercase letter. A lowercase tag such as \`<button>\` is treated as a built-in HTML element.
- The CSS class attribute is \`className\`, because \`class\` is a reserved word in JavaScript.
- Curly braces hold any JavaScript expression.
- A component returns one parent. To return siblings without an extra \`<div>\`, wrap them in a fragment: \`<>…</>\`.`,
        code: {
          lang: 'tsx',
          src: `function Title() {
  const hero = 'Ada';
  return (
    <>
      <h1 className="title">Welcome, {hero}</h1>
      <p>You have {2 + 3} quests.</p>
    </>
  );
}`,
        },
      },
      {
        title: 'Props: inputs from the parent',
        body: `Props flow down from parent to child and are read-only: a component never changes its own props. Strings can be written in quotes; everything else goes in braces, so the number 5 is \`count={5}\`, while \`count="5"\` is a string.

A default value such as \`label = 'OK'\` is used when the prop is missing or \`undefined\` (not when it is \`null\`).

Whatever you nest between a component's tags arrives as the \`children\` prop. Its usual TypeScript type is \`React.ReactNode\`, which covers text, elements, lists and nothing at all. Composing with \`children\` is how React reuses layout, instead of inheritance.`,
        code: {
          lang: 'tsx',
          src: `type CardProps = { title?: string; count: number; children: React.ReactNode };

function Card({ title = 'Untitled', count, children }: CardProps) {
  return (
    <section>
      <h2>{title} ({count})</h2>
      {children}
    </section>
  );
}

<Card title="Quests" count={5}>
  <p>Any JSX can go here.</p>
</Card>`,
        },
        tryIt: 'Write a `Button` with a `label` that defaults to "OK", then render it with and without the prop.',
      },
      {
        title: 'Lists and keys',
        body: `Turn an array into elements with \`.map()\`. Each item needs a unique \`key\` on the outermost element, so React can tell which item is which between renders.

Use a stable id from your data, such as the user's database id. The array index is risky when the list can be reordered, filtered or inserted into: the key stays with the position, so state and DOM (a typed input, a checked box) end up attached to the wrong item.`,
        code: {
          lang: 'tsx',
          src: `<ul>
  {users.map((user) => (
    <li key={user.id}>{user.name}</li>
  ))}
</ul>`,
        },
      },
      {
        title: 'Conditions and events',
        body: `To render something only when a condition is true, use \`&&\`. To choose between two things, use a ternary. Watch out for \`count && …\`: when \`count\` is 0, React prints the 0.

Event handlers receive a function, not a call. \`onClick={handleClick}\` runs on click. \`onClick={handleClick()}\` runs during render, which is a very common bug. To pass an argument, wrap it in an arrow function.`,
        code: {
          lang: 'tsx',
          src: `{isAdmin && <AdminPanel />}
{user ? <Profile user={user} /> : <LoginLink />}

<button onClick={handleClick}>Save</button>
<button onClick={() => remove(user.id)}>Delete</button>`,
        },
      },
      {
        title: 'Purity and lifting state up',
        body: `A pure component returns the same output for the same props and state, and causes no side effects while rendering. No fetching, no writing to outside variables, no changing props. React relies on this to render whenever it likes.

When two siblings need the same data, move the state to their closest common parent. The parent passes the value down to one and a setter function to the other. This is called lifting state up.`,
        code: {
          lang: 'tsx',
          src: `function Search() {
  const [query, setQuery] = useState('');
  return (
    <>
      <SearchBox value={query} onChange={setQuery} />
      <Results query={query} />
    </>
  );
}`,
        },
        tryIt: 'Give two sibling components a shared counter by moving `useState` into their parent.',
      },
    ],
    mistakes: [
      'Writing `onClick={save()}` instead of `onClick={save}`.',
      'Using the array index as a key in a list that can change order.',
      'Changing a prop or an outside variable while rendering.',
    ],
    recap: [
      'Components are functions with uppercase names; JSX compiles to function calls that create elements.',
      'Props are read-only and flow down; `children` is the nested JSX.',
      'Every list item needs a stable, unique `key`, usually its id.',
      'Keep rendering pure, and lift shared state to the closest common parent.',
    ],
  },
  'frontend/state': {
    goal: 'Give components memory with hooks, sync them with the outside world, and know when you need no effect at all.',
    steps: [
      {
        title: 'useState',
        body: `\`useState\` returns an array with two things: the current value and a setter. Calling the setter asks React to render again with the new value.

The value is fixed for the whole render. Calling \`setCount(count + 1)\` twice in one handler gives 1, not 2, because both calls see \`count\` as 0. Pass a function to build on the latest value.

If the first value is expensive to compute, pass a function too: \`useState(() => compute())\` runs it only for the first render.

React 18 batches updates: several setters in one handler, timeout or promise cause a single re-render.`,
        code: {
          lang: 'tsx',
          src: `const [count, setCount] = useState(0);

setCount(count + 1);
setCount(count + 1);        // still 1: both read 0

setCount((c) => c + 1);
setCount((c) => c + 1);     // 2: each builds on the last`,
        },
      },
      {
        title: 'Never mutate, and derive what you can',
        body: `React compares the old and new value by reference. \`items.push(x); setItems(items)\` hands back the same array, so React may skip the render. Create a new array or object instead.

Do not store what you can calculate. If you have \`items\` and \`query\`, compute the filtered list during render. A second state for it would only get out of step. If the calculation is slow, \`useMemo\` caches the result until one of its dependencies changes.`,
        code: {
          lang: 'tsx',
          src: `setItems([...items, newItem]);
setItems(items.filter((i) => i.id !== id));
setUser({ ...user, name: 'Grace' });

const visible = items.filter((i) => i.name.includes(query));
const sorted = useMemo(() => slowSort(visible), [visible]);`,
        },
      },
      {
        title: 'useEffect: sync with the outside',
        body: `An effect runs after rendering. Use it to synchronise with something outside React: a WebSocket, a timer, a browser API. You do not need it to compute values or to handle a click.

The dependency array tells React when to re-run the effect. \`[]\` means only after the first render (mount). \`[roomId]\` means after the first render and whenever \`roomId\` changes. With no array, it runs after every render.

The function you return is the cleanup. React calls it before the effect re-runs and when the component unmounts.`,
        code: {
          lang: 'tsx',
          src: `useEffect(() => {
  const socket = new WebSocket(\`wss://chat.example.com/\${roomId}\`);
  socket.onmessage = (e) => addMessage(e.data);
  return () => socket.close();
}, [roomId]);`,
        },
        tryIt: 'Build a clock with `setInterval` in an effect, and clear the interval in the cleanup.',
      },
      {
        title: 'Fetching safely in an effect',
        body: `An effect must return a cleanup function or nothing. An \`async\` function returns a Promise, so do not pass one to \`useEffect\` directly: define it inside and call it.

Responses can also arrive out of order. If \`userId\` changes from 1 to 2, the slow answer for 1 could overwrite the answer for 2. Ignore the old result with a flag set in the cleanup, or abort the request with an \`AbortController\`. \`userId\` belongs in the dependency array, because the effect reads it.`,
        code: {
          lang: 'tsx',
          src: `useEffect(() => {
  let ignore = false;
  async function load() {
    const res = await fetch(\`/api/users/\${userId}\`);
    const data = await res.json();
    if (!ignore) setUser(data);
  }
  load();
  return () => { ignore = true; };
}, [userId]);`,
        },
      },
      {
        title: 'More hooks, and when to use them',
        body: `- \`useRef\` holds a mutable value that survives renders without causing one when it changes. It also gives you a DOM element, for example to focus an input.
- \`useReducer\` suits state with several related values and many kinds of updates: all the changes live in one function.
- \`useContext\` reads the nearest value of a context, so you don't pass props through every level.
- \`useId\` creates a unique, stable id, for pairing a \`<label>\` with its input.`,
        code: {
          lang: 'tsx',
          src: `const inputRef = useRef<HTMLInputElement>(null);
const id = useId();

<label htmlFor={id}>Name</label>
<input id={id} ref={inputRef} />
<button onClick={() => inputRef.current?.focus()}>Edit</button>`,
        },
      },
      {
        title: 'Rules of hooks and custom hooks',
        body: `Call hooks only at the top level of a component or of another hook, never inside a condition, loop or handler. React matches each hook to its state by call order, so the order must be the same on every render.

A custom hook is a function that uses other hooks. Its name must start with \`use\`, so React's lint rules can check it. It shares logic, not state: every component that calls it gets its own copy.`,
        code: {
          lang: 'tsx',
          src: `function useDebounce<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}`,
        },
        tryIt: 'Write `useLocalStorage(key, initial)` that works like `useState` but remembers the value after a refresh.',
      },
    ],
    mistakes: [
      'Mutating an array or object and passing the same reference to the setter.',
      'Using an effect to copy props or state into more state, instead of computing during render.',
      'Leaving a value the effect reads out of its dependency array.',
    ],
    recap: [
      'Use `setX((prev) => …)` when the new value depends on the old one.',
      'Effects synchronise with external systems; return a cleanup function.',
      'Compute derived values during render; `useMemo` is for measured slowness.',
      'Hooks go at the top level, and custom hooks start with `use`.',
    ],
  },
  'frontend/routing-data': {
    goal: 'Give every screen a URL, and load server data with caching instead of hand-written effects.',
    steps: [
      {
        title: 'Client-side routes',
        body: `React Router maps URLs to components. \`<Link to="/about">\` changes the URL and swaps the component in the browser, while \`<a href="/about">\` reloads the whole page and loses your state.

\`:id\` in a path is a route parameter: a dynamic segment you read with \`useParams\`. A route with \`path="*"\` matches anything the others did not, which makes it the 404 page. Inside a parent route, \`<Outlet />\` marks where the matched child is rendered, so a shared layout is written once.`,
        code: {
          lang: 'tsx',
          src: `<Routes>
  <Route path="/" element={<Layout />}>
    <Route index element={<Home />} />
    <Route path="users/:id" element={<User />} />
    <Route path="*" element={<NotFound />} />
  </Route>
</Routes>

function Layout() {
  return <><Nav /><Outlet /></>;
}
function User() {
  const { id } = useParams();   // /users/42 -> "42"
  return <p>User {id}</p>;
}`,
        },
      },
      {
        title: 'Navigating and the URL as state',
        body: `\`useNavigate\` returns a function for moving from code, for example after a form is submitted.

Anything a user may want to share or bookmark (a search term, a filter, a page number) belongs in the URL search params, not in \`useState\`. The back button then works too.

The newer data router APIs let a route declare a \`loader\`, which fetches the route's data before it renders.`,
        code: {
          lang: 'tsx',
          src: `const navigate = useNavigate();
const [params, setParams] = useSearchParams();
const q = params.get('q') ?? '';

<input value={q} onChange={(e) => setParams({ q: e.target.value })} />

async function onSubmit() {
  await saveUser();
  navigate('/users');
}`,
        },
      },
      {
        title: 'Hosting a single-page app',
        body: `With normal routes, opening \`/users/42\` directly asks the server for that path. The server must be set to answer every path with \`index.html\`.

GitHub Pages is a static host with no such rewrite, so a deep link gives a 404. \`HashRouter\` avoids the problem by putting the route after a \`#\`: the browser never sends that part to the server.`,
        code: {
          lang: 'text',
          src: `BrowserRouter   https://site.io/app/users/42     server must rewrite to index.html
HashRouter      https://site.io/app/#/users/42   works on any static host`,
        },
      },
      {
        title: 'Server state is different',
        body: `UI state (is the menu open?) belongs to your app. Server state (the user list) is owned by a remote system, can change without you, and can go out of date. So it needs caching, refetching and invalidation.

TanStack Query manages exactly that. The query key identifies the cached data, and a new key triggers a new fetch. In v5, \`isPending\` is true while there is no data yet.

\`staleTime\` is how long data counts as fresh. After that, the library shows the cached data at once and refetches in the background. This pattern is called stale-while-revalidate.`,
        code: {
          lang: 'tsx',
          src: `const { data, isPending, error } = useQuery({
  queryKey: ['users', { q }],
  queryFn: () => fetch(\`/api/users?q=\${q}\`).then((r) => r.json()),
  staleTime: 60_000,
});

if (isPending) return <Spinner />;
if (error) return <p>Something went wrong.</p>;`,
        },
      },
      {
        title: 'Changing data',
        body: `Use \`useMutation\` to create, update or delete. When it succeeds, call \`queryClient.invalidateQueries\` with the key of the related list, which marks it stale and refetches it.

An optimistic update goes one step further: change the UI immediately, as if the request had succeeded, and roll back if it fails. It suits quick, low-risk actions such as a like button.`,
        code: {
          lang: 'tsx',
          src: `const queryClient = useQueryClient();
const addUser = useMutation({
  mutationFn: (user: NewUser) =>
    fetch('/api/users', { method: 'POST', body: JSON.stringify(user) }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
});

<button onClick={() => addUser.mutate({ name: 'Ada' })}>Add</button>`,
        },
        tryIt: 'Build a list with `useQuery`, add an item with `useMutation`, and watch the list refresh itself.',
      },
      {
        title: 'Global client state',
        body: `Start with local state, and lift it when siblings need it. For a value many components read but that rarely changes (theme, current user), Context is enough.

Context is a poor fit for large state that changes rapidly, because every component reading it re-renders on each change. A small store such as Zustand lets each component subscribe to just the piece it needs. It suits UI state shared by distant components, like a sidebar toggle. Redux Toolkit fills the same role in larger apps.`,
        code: {
          lang: 'tsx',
          src: `const useUi = create<{ sidebar: boolean; toggle: () => void }>((set) => ({
  sidebar: false,
  toggle: () => set((s) => ({ sidebar: !s.sidebar })),
}));

const open = useUi((s) => s.sidebar);   // re-renders only when this changes`,
        },
      },
    ],
    mistakes: [
      'Using `<a href>` for internal links, which reloads the app.',
      'Copying fetched data into a global store and keeping it fresh by hand.',
      'Keeping filters in component state, so a shared link shows something else.',
    ],
    recap: [
      '`Link` and `useNavigate` move on the client; `useParams` reads dynamic segments; `Outlet` renders the child route.',
      'Shareable state lives in the URL search params.',
      'TanStack Query handles server state: query keys, `staleTime`, and invalidation after a mutation.',
      'Context for small, slow-changing values; a store such as Zustand for shared UI state.',
    ],
  },
  'frontend/styling-perf': {
    goal: 'Style components without clashes, make them usable for everyone, and speed them up based on measurements.',
    steps: [
      {
        title: 'Three ways to style',
        body: `- CSS Modules: write normal CSS in \`Card.module.css\`. The build renames each class to a unique, locally scoped name, so two \`.title\` classes never clash.
- Tailwind CSS: small utility classes (\`p-4\`, \`flex\`) you compose right in the markup.
- CSS-in-JS: styles written in JavaScript next to the component.

All three solve the same problem: global CSS names collide as an app grows. Pick one per project.`,
        code: {
          lang: 'tsx',
          src: `import styles from './Card.module.css';
<h2 className={styles.title}>CSS Modules</h2>   // becomes e.g. "Card_title__x7Yk2"

<h2 className="text-xl font-bold p-4">Tailwind</h2>`,
        },
      },
      {
        title: 'Accessible by default',
        body: `The first rule of ARIA: do not use ARIA if a native HTML element already does the job. A \`<button>\` is focusable, works with Enter and Space, and announces itself. A \`<div onClick>\` does none of that.

Dialogs need focus management. Focus moves into the dialog when it opens and returns to the button that opened it when it closes. The native \`<dialog>\` element with \`showModal()\` gives you most of this, including Escape and an inert page behind.

Some people feel sick from movement. The \`prefers-reduced-motion\` media query tells you they asked for less, so reduce or remove animations.`,
        code: {
          lang: 'css',
          src: `@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}`,
        },
        tryIt: 'Put the mouse aside and use your page with Tab, Enter and Escape only. Fix the first thing you cannot reach.',
      },
      {
        title: 'Core Web Vitals',
        body: `Google's three page-experience numbers:

- LCP (Largest Contentful Paint): how soon the largest image or text block appears.
- INP (Interaction to Next Paint): how quickly the page responds to clicks, taps and keys.
- CLS (Cumulative Layout Shift): how much the layout jumps. A common cause is images without \`width\` and \`height\`, because the browser cannot reserve space for them.

AVIF and WebP images are usually much smaller than PNG or JPEG at similar quality, which helps LCP directly.`,
        code: {
          lang: 'html',
          src: `<picture>
  <source srcset="hero.avif" type="image/avif" />
  <source srcset="hero.webp" type="image/webp" />
  <img src="hero.jpg" width="1200" height="600" alt="A knight on a hill" />
</picture>`,
        },
      },
      {
        title: 'Ship less JavaScript',
        body: `\`React.lazy\` puts a component in its own chunk, downloaded only when it is first rendered. \`<Suspense>\` shows a fallback while that code loads. Routes are the natural place to split.

Tree shaking removes exports nobody imports from the final bundle, and it works with ES module imports. A bundle analyzer draws your bundles as a map, so you can see which modules take the space.`,
        code: {
          lang: 'tsx',
          src: `const Admin = lazy(() => import('./pages/Admin'));

<Suspense fallback={<Spinner />}>
  <Admin />
</Suspense>`,
        },
      },
      {
        title: 'Measure, then memoise',
        body: `Use Lighthouse for page loading, and the React DevTools Profiler to see which components rendered, why, and how long they took. Only then reach for a fix:

- \`React.memo\` skips a component when its props are shallowly equal to the last ones.
- \`useMemo\` caches an expensive calculation that you have measured.
- List virtualisation renders only the visible rows of a very long list.`,
        code: {
          lang: 'tsx',
          src: `const Row = memo(function Row({ user }: { user: User }) {
  return <li>{user.name}</li>;
});`,
        },
      },
      {
        title: 'Keep typing smooth',
        body: 'Sometimes a slow update cannot be avoided, such as filtering thousands of rows on each keystroke. `startTransition` marks an update as non-urgent, so React keeps the input responsive and finishes the slow part when it can. `useDeferredValue` does the same for a value you receive.',
        code: {
          lang: 'tsx',
          src: `const [query, setQuery] = useState('');
const deferredQuery = useDeferredValue(query);

<input value={query} onChange={(e) => setQuery(e.target.value)} />
<BigList filter={deferredQuery} />`,
        },
        tryIt: 'Run Lighthouse on one of your pages, fix the top suggestion, and run it again.',
      },
    ],
    mistakes: [
      'Wrapping everything in `useMemo` and `memo` before measuring.',
      'Adding `role="button"` to a `<div>` instead of using `<button>`.',
      'Leaving `width` and `height` off images, so the page jumps as they load.',
    ],
    recap: [
      'CSS Modules scope class names; Tailwind composes utility classes.',
      'Native elements first, ARIA second; move focus into dialogs and back.',
      'LCP is loading, INP is responsiveness, CLS is layout stability.',
      'Split routes with `React.lazy` and `Suspense`, and profile before memoising.',
    ],
  },
};
