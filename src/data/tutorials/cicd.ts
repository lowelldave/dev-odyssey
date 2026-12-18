import type { Tutorial } from '../../types';

export const CICD: Record<string, Tutorial> = {
  'cicd/ci': {
    goal: 'Let a machine check every change before it reaches `main`.',
    steps: [
      {
        title: 'What CI is for',
        body: `Continuous integration runs your checks on every push and pull request. A problem is found minutes after it was written, while you still remember the code.

It fits trunk-based development: merge small changes into \`main\` often, and keep the pipeline green. Speed matters. If checks take half an hour, people switch to other work and stop looking.`,
      },
      {
        title: 'A first workflow',
        body: `GitHub Actions workflows are YAML files in \`.github/workflows/\`. The \`on:\` key says what starts them. A workflow has jobs, and a job has steps.

- \`runs-on\` picks the type of machine (the runner).
- \`uses\` runs a ready-made action. \`actions/checkout\` downloads your code onto the runner, which starts empty.
- \`run\` executes a shell command.`,
        code: {
          lang: 'yaml',
          caption: '.github/workflows/ci.yml',
          src: `name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build`,
        },
      },
      {
        title: 'Triggers',
        body: `- \`pull_request\`: when a pull request is opened or updated.
- \`push\`: on new commits.
- \`schedule\`: on a timetable, with a cron expression.
- \`workflow_dispatch\`: by hand, from the Actions tab or the API.`,
        code: {
          lang: 'yaml',
          src: `on:
  pull_request:
  schedule:
    - cron: '0 3 * * *'     # every night at 03:00 UTC
  workflow_dispatch:`,
        },
        tryIt: 'Add a workflow with `workflow_dispatch` to one of your repositories and start it from the Actions tab.',
      },
      {
        title: 'Fast and repeatable',
        body: `Put cheap checks first. Linting and type checking take seconds and catch many mistakes before the slow tests start: fail fast.

\`npm ci\` installs exactly what the lockfile says, and fails if it does not match \`package.json\`. \`npm install\` might quietly change versions. \`cache: npm\` saves the download cache between runs.

Jobs run in parallel unless \`needs\` connects them. With \`concurrency\`, a new push cancels the older run of the same branch.`,
        code: {
          lang: 'yaml',
          src: `concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true`,
        },
      },
      {
        title: 'Protect main',
        body: `A check only helps if nobody can skip it. Branch protection rules can require a pull request, a review and passing checks before merging. A check that must pass is called a required status check.

The results appear on the pull request itself, so reviewers see them before they approve.`,
        code: {
          lang: 'text',
          src: `Settings > Rules > New branch ruleset (main)
  [x] Require a pull request before merging    1 approval
  [x] Require status checks to pass            check
  [x] Block force pushes`,
        },
      },
      {
        title: 'Least privilege',
        body: 'Every run gets a `GITHUB_TOKEN`. Give it only what the job needs. If an action you use turns out to be malicious, it can then do very little.',
        code: {
          lang: 'yaml',
          src: `permissions:
  contents: read`,
        },
      },
    ],
    mistakes: [
      'Using `npm install` in CI.',
      'Running the slowest tests before the quick checks.',
      'Having CI but letting people merge when it is red.',
    ],
    recap: [
      'Workflows live in `.github/workflows/`, and `on:` sets the trigger.',
      'Order checks from fast to slow, cache dependencies, use `npm ci`.',
      'Branch protection makes the checks count.',
      'Give `GITHUB_TOKEN` minimal permissions.',
    ],
  },
  'cicd/cd': {
    goal: 'Release often and calmly: the same artifact everywhere, small steps, and a quick way back.',
    steps: [
      {
        title: 'Delivery or deployment',
        body: `Continuous delivery means that every build could be released, and a person decides when. Continuous deployment goes further: every change that passes the checks goes to production automatically.

Both work best with small changes. A small change is easier to understand, to test and to undo than a big release with fifty of them.`,
      },
      {
        title: 'Build once, deploy many',
        body: `A build artifact is the output of a build: a bundle or a Docker image. Build it once and promote the same one through test, staging and production. What you tested is then exactly what runs. If you build again for production, something may differ.

Tag images with the Git commit SHA. Then you can trace every running version back to its code, and the tag never moves.

Use \`needs:\` to make a job wait for another, and an \`if\` to deploy only from \`main\`.`,
        code: {
          lang: 'yaml',
          src: `jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t ghcr.io/ada/app:\${{ github.sha }} .
      - run: docker push ghcr.io/ada/app:\${{ github.sha }}
  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'
    environment: production
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh ghcr.io/ada/app:\${{ github.sha }}`,
        },
      },
      {
        title: 'Environments and previews',
        body: `\`environment: production\` gives a job that environment's own secrets and optional protection, such as a required approval.

Preview deployments create a temporary copy of the app for each pull request. Reviewers click a link and try the change instead of only reading code.

After each deploy, run a smoke test: does the health check answer, does the login page load?`,
        code: {
          lang: 'shell',
          src: `curl --fail --retry 5 https://app.example.com/health || ./rollback.sh`,
        },
      },
      {
        title: 'Release strategies',
        body: `- Rolling: replace old instances with new ones, a few at a time.
- Blue-green: run two identical environments and switch the traffic from the old one to the new. Switching back is instant.
- Canary: release to a small share of users first, watch the errors, then continue.`,
        code: {
          lang: 'text',
          src: `rolling      v1 v1 v1 -> v2 v1 v1 -> v2 v2 v1 -> v2 v2 v2
blue-green   traffic -> blue (v1)   |  switch  |   traffic -> green (v2)
canary       95% v1, 5% v2 -> 50/50 -> 100% v2`,
        },
      },
      {
        title: 'Going back, and feature flags',
        body: `The quickest and safest rollback is to redeploy the previous good artifact, or to switch the traffic back. Do not write a hurried fix during an outage.

Feature flags separate deploying from releasing. The code is live but switched off, and you turn it on for some users when you are ready.

Databases need care, because old and new code run side by side for a while. Make migrations backwards compatible: first add the new column, then use it, and remove the old one in a later release.`,
        code: {
          lang: 'js',
          src: `if (flags.isEnabled('new-checkout', user)) {
  return renderNewCheckout();
}
return renderCheckout();`,
        },
        tryIt: 'Write down how you would undo the last release of your own project. Could you do it in five minutes?',
      },
      {
        title: 'GitOps and measuring',
        body: `With GitOps, Git holds the desired state of your infrastructure and apps. A tool such as Argo CD compares it with reality and applies the difference. A rollback is then a \`git revert\`.

The DORA metrics show how well a team delivers:

- Deployment frequency: how often you release to production.
- Lead time for changes: from commit to production.
- Change failure rate: how many releases cause a problem.
- MTTR, mean time to recovery: how long it takes to fix one.`,
      },
    ],
    mistakes: [
      'Building separately for staging and production.',
      'Dropping a database column in the same release that stops using it.',
      'Deploying without a tested way back.',
    ],
    recap: [
      'Delivery: always releasable. Deployment: released automatically.',
      'Build once and promote the same artifact, tagged with the commit SHA.',
      'Rolling, blue-green and canary limit the damage of a bad release.',
      'Feature flags separate deploying from releasing.',
    ],
  },
  'cicd/secrets-matrix': {
    goal: 'Handle credentials safely in a pipeline, test many versions at once, and stop copying workflows.',
    steps: [
      {
        title: 'Secrets in Actions',
        body: `Store credentials under Settings, Secrets, at the level of the repository, an environment or the organisation. Use them as \`\${{ secrets.NAME }}\`.

Environment secrets are only available to jobs that target that environment, and can require an approval first.

GitHub masks secrets in logs, but only as a best effort. A value that has been changed, for example encoded, is shown. So never print one.

Workflows triggered by pull requests from forks do not get your secrets. Otherwise anyone could open a pull request that steals them.`,
        code: {
          lang: 'yaml',
          src: `jobs:
  deploy:
    environment: production
    runs-on: ubuntu-latest
    env:
      NODE_ENV: production          # for every step of this job
    steps:
      - run: ./deploy.sh
        env:
          API_TOKEN: \${{ secrets.API_TOKEN }}   # only for this step`,
        },
      },
      {
        title: 'Matrix builds',
        body: `A matrix runs the same job with several configurations in parallel. Two Node versions give two jobs, and adding two operating systems gives four.

By default, one failure cancels the others. \`fail-fast: false\` lets them all finish, so you can see whether it fails everywhere or only on Windows.`,
        code: {
          lang: 'yaml',
          src: `jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        node: [20, 22]
        os: [ubuntu-latest, windows-latest]
    runs-on: \${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '\${{ matrix.node }}' }
      - run: npm ci && npm test`,
        },
      },
      {
        title: 'No more long-lived cloud keys',
        body: `A cloud key stored as a secret works until someone revokes it, including for a thief. With OIDC, GitHub proves to the cloud which repository and branch is running, and the cloud returns credentials that expire within the hour. Nothing long-lived is stored.

The job needs the permission \`id-token: write\` to ask for that proof.`,
        code: {
          lang: 'yaml',
          src: `permissions:
  id-token: write
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: arn:aws:iam::123456789012:role/deploy
      aws-region: eu-west-1`,
        },
      },
      {
        title: 'Trust what you run',
        body: `An action is someone else's code with access to your job. Pin it to a version, or better, to a full commit SHA. A tag such as \`v4\` can be moved to different code, but a SHA cannot.

Also limit the automatic token with \`permissions: contents: read\`.

Be careful with self-hosted runners on public repositories: code from a stranger's pull request could run on your own machines.`,
        code: {
          lang: 'yaml',
          src: `permissions:
  contents: read
steps:
  - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683   # v4.2.2`,
        },
        tryIt: 'Look up the commit SHA of one action you use and pin it, with the version in a comment.',
      },
      {
        title: 'Reuse instead of copy',
        body: `A reusable workflow has the trigger \`workflow_call\`. Other workflows call it, so many repositories share one definition.

A composite action is smaller: it bundles several steps into one that you use inside a job.`,
        code: {
          lang: 'yaml',
          caption: '.github/workflows/ci.yml',
          src: `jobs:
  test:
    uses: my-org/workflows/.github/workflows/node-test.yml@v1
    with:
      node-version: 22
    secrets: inherit`,
        },
      },
      {
        title: 'Caching and useful values',
        body: `\`actions/cache\` saves files under a key and restores them when the key matches. Build the key from the lockfile's hash, so it changes when the dependencies do.

The \`github\` context holds facts about the run. \`\${{ github.sha }}\` is the commit that triggered it, and \`\${{ github.ref }}\` is the branch or tag.`,
        code: {
          lang: 'yaml',
          src: `- uses: actions/cache@v4
  with:
    path: ~/.npm
    key: npm-\${{ runner.os }}-\${{ hashFiles('package-lock.json') }}
    restore-keys: npm-\${{ runner.os }}-`,
        },
      },
    ],
    mistakes: [
      'Printing a secret to check that it is set.',
      'Storing a permanent cloud key when OIDC is available.',
      'Using an unknown action at `@main`.',
    ],
    recap: [
      'Reference secrets with `${{ secrets.NAME }}`; forks do not receive them.',
      'A matrix runs one job across versions and systems in parallel.',
      'OIDC gives short-lived cloud credentials and needs `id-token: write`.',
      'Pin actions to a SHA, and share pipelines with `workflow_call`.',
    ],
  },
};
