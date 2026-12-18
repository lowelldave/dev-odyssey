import type { Tutorial } from '../../types';

export const SUMMIT: Record<string, Tutorial> = {
  'summit/plan': {
    goal: 'Turn an idea into a small product that real people can try, in steps you can finish.',
    steps: [
      {
        title: 'Start from a problem',
        body: `Before writing code, talk to people who might use it, and confirm that the problem is real. Ask how they solve it today and what annoys them. Do not ask whether they like your idea: people are polite.

Choose one specific kind of user. "Freelance designers who forget to send invoices" gives you clear decisions. "Everyone who runs a business" gives you none.

Then name your riskiest assumption: the belief that would sink the product if it is wrong. Test that first, and cheaply, perhaps with a landing page or a spreadsheet.`,
        tryIt: 'Ask three people about the last time they had the problem you want to solve. Write down their exact words.',
      },
      {
        title: 'Cut to an MVP',
        body: `A minimum viable product is the smallest version that tests your core value with real users. Cut hard: the sooner it ships, the sooner you learn and improve.

MoSCoW helps you sort: Must, Should, Could, Won't. "Won't" means clearly out of scope for this release, not never.

Requirements like to grow once work starts, which is called scope creep. New ideas go on a list, not into this release.`,
        code: {
          lang: 'text',
          src: `Must     create an invoice, send it by email
Should   mark it as paid
Could    reminders
Won't    time tracking, multiple currencies (this release)`,
        },
      },
      {
        title: 'User stories and acceptance criteria',
        body: `A user story says who wants what and why: "As a <user>, I want <goal> so that <benefit>."

A good one follows INVEST: independent, negotiable, valuable, estimable, small and testable.

Acceptance criteria are the conditions that must be met for the story to be done. Given/When/Then is a handy form: the starting situation, an action, the expected result. You can turn each one into a test.`,
        code: {
          lang: 'gherkin',
          src: `# As a freelancer, I want to email an invoice so that I get paid sooner.
Given an invoice with at least one line
When I click "Send"
Then the client receives an email with a PDF
And the invoice is marked as sent`,
        },
      },
      {
        title: 'Plan in vertical slices',
        body: `Do not build the whole database, then the whole API, then the whole interface. Build one thin feature from end to end: button, endpoint, table. Something works after the first week, and you find the hard parts early.

A roadmap shows the themes and priorities over time. It is a direction, not a promise with dates.

Timeboxing keeps work from spreading: fix the time, and adjust the scope to fit. "Two days for search, whatever we can do in that time."`,
        code: {
          lang: 'text',
          src: `Slice 1   create an invoice with one line and see it in a list
Slice 2   download it as a PDF
Slice 3   send it by email
Slice 4   log in, see only my own invoices`,
        },
      },
      {
        title: 'Track the work',
        body: `Put each story in a GitHub issue, with labels (bug, feature) and a milestone (MVP), and show them on a project board: To do, In progress, Done. Work on one or two at a time.

Agree on a definition of done, a checklist for every item: tested, reviewed, deployed, documented.

Write the README early. It forces you to say what the project does and how to run it, and helps reviewers and your future self.`,
        code: {
          lang: 'shell',
          src: `gh issue create --title "Send invoice by email" --label feature --milestone MVP`,
        },
      },
      {
        title: 'Ship, measure, reflect',
        body: `Pick a number that shows people get value. A good activation metric is the share of new signups who complete a key first action, such as sending their first invoice. Visits and signups alone can look good while nobody uses the product.

Some shortcuts are fine in an MVP. Take on technical debt knowingly, write it down, and plan to pay it back.

Hold a retrospective after each milestone: what went well, what did not, and what to change next time.`,
      },
    ],
    mistakes: [
      'Building for months before anyone has tried it.',
      'Adding "just one more feature" before the release.',
      'Writing stories without acceptance criteria.',
    ],
    recap: [
      'Confirm the problem with real users first.',
      'An MVP is the smallest product that tests the core value.',
      'Stories say who, what and why; acceptance criteria say when it is done.',
      'Build vertical slices and track them as issues with a definition of done.',
    ],
  },
  'summit/saas': {
    goal: 'Add the parts every paid product needs: accounts, payments, email, and data kept apart.',
    steps: [
      {
        title: 'Accounts',
        body: `Use a proven provider for authentication: Auth.js, Clerk or Supabase Auth. Login looks simple, but the edge cases (resets, sessions, social logins, attacks) are hard, and they have solved them.

If you do build a password reset, send a random token to the verified email address. It must work once and expire soon, and you store only its hash.`,
        code: {
          lang: 'ts',
          src: `const token = crypto.randomBytes(32).toString('hex');
await db.resetTokens.create({
  userId: user.id,
  hash: sha256(token),
  expiresAt: new Date(Date.now() + 30 * 60 * 1000),
});
await sendEmail(user.email, \`https://app.example.com/reset?token=\${token}\`);`,
        },
      },
      {
        title: 'Many customers, one app',
        body: `Multi-tenancy means one app serves many organisations, and each sees only its own data. A leak between customers is the worst bug a SaaS can have.

Put a tenant id on every row, and filter by it in every query. PostgreSQL's row-level security adds a second net: the database itself refuses rows of other tenants, even if a developer forgets the filter.`,
        code: {
          lang: 'sql',
          src: `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_only ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::uuid);`,
        },
        tryIt: `Create two organisations in your app and try to open one's data from the other, by changing the id in the URL.`,
      },
      {
        title: 'Taking payments',
        body: `Use Stripe Checkout or Elements, so card numbers go straight to Stripe and never touch your server. That greatly reduces what you must do for PCI compliance.

Test mode simulates everything without real money, using test card numbers such as 4242 4242 4242 4242.

A free trial is a subscription with a trial period before the first invoice. The customer portal is a page hosted by Stripe where customers change their card or cancel, so you do not have to build it.`,
        code: {
          lang: 'ts',
          src: `const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  line_items: [{ price: 'price_pro_monthly', quantity: 1 }],
  subscription_data: { trial_period_days: 14 },
  success_url: 'https://app.example.com/welcome',
  cancel_url: 'https://app.example.com/pricing',
});`,
        },
      },
      {
        title: 'Webhooks tell the truth',
        body: `Do not unlock a plan because the browser reached the success page. Users can open that address themselves, or close the tab before it loads. Stripe's webhook to your server is the confirmation. \`invoice.paid\` tells you that a subscription payment succeeded.

Verify the signature, so you know it came from Stripe. An event can arrive more than once, so remember the ids you have processed.`,
        code: {
          lang: 'ts',
          src: `const event = stripe.webhooks.constructEvent(rawBody, signature, WEBHOOK_SECRET);
if (await db.events.exists(event.id)) return ok();      // already handled

if (event.type === 'invoice.paid') {
  await activatePlan(event.data.object.customer);
}
await db.events.create({ id: event.id });`,
        },
      },
      {
        title: 'Plans, cancelling and email',
        body: `Enforce plans on the server: for each protected feature or limit, check what this organisation is entitled to. Hiding a button is not enough.

When someone cancels, stop billing at the end of the paid period, keep the data for a grace period in case they return, and delete it when they ask.

Send transactional email (receipts, resets) through a service such as Resend or Postmark, from a background job. SPF, DKIM and DMARC records in your DNS prove that the mail is really from you, so it reaches the inbox.`,
        code: {
          lang: 'ts',
          src: `async function createProject(orgId: string, data: NewProject) {
  const plan = await getPlan(orgId);
  if ((await countProjects(orgId)) >= plan.maxProjects) {
    throw new HttpError(402, 'Upgrade to add more projects');
  }
  return db.projects.create({ ...data, orgId });
}`,
        },
      },
      {
        title: 'Running it responsibly',
        body: `- Error monitoring (Sentry) shows exceptions with their context as users hit them.
- Automated, regular backups, and a test that you can restore them. An untested backup is only a hope.
- An audit log of sensitive actions: who did what, and when.
- A public status page: honest during incidents, and fewer support emails.
- GDPR gives people in the EU rights over their personal data, including access and deletion. Plan an export and a delete function from the start.`,
      },
    ],
    mistakes: [
      'Unlocking paid features from the success page instead of the webhook.',
      'Forgetting the tenant filter in one query.',
      'Having backups that nobody has ever restored.',
    ],
    recap: [
      'Use an auth provider, and isolate tenants with an id on every row.',
      'Card data goes to Stripe; the webhook confirms the payment.',
      'Verify webhook signatures and handle each event once.',
      'Check plans on the server, and test your backups.',
    ],
  },
};
