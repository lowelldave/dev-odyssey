import type { Tutorial } from '../../types';

export const DATABASES: Record<string, Tutorial> = {
  'databases/sql': {
    goal: 'Ask a relational database questions: filter, sort, join, group and change rows with SQL.',
    steps: [
      {
        title: 'Tables, rows and constraints',
        body: `A table has typed columns and rows. The primary key identifies each row: its values are unique and never \`NULL\`.

Constraints let the database refuse bad data:

- \`NOT NULL\`: a value is required.
- \`UNIQUE\`: no duplicates in this column.
- \`CHECK\`: a condition must be true.
- \`FOREIGN KEY\`: the value must exist as a key in another table, such as an order's \`user_id\` pointing at \`users.id\`.`,
        code: {
          lang: 'sql',
          src: `CREATE TABLE users (
  id    SERIAL PRIMARY KEY,
  email TEXT UNIQUE,
  city  TEXT
);
CREATE TABLE orders (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id),
  total      NUMERIC(10, 2) CHECK (total >= 0),
  created_at TIMESTAMPTZ DEFAULT now()
);`,
        },
      },
      {
        title: 'Reading rows',
        body: `\`WHERE\` filters rows, \`ORDER BY\` sorts, and \`LIMIT\` cuts the list. \`ORDER BY created_at DESC LIMIT 5\` gives the five newest.

\`LIKE\` matches patterns, where \`%\` means any text: \`'A%'\` matches names that start with A. \`DISTINCT\` removes repeats, so \`SELECT DISTINCT city\` returns each city once.`,
        code: {
          lang: 'sql',
          src: `SELECT id, total
FROM orders
WHERE total > 100
ORDER BY created_at DESC
LIMIT 5;

SELECT DISTINCT city FROM users WHERE city LIKE 'A%';`,
        },
      },
      {
        title: 'NULL means unknown',
        body: `\`NULL\` is not zero or an empty string: it means "we do not know". Comparing with it gives unknown, so even \`NULL = NULL\` is \`NULL\`, not true. Use \`IS NULL\` and \`IS NOT NULL\`.

It matters when counting. \`COUNT(*)\` counts rows, while \`COUNT(email)\` skips rows where the email is \`NULL\`. With 10 users and 3 missing emails, they return 10 and 7.`,
        code: {
          lang: 'sql',
          src: `SELECT * FROM users WHERE email = NULL;    -- finds nothing, ever
SELECT * FROM users WHERE email IS NULL;   -- finds them
SELECT COUNT(*), COUNT(email) FROM users;  -- 10, 7`,
        },
      },
      {
        title: 'Joining tables',
        body: `\`INNER JOIN\` returns only rows that have a match in both tables. \`LEFT JOIN\` returns every row of the left table. Where there is no match, the columns from the right table are \`NULL\`.

That makes a useful trick: a left join plus \`IS NULL\` finds rows without a partner, such as users who never ordered.`,
        code: {
          lang: 'sql',
          src: `SELECT u.email, o.total
FROM users u
INNER JOIN orders o ON o.user_id = u.id;

SELECT u.email
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.id IS NULL;          -- users with no orders`,
        },
        tryIt: 'Open sqlbolt.com or a local SQLite file and list every user with their number of orders, including zero.',
      },
      {
        title: 'Grouping and summing up',
        body: `Aggregates turn many rows into one value: \`COUNT\`, \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\`. \`GROUP BY\` does it once per group.

\`WHERE\` filters rows before they are grouped. \`HAVING\` filters the groups afterwards, so it can use aggregates.

The database works in this order, which explains why a \`SELECT\` alias is not known in \`WHERE\`: \`FROM\`, \`WHERE\`, \`GROUP BY\`, \`HAVING\`, \`SELECT\`, \`ORDER BY\`, \`LIMIT\`.`,
        code: {
          lang: 'sql',
          src: `SELECT category, COUNT(*) AS items, AVG(price) AS average
FROM products
WHERE active = true
GROUP BY category
HAVING COUNT(*) > 10;`,
        },
      },
      {
        title: 'Changing data, and subqueries',
        body: `\`UPDATE\` and \`DELETE\` affect every row that matches. Without a \`WHERE\`, that is the whole table. Run a \`SELECT\` with the same \`WHERE\` first to see what you will hit.

\`DELETE FROM orders\` removes rows but keeps the table. \`DROP TABLE orders\` removes the table itself.

A subquery is a query nested inside another one.`,
        code: {
          lang: 'sql',
          src: `UPDATE users SET city = 'Paris' WHERE id = 7;
DELETE FROM orders WHERE created_at < '2020-01-01';

SELECT * FROM products
WHERE price > (SELECT AVG(price) FROM products);`,
        },
      },
    ],
    mistakes: [
      'Running `UPDATE` or `DELETE` without a `WHERE`.',
      'Writing `= NULL` instead of `IS NULL`.',
      'Putting an aggregate in `WHERE` when it belongs in `HAVING`.',
    ],
    recap: [
      'Primary keys identify rows; foreign keys point to rows in another table.',
      '`INNER JOIN` keeps matches only; `LEFT JOIN` keeps every left row and fills with `NULL`.',
      '`WHERE` filters rows, `HAVING` filters groups.',
      '`COUNT(column)` ignores `NULL`.',
    ],
  },
  'databases/modeling': {
    goal: 'Turn a feature into tables that hold each fact once and cannot hold nonsense.',
    steps: [
      {
        title: 'Relationships',
        body: `Draw an ERD (entity-relationship diagram) before you write code: boxes for tables, lines for how they relate.

- One-to-many: a user has many posts. The foreign key goes on the "many" side: \`posts.user_id\`.
- One-to-one: a user and their profile. A foreign key that is also \`UNIQUE\`.
- Many-to-many: posts and tags. Neither side can hold the key, so you add a join (junction) table.`,
        code: {
          lang: 'sql',
          src: `CREATE TABLE posts (
  id      SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  title   TEXT NOT NULL
);
CREATE TABLE post_tags (
  post_id INT REFERENCES posts(id) ON DELETE CASCADE,
  tag_id  INT REFERENCES tags(id)  ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);`,
        },
      },
      {
        title: 'Junction tables and deleting',
        body: `The primary key of a plain junction table is the pair of both foreign keys, called a composite key. The same tag cannot be added to a post twice.

\`ON DELETE CASCADE\` means that deleting the parent row also deletes its children. Delete a post, and its \`post_tags\` rows go too. It is handy here and dangerous for things you want to keep, such as invoices.

A soft delete keeps the row and marks it with a flag or a timestamp such as \`deleted_at\`. You can undo it, but every query must remember to skip those rows.`,
        tryIt: 'Draw the ERD of a library with books, authors and loans. Which relationship needs a junction table?',
      },
      {
        title: 'Normalisation',
        body: `Normalising means storing each fact once, so it cannot disagree with itself.

- 1NF: each column holds one atomic value. Tag ids stored as \`"1,5,9"\` break it: you cannot join, index or protect them.
- 2NF: with a composite key, every column depends on the whole key.
- 3NF: no column depends on another non-key column. If \`orders\` stores both \`customer_id\` and \`customer_city\`, the city depends on the customer, not on the order. Move it to \`customers\`.`,
        code: {
          lang: 'text',
          src: `orders (before)                           after 3NF
id  customer_id  customer_city            orders:    id, customer_id
1   7            Paris                    customers: id, city
2   7            Lyon     <- which one?`,
        },
      },
      {
        title: 'Denormalise on purpose',
        body: 'Sometimes reading speed matters more than avoiding duplicates. A `comment_count` on each post saves counting on every page view. That is fine when you decide it on purpose and have a way to keep the copy correct, such as updating both in one transaction. Start normalised, and denormalise when you have measured a need.',
        code: {
          lang: 'sql',
          src: `BEGIN;
INSERT INTO comments (post_id, body) VALUES (12, 'Nice!');
UPDATE posts SET comment_count = comment_count + 1 WHERE id = 12;
COMMIT;`,
        },
      },
      {
        title: 'Keys and types',
        body: `A surrogate key is an artificial id with no meaning: an auto-increment number or a UUID. Real-world values such as emails change, so they make poor keys. UUIDs can be generated anywhere without asking the database, and they do not reveal how many records you have.

- Money: \`NUMERIC(10, 2)\` or whole cents. Floating point cannot store 0.1 exactly.
- Time in PostgreSQL: \`timestamptz\`, stored in UTC and shown in the user's zone.
- \`NOT NULL\` for anything that must have a value, and \`CHECK\` for rules such as \`price > 0\`.`,
        code: {
          lang: 'sql',
          src: `CREATE TABLE products (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  price      NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);`,
        },
      },
      {
        title: 'Migrations',
        body: `A migration is a file that changes the schema, kept in Git and run in order. Every environment gets the same database by running the same files.

Never edit a migration that has already run somewhere else. Those databases will not run it again, so they drift apart from yours. Add a new migration instead.`,
        code: {
          lang: 'text',
          src: `migrations/
  001_create_users.sql
  002_create_posts.sql
  003_add_posts_slug.sql     <- fix mistakes with a new file`,
        },
      },
    ],
    mistakes: [
      'Storing a list in one column, such as `"1,5,9"`.',
      'Using floating point for money.',
      'Editing a migration that has already been applied.',
    ],
    recap: [
      'The foreign key goes on the "many" side; many-to-many needs a junction table.',
      '1NF: atomic values. 3NF: no column depends on another non-key column.',
      'Use exact types for money and `timestamptz` for time.',
      'Schema changes go through new, versioned migrations.',
    ],
  },
  'databases/orm-perf': {
    goal: 'Talk to the database from code safely, and find out why a query is slow.',
    steps: [
      {
        title: 'Parameters, never string building',
        body: `\`"SELECT * FROM users WHERE id = " + id\` puts user input into the SQL text. If \`id\` is \`1 OR 1=1\`, the attacker gets every user. This is SQL injection.

A parameterised query (prepared statement) sends the SQL and the values separately, so a value can never become a command.`,
        code: {
          lang: 'js',
          src: `// dangerous
db.query('SELECT * FROM users WHERE id = ' + id);

// safe
db.query('SELECT id, name FROM users WHERE id = $1', [id]);`,
        },
      },
      {
        title: 'ORMs and N+1',
        body: `An ORM or query builder (Prisma, Drizzle, TypeORM) maps tables to typed code and uses parameters for you.

It can also hide a trap. Load 50 posts, then load each author inside a loop, and you run 1 + 50 queries. This is the N+1 problem. Load the relation together instead (eager loading), and it takes one or two.

Ask only for the columns you need. \`SELECT *\` fetches extra data, and can break code when someone changes the table.`,
        code: {
          lang: 'ts',
          src: `// N+1: one query per post
const posts = await prisma.post.findMany();
for (const p of posts) await prisma.user.findUnique({ where: { id: p.authorId } });

// one or two queries
const withAuthors = await prisma.post.findMany({
  include: { author: { select: { name: true } } },
});`,
        },
        tryIt: 'Turn on query logging in your ORM, open a list page, and count the queries.',
      },
      {
        title: 'Indexes',
        body: `An index is like the index of a book: the database jumps to the rows instead of reading them all. Reads get faster, and writes slightly slower, because each index must be updated too. Primary keys are indexed automatically. Add indexes for columns you often filter or join on.

Order matters in a composite index. \`(user_id, created_at)\` helps queries on \`user_id\`, or on \`user_id\` and \`created_at\`, but not on \`created_at\` alone.

Wrapping a column in a function stops a normal index from being used. Compare the plain column with a range instead.`,
        code: {
          lang: 'sql',
          src: `CREATE INDEX ON orders (user_id, created_at);

WHERE date(created_at) = '2026-01-01'                          -- index not used
WHERE created_at >= '2026-01-01' AND created_at < '2026-01-02' -- index used`,
        },
      },
      {
        title: 'Finding slow queries',
        body: `\`EXPLAIN ANALYZE\` runs a query and shows the plan, with real times and row counts. Look for a sequential scan (\`Seq Scan\`) over a large table.

To learn which queries cost the most over time, enable the PostgreSQL extension \`pg_stat_statements\`.

\`LIMIT\` without \`ORDER BY\` returns any rows the database likes, and they may change from run to run.`,
        code: {
          lang: 'sql',
          src: `EXPLAIN ANALYZE
SELECT * FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;

SELECT query, calls, mean_exec_time
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;`,
        },
      },
      {
        title: 'Transactions and ACID',
        body: `A bank transfer is two updates. If the server crashes between them, money disappears. A transaction makes them one unit: \`BEGIN\` starts it, \`COMMIT\` saves everything together, and \`ROLLBACK\` undoes all changes since the start.

- Atomicity: all or nothing.
- Consistency: the rules (constraints) always hold.
- Isolation: transactions running at once do not see each other's half-done work.
- Durability: once committed, data survives a crash.`,
        code: {
          lang: 'sql',
          src: `BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;     -- or ROLLBACK;`,
        },
      },
      {
        title: 'Locks and pools',
        body: `A deadlock is two transactions each waiting for a lock the other holds. The database notices and cancels one. Lock rows in the same order everywhere, keep transactions short, and retry when it happens.

Opening a connection is slow, and a database allows only so many. A connection pool keeps a set open and reuses them across requests.`,
        code: {
          lang: 'js',
          src: `import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

const { rows } = await pool.query('SELECT now()');   // borrows and returns a connection`,
        },
      },
    ],
    mistakes: [
      'Building SQL by joining strings with user input.',
      'Adding an index to every column: each one slows down writes.',
      'Querying inside a loop.',
    ],
    recap: [
      'Parameterised queries stop SQL injection.',
      'Eager-load relations to avoid N+1 queries.',
      'Indexes speed up reads; check with `EXPLAIN ANALYZE`.',
      'Transactions are ACID: atomic, consistent, isolated, durable.',
    ],
  },
  'databases/nosql': {
    goal: 'Know what document, key-value and graph databases are good at, and use a cache without serving old data forever.',
    steps: [
      {
        title: 'Document databases',
        body: `MongoDB stores documents: nested, JSON-like objects, kept internally as BSON (binary JSON). A collection is a group of documents, roughly like a table.

"Schema-less" does not mean there is no schema. The database does not force a structure, but your code still expects one, so validate it in the application.

They suit varied, nested records that are usually read as a whole, such as a product catalogue where each product type has different fields.`,
        code: {
          lang: 'js',
          src: `await db.collection('products').insertOne({
  name: 'Laptop',
  price: 1200,
  specs: { ram: '16 GB', ports: ['USB-C', 'HDMI'] },
});
const cheap = await db.collection('products').find({ price: { $lt: 1500 } }).toArray();`,
        },
      },
      {
        title: 'Embed or reference',
        body: `Embed data that is always read together and stays small: the address inside an order. Reference data that is large, shared or keeps growing: store its id and load it separately.

Comments inside a post document are risky. The array has no limit, while a MongoDB document can be at most 16 MiB, and every read gets bigger.`,
        code: {
          lang: 'js',
          src: `// embed: bounded, always read together
{ _id: 1, customer: 'Ada', address: { city: 'Paris', zip: '75001' } }

// reference: unbounded
{ _id: 9, postId: 1, text: 'Great post!' }   // in a "comments" collection`,
        },
      },
      {
        title: 'Redis and key-value stores',
        body: `Key-value stores do one thing extremely fast: find a value by its key. Redis keeps its data in memory. Besides caching, it is commonly used for sessions, rate limiting, queues and leaderboards.

It offers real data structures. A sorted set keeps members ordered by score, which is exactly a leaderboard.

Memory is lost when the power goes, so Redis can also write to disk with RDB snapshots and the append-only file (AOF).`,
        code: {
          lang: 'shell',
          src: `SET session:1 abc EX 60          # store, expire after 60 seconds
INCR hits:ip:203.0.113.7         # count requests for rate limiting
ZADD leaderboard 4200 "ada"      # sorted set
ZREVRANGE leaderboard 0 9 WITHSCORES`,
        },
      },
      {
        title: 'Cache-aside',
        body: `The most common caching pattern:

- Look in the cache.
- On a hit, return it.
- On a miss, read the database, store the result in the cache with a TTL, and return it.

The TTL (time to live) makes stale data expire by itself.`,
        code: {
          lang: 'js',
          src: `async function getUser(id) {
  const key = \`user:\${id}\`;
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);

  const user = await db.findUser(id);
  await redis.set(key, JSON.stringify(user), 'EX', 300);
  return user;
}`,
        },
        tryIt: 'Add a cache with a 30-second TTL to one slow function, and log hits and misses.',
      },
      {
        title: 'The hard part: staying correct',
        body: `The hardest problem with caches is invalidation: removing or updating an entry when the real data changes. Delete the key whenever you write to the database, and keep the TTL as a safety net.

A cache stampede happens when a popular entry expires and many requests rebuild it at the same moment, overloading the database. Let one request rebuild it while the others wait, or add some randomness to the TTLs.`,
        code: {
          lang: 'js',
          src: `async function renameUser(id, name) {
  await db.updateUser(id, { name });
  await redis.del(\`user:\${id}\`);      // the next read loads fresh data
}
const ttl = 300 + Math.floor(Math.random() * 60);`,
        },
      },
      {
        title: 'Choosing a database',
        body: `Choose by how you read and write, not by fashion.

- Relational (PostgreSQL): data with many relations, joins and transactions. The safe default.
- Document: nested records read as a whole.
- Key-value: lookups by key, caching.
- Graph: many-hop relationships, such as friends of friends.

Many distributed databases are eventually consistent: copies may disagree for a moment, but agree once writes stop. Fine for likes, wrong for bank balances.

Using several stores in one system, each for what it does best, is called polyglot persistence. Each one is also something more to run.`,
        code: {
          lang: 'text',
          src: `orders, payments     PostgreSQL   joins and transactions
sessions, cache      Redis        speed, expiry
product catalogue    MongoDB      varied, nested records
recommendations      graph DB     many hops`,
        },
      },
    ],
    mistakes: [
      'Choosing MongoDB to avoid thinking about a schema.',
      'Embedding arrays that grow without limit.',
      'Caching without a TTL or a plan for invalidation.',
    ],
    recap: [
      'Embed what is bounded and read together; reference the rest.',
      'Redis is an in-memory key-value store for caches, sessions, rate limits and leaderboards.',
      'Cache-aside: check the cache, read the database on a miss, store it with a TTL.',
      'Pick a database by access patterns and consistency needs.',
    ],
  },
};
