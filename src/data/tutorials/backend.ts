import type { Tutorial } from '../../types';

export const BACKEND: Record<string, Tutorial> = {
  'backend/node': {
    goal: 'Run JavaScript outside the browser, read files without blocking, and configure an app safely.',
    steps: [
      {
        title: 'What Node is',
        body: `Node.js combines two parts. V8, Chrome's engine, executes your JavaScript. libuv provides the event loop and asynchronous input and output (files, network) on every operating system.

For production, use an LTS (long-term support) release: it keeps getting fixes for an extended period. \`node --version\` shows what you have.

Modern Node includes things that used to need packages. \`fetch\` has been built in since Node 18, and \`node --test\` runs tests with the built-in test runner.`,
        code: {
          lang: 'shell',
          src: `node --version
node app.js
node --watch app.js    # restart when files change
node --test            # run the built-in test runner`,
        },
      },
      {
        title: 'Modules and paths',
        body: `There are two module systems. ES modules use \`import\` and \`export\`, and are the standard. CommonJS uses \`require\` and \`module.exports\`, and is common in older code. Set \`"type": "module"\` in \`package.json\` to use ES modules.

The \`node:\` prefix says that a module is built into Node, not installed from npm.

Build paths with \`path.join\`, which uses the correct separator for each operating system. In an ES module, \`import.meta.dirname\` is the folder of the current file.`,
        code: {
          lang: 'js',
          src: `import fs from 'node:fs/promises';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'data', 'users.json');
const users = JSON.parse(await fs.readFile(file, 'utf8'));`,
        },
      },
      {
        title: 'Do not block the event loop',
        body: `Your JavaScript runs on one main thread that serves every request. While Node waits for a file or a database, it can handle other requests. That only works if you use the asynchronous APIs.

\`fs.readFileSync\` stops everything: no other request is handled until the file is read. It is fine in a start-up script, and wrong in a request handler.

Heavy calculations block too. Move CPU-heavy work, such as resizing images, to worker threads.`,
        code: {
          lang: 'js',
          src: `// in a request handler
const bad = fs.readFileSync('big.json', 'utf8');              // blocks everyone
const good = await fs.promises.readFile('big.json', 'utf8');  // others continue`,
        },
      },
      {
        title: 'A server without a framework',
        body: 'The built-in `node:http` module is enough for an HTTP server. Frameworks such as Express are layers on top of it.',
        code: {
          lang: 'js',
          caption: 'server.js',
          src: `import http from 'node:http';

const port = Number(process.env.PORT ?? 3000);

http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ path: req.url }));
  })
  .listen(port, () => console.log(\`Listening on \${port}\`));`,
        },
        tryIt: 'Run this server, open `http://localhost:3000/hello`, then add a different answer for `/time`.',
      },
      {
        title: 'Buffers and streams',
        body: `A \`Buffer\` is a fixed-size piece of raw binary data, such as the bytes of an image.

Reading a 2 GB file in one go needs 2 GB of memory. A stream handles it in small chunks instead, so memory use stays low. \`pipeline\` connects streams and handles their errors.`,
        code: {
          lang: 'js',
          src: `import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

await pipeline(createReadStream('big.log'), createGzip(), createWriteStream('big.log.gz'));`,
        },
      },
      {
        title: 'Configuration and secrets',
        body: `The twelve-factor app guidelines say to keep configuration in the environment, not in the code. The same build then runs anywhere. Read it from \`process.env\`, where every value is a \`string\` or \`undefined\`, so convert numbers yourself and check what is required.

Passwords and API keys never belong in the code. Locally, keep them in a \`.env\` file that Git ignores. In production, use environment variables or a secret manager.

If something required is missing, stop at once: \`process.exit(1)\` ends the process with a failure status, and 0 means success.`,
        code: {
          lang: 'js',
          src: `const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is missing');
  process.exit(1);
}`,
        },
      },
    ],
    mistakes: [
      'Using `readFileSync` or a long loop inside a request handler.',
      'Treating `process.env.PORT` as a number: it is a string or `undefined`.',
      'Committing a `.env` file.',
    ],
    recap: [
      'V8 runs the JavaScript; libuv provides the event loop and async I/O.',
      'Prefer ES modules and the `node:` prefix for built-in modules.',
      'Never block the event loop: async file APIs, streams for big files, worker threads for CPU work.',
      'Configuration and secrets come from the environment.',
    ],
  },
  'backend/rest': {
    goal: 'Design an API that other developers can guess: clear URLs, the right methods, honest status codes.',
    steps: [
      {
        title: 'Resources are nouns',
        body: `A URL names a thing, and the HTTP method says what to do with it. So it is \`GET /users/5\`, not \`/getUser?id=5\`.

Use plurals for collections, ids for single items, and nesting for things that belong to something: \`/users/42/orders\`. Filter, sort and search with query parameters.`,
        code: {
          lang: 'http',
          src: `GET    /users                     list users
GET    /users/5                   one user
GET    /users/42/orders           orders of user 42
GET    /products?category=books   filtered list
POST   /users                     create
DELETE /users/5                   remove`,
        },
      },
      {
        title: 'Methods and idempotency',
        body: `- \`GET\` reads and changes nothing.
- \`POST\` creates.
- \`PUT\` replaces the whole resource.
- \`PATCH\` changes only the fields you send, such as just the email address.
- \`DELETE\` removes.

A request is idempotent if repeating it leaves the server in the same state. \`GET\`, \`PUT\` and \`DELETE\` are. Delete a user twice and the result is the same: the user is gone. \`POST\` is not, so a retried payment could charge twice.

For that case, the client sends an idempotency key: a unique value per operation. The server remembers it and does not repeat the work.`,
        code: {
          lang: 'http',
          src: `POST /payments HTTP/1.1
Idempotency-Key: 7f9c2ba4-e88f
Content-Type: application/json

{ "amount": 5000, "currency": "usd" }`,
        },
      },
      {
        title: 'Success codes',
        body: `- \`200 OK\`: here is the result.
- \`201 Created\`: a new resource exists. The \`Location\` header gives its URL.
- \`204 No Content\`: it worked and there is no body, the usual answer to \`DELETE\`.`,
        code: {
          lang: 'http',
          src: `HTTP/1.1 201 Created
Location: /users/43
Content-Type: application/json

{ "id": 43, "name": "Ada" }`,
        },
      },
      {
        title: 'Error codes',
        body: `- \`400 Bad Request\`: the request is malformed, such as invalid JSON.
- \`401 Unauthorized\`: not authenticated. We do not know who you are.
- \`403 Forbidden\`: we know who you are, and you are not allowed.
- \`404 Not Found\`: that resource does not exist.
- \`422 Unprocessable Content\`: the JSON is fine, but the values are not valid.
- \`429 Too Many Requests\`: you have been rate limited.

Use one JSON shape for every error: the status, a code programs can check, and a message people can read.`,
        code: {
          lang: 'json',
          src: `{
  "status": 422,
  "code": "EMAIL_INVALID",
  "message": "The email address is not valid.",
  "field": "email"
}`,
        },
        tryIt: `Find a public API's docs and look up what it returns for a missing item and for a missing login.`,
      },
      {
        title: 'Pagination',
        body: `Never return a whole table. Pages keep responses small and protect the database.

Offset paging (\`?page=3\`) is simple, but if rows are added while someone is reading, items are repeated or skipped, and large offsets get slow. Cursor paging says "give me 20 after this item", so it stays stable and fast while the data changes.`,
        code: {
          lang: 'http',
          src: `GET /posts?limit=20&cursor=eyJpZCI6MTIwfQ

{ "items": [ ... ], "nextCursor": "eyJpZCI6MTAwfQ" }`,
        },
      },
      {
        title: 'Stateless, versioned, documented',
        body: `REST APIs are stateless: each request carries everything needed to answer it, including the login token. The server keeps no client session between requests, so any server can answer any request.

Once others use your API, removing or renaming a field breaks them. Put a version in the URL (\`/v1/\`), and ship breaking changes as \`/v2/\` while old clients keep working.

OpenAPI is a machine-readable description of a REST API. From one file, tools generate documentation, typed clients and tests.`,
        code: {
          lang: 'yaml',
          caption: 'openapi.yaml',
          src: `openapi: 3.1.0
info: { title: Quest API, version: 1.0.0 }
paths:
  /v1/users/{id}:
    get:
      summary: Get one user
      responses:
        '200': { description: The user }
        '404': { description: No such user }`,
        },
      },
    ],
    mistakes: [
      'Verbs in URLs, such as `/createUser`.',
      'Returning `200` with an error message in the body.',
      'Mixing up 401 (who are you?) and 403 (you may not).',
    ],
    recap: [
      'Nouns in URLs, methods for actions, query parameters for filtering.',
      '`GET`, `PUT` and `DELETE` are idempotent; `POST` needs an idempotency key to be retried safely.',
      '201 with `Location` after creating, 204 after deleting, 4xx when the client is wrong.',
      'Paginate lists, version the API, and describe it with OpenAPI.',
    ],
  },
  'backend/express': {
    goal: 'Build an HTTP API with Express: routes, middleware, validated input and one place for errors.',
    steps: [
      {
        title: 'Routes and the request',
        body: `\`app.listen(3000)\` starts the server on port 3000. Each route pairs a method and path with a handler that receives the request and response.

Input arrives in three places: \`req.params\` for path segments such as \`:id\`, \`req.query\` for what follows the \`?\`, and \`req.body\` for the body.

Answer with \`res.json()\`. Set a status first with \`res.status(201).json(data)\`. \`res.redirect('/login')\` sends a 302, telling the client to request \`/login\`.`,
        code: {
          lang: 'js',
          caption: 'server.js',
          src: `import express from 'express';
const app = express();

app.get('/users/:id', (req, res) => {
  res.json({ id: req.params.id });       // /users/42 -> "42"
});
app.get('/search', (req, res) => {
  res.json({ page: req.query.page });    // /search?page=2 -> "2"
});

app.listen(3000, () => console.log('http://localhost:3000'));
// node --env-file=.env server.js   loads .env without a package`,
        },
      },
      {
        title: 'Middleware',
        body: `Middleware are functions \`(req, res, next)\` that run in order, from top to bottom. Each one either sends a response or calls \`next()\` to pass control on. If it does neither, the request hangs until the client gives up.

Middleware suits anything many routes need: logging, login checks, parsing.`,
        code: {
          lang: 'js',
          src: `app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

function requireLogin(req, res, next) {
  if (!req.headers.authorization) return res.status(401).json({ message: 'Log in first' });
  next();
}
app.get('/me', requireLogin, (req, res) => res.json({ ok: true }));`,
        },
      },
      {
        title: 'The standard middleware',
        body: `- \`express.json()\` parses JSON bodies. If \`req.body\` is \`undefined\` after you POST JSON, this is what is missing, or it comes after the route.
- \`express.static('public')\` serves the files in a folder.
- \`cors()\` adds the headers that let approved browser origins call your API.
- \`helmet()\` sets common security headers.`,
        code: {
          lang: 'js',
          src: `import cors from 'cors';
import helmet from 'helmet';

app.use(helmet());
app.use(cors({ origin: 'https://myapp.com' }));
app.use(express.json());
app.use(express.static('public'));`,
        },
      },
      {
        title: 'One router per resource',
        body: '`express.Router()` is a small group of routes that you mount on a path. It keeps `server.js` short and each resource in its own file.',
        code: {
          lang: 'js',
          caption: 'routes/users.js',
          src: `import { Router } from 'express';
export const users = Router();

users.get('/', listUsers);          // GET  /users
users.post('/', createUser);        // POST /users
users.get('/:id', getUser);         // GET  /users/42

// server.js
app.use('/users', users);`,
        },
        tryIt: 'Split a small API into two routers, `users` and `posts`, and mount both.',
      },
      {
        title: 'Validate every input',
        body: `Checks in the browser help users, but they protect nothing: anyone can call your API directly with a script. The server must validate every request.

Describe the expected shape with a library such as Zod. \`safeParse\` returns a result instead of throwing, so you can answer 400 with the details.`,
        code: {
          lang: 'js',
          src: `import { z } from 'zod';

const NewUser = z.object({ email: z.string().email(), age: z.number().int().min(13) });

app.post('/users', async (req, res) => {
  const result = NewUser.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ errors: result.error.issues });
  }
  const user = await db.createUser(result.data);
  res.status(201).json(user);
});`,
        },
      },
      {
        title: 'One error handler',
        body: `An error handler is middleware with exactly four parameters, \`(err, req, res, next)\`. That is how Express recognises it. Register it last, after all routes and other middleware.

One handler keeps error responses consistent and saves you from repeating \`try/catch\` in every route. In Express 5, an async handler that throws or rejects is forwarded there automatically. In Express 4 you had to call \`next(err)\` yourself.

Log the details, but send the client a short message.`,
        code: {
          lang: 'js',
          src: `app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ code: 'SERVER_ERROR', message: 'Something went wrong' });
});`,
        },
      },
    ],
    mistakes: [
      'Forgetting `next()`, so the request never finishes.',
      'Registering the error handler before the routes.',
      'Trusting data because the form already checked it.',
    ],
    recap: [
      'Params, query and body hold the input; `res.status().json()` answers.',
      'Middleware runs in order and must respond or call `next()`.',
      'Use `express.json()`, `cors()`, `helmet()` and a `Router` per resource.',
      'Validate with Zod, and finish with one four-parameter error handler.',
    ],
  },
  'backend/auth': {
    goal: 'Know who is calling and what they may do, and store passwords and tokens so that a leak hurts less.',
    steps: [
      {
        title: 'Two different questions',
        body: `Authentication asks who you are: logging in. Authorization asks what you may do: checking whether this user is an admin, or owns this order. A missing or bad login gives 401, and a missing permission gives 403.

RBAC, role-based access control, is the common way to organise permissions. You give people roles, and roles have permissions. Always check on the server.`,
        code: {
          lang: 'js',
          src: `const requireRole = (role) => (req, res, next) => {
  if (!req.user) return res.sendStatus(401);
  if (req.user.role !== role) return res.sendStatus(403);
  next();
};
app.delete('/users/:id', requireRole('admin'), deleteUser);`,
        },
      },
      {
        title: 'Storing passwords',
        body: `Never store a password. Store a hash made by an algorithm built for passwords, such as bcrypt or argon2. They are slow on purpose: a few hundred milliseconds does not matter for one login, but makes guessing billions of passwords very expensive.

A salt is a random value mixed into each password, so two people with the same password get different hashes, and precomputed tables are useless. bcrypt and argon2 add one for you.

When login fails, always say "Wrong email or password". Saying which one was wrong tells an attacker which accounts exist (user enumeration).`,
        code: {
          lang: 'js',
          src: `import bcrypt from 'bcrypt';

const hash = await bcrypt.hash(password, 12);        // sign up: store this
const ok = await bcrypt.compare(password, hash);     // log in
if (!user || !ok) return res.status(401).json({ message: 'Wrong email or password' });`,
        },
      },
      {
        title: 'Sessions or tokens',
        body: `With a session, the server stores a record and the browser holds only its id in a cookie. You can end a login at once by deleting the record.

A JWT is a signed token that holds the data itself. The server needs no lookup, but it is hard to cancel before it expires. The payload is only Base64url-encoded, so anyone can read it: put no secrets in it. The signature protects integrity, proving that nobody changed it.

The signing secret belongs in an environment variable or secret manager. Keep access tokens short-lived (minutes) and use a refresh token to get new ones, which limits the damage if one leaks.`,
        code: {
          lang: 'js',
          src: `import jwt from 'jsonwebtoken';

const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
const payload = jwt.verify(token, process.env.JWT_SECRET);   // throws if changed or expired`,
        },
        tryIt: 'Paste a sample token into jwt.io and read its payload without knowing the secret.',
      },
      {
        title: 'Where the browser keeps it',
        body: `Any script on the page can read \`localStorage\`, so one XSS bug is enough to steal a token stored there. Use a cookie with these attributes:

- \`httpOnly\`: JavaScript cannot read it.
- \`secure\`: it is sent only over HTTPS.
- \`sameSite: 'lax'\`: it is left out of most requests started by other sites, which reduces CSRF risk.

API clients outside the browser usually send the header \`Authorization: Bearer <token>\`. "Bearer" means that whoever holds the token is let in, so protect it like a password.`,
        code: {
          lang: 'js',
          src: `res.cookie('session', sessionId, {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});`,
        },
      },
      {
        title: 'Comparing secrets',
        body: '`a === b` stops at the first different character, so the time it takes leaks how much was right. With many tries, an attacker can work out a token piece by piece. Compare secrets and hashes with `crypto.timingSafeEqual`, which always takes the same time. Both buffers must have the same length.',
        code: {
          lang: 'js',
          src: `import crypto from 'node:crypto';

const a = Buffer.from(receivedSignature, 'hex');
const b = Buffer.from(expectedSignature, 'hex');
const valid = a.length === b.length && crypto.timingSafeEqual(a, b);`,
        },
      },
      {
        title: 'Beyond passwords',
        body: `"Sign in with Google" uses OpenID Connect, an identity layer on top of OAuth 2.0. You never see the Google password.

Multi-factor authentication asks for different kinds of proof: something you know (a password) and something you have (a phone or key). A stolen password alone is no longer enough.

A passkey (WebAuthn) replaces the password with a key pair. The private key stays on your device or in your password manager, and it only works on the real site, so it resists phishing.

Current NIST guidance for passwords: allow long passphrases, block known-breached passwords, and do not force regular changes.`,
        code: {
          lang: 'text',
          src: `Password        something you know         can be guessed, reused, phished
+ MFA code      something you have         much harder to abuse
Passkey         key pair on your device    nothing to type, resists phishing`,
        },
      },
    ],
    mistakes: [
      'Hashing passwords with a fast algorithm such as MD5 or SHA-256.',
      'Putting private data in a JWT payload: it is readable by anyone.',
      'Checking permissions only in the frontend.',
    ],
    recap: [
      'Authentication is who you are; authorization is what you may do.',
      'Hash passwords with bcrypt or argon2, which are slow and salted.',
      'Sessions are easy to revoke; JWTs are signed, readable and should be short-lived.',
      'Keep tokens in `httpOnly`, `secure`, `sameSite` cookies, not in `localStorage`.',
    ],
  },
};
