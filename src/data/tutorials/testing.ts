import type { Tutorial } from '../../types';

export const TESTING: Record<string, Tutorial> = {
  'testing/unit': {
    goal: 'Write small, fast tests that tell you exactly what broke.',
    steps: [
      {
        title: 'The pyramid and a first test',
        body: `Have many unit tests (one function, milliseconds), fewer integration tests, and only a few end-to-end tests, which are slow and break more easily.

In Vitest and Jest, \`it()\` or \`test()\` declares one test case, and \`describe\` groups related tests under a name. In watch mode, Vitest re-runs the affected tests each time you save.`,
        code: {
          lang: 'ts',
          caption: 'sum.test.ts',
          src: `import { describe, expect, it } from 'vitest';
import { sum } from './sum';

describe('sum', () => {
  it('adds two numbers', () => {
    expect(sum(2, 3)).toBe(5);
  });
});
// npx vitest      watch mode
// npx vitest run  once, for CI`,
        },
      },
      {
        title: 'Arrange, act, assert',
        body: `Give each test three parts. Arrange: set up the data. Act: call the code once. Assert: check the result.

Name the test after the behaviour, so that a failure explains itself: "returns an empty array when nothing matches the query", not "test search 2".`,
        code: {
          lang: 'ts',
          src: `it('returns an empty array when nothing matches the query', () => {
  const books = [{ title: 'Dune' }];          // arrange
  const result = search(books, 'zelda');      // act
  expect(result).toEqual([]);                 // assert
});`,
        },
      },
      {
        title: 'Matchers',
        body: `- \`toBe\` checks strict equality (\`Object.is\`): for numbers, strings and the same reference.
- \`toEqual\` compares objects and arrays by their contents.
- \`toThrow\` checks that a function throws. Pass a function, so the error happens inside \`expect\`.

Test the edges, where bugs live: empty lists, zero, negative numbers, very long text. For \`divide(a, b)\`, the important case is \`b = 0\`.`,
        code: {
          lang: 'ts',
          src: `expect({ id: 1 }).toEqual({ id: 1 });     // passes
expect({ id: 1 }).toBe({ id: 1 });        // fails: two different objects
expect(() => divide(1, 0)).toThrow('Cannot divide by zero');`,
        },
        tryIt: 'Write three tests for a `divide` function: a normal case, a negative number and zero.',
      },
      {
        title: 'Test behaviour, not the inside',
        body: `Check what comes out, not how it was made. A test that asserts which private helper was called breaks on every refactor, even when nothing is wrong. Brittle tests like that teach people to ignore failures.

A good unit test is fast, gives the same result every time, and does not depend on other tests. Shared, changeable data makes results depend on the order the tests run in. Create fresh data in \`beforeEach\`, which runs before every test in its scope.`,
        code: {
          lang: 'ts',
          src: `let cart: Cart;
beforeEach(() => {
  cart = new Cart();     // fresh for every test
});

it('starts empty', () => expect(cart.total()).toBe(0));
it('adds prices', () => {
  cart.add({ price: 5 });
  expect(cart.total()).toBe(5);
});`,
        },
      },
      {
        title: 'Test doubles',
        body: `Replace only what lies outside your code: the network, the clock, randomness. If you mock your own logic, you test the mock.

- A stub returns canned data.
- A mock also records how it was called. \`vi.fn()\` creates one.`,
        code: {
          lang: 'ts',
          src: `const send = vi.fn().mockResolvedValue({ ok: true });

await registerUser('ada@example.com', { send });

expect(send).toHaveBeenCalledTimes(1);
expect(send).toHaveBeenCalledWith('ada@example.com', expect.any(String));`,
        },
      },
      {
        title: 'Time, randomness and snapshots',
        body: `Code that uses the current time or \`Math.random()\` gives different results each run, which makes tests flaky. \`vi.useFakeTimers()\` lets you control the clock and jump ahead instantly.

A snapshot test stores the output the first time and fails when it later differs. It is useful for small, stable output. Large snapshots get approved without reading, and then protect nothing.`,
        code: {
          lang: 'ts',
          src: `vi.useFakeTimers();
vi.setSystemTime(new Date('2026-01-01'));

const spy = vi.fn();
setTimeout(spy, 60_000);
vi.advanceTimersByTime(60_000);     // no waiting
expect(spy).toHaveBeenCalled();

vi.useRealTimers();`,
        },
      },
    ],
    mistakes: [
      'Using `toBe` on objects or arrays.',
      'Asserting on private helpers instead of results.',
      'Letting tests share data that they change.',
    ],
    recap: [
      'Many unit tests, fewer integration tests, few end-to-end tests.',
      'Arrange, act, assert, with a name that describes the behaviour.',
      '`toBe` is identity; `toEqual` compares contents; wrap code in a function for `toThrow`.',
      'Mock only the boundaries: network, time and randomness.',
    ],
  },
  'testing/component-tests': {
    goal: 'Test components the way people use them, and test an API with its real parts connected.',
    steps: [
      {
        title: 'Render and query',
        body: `Integration tests check that several units work together, and component tests are a common kind. Testing Library's \`render\` mounts your component into jsdom, a simulated browser DOM that runs in Node, so you can query it.

Prefer queries that mirror how people find things. \`getByRole\` comes first: it uses the role and the accessible name, so it also checks accessibility. For form fields use \`getByLabelText\`, which proves that the label is connected to the input.`,
        code: {
          lang: 'tsx',
          src: `import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';   // toBeInTheDocument() and friends

render(<LoginForm />);
screen.getByRole('button', { name: /save/i });   // a button named "save"
screen.getByLabelText('Email');`,
        },
      },
      {
        title: 'get, query and find',
        body: `- \`getBy…\` throws when nothing matches: use it when the element must be there.
- \`queryBy…\` returns \`null\` instead: use it to prove that something is not there.
- \`findBy…\` waits for the element to appear: use it after loading data.

\`waitFor\` retries any assertion until it passes or times out.`,
        code: {
          lang: 'tsx',
          src: `expect(screen.queryByText('Error')).not.toBeInTheDocument();
expect(await screen.findByText('Welcome, Ada')).toBeInTheDocument();
await waitFor(() => expect(onSave).toHaveBeenCalled());`,
        },
      },
      {
        title: 'Act like a user',
        body: `\`fireEvent\` sends a single event. \`userEvent\` simulates the whole interaction: \`user.type\` focuses the field and types key by key, with all the events a real person causes.

Assert on what a user sees and can do: text, roles, whether a button is enabled. A component's internal state is an implementation detail.`,
        code: {
          lang: 'tsx',
          src: `it('enables Save once the email is filled in', async () => {
  const user = userEvent.setup();
  render(<LoginForm />);

  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
});`,
        },
        tryIt: 'Test a small form of yours using only `getByRole` and `getByLabelText`.',
      },
      {
        title: 'Fake the network with MSW',
        body: `MSW (Mock Service Worker) intercepts network requests and returns your answer. Your component still calls the real \`fetch\`, so you test everything up to the network boundary.

You can also replace a whole module for one test file with \`vi.mock('./api')\`. It is quicker, but then your own request code is not tested.`,
        code: {
          lang: 'ts',
          src: `import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  http.get('/api/user', () => HttpResponse.json({ name: 'Ada' })),
);
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());`,
        },
      },
      {
        title: 'Test an API with Supertest',
        body: 'Supertest sends HTTP requests to your Express app inside the same process: no port, no separate server. Export the app without calling `listen`, so that tests can import it.',
        code: {
          lang: 'ts',
          src: `import request from 'supertest';
import { app } from './app';

it('creates a user', async () => {
  const res = await request(app).post('/users').send({ email: 'ada@example.com' });
  expect(res.status).toBe(201);
  expect(res.body.email).toBe('ada@example.com');
});`,
        },
      },
      {
        title: 'A real test database',
        body: `Never test against the development or production database. Use an isolated test database and reset it between tests, so each one starts from the same state.

Testcontainers starts real dependencies, such as PostgreSQL, in throwaway Docker containers. You test against the real thing, and it disappears afterwards.`,
        code: {
          lang: 'ts',
          src: `import { PostgreSqlContainer } from '@testcontainers/postgresql';

const pg = await new PostgreSqlContainer('postgres:17').start();
process.env.DATABASE_URL = pg.getConnectionUri();
await migrate();

beforeEach(() => db.query('TRUNCATE users RESTART IDENTITY CASCADE'));`,
        },
      },
    ],
    mistakes: [
      'Using `getByText` to check that something is absent: it throws. Use `queryByText`.',
      'Reaching for `getByTestId` before trying a role or label.',
      'Running integration tests against a shared database.',
    ],
    recap: [
      'Query by role and label, the way people find things.',
      '`getBy` must exist, `queryBy` may be missing, `findBy` waits.',
      '`userEvent` acts like a person; assert on what is visible.',
      'MSW fakes the network, Supertest calls your API, Testcontainers gives you a real database.',
    ],
  },
  'testing/e2e': {
    goal: 'Drive a real browser through the journeys that matter, and let tests lead the design.',
    steps: [
      {
        title: 'What belongs in E2E',
        body: `End-to-end tests run the whole app in a real browser. They are the closest to real use, and the slowest. Keep them for critical journeys: signing up, logging in, checking out.

A smoke test is the smallest set: a quick check after a deploy that the most important functions work at all. A regression test makes sure that a bug you fixed stays fixed.`,
        code: {
          lang: 'ts',
          caption: 'checkout.spec.ts',
          src: `import { expect, test } from '@playwright/test';

test('a visitor can buy a potion', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Add potion' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(page.getByText('Thank you')).toBeVisible();
});
// npx playwright test`,
        },
      },
      {
        title: 'Playwright essentials',
        body: `Playwright drives Chromium, Firefox and WebKit (Safari's engine) with the same test. Find elements with user-facing locators such as \`page.getByRole()\`, which survive changes to the markup.

Actions wait automatically until the element is visible, enabled and still. Assertions such as \`toBeVisible()\` retry until they pass or time out. So you almost never need to wait by hand.

When a test fails, the trace viewer shows a timeline of every action, with DOM snapshots and network requests.`,
        code: {
          lang: 'shell',
          src: `npx playwright test                  # all tests, all browsers
npx playwright test --ui             # watch and debug
npx playwright test --trace on
npx playwright show-trace trace.zip`,
        },
      },
      {
        title: 'Beating flaky tests',
        body: `A flaky test passes and fails without any change. The usual causes are timing and shared state.

- Never sleep for a fixed time. \`waitForTimeout(5000)\` is too slow when things are fast, and too short when they are slow. Wait for a condition instead.
- Give each test its own known data, so it does not depend on others and can be repeated.
- Playwright gives every test a fresh browser context, with its own cookies and storage. Do not work around it.`,
        code: {
          lang: 'ts',
          src: `await page.waitForTimeout(5000);                              // bad
await expect(page.getByText('Saved')).toBeVisible();          // good`,
        },
      },
      {
        title: 'Log in once',
        body: 'Logging in through the form in every test wastes time. Log in once, save the cookies and storage with `storageState`, and let the other tests start already signed in.',
        code: {
          lang: 'ts',
          caption: 'auth.setup.ts',
          src: `test('log in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Password').fill(process.env.TEST_PASSWORD!);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.context().storageState({ path: 'auth.json' });
});
// playwright.config.ts: use: { storageState: 'auth.json' }`,
        },
      },
      {
        title: 'Test-driven development',
        body: `TDD turns the order around, in a short cycle:

- Red: write a failing test for the next small behaviour.
- Green: write the simplest code that makes it pass.
- Refactor: improve the structure while all tests stay green.

Seeing the test fail first proves that it can fail. It also works well for bugs: write a test that shows the bug, then fix it.`,
        code: {
          lang: 'ts',
          src: `// red: slugify does not exist yet
it('turns a title into a slug', () => {
  expect(slugify('Hello World')).toBe('hello-world');
});

// green
const slugify = (s: string) => s.toLowerCase().replaceAll(' ', '-');`,
        },
        tryIt: 'Build a `slugify` function with TDD: add one failing test at a time for spaces, symbols and double dashes.',
      },
      {
        title: 'What coverage tells you',
        body: `Coverage reports which lines ran during the tests. 100% means that every line ran at least once, not that the results were checked. Use it to find untested areas, not as a goal.

Mutation testing (for example Stryker) goes deeper. It makes small changes to your code, such as turning \`>\` into \`>=\`, and checks that a test fails. If none does, your tests miss something.

Visual regression testing compares screenshots with approved ones and catches broken layouts.`,
        code: {
          lang: 'ts',
          src: `await expect(page).toHaveScreenshot('home.png');   // compares with the saved baseline`,
        },
      },
    ],
    mistakes: [
      'Testing every small detail end to end instead of with unit tests.',
      'Fixing a flaky test with a longer sleep.',
      'Chasing 100% coverage with tests that assert nothing.',
    ],
    recap: [
      'E2E is for a few critical user journeys.',
      'Use role locators and rely on auto-waiting; never sleep.',
      'TDD: red, green, refactor.',
      'Coverage shows what ran, not what is correct.',
    ],
  },
};
