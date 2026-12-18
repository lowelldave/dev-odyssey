import type { Tutorial } from '../../types';

export const CLOUD: Record<string, Tutorial> = {
  'cloud/cloud-basics': {
    goal: 'Know what you rent in the cloud, who is responsible for what, and how to avoid a surprise bill.',
    steps: [
      {
        title: 'Service models',
        body: `The models differ in how much the provider runs for you:

- IaaS (infrastructure): you rent virtual machines, such as AWS EC2, and manage everything on them.
- PaaS (platform): you bring the code, and the platform runs it. Render and Heroku work this way.
- Serverless functions: you bring single functions, such as AWS Lambda. There are no servers to manage, and you pay per use.
- SaaS (software): a finished product you log in to, such as Slack or Google Workspace.

More control means more work. Start as high up the list as your app allows.`,
        code: {
          lang: 'text',
          src: `              you manage                    provider manages
IaaS          OS, runtime, app, data        hardware, virtualisation
PaaS          app, data                     the rest
Functions     code, data                    the rest, billed per call
SaaS          your settings and data        everything else`,
        },
      },
      {
        title: 'Regions and zones',
        body: `A region is a place in the world, such as Frankfurt. Choose one near your users for lower latency, or because the law says where data must stay. A second region can serve for disaster recovery.

Each region has several availability zones: separate data centres with their own power and network. If one zone fails, the others keep running, so spread important things across at least two.

Hybrid cloud means combining your own data centre with public cloud services.`,
        code: {
          lang: 'text',
          src: `region eu-central-1 (Frankfurt)
  zone a:  app server 1   database primary
  zone b:  app server 2   database standby`,
        },
      },
      {
        title: 'Shared responsibility',
        body: `The provider secures the cloud itself: buildings, hardware, the hypervisor. You secure what you put in it: your code, your data, who has access (IAM) and your settings. Most cloud leaks are customer mistakes, such as a public bucket.

With a managed service, the provider takes over more. A managed database handles backups, patching and failover for you.`,
      },
      {
        title: 'Your first hour in a new account',
        body: `The root account can do everything, so a stolen one is a catastrophe. Protect it and stop using it:

- Turn on MFA for the root account.
- Create a separate user or role for daily work, with only the permissions you need.
- Set a billing budget with alerts.`,
        code: {
          lang: 'shell',
          src: `aws sts get-caller-identity      # who am I? it should not say root`,
        },
        tryIt: 'Set a budget alert of a few dollars on your cloud account, even if you only use the free tier.',
      },
      {
        title: 'Paying for what you use',
        body: `Pay-as-you-go means you pay for what you actually use. That includes what you forgot to switch off. A free tier covers limited use, for a period or up to a quota, and then billing starts.

A cost that surprises many teams is data egress: moving data out of the cloud.

Delete what you no longer use, set budgets and alerts, and tag resources (\`team=payments\`), so you can see who owns what and what it costs.`,
      },
      {
        title: 'Scaling and lock-in',
        body: `Horizontal scaling adds more instances to share the load. Vertical scaling makes one machine bigger. Elasticity means this happens automatically with demand: more at noon, fewer at night.

The more you use one provider's special services, the harder it is to leave. That is vendor lock-in. It is often a fair trade for less work, but make it a decision. Containers and PostgreSQL run anywhere, while a proprietary database does not.`,
      },
    ],
    mistakes: [
      'Working with the root account every day.',
      'Thinking that the provider secures your data and settings.',
      'Leaving test machines running over the weekend.',
    ],
    recap: [
      'IaaS, PaaS, functions and SaaS trade control for convenience.',
      'Regions are places; availability zones are isolated data centres within one.',
      'You are responsible for your code, data and access rules.',
      'MFA and budget alerts come first.',
    ],
  },
  'cloud/services': {
    goal: 'Pick the right building block for running code, storing data and connecting it all.',
    steps: [
      {
        title: 'Running code',
        body: `- Virtual machines (EC2): full control, and you patch them yourself.
- Containers without servers (Google Cloud Run, AWS Fargate): hand over an image, and it runs and scales.
- Functions (AWS Lambda): code that runs in response to an event. You pay per call and for the time it runs.

A function that has not run for a while has a cold start: extra waiting while a new instance is prepared.

Autoscaling adds or removes instances by load or by schedule.`,
        code: {
          lang: 'js',
          caption: 'a Lambda function',
          src: `export const handler = async (event) => {
  const name = event.queryStringParameters?.name ?? 'traveller';
  return { statusCode: 200, body: JSON.stringify({ message: \`Hello, \${name}\` }) };
};`,
        },
      },
      {
        title: 'Storing data',
        body: `- Object storage (S3): files with a name, cheap and practically unlimited. Right for user uploads, images and backups.
- Block storage (EBS): behaves like a disk attached to one machine.
- Managed databases (RDS): PostgreSQL or MySQL with backups and patching done for you.

New S3 buckets are private, and public access is blocked by default. To share one private file, create a pre-signed URL: a link that works only for a short time. It also lets browsers upload straight to the bucket.`,
        code: {
          lang: 'js',
          src: `import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const url = await getSignedUrl(
  new S3Client({}),
  new GetObjectCommand({ Bucket: 'invoices', Key: '2026/42.pdf' }),
  { expiresIn: 300 },      // five minutes
);`,
        },
      },
      {
        title: 'Networking',
        body: `A VPC is your own isolated network in the cloud. Put databases in a private part of it, where the internet cannot reach them. A security group is a virtual firewall around a resource: it says which traffic may come in and go out.

A load balancer distributes requests across several instances. Put those in different availability zones, so the app stays up when one zone fails.`,
        code: {
          lang: 'text',
          src: `internet -> load balancer (public)
              -> app in zone a, app in zone b (private)
                   -> database (private, only the app's security group may connect)`,
        },
      },
      {
        title: 'Names and speed',
        body: `Managed DNS, such as Amazon Route 53 or Google Cloud DNS, points your domain at your services.

A CDN such as CloudFront or Cloudflare keeps copies of your files at edge locations around the world. A visitor in Tokyo gets the image from Tokyo, not from Frankfurt. Your servers have less to do as well.`,
        tryIt: 'Open a big site in DevTools, click an image and look for a header such as `cf-cache-status` or `x-cache`.',
      },
      {
        title: 'IAM: who may do what',
        body: `A policy lists allowed actions on certain resources. A role is a set of permissions that a service or person can take on for a while, without a stored password. Give your app a role instead of putting keys in it.

Follow least privilege: if the app only reads one bucket, allow only \`s3:GetObject\` on that bucket.`,
        code: {
          lang: 'json',
          src: `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::invoices/*"
  }]
}`,
        },
      },
      {
        title: 'Decoupling with a queue',
        body: `A message queue such as SQS sits between two services. One adds work, and the other takes it when it has time. If the second is slow or down, nothing is lost: the messages wait.

A typical upload uses several blocks together: the browser uploads to S3, which puts a message on a queue, and a function makes the thumbnail.`,
      },
    ],
    mistakes: [
      `Storing uploads on a server's own disk, where they vanish when it is replaced.`,
      'Using `"Action": "*"` in a policy because it is quicker.',
      'Giving the database a public address.',
    ],
    recap: [
      'VMs, containers or functions: choose by how much you want to manage.',
      'S3 for files, block storage for disks, RDS for relational data.',
      'VPCs and security groups isolate; load balancers and CDNs distribute.',
      'Roles with narrow policies, not shared keys.',
    ],
  },
  'cloud/iac-observe': {
    goal: 'Describe infrastructure in code, and see what your system is doing before users tell you.',
    steps: [
      {
        title: 'Why infrastructure as code',
        body: `Clicking in a console works once. Nobody can review it, repeat it or undo it. Infrastructure as code puts servers, networks and databases in versioned files. You can review a change in a pull request and build the same environment again.

Terraform is declarative: you describe the result you want, and it works out the steps. Pulumi does the same from general-purpose languages such as TypeScript or Python.`,
        code: {
          lang: 'hcl',
          caption: 'main.tf',
          src: `resource "aws_s3_bucket" "uploads" {
  bucket = "quest-uploads"
  tags   = { team = "web" }
}`,
        },
      },
      {
        title: 'The Terraform cycle',
        body: `- \`terraform init\` downloads the providers.
- \`terraform plan\` shows what would change, without doing it. Read it, especially the lines that say destroy.
- \`terraform apply\` makes those changes.
- \`terraform destroy\` removes everything it manages.

Apply is idempotent: run it again without changing the code, and nothing happens.`,
        code: {
          lang: 'shell',
          src: `terraform init
terraform plan -out=plan.tfplan
terraform apply plan.tfplan`,
        },
        tryIt: 'Create a bucket with Terraform, run `apply` a second time, and confirm that it reports no changes.',
      },
      {
        title: 'State, drift and modules',
        body: `Terraform keeps a state file that maps your code to the real resources. Store it remotely and locked, so the team shares one truth and two people cannot apply at once. It can contain secrets, so never commit it.

If someone changes a resource by hand, reality no longer matches the code. This is called drift, and the next plan shows it.

Modules are reusable packages of configuration, for example "a web app with a database".`,
        code: {
          lang: 'hcl',
          src: `terraform {
  backend "s3" {
    bucket       = "quest-terraform-state"
    key          = "prod/terraform.tfstate"
    region       = "eu-west-1"
    use_lockfile = true
  }
}`,
        },
      },
      {
        title: 'Logs, metrics and traces',
        body: `The three pillars of observability answer different questions:

- Logs: what happened? Write them as JSON, so tools can search and filter by field.
- Metrics: how much, how often? Numbers over time, such as requests per second.
- Traces: where did the time go? The path of one request through all services.

OpenTelemetry is a vendor-neutral standard for collecting all three, so you can change your monitoring tool without changing your code.`,
        code: {
          lang: 'json',
          src: `{ "level": "error", "msg": "payment failed", "orderId": 42, "durationMs": 812, "traceId": "a1b2c3" }`,
        },
      },
      {
        title: 'What to measure',
        body: `Google's four golden signals are a good start for any service: latency, traffic, errors and saturation (how full it is).

An SLI is a measured indicator, such as the share of requests that succeed. An SLO is the target for it, such as 99.9% over 30 days.`,
        code: {
          lang: 'text',
          src: `SLI    successful requests / all requests  =  99.95%
SLO    at least 99.9% over 30 days         ->  target met`,
        },
      },
      {
        title: 'Alerts people act on',
        body: `Alert on what users feel: a high error rate, slow pages. High CPU for a minute is not a reason to wake anyone.

Too many alerts cause alert fatigue: people stop reading them and miss the real one. Every alert should need action and say what to do first.`,
        code: {
          lang: 'yaml',
          src: `- alert: HighErrorRate
  expr: sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) > 0.02
  for: 10m
  annotations:
    summary: More than 2% of requests are failing
    runbook: https://wiki.example.com/runbooks/errors`,
        },
      },
    ],
    mistakes: [
      'Applying without reading the plan.',
      'Changing resources by hand and causing drift.',
      'Alerting on every small spike.',
    ],
    recap: [
      '`init`, `plan`, `apply`: read the plan first.',
      'Keep the state remote and locked.',
      'Logs, metrics and traces, collected with OpenTelemetry.',
      'Alert on symptoms users feel.',
    ],
  },
};
