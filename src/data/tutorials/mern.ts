import type { Tutorial } from '../../types';

export const MERN: Record<string, Tutorial> = {
  'mern/mongoose': {
    goal: 'Model data in MongoDB with Mongoose: schemas, validation, relations and indexes.',
    steps: [
      {
        title: 'Connect to a database',
        body: `MongoDB stores BSON documents, grouped in collections. MongoDB Atlas is its managed cloud service, with a free cluster that is enough to learn on.

\`mongoose.connect\` returns a promise, so await it before you use the models. If the connection times out from your laptop, the usual reason is that your IP address is not in Atlas's Network Access list.`,
        code: {
          lang: 'js',
          caption: 'db.js',
          src: `import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI);
console.log('connected');`,
        },
      },
      {
        title: 'Schemas and models',
        body: `MongoDB itself accepts any shape. A Mongoose schema adds structure, types and validation. If you define no \`_id\`, Mongoose adds one of type \`ObjectId\`. With \`timestamps: true\`, it keeps \`createdAt\` and \`updatedAt\` up to date.

\`mongoose.model('User', userSchema)\` returns the model: the class you use to create and find documents. It uses the collection \`users\`.`,
        code: {
          lang: 'js',
          caption: 'models/user.js',
          src: `import { model, Schema } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: [true, 'Name is required'] },
  email: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true });

export const User = model('User', userSchema);`,
        },
      },
      {
        title: 'Validation and its gaps',
        body: `\`required\` can take a message as its second item. \`enum\` accepts only the listed values.

Two surprises:

- \`unique: true\` is not a validator. It creates a unique index in MongoDB, and a duplicate gives a database error (code 11000).
- Update queries such as \`findByIdAndUpdate\` skip the validators, unless you pass \`runValidators: true\`.`,
        code: {
          lang: 'js',
          src: `await User.create({ name: 'Ada', email: 'ada@example.com' });

await User.findByIdAndUpdate(id, { role: 'king' }, { runValidators: true, new: true });
// ValidationError: \`king\` is not a valid enum value`,
        },
        tryIt: 'Create two users with the same email, catch the error, and check `err.code === 11000`.',
      },
      {
        title: 'Embed or reference',
        body: `Embed what belongs to the parent and stays small, such as a user's two or three addresses. Reference what is shared or keeps growing, such as posts.

A reference stores an \`ObjectId\`, and \`ref\` names the model it points to. \`populate()\` then replaces the id with the real document. The second argument limits the fields.`,
        code: {
          lang: 'js',
          src: `const postSchema = new Schema({
  title: String,
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
});
const Post = model('Post', postSchema);

const posts = await Post.find().populate('author', 'name');
posts[0].author.name;       // "Ada" (only name and _id were loaded)`,
        },
      },
      {
        title: 'Speed: indexes and lean',
        body: `Index the fields you search by. \`1\` means ascending and \`-1\` descending.

A query normally returns full Mongoose documents, with methods and change tracking. If you only want to read, \`.lean()\` returns plain objects, which is faster.`,
        code: {
          lang: 'js',
          src: `postSchema.index({ author: 1, createdAt: -1 });

const latest = await Post.find({ author: id }).sort({ createdAt: -1 }).limit(20).lean();`,
        },
      },
      {
        title: 'Hooks and virtuals',
        body: `A \`pre('save')\` hook runs before a document is saved. It is a common place to hash a password. A virtual is a computed property that is not stored in the database.`,
        code: {
          lang: 'js',
          src: `userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.virtual('fullName').get(function () {
  return \`\${this.firstName} \${this.lastName}\`;
});`,
        },
      },
    ],
    mistakes: [
      'Expecting `unique` to behave like a validator.',
      'Updating without `runValidators: true`.',
      'Calling `populate()` in a loop instead of on the query.',
    ],
    recap: [
      'A schema gives structure and validation; a model creates and finds documents.',
      'Embed small, owned data; reference the rest with `ref` and `populate()`.',
      '`unique` builds an index, and updates skip validators by default.',
      'Index what you query, and use `.lean()` for reading.',
    ],
  },
  'mern/mern-wiring': {
    goal: 'Connect React, Express and MongoDB into one app, with a login that is safe.',
    steps: [
      {
        title: 'One repository, two packages',
        body: `A clear layout has a \`client\` and a \`server\` folder, each with its own \`package.json\`. Code used by both, such as types and validation schemas, goes in \`shared\`.

Sharing one Zod schema gives you a single source of truth: the form and the API check the same rules, and TypeScript derives the type from it.`,
        code: {
          lang: 'ts',
          src: `// quest-app/  client/ (Vite + React)   server/ (Express)   shared/

// shared/post.ts
import { z } from 'zod';
export const NewPost = z.object({ title: z.string().min(1).max(200), body: z.string() });
export type NewPost = z.infer<typeof NewPost>;`,
        },
      },
      {
        title: 'The dev proxy',
        body: `In development, Vite runs on port 5173 and Express on 3000: two origins, so the browser applies CORS. Vite can forward calls instead. Your code uses the relative path \`/api/posts\`, the browser sees one origin, and the same code works in production.

Only variables that start with \`VITE_\` reach the browser, so never put a secret in one.`,
        code: {
          lang: 'ts',
          caption: 'client/vite.config.ts',
          src: `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
});`,
        },
      },
      {
        title: 'Sending data',
        body: `\`fetch\` does not turn an object into JSON. Pass a plain object, and the server receives the text \`[object Object]\`. Use \`JSON.stringify\` and set the \`Content-Type\`.

On the server, \`express.json()\` fills \`req.body\`. Without it, the body is \`undefined\`.`,
        code: {
          lang: 'ts',
          src: `await fetch('/api/posts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Hello', body: 'World' }),
});

// server
app.use(express.json());
app.post('/api/posts', requireUser, async (req, res) => {
  const input = NewPost.parse(req.body);
  res.status(201).json(await Post.create({ ...input, author: req.userId }));
});`,
        },
      },
      {
        title: 'Login with a cookie',
        body: `Hash passwords with bcrypt or argon2: slow, salted, one-way. After a login, put the JWT in an \`httpOnly\` cookie, so a script injected into the page cannot read it. Add \`secure\` and \`sameSite\`.

\`cookie-parser\` makes cookies available as \`req.cookies\`. A missing or invalid token gets a 401.`,
        code: {
          lang: 'ts',
          src: `app.use(cookieParser());

app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET!, { expiresIn: '15m' });
  res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'lax' }).json({ name: user.name });
});

function requireUser(req, res, next) {
  try { req.userId = jwt.verify(req.cookies.token, process.env.JWT_SECRET!).sub; next(); }
  catch { res.sendStatus(401); }
}`,
        },
      },
      {
        title: 'Refreshing, and other origins',
        body: `Access tokens are short-lived. When a request gets a 401, call a refresh endpoint and try the request once more.

If the API is on another origin, \`fetch\` leaves cookies out unless you set \`credentials: 'include'\`. The server must then allow credentials for exactly your origin.`,
        code: {
          lang: 'ts',
          src: `async function api(url: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const res = await fetch(url, { ...init, credentials: 'include' });
  if (res.status === 401 && retry) {
    const refreshed = await fetch('/api/refresh', { method: 'POST', credentials: 'include' });
    if (refreshed.ok) return api(url, init, false);
  }
  return res;
}

// server, only if the origins differ
app.use(cors({ origin: 'https://myapp.com', credentials: true }));`,
        },
      },
      {
        title: 'Protecting pages and the API',
        body: `On the client, wrap private pages in a component that redirects visitors who are not signed in. That is for comfort, not security: anyone can call your API directly. The server must check every request, even if the button is hidden.

Finish with the standard middleware: \`helmet\` sets security headers, \`express-rate-limit\` slows down password guessing, and an error handler with four parameters goes last.`,
        code: {
          lang: 'tsx',
          src: `function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

<Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />

// server
app.use(helmet());
app.use('/api/login', rateLimit({ windowMs: 15 * 60_000, limit: 10 }));
app.use((err, req, res, next) => res.status(500).json({ message: 'Something went wrong' }));`,
        },
        tryIt: 'Copy a request from your app as cURL, remove the cookie, and check that the API answers 401.',
      },
    ],
    mistakes: [
      'Passing a plain object as the body of `fetch`.',
      'Storing the token in `localStorage`.',
      'Relying on hidden buttons for security.',
    ],
    recap: [
      'A dev proxy gives one origin, so relative URLs work everywhere.',
      'Share Zod schemas between client and server.',
      'Keep the JWT in an `httpOnly`, `secure`, `sameSite` cookie.',
      'The server checks permissions on every request.',
    ],
  },
  'mern/mern-deploy': {
    goal: 'Put all three parts online, with the right settings and no leaked secrets.',
    steps: [
      {
        title: 'Where each part lives',
        body: `- Frontend: a build of static files. Host it on a CDN-backed service such as Vercel or Netlify.
- API: a running Node process. Use Render, Railway or Fly.
- Database: MongoDB Atlas.

Kept apart, the frontend and the API can scale and be cached independently.`,
        code: {
          lang: 'text',
          src: `browser -> Vercel (static React files)
        -> Render (Express API) -> Atlas (MongoDB)`,
        },
      },
      {
        title: 'Getting the API ready',
        body: `The host chooses the port, so read it from \`process.env.PORT\`. Start with plain \`node server.js\`, not with a watcher such as nodemon. Set \`NODE_ENV=production\`: Express and many packages then run faster and hide error details.

Add \`GET /health\`. The platform calls it to check that the service is up.

On free plans the service sleeps when idle, so the first request after a pause takes many seconds.`,
        code: {
          lang: 'js',
          caption: 'server.js',
          src: `app.get('/health', (req, res) => res.json({ ok: true }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(\`API on \${port}\`));

// package.json:  "start": "node server.js"`,
        },
      },
      {
        title: 'Getting the frontend ready',
        body: `Vite writes variables that start with \`VITE_\` into the JavaScript at build time. \`VITE_API_URL\` tells the app where the API is. Because the files are public, a secret in such a variable is public too. After changing one, build again.

A single-page app has only one HTML file. Reloading \`/profile\` gives a 404, until you add a rewrite that answers every unknown path with \`index.html\`.`,
        code: {
          lang: 'json',
          caption: 'vercel.json',
          src: `{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}`,
        },
        tryIt: 'Open a deep link of your deployed app in a new tab. If you get a 404, add the rewrite.',
      },
      {
        title: 'Connecting them',
        body: `Allow only your real frontend origin in CORS. For requests with JSON or other methods, the browser first sends a preflight: an \`OPTIONS\` request that asks whether the real one is allowed.

If frontend and API are on different sites, the login cookie needs \`SameSite=None; Secure\`. A shared domain (\`app.example.com\` and \`api.example.com\`) avoids that.

If Atlas refuses the connection, check Network Access: the API host's outgoing addresses must be allowed.`,
        code: {
          lang: 'js',
          src: `app.use(cors({ origin: 'https://quest.vercel.app', credentials: true }));

res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'none' });`,
        },
      },
      {
        title: 'Settings and secrets',
        body: `The connection string and the JWT secret live in the host's environment variables. Never commit \`.env\`: everyone with access to the repository or its history could use them. If it happens, rotate the secret first, then clean up.

Use a separate database for production. Otherwise a test on your laptop can damage or leak real users' data.`,
        code: {
          lang: 'shell',
          caption: '.env.example',
          src: `MONGODB_URI=mongodb+srv://user:password@cluster.example.mongodb.net/quest-dev
JWT_SECRET=change-me
CLIENT_ORIGIN=http://localhost:5173`,
        },
      },
      {
        title: 'Automatic deploys, or Compose',
        body: `Connect the host to your repository, and every push to \`main\` goes live: continuous deployment. Let CI run the tests first.

The alternative is one server with Docker Compose: client, server and database in one file. You control everything, and you also look after updates and backups.`,
        code: {
          lang: 'yaml',
          caption: 'compose.yaml',
          src: `services:
  client:
    build: ./client
    ports: ["80:80"]
  server:
    build: ./server
    env_file: .env
    depends_on: [db]
  db:
    image: mongo:8
    volumes: [data:/data/db]
volumes:
  data:`,
        },
      },
    ],
    mistakes: [
      'Hard-coding the port on a hosted service.',
      'Allowing every origin in CORS together with cookies.',
      'Putting a secret in a `VITE_` variable.',
    ],
    recap: [
      'Static host for React, Node host for the API, Atlas for the data.',
      'Read `PORT` from the environment, and rewrite unknown paths to `index.html`.',
      'Allow only your frontend in CORS; across sites, cookies need `SameSite=None; Secure`.',
      'Separate databases and secrets per environment.',
    ],
  },
};
