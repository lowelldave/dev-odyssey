import type { Tutorial } from '../../types';

export const SECURITY: Record<string, Tutorial> = {
  'security/owasp': {
    goal: 'Recognise the most common ways web apps get broken into, and the habit that stops each one.',
    steps: [
      {
        title: 'Broken access control',
        body: `OWASP publishes a Top 10 list of the biggest web risks. Number one is broken access control: someone can see or do what they should not.

The classic case is IDOR, an Insecure Direct Object Reference. User A changes \`/invoices/122\` to \`/invoices/123\` and reads user B's invoice. Hiding the link or using random ids is not a fix. The server must check, on every request, that this user may access this object.`,
        code: {
          lang: 'js',
          src: `app.get('/invoices/:id', requireLogin, async (req, res) => {
  const invoice = await db.findInvoice(req.params.id);
  if (!invoice || invoice.userId !== req.user.id) return res.sendStatus(404);
  res.json(invoice);
});`,
        },
        tryIt: `Log in to one of your own apps with two accounts, and try to open one account's data from the other.`,
      },
      {
        title: 'Injection',
        body: `Injection happens when input is mixed into a command. Treat all input as untrusted: form fields, but also headers, cookies, file uploads and query strings.

- SQL: use parameterised queries, so values never become part of the SQL text.
- Shell: \`exec('ping ' + host)\` runs \`example.com; rm -rf /\` too. Use \`execFile\` or \`spawn\` with an array of arguments and no shell.`,
        code: {
          lang: 'js',
          src: `import { execFile } from 'node:child_process';

db.query('SELECT * FROM users WHERE email = $1', [email]);
execFile('ping', ['-c', '1', host], callback);     // host is only ever an argument`,
        },
      },
      {
        title: 'Misconfiguration and errors',
        body: `Many break-ins need no clever attack. Examples are a default admin password left enabled, a public storage bucket, or debug mode in production.

Error pages leak too. A stack trace shows file paths, versions and queries that help an attacker. Log the details, and show the user a short message.

When a security check itself fails with an error, deny access. This is called failing closed.`,
        code: {
          lang: 'js',
          src: `let allowed = false;                 // deny by default
try {
  allowed = await canEdit(user, doc);
} catch (err) {
  log.error(err);                    // stays false: fail closed
}
if (!allowed) return res.sendStatus(403);`,
        },
      },
      {
        title: 'Dependencies and the supply chain',
        body: `Most of your app is code from others. A CVE is a public identifier for one known vulnerability. \`npm audit\` checks your packages against that list, and Dependabot opens pull requests that update vulnerable or outdated ones.

A supply chain attack goes one step earlier: it compromises a package or a build process to reach everyone who uses it. Commit your lockfile, add few dependencies, and look at a package before you install it.`,
        code: {
          lang: 'shell',
          src: `npm audit                   # list known vulnerabilities
npm audit fix               # apply safe updates
npm ci                      # install exactly what the lockfile says`,
        },
      },
      {
        title: 'SSRF',
        body: `In server-side request forgery, the attacker makes your server send a request for them. If your app fetches any URL a user enters, they can point it at internal addresses that only your server can reach, such as the cloud's metadata service.

Allow only known hosts, refuse private addresses, and do not follow redirects blindly.`,
        code: {
          lang: 'js',
          src: `const ALLOWED = new Set(['images.example.com']);
const url = new URL(req.body.imageUrl);
if (url.protocol !== 'https:' || !ALLOWED.has(url.hostname)) return res.sendStatus(400);
await fetch(url, { redirect: 'error' });`,
        },
      },
      {
        title: 'Logging, layers and thinking ahead',
        body: `Log failed logins and denied access. A sudden rise shows a brute-force attack while it is happening. Never log passwords, tokens or full card numbers.

Defence in depth means several layers: validation, permissions, a limited database account, monitoring. When one fails, the others still hold.

Threat modelling is doing this thinking early. While designing, list what is worth protecting, who might attack it and how, and what you will do about it.`,
        code: {
          lang: 'text',
          src: `What are we building?       a page where users upload invoices
What can go wrong?          reading others' files, huge uploads, malware
What will we do about it?   owner check, size limit, scan, private storage
Did we do a good job?       test with a second account`,
        },
      },
    ],
    mistakes: [
      'Checking permissions only by hiding buttons in the UI.',
      'Passing user input to `exec`.',
      'Showing raw error messages in production.',
    ],
    recap: [
      'Broken access control is number one: check ownership on the server, on every request.',
      'Keep input out of commands: parameterised queries, argument arrays.',
      'Scan dependencies with `npm audit` and Dependabot.',
      'Fail closed, log security events, and add layers.',
    ],
  },
  'security/xss-csrf': {
    goal: `Understand the browser's security rules, and how attackers get around them.`,
    steps: [
      {
        title: 'Cross-site scripting (XSS)',
        body: `XSS means an attacker's script runs on your page, with your user's login. There are three kinds:

- Stored: the script is saved on the server, for example in a comment, and served to other users.
- Reflected: it comes back from the request, such as a search term.
- DOM-based: your own client code writes untrusted data into the page, as in \`innerHTML = location.hash\`.

The defence is to encode output for the place it goes, so \`<\` becomes \`&lt;\` and is shown as text.`,
        code: {
          lang: 'js',
          src: `element.innerHTML = comment;       // runs <img src=x onerror=...>
element.textContent = comment;     // shown as plain text`,
        },
      },
      {
        title: 'React and XSS',
        body: `React escapes text by default, so \`{comment}\` is safe. Two gaps remain:

- \`dangerouslySetInnerHTML\` skips the escaping. If you must show HTML, clean it first with a library such as DOMPurify.
- \`<a href={userUrl}>\` can hold \`javascript:…\`, which runs when clicked. Allow only \`http:\` and \`https:\`.`,
        code: {
          lang: 'tsx',
          src: `const safeUrl = /^https?:\\/\\//i.test(userUrl) ? userUrl : '#';

<p>{comment}</p>
<a href={safeUrl}>Website</a>
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />`,
        },
      },
      {
        title: 'Content Security Policy',
        body: `CSP is a response header that limits where scripts may come from. Even if an attacker injects a script, the browser refuses to run it.

\`script-src 'self'\` allows scripts only from your own origin. Inline code, including \`onclick="…"\`, is blocked too, because that is how injected code usually runs. A specific inline script can be allowed with a nonce or hash.

The \`frame-ancestors\` directive stops clickjacking, where a site loads yours in an invisible frame and tricks people into clicking on it.`,
        code: {
          lang: 'http',
          src: `Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-r4nd0m'; frame-ancestors 'none'`,
        },
        tryIt: 'Open DevTools on a big site, find its `Content-Security-Policy` header, and read the `script-src` part.',
      },
      {
        title: 'CSRF',
        body: `Browsers attach cookies to requests automatically. In cross-site request forgery, another site makes your logged-in browser send a request to your bank, and the cookie goes along.

Two common defences work well together: \`SameSite\` cookies, which stay home on most cross-site requests, and anti-CSRF tokens, a secret value in your form that the other site cannot know.`,
        code: {
          lang: 'html',
          src: `<!-- on evil.com -->
<form action="https://bank.com/transfer" method="POST">
  <input name="to" value="attacker" />
</form>
<script>document.forms[0].submit()</script>`,
        },
      },
      {
        title: 'Cookie attributes',
        body: `Three attributes on every session cookie:

- \`HttpOnly\`: hidden from JavaScript, so XSS cannot read it.
- \`Secure\`: sent only over HTTPS.
- \`SameSite=Lax\`: left out of most requests from other sites, which helps against CSRF.`,
        code: {
          lang: 'http',
          src: `Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/`,
        },
      },
      {
        title: 'Same-origin policy and CORS',
        body: `An origin is the scheme, host and port together. The same-origin policy stops scripts on one origin from reading data of another. Without it, any page could read your email.

CORS relaxes that rule on purpose. The server names who may read its responses with \`Access-Control-Allow-Origin\`. For requests that could change something, the browser first sends a preflight: an \`OPTIONS\` request asking whether the real one is allowed. With cookies, the wildcard \`*\` is rejected: you must name the origin.

Only browsers enforce CORS. \`curl\` ignores it, so it is never a replacement for authentication.`,
        code: {
          lang: 'http',
          src: `OPTIONS /api/orders HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: PUT

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, PUT
Access-Control-Allow-Credentials: true`,
        },
      },
    ],
    mistakes: [
      'Thinking that CORS protects an API from scripts or `curl`.',
      'Setting `innerHTML` with user data.',
      `Allowing \`'unsafe-inline'\` in \`script-src\`, which switches off most of the protection.`,
    ],
    recap: [
      `XSS runs an attacker's script on your page: encode output, add a CSP.`,
      'CSRF abuses automatic cookies: `SameSite` and anti-CSRF tokens.',
      '`HttpOnly`, `Secure` and `SameSite` belong on every session cookie.',
      'CORS lets chosen origins read responses; only browsers enforce it.',
    ],
  },
  'security/secrets': {
    goal: 'Keep keys out of your code, encrypt the traffic, and limit what a stolen key can do.',
    steps: [
      {
        title: 'When a secret leaks',
        body: `If you push an API key, revoke or rotate it first. Deleting the commit is not enough: it lives on in the history, in forks and in caches, and bots scan new commits within minutes.

Then remove it from the code, check the logs for misuse, and clean the history if you want to.`,
        code: {
          lang: 'text',
          src: `1. Revoke or rotate the key now
2. Check the provider's logs for use you do not recognise
3. Move the new key to an environment variable or secret manager
4. Optional: clean the history with git filter-repo`,
        },
      },
      {
        title: 'Keep secrets out of Git',
        body: `Put real values in \`.env\`, which Git ignores. Commit a \`.env.example\` with the variable names and placeholder values, so others know what is needed.

Scanners such as gitleaks, TruffleHog and GitHub secret scanning search code and history for leaked keys. GitHub push protection blocks a push that contains a recognised secret.

Anything in your frontend bundle is public. Anyone can read a key placed there, so call such APIs from your server.`,
        code: {
          lang: 'shell',
          caption: '.env.example',
          src: `DATABASE_URL=postgres://user:password@localhost:5432/app
STRIPE_SECRET_KEY=sk_test_replace_me`,
        },
        tryIt: 'Run `npx gitleaks detect` or TruffleHog on one of your repositories.',
      },
      {
        title: 'Secret managers and rotation',
        body: `In production, a secrets manager stores secrets encrypted, controls who may read them, records each access and helps rotate them. Examples are AWS Secrets Manager, HashiCorp Vault and Doppler.

Key rotation means replacing credentials regularly, and at once after a leak, so old ones stop working.

Use different credentials for development, staging and production. A leaked development key then opens nothing important.`,
        code: {
          lang: 'js',
          src: `import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({});
const { SecretString } = await client.send(new GetSecretValueCommand({ SecretId: 'prod/db' }));`,
        },
      },
      {
        title: 'HTTPS everywhere',
        body: `TLS encrypts the traffic and proves who the server is. Let's Encrypt issues free certificates automatically. Accept only TLS 1.2 and 1.3, since older versions have known weaknesses.

HSTS tells the browser to use only HTTPS for your site. \`max-age\` is how many seconds it remembers that: 31536000 is one year.

Mixed content is an HTTPS page that loads something over plain HTTP. Browsers block or upgrade it, because that one file could be changed on the way.`,
        code: {
          lang: 'http',
          src: `Strict-Transport-Security: max-age=31536000; includeSubDomains`,
        },
      },
      {
        title: 'Least privilege',
        body: `Give each user, key and service only the permissions it needs. An API that only reads reports gets a read-only account limited to those tables. If it is ever broken into, the attacker cannot delete or change anything.

The same goes for cloud roles, GitHub tokens and API keys.`,
        code: {
          lang: 'sql',
          src: `CREATE ROLE report_api LOGIN PASSWORD '...';
GRANT SELECT ON sales, customers TO report_api;   -- nothing else`,
        },
      },
      {
        title: 'Slow attackers down',
        body: `Rate limiting caps how many requests a client may make. It protects logins from brute force, and expensive endpoints from abuse. Multi-factor authentication complements it best: even a correctly guessed password is not enough.

Turn on two-factor for your GitHub and npm accounts as well. A stolen password could otherwise publish malicious code to everyone who uses your package.

A web application firewall (WAF) sits in front of the app and filters known malicious traffic. It is an extra layer, not a replacement for fixing the code.`,
        code: {
          lang: 'js',
          src: `import rateLimit from 'express-rate-limit';

app.use('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));`,
        },
      },
    ],
    mistakes: [
      'Deleting the commit and thinking the key is safe again.',
      'Putting a secret key in frontend code.',
      `Giving an app the database owner's account.`,
    ],
    recap: [
      'A leaked secret must be revoked or rotated first.',
      'Commit `.env.example`, never `.env`; scan with gitleaks or push protection.',
      'HTTPS everywhere, TLS 1.2 or newer, and HSTS.',
      'Least privilege, rate limits and two-factor limit the damage.',
    ],
  },
};
