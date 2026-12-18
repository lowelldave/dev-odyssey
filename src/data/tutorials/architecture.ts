import type { Tutorial } from '../../types';

export const ARCHITECTURE: Record<string, Tutorial> = {
  'architecture/perf': {
    goal: 'Make pages load fast for real people, and help search engines understand them.',
    steps: [
      {
        title: 'Core Web Vitals',
        body: `- LCP, Largest Contentful Paint: when the largest visible element is drawn. Good is 2.5 seconds or less.
- INP, Interaction to Next Paint: how quickly the page reacts to input. Good is 200 ms or less. It replaced FID in 2024.
- CLS, Cumulative Layout Shift: how much the page jumps (visual stability). Good is 0.1 or less.

TTFB, time to first byte, is the time from the request until the first byte of the answer. It is not a Core Web Vital, but everything else waits for it.

Lab data comes from a controlled test such as Lighthouse: repeatable, good for debugging. Field data comes from real users, such as CrUX: that is what counts.`,
      },
      {
        title: 'Improve LCP',
        body: `The largest element is often the hero image. Load it early: preload it or give it a high fetch priority, and never lazy-load it. Lazy loading is for images further down the page.

Text should not wait for a font either. \`font-display: swap\` shows it at once in a fallback font and swaps when the web font arrives.

Third-party scripts (chat, ads, analytics) add requests and main-thread work you do not control. Remove what you do not need and defer the rest.`,
        code: {
          lang: 'html',
          src: `<img src="/hero.avif" width="1200" height="600" fetchpriority="high" alt="A castle" />
<img src="/map.avif" width="600" height="400" loading="lazy" alt="The world map" />

<style>
  @font-face { font-family: Inter; src: url(/inter.woff2); font-display: swap; }
</style>
<script src="https://chat.example.com/widget.js" defer></script>`,
        },
      },
      {
        title: 'Caching and compression',
        body: `Build tools put a hash in file names (\`app.4f9a2c.js\`). The content behind such a name never changes, so let browsers keep it for a year. The HTML that points to it must be checked each time.

An \`ETag\` is a fingerprint of a response. The browser sends it back, and if nothing changed the server answers \`304 Not Modified\` without a body.

\`stale-while-revalidate\` allows a cache to serve the old copy at once while it fetches a new one in the background.

Turn on Brotli or gzip: text files such as HTML, CSS and JavaScript become much smaller on the way.`,
        code: {
          lang: 'http',
          src: `# /assets/app.4f9a2c.js
Cache-Control: public, max-age=31536000, immutable

# /index.html
Cache-Control: no-cache
ETag: "33a64df5"

# /api/news
Cache-Control: max-age=60, stale-while-revalidate=600`,
        },
      },
      {
        title: 'Where the HTML is made',
        body: `- CSR (client-side rendering): the browser builds the page. The HTML is nearly empty until the JavaScript runs, so the first content is slower and SEO is harder.
- SSR (server-side rendering): the server builds it for each request.
- SSG (static site generation): built once, at build time. The fastest to serve.
- ISR (incremental static regeneration): static pages that are rebuilt in the background, after a set time or on demand.
- Streaming: the server sends the page in pieces, the quick parts first.`,
        code: {
          lang: 'text',
          src: `blog, docs               SSG
shop with many products  ISR
personal dashboard       SSR or CSR`,
        },
      },
      {
        title: 'Being found',
        body: `Search engines need clear, crawlable HTML: one \`<h1>\`, semantic tags, real links. Then help them:

- \`<title>\` and \`<meta name="description">\`: the summary in the results.
- \`<link rel="canonical">\`: the preferred address when several show the same content.
- \`sitemap.xml\` lists the pages to crawl, and \`robots.txt\` says where crawlers may go.
- JSON-LD: structured data that says what the page is about, such as a recipe or a product.`,
        code: {
          lang: 'html',
          src: `<title>Healing Potion | Quest Shop</title>
<meta name="description" content="Restores 50 HP. Ships in one day." />
<link rel="canonical" href="https://shop.example.com/potions/healing" />
<script type="application/ld+json">
  { "@context": "https://schema.org", "@type": "Product", "name": "Healing Potion" }
</script>`,
        },
      },
      {
        title: 'Work from numbers',
        body: 'Measure, change one thing, measure again. Use the lab to find the cause and the field to confirm that users feel it. A simulated mid-range phone on a slow network tells you more than your own laptop.',
        tryIt: 'Run Lighthouse in mobile mode on your site, note LCP and CLS, fix one finding, and compare.',
      },
    ],
    mistakes: [
      'Lazy-loading the hero image.',
      'Caching `index.html` for a year, so users never get the new version.',
      'Judging speed only on a fast laptop.',
    ],
    recap: [
      'LCP up to 2.5 s, INP up to 200 ms, CLS up to 0.1.',
      'Hashed files can be cached for a year with `immutable`; HTML cannot.',
      'CSR, SSR, SSG and ISR differ in when and where the HTML is made.',
      'Titles, descriptions, canonical links and sitemaps help search engines.',
    ],
  },
  'architecture/scaling': {
    goal: 'Keep a system working as traffic grows and parts of it fail.',
    steps: [
      {
        title: 'Up or out',
        body: `Vertical scaling makes one machine bigger. It is simple, but has a limit, and one machine is still a single point of failure: when it goes down, everything does.

Horizontal scaling adds machines. That works if the servers are stateless: sessions and files live in a shared store, so any instance can handle any request.

Estimate before you build. A million requests per day sounds like a lot, but there are 86,400 seconds in a day, so it is about 12 per second on average. Plan for peaks of several times that.`,
      },
      {
        title: 'Load balancing',
        body: `A load balancer spreads requests across instances. Round robin sends each new request to the next server in turn. Health checks probe every instance, and one that fails gets no more traffic.

Some systems must send the same key to the same node, such as a cache spread over several servers. Consistent hashing does that so that adding or removing a node moves only a few keys.`,
        code: {
          lang: 'nginx',
          src: `upstream app {
  server 10.0.0.1:3000 max_fails=3;
  server 10.0.0.2:3000 max_fails=3;
}
server {
  location / { proxy_pass http://app; }
}`,
        },
      },
      {
        title: 'Scaling the database',
        body: `In this order:

- Add indexes and fix slow queries.
- Cache what is read often.
- Add read replicas: copies that answer read queries and relieve the primary. They run slightly behind, which is called replication lag, so a user may not see their own change at once.
- Shard: split the data across several databases by a key, such as the customer id. It is powerful and complicated, so it comes last.

The CAP theorem: when the network between nodes breaks, you must choose between consistency (refuse to answer rather than be wrong) and availability (answer, perhaps with old data).`,
      },
      {
        title: 'Handling failure',
        body: `Everything you call will fail some day.

- Timeouts on every outgoing call. Otherwise a hanging service uses up your connections until you hang too.
- Retries with backoff, only when the operation is idempotent or has an idempotency key.
- A circuit breaker: after several failures, stop calling for a while, so the other service can recover.
- Graceful degradation: without recommendations, still show the product.`,
        code: {
          lang: 'js',
          src: `async function getRecommendations(id) {
  try {
    const res = await fetch(\`\${API}/recommend/\${id}\`, { signal: AbortSignal.timeout(500) });
    return await res.json();
  } catch {
    return [];          // the page works without them
  }
}`,
        },
        tryIt: 'Switch off one dependency of an app you have, and see what the user gets. Is it the best you can do?',
      },
      {
        title: 'Absorbing spikes',
        body: `A queue in front of a slow service takes the spike, and the service works at its own pace.

A rate limiter stops one client from using everything. A token bucket fills at a steady rate up to a maximum. Each request takes a token. That allows short bursts and still enforces an average.`,
        code: {
          lang: 'js',
          src: `function tokenBucket(capacity, perSecond) {
  let tokens = capacity, last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(capacity, tokens + ((now - last) / 1000) * perSecond);
    last = now;
    if (tokens < 1) return false;     // answer 429
    tokens -= 1;
    return true;
  };
}`,
        },
      },
      {
        title: 'Deciding how reliable',
        body: `An SLO is your internal target, such as 99.9% successful requests. What remains, 0.1%, is the error budget: about 43 minutes a month. While some is left, you may take risks and ship. When it is gone, you work on stability.

For disasters, agree on two numbers. RPO is how much data you may lose: with nightly backups, up to a day. RTO is how fast you must be running again.`,
        code: {
          lang: 'text',
          src: `99%      about 7 hours down per month
99.9%    about 43 minutes
99.99%   about 4 minutes`,
        },
      },
    ],
    mistakes: [
      'Keeping sessions in the memory of one server.',
      'Calling other services without a timeout.',
      'Sharding before trying indexes, a cache and replicas.',
    ],
    recap: [
      'Stateless servers scale horizontally behind a load balancer.',
      'Replicas for reads, shards for size, caches for speed.',
      'Timeouts, careful retries, circuit breakers and graceful degradation.',
      'An SLO leaves an error budget; RPO is data loss, RTO is downtime.',
    ],
  },
  'architecture/patterns': {
    goal: 'Organise code so that it can change, and split a system only when it helps.',
    steps: [
      {
        title: 'Start with a modular monolith',
        body: `A monolith is one application in one codebase. It is simple to deploy, to debug and to keep consistent, because one database transaction can cover everything.

For a new product, start there, but keep it modular: folders per business area (orders, billing, users) with clear interfaces between them. If one ever has to become its own service, it is ready.

YAGNI, "you aren't gonna need it", is good advice for features and for architecture.`,
        code: {
          lang: 'text',
          src: `src/
  orders/    index.ts (public functions)   service.ts   repository.ts
  billing/   index.ts                      service.ts   repository.ts
  users/     index.ts                      service.ts   repository.ts`,
        },
      },
      {
        title: 'Good boundaries',
        body: `High cohesion means that everything in a module belongs together and serves one purpose. Low coupling means that modules know little about each other.

In domain-driven design, a bounded context is an area in which each word has one meaning. "Customer" in sales and "customer" in support are different things, and one shared class for both serves neither.

Conway's law says that systems tend to mirror how the organisation communicates. Three teams build three parts, so choose teams and boundaries together.`,
      },
      {
        title: 'Microservices and their price',
        body: `Separate services let teams deploy independently and scale parts separately. In exchange you get the problems of distributed systems: network failures, consistency across databases, and finding out where a request got stuck.

Two warning signs:

- Several services share one database. They are coupled through the schema, so a change in one breaks another.
- A distributed monolith: services that must be deployed together. All of the cost, none of the benefit.`,
      },
      {
        title: 'Keep the core independent',
        body: `Business rules should not know about Express or PostgreSQL. Hexagonal architecture, also called ports and adapters, separates them. A port is an interface the core defines, such as "save an order". An adapter connects a real technology to that port.

This is the dependency inversion principle: high-level code depends on abstractions, not on concrete details. The repository pattern is a common example, an abstraction over data access. In tests, you plug in a simple version in memory.`,
        code: {
          lang: 'ts',
          src: `// core: a port
interface OrderRepository { save(order: Order): Promise<void> }

class PlaceOrder {
  constructor(private orders: OrderRepository) {}
  async run(order: Order) {
    if (order.items.length === 0) throw new Error('Empty order');
    await this.orders.save(order);
  }
}

// adapters
class PostgresOrders implements OrderRepository { async save(o: Order) { /* SQL */ } }
class InMemoryOrders implements OrderRepository { list: Order[] = []; async save(o: Order) { this.list.push(o); } }`,
        },
        tryIt: 'Take one function that talks to the database, and put the query behind an interface. Test the function without a database.',
      },
      {
        title: 'Patterns you will meet',
        body: `- API gateway: one entry point that routes requests and handles login and rate limits.
- BFF, backend for frontend: a backend made for one kind of client, such as mobile.
- CQRS, Command Query Responsibility Segregation: separate models for writing and for reading.
- Saga: a transaction across services as a series of local steps. If one fails, compensating actions undo the earlier ones, such as refunding the payment.
- Strangler fig: replace an old system bit by bit, by routing one function after another to the new one.
- Serverless functions: for spiky, event-driven work, when you do not want to manage servers.`,
        code: {
          lang: 'text',
          src: `saga "book a trip"
  1. reserve hotel     ok
  2. charge card       ok
  3. book flight       fails
     -> refund card, cancel hotel`,
        },
      },
      {
        title: 'Write decisions down',
        body: 'An ADR, architecture decision record, is a short text in the repository: the decision, its context and its consequences. A year later, nobody has to guess why.',
        code: {
          lang: 'markdown',
          caption: 'docs/adr/003-use-postgres.md',
          src: `# 3. Use PostgreSQL
Status: accepted, 2026-02-10

## Context
Orders, invoices and users are closely related, and we need transactions.

## Decision
One PostgreSQL database for all modules.

## Consequences
One system to operate. Full-text search is basic; we will revisit it at 1M products.`,
        },
      },
    ],
    mistakes: [
      'Starting with ten microservices for a product without users.',
      'Sharing one database between services.',
      'Making big decisions in a chat nobody can find again.',
    ],
    recap: [
      'Begin with a modular monolith; split for clear reasons.',
      'Aim for high cohesion and low coupling.',
      'Ports and adapters keep business logic free of frameworks.',
      'Record decisions as ADRs.',
    ],
  },
};
