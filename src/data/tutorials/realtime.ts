import type { Tutorial } from '../../types';

export const REALTIME: Record<string, Tutorial> = {
  'realtime/graphql': {
    goal: 'Ask an API for exactly the data you need, and know what that costs on the server.',
    steps: [
      {
        title: 'One endpoint, your fields',
        body: `In REST, the server decides what each endpoint returns. You often get more than you need (over-fetching), or have to call several endpoints.

A GraphQL API usually has a single endpoint, and the client lists the fields it wants. The answer has the same shape as the query.`,
        code: {
          lang: 'graphql',
          src: `query {
  user(id: 5) {
    name
    posts(last: 3) { title }
  }
}
# { "data": { "user": { "name": "Ada", "posts": [{ "title": "Hello" }] } } }`,
        },
      },
      {
        title: 'The schema',
        body: `The schema defines types: objects with fields, and each field has a type. \`!\` means non-nullable, so \`name: String!\` is never null.

Schema-first means designing this before writing the code behind it, so frontend and backend can agree early.

A client can query the schema itself, which is called introspection. That is how tools offer documentation and autocomplete.`,
        code: {
          lang: 'graphql',
          caption: 'schema.graphql',
          src: `type User {
  id: ID!
  name: String!
  posts(last: Int): [Post!]!
}
type Post { id: ID!  title: String!  author: User! }

type Query { user(id: ID!): User }
type Mutation { createPost(title: String!): Post! }
type Subscription { postCreated: Post! }`,
        },
      },
      {
        title: 'Queries, mutations, subscriptions',
        body: `- A query reads.
- A mutation changes data, and returns what you ask for afterwards.
- A subscription receives updates pushed by the server over a persistent connection.

Arguments such as \`user(id: 5)\` pass input to the server. Use variables for dynamic values: they are sent separately from the query text. A fragment is a reusable set of fields.`,
        code: {
          lang: 'graphql',
          src: `mutation CreatePost($title: String!) {
  createPost(title: $title) { ...PostCard }
}

fragment PostCard on Post { id title }
# variables: { "title": "Hi" }`,
        },
        tryIt: `Open GitHub's GraphQL Explorer and ask for your name and the names of your last five repositories.`,
      },
      {
        title: 'Resolvers and N+1',
        body: `A resolver is a function that returns the data for one field. They are simple to write, and easy to make slow: for 50 posts, the \`author\` resolver runs 50 times and causes 50 queries. This is N+1 again.

DataLoader collects the ids that are requested in the same moment and loads them in one batch.`,
        code: {
          lang: 'js',
          src: `const userLoader = new DataLoader(async (ids) => {
  const users = await db.users.findMany({ where: { id: { in: ids } } });
  return ids.map((id) => users.find((u) => u.id === id));   // same order as ids
});

const resolvers = {
  Query: { user: (_parent, { id }) => userLoader.load(id) },
  Post: { author: (post) => userLoader.load(post.authorId) },
};`,
        },
      },
      {
        title: 'Errors and caching',
        body: `A query can fail in part. The response is then usually status 200 with the \`data\` that worked and an \`errors\` array, so check \`errors\`, not only the status code.

HTTP caches work by URL. Most GraphQL requests are POSTs to one URL, so those caches cannot tell them apart. Clients such as Apollo keep their own cache instead: they store each object once, by type and id (normalised), so data you already have needs no request.`,
        code: {
          lang: 'json',
          src: `{
  "data": { "user": { "name": "Ada", "posts": null } },
  "errors": [{ "message": "Posts are unavailable", "path": ["user", "posts"] }]
}`,
        },
      },
      {
        title: 'Protecting the server',
        body: `Because clients write the queries, one of them can be extremely expensive: posts, their authors, their posts, and so on. On a public API, limit the depth and complexity of a query, and ask for page sizes.

GraphQL pays off when many clients need different data. For a small API with one client, REST is simpler.`,
        code: {
          lang: 'graphql',
          src: `query TooDeep {
  user(id: 1) { posts { author { posts { author { posts { title } } } } } }
}`,
        },
      },
    ],
    mistakes: [
      'Checking only the HTTP status and missing the `errors` array.',
      'Writing resolvers that query once per item.',
      'Publishing an API without a depth limit.',
    ],
    recap: [
      'The client selects the fields; the schema defines what exists.',
      'Queries read, mutations change, subscriptions stream.',
      'DataLoader batches lookups to avoid N+1.',
      'Limit depth and complexity on public APIs.',
    ],
  },
  'realtime/websockets': {
    goal: 'Send updates to the browser the moment they happen, and keep the connection healthy.',
    steps: [
      {
        title: 'From polling to pushing',
        body: `- Polling: the client asks again every few seconds. Simple, but mostly wasted requests.
- Long polling: the server holds the request open until it has news, then the client asks again at once.
- Server-Sent Events (SSE): one open HTTP response, through which the server sends events. One way only.
- WebSockets: a persistent connection where both sides can send at any time.

Use SSE for feeds and notifications. Use WebSockets when the client sends a lot too, such as in a chat, a game or a shared editor.`,
      },
      {
        title: 'Server-Sent Events',
        body: 'SSE is ordinary HTTP with the content type `text/event-stream`. In the browser, `EventSource` listens to it and reconnects by itself when the connection drops.',
        code: {
          lang: 'js',
          src: `// server (Express)
app.get('/events', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  const timer = setInterval(() => res.write(\`data: \${JSON.stringify({ now: Date.now() })}\\n\\n\`), 1000);
  req.on('close', () => clearInterval(timer));
});

// browser
const events = new EventSource('/events');
events.onmessage = (e) => console.log(JSON.parse(e.data));`,
        },
        tryIt: 'Build the clock above, then restart the server and watch the browser reconnect.',
      },
      {
        title: 'WebSockets',
        body: `A WebSocket begins as an HTTP request with an \`Upgrade\` header. The server answers with status 101, and from then on both sides send messages over the same connection. The address starts with \`ws://\`, or \`wss://\` when encrypted, which you should always use in production.

Messages sent while the socket is closed fail. Keep them in a queue in your app, and send them after reconnecting.`,
        code: {
          lang: 'js',
          src: `const socket = new WebSocket('wss://chat.example.com');
const queue = [];

function send(message) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  else queue.push(message);
}
socket.onopen = () => queue.splice(0).forEach(send);
socket.onmessage = (e) => show(JSON.parse(e.data));`,
        },
      },
      {
        title: 'Staying connected',
        body: `Connections die quietly: a laptop sleeps, a proxy closes idle ones. A heartbeat (ping and pong every 30 seconds or so) detects dead connections and keeps live ones open through proxies.

When a connection drops, reconnect with exponential backoff: wait 1, 2, 4, 8 seconds. Add jitter, a random extra, so thousands of clients do not all return at the same moment after a restart.

If a client reads more slowly than you send, the messages pile up in memory. Backpressure means noticing that and slowing down, or dropping messages.`,
        code: {
          lang: 'js',
          src: `function delay(attempt) {
  const base = Math.min(30_000, 1000 * 2 ** attempt);
  return base / 2 + Math.random() * (base / 2);
}`,
        },
      },
      {
        title: 'Socket.IO',
        body: `Socket.IO is a library on top, with its own protocol. It uses WebSockets when possible and falls back to long polling. It is not the same as a plain WebSocket, so both ends must use it.

You get reconnection, and rooms: named groups of sockets you can broadcast to, such as one per chat.`,
        code: {
          lang: 'js',
          src: `io.on('connection', (socket) => {
  socket.on('join', (roomId) => socket.join(roomId));
  socket.on('message', ({ roomId, text }) => {
    io.to(roomId).emit('message', { text });
  });
});`,
        },
      },
      {
        title: 'Scaling and safety',
        body: `Each connection lives on one server. With several servers, a message that arrives at server A must also reach the clients on server B. A shared broker does that, typically Redis pub/sub through an adapter. The long-polling fallback also needs sticky sessions, so a client keeps reaching the same server.

Check who is connecting during the handshake, with a session cookie or a token. If you use cookies, also check the \`Origin\` header. Otherwise a malicious page can open a socket in your user's name, which is called cross-site WebSocket hijacking.`,
        code: {
          lang: 'js',
          src: `import { createAdapter } from '@socket.io/redis-adapter';
io.adapter(createAdapter(pubClient, subClient));

io.use(async (socket, next) => {
  const user = await verifyToken(socket.handshake.auth.token);
  if (!user) return next(new Error('unauthorized'));
  socket.data.user = user;
  next();
});`,
        },
      },
    ],
    mistakes: [
      'Using WebSockets for a simple one-way feed.',
      'Reconnecting at once in a loop after a drop.',
      'Forgetting that broadcasts reach only clients on the same server.',
    ],
    recap: [
      'SSE is one-way over HTTP and reconnects by itself; WebSockets go both ways.',
      'A WebSocket starts with an HTTP upgrade and status 101.',
      'Use heartbeats, and reconnect with backoff and jitter.',
      'Several servers need a shared broker such as Redis.',
    ],
  },
  'realtime/events': {
    goal: 'Move slow work out of the request, and make it survive failures.',
    steps: [
      {
        title: 'Background jobs',
        body: `Sending an email takes a second and may fail. Inside a request, the user waits for it and sees the error. Put the work in a queue instead: the request answers at once, and a worker does the job and can retry it.

Move work to a background job when it is slow, can be retried, or does not need to finish before you answer.

BullMQ keeps its queue in Redis. RabbitMQ and Amazon SQS are other common queues.`,
        code: {
          lang: 'js',
          src: `import { Queue, Worker } from 'bullmq';
const connection = { host: 'localhost', port: 6379 };

const emails = new Queue('emails', { connection });
await emails.add('welcome', { userId: 42 });          // in the request

new Worker('emails', async (job) => {                 // in another process
  await sendWelcomeEmail(job.data.userId);
}, { connection });`,
        },
      },
      {
        title: 'Retries and idempotent jobs',
        body: `Most queues promise at-least-once delivery: a message may arrive twice, for example when a worker crashes just before confirming. So make every job idempotent: running it again gives the same result. Check first whether it was already done.

Retry with exponential backoff, jitter and a maximum number of attempts. A poison message fails every time and can block the queue. After the last attempt, move it to a dead-letter queue, where someone can look at it.`,
        code: {
          lang: 'js',
          src: `await emails.add('welcome', { userId: 42 }, {
  jobId: 'welcome-42',                             // the same job is not added twice
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },
});`,
        },
        tryIt: 'Make a job that fails at random, and watch it retry until it succeeds or runs out of attempts.',
      },
      {
        title: 'Queues, pub/sub and streams',
        body: `- Queue: each message goes to one consumer. Use it for work.
- Pub/sub: each message goes to all subscribers. Use it for news.
- Stream: a log that is kept, so consumers can read it again later.

Kafka is a distributed event streaming platform. A topic is split into partitions, and order is guaranteed only within a partition. So give related events, such as those of one order, the same key. A consumer group shares the work: each partition is read by one member of the group.`,
        code: {
          lang: 'text',
          src: `topic "orders"
  partition 0:  order-7 created, order-7 paid, order-7 shipped   -> worker A
  partition 1:  order-8 created, order-8 paid                    -> worker B`,
        },
      },
      {
        title: 'Webhooks',
        body: `A webhook is an event delivered over HTTP: Stripe or GitHub calls your URL when something happens. Anyone can call it, so check that it is genuine. The sender signs the body with a shared secret, usually HMAC with SHA-256. You compute the same and compare.

The signed timestamp lets you reject old requests that someone replays. The event's id lets you ignore duplicates.

Answer quickly: verify, save or enqueue the event, return a 2xx status, and process it afterwards. If you take too long, the sender tries again.`,
        code: {
          lang: 'js',
          src: `app.post('/webhooks', express.raw({ type: '*/*' }), async (req, res) => {
  const expected = crypto.createHmac('sha256', SECRET).update(req.body).digest();
  const given = Buffer.from(req.get('X-Signature') ?? '', 'hex');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body);
  await jobs.add('webhook', event, { jobId: event.id });   // a duplicate is ignored
  res.sendStatus(200);
});`,
        },
      },
      {
        title: 'Keeping the database and events in step',
        body: 'You save an order, then publish "order created". If the app crashes in between, the event is lost. The transactional outbox solves it: write the event into an `outbox` table in the same transaction as the order. A separate process reads that table and publishes.',
        code: {
          lang: 'sql',
          src: `BEGIN;
INSERT INTO orders (id, total) VALUES (42, 99);
INSERT INTO outbox (event, payload) VALUES ('order.created', '{"id": 42}');
COMMIT;
-- a relay publishes the rows from outbox and marks them as sent`,
        },
      },
      {
        title: 'Living with events',
        body: `In an event-driven system, other services hear about a change a moment later. For a short time they may disagree, and they agree again once the events are processed. This is eventual consistency. Show "processing" in the interface instead of pretending it is done.

Event sourcing goes further: you store every change as an event that is never altered, and work out the current state by replaying them. You get a full history, at the price of more complexity.`,
        code: {
          lang: 'text',
          src: `Deposited 100, Withdrew 30, Deposited 50   ->   balance = 120`,
        },
      },
    ],
    mistakes: [
      'Sending emails or resizing images inside the request.',
      'Writing jobs that charge or email twice when they are retried.',
      'Trusting a webhook without checking its signature.',
    ],
    recap: [
      'Queue slow work, answer at once, and retry with backoff.',
      'At-least-once delivery means that handlers must be idempotent.',
      'Kafka keeps order within a partition.',
      'Verify webhook signatures, answer fast, and use an outbox to publish reliably.',
    ],
  },
};
