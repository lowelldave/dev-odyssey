import type { Tutorial } from '../../types';

export const AI_APPS: Record<string, Tutorial> = {
  'ai-apps/api': {
    goal: 'Call a language model from your own code, safely and reliably.',
    steps: [
      {
        title: 'The first request',
        body: `You send a list of messages and get one back. The official SDK (software development kit) is better than plain HTTP: it has types, retries and streaming built in.

The examples use Anthropic's Messages API. Others differ in details, but the ideas are the same. \`max_tokens\` limits the length of the answer. The system prompt is a top-level \`system\` parameter, not a message.`,
        code: {
          lang: 'ts',
          src: `// npm install @anthropic-ai/sdk
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();       // reads ANTHROPIC_API_KEY from the environment

const reply = await client.messages.create({
  model: 'claude-opus-5-5',
  max_tokens: 16000,
  system: 'You are a friendly guide in a fantasy world. Answer briefly.',
  messages: [{ role: 'user', content: 'Where can I buy a sword?' }],
});
for (const block of reply.content) {
  if (block.type === 'text') console.log(block.text);
}`,
        },
      },
      {
        title: 'Keep the key on the server',
        body: `Whoever has your API key can spend your money. It belongs in an environment variable or a secret manager on your server, never in browser code. The browser calls your backend, and your backend calls the model.

If a key ends up in a public repository, revoke it and create a new one at once. Deleting the commit is not enough.

Limit how often each user can call your endpoint. Otherwise one person can use up your budget.`,
        code: {
          lang: 'text',
          src: `browser  ->  your server (login, rate limit, API key)  ->  LLM API`,
        },
      },
      {
        title: 'A conversation',
        body: `The API is stateless: it remembers nothing. To continue a conversation, send the history again with each request. Messages with \`role: "assistant"\` are the model's earlier replies.

Long histories cost more and can reach the context limit. Count the tokens before a very long request.`,
        code: {
          lang: 'ts',
          src: `const messages: Anthropic.MessageParam[] = [];

async function say(text: string) {
  messages.push({ role: 'user', content: text });
  const reply = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 16000, messages });
  messages.push({ role: 'assistant', content: reply.content });
  return reply;
}

const { input_tokens } = await client.messages.countTokens({ model: 'claude-opus-5-5', messages });`,
        },
        tryIt: 'Tell the model your name, then ask for it in a second request. Do it once with and once without the history.',
      },
      {
        title: 'Read the whole response',
        body: `Look at why the model stopped. \`stop_reason: "max_tokens"\` means that the answer was cut off at your limit.

Log \`usage\` for each request, with the feature it belongs to. Then you know what everything costs and can find the expensive parts.`,
        code: {
          lang: 'ts',
          src: `if (reply.stop_reason === 'max_tokens') console.warn('The answer was cut off');

console.log({
  feature: 'guide-chat',
  input: reply.usage.input_tokens,
  output: reply.usage.output_tokens,
});`,
        },
      },
      {
        title: 'When it goes wrong',
        body: `- 400: your request is malformed. Sending it again fails the same way, so fix it.
- 401: the API key is missing or invalid.
- 429: too many requests. Wait and try again.
- 5xx: a problem at the provider, usually short. Try again.

Retry only the temporary ones: 429 and 5xx. Use exponential backoff with jitter: wait longer each time, plus a little randomness, so clients do not all return at once.`,
        code: {
          lang: 'ts',
          src: `async function withRetry<T>(call: () => Promise<T>, tries = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await call(); }
    catch (e: any) {
      const temporary = e.status === 429 || e.status >= 500;
      if (!temporary || i === tries - 1) throw e;
      await new Promise((r) => setTimeout(r, 2 ** i * 1000 + Math.random() * 500));
    }
  }
}
// the official SDK already does this: new Anthropic({ maxRetries: 4 })`,
        },
      },
      {
        title: 'Timeouts and choosing a model',
        body: `Set a timeout, so a request that hangs does not block your server.

Providers offer models of different sizes. Start with a capable one, to see what is possible. Then try a smaller one on your test cases, and use it if the quality holds.`,
        code: {
          lang: 'ts',
          src: `const client = new Anthropic({ timeout: 60_000, maxRetries: 3 });    // milliseconds`,
        },
      },
    ],
    mistakes: [
      'Calling the LLM API directly from the browser with your key.',
      'Retrying a 400 or 401.',
      'Ignoring `stop_reason`, and showing half an answer.',
    ],
    recap: [
      'The server holds the key; the browser talks to your server.',
      'The API is stateless: send the history each time.',
      'Retry 429 and 5xx with backoff; fix 400 and 401.',
      'Log token usage for every request.',
    ],
  },
  'ai-apps/streaming': {
    goal: 'Show answers while they are being written, and build a chat that feels good to use.',
    steps: [
      {
        title: 'Why stream',
        body: `A long answer can take many seconds. With streaming, the first words appear almost at once. The total time is the same, but it feels far faster. The time until the first piece appears is called time to first token.

Streaming usually uses Server-Sent Events (SSE): the server keeps the response open and sends lines that start with \`data:\`, each message ending with a blank line.`,
        code: {
          lang: 'text',
          src: `data: {"text": "Once"}

data: {"text": " upon a time"}

event: done
data: {}`,
        },
      },
      {
        title: 'The server side',
        body: 'Pass each piece on as it arrives. If the user disconnects or presses Stop, abort the request to the provider too. Otherwise it keeps writing, and you keep paying.',
        code: {
          lang: 'ts',
          caption: 'server.ts',
          src: `app.post('/api/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');

  const stream = client.messages.stream({
    model: 'claude-opus-5-5', max_tokens: 64000, messages: req.body.messages,
  });
  res.on('close', () => stream.abort());

  stream.on('text', (text) => res.write(\`data: \${JSON.stringify({ text })}\\n\\n\`));
  stream.on('error', () => { res.write('event: failed\\ndata: {}\\n\\n'); res.end(); });
  stream.on('end', () => { res.write('event: done\\ndata: {}\\n\\n'); res.end(); });
});`,
        },
      },
      {
        title: 'The browser side',
        body: `The browser's \`EventSource\` can only send GET requests. A chat needs POST, so use \`fetch\` and read the body as a stream. One chunk may contain half a message, so collect the text and split it at blank lines. You know it is finished when the final event arrives or the stream closes.

An \`AbortController\` cancels the request when the user presses Stop.`,
        code: {
          lang: 'ts',
          src: `const controller = new AbortController();      // Stop button: controller.abort()
const res = await fetch('/api/chat', {
  method: 'POST', signal: controller.signal,
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }),
});

const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
let buffer = '';
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += value;
  const parts = buffer.split('\\n\\n');
  buffer = parts.pop()!;                        // perhaps incomplete: keep it
  for (const part of parts) if (part.startsWith('data: ')) append(JSON.parse(part.slice(6)).text);
}`,
        },
        tryIt: 'Add a Stop button, press it in the middle of an answer, and check the server log: did the request to the provider stop?',
      },
      {
        title: 'A pleasant chat',
        body: `- Show the user's message immediately, before the server has confirmed it (optimistic UI).
- Offer Stop, and Regenerate, which runs the last user message again.
- Scroll along with the text, unless the user has scrolled up to read.
- If the connection breaks, keep the text so far, show an error and offer to retry.
- Put the messages in an \`aria-live="polite"\` region, so screen readers announce them.

Updating React for every token can be slow. Collect the text and update once per animation frame.`,
        code: {
          lang: 'tsx',
          src: `const pending = useRef('');
function append(text: string) {
  if (!pending.current) requestAnimationFrame(() => {
    const chunk = pending.current;
    pending.current = '';
    setReply((r) => r + chunk);
  });
  pending.current += text;
}

<div aria-live="polite">{reply}</div>`,
        },
      },
      {
        title: 'Safe Markdown',
        body: 'Models often answer in Markdown. Treat that text as untrusted: it can contain a script, for example copied from a web page. Never put raw output into `dangerouslySetInnerHTML`. Use a renderer that blocks HTML, or sanitise it, to prevent XSS.',
        code: {
          lang: 'tsx',
          src: `import Markdown from 'react-markdown';        // does not render raw HTML by default

<Markdown>{message.text}</Markdown>

// or, if you must create HTML yourself
const safe = DOMPurify.sanitize(marked.parse(message.text) as string);`,
        },
      },
      {
        title: 'Saving, libraries and one common surprise',
        body: `Save the answer in your database when the stream ends. If it failed, save the partial text and mark it.

The Vercel AI SDK does much of this work and supports many providers. Its \`useChat\` hook manages the messages and the state of the stream in a component.

Does it stream on your laptop, but arrive all at once in production? Then a proxy or CDN is probably buffering the response. Switch buffering off for that route.`,
        code: {
          lang: 'text',
          caption: 'nginx',
          src: `location /api/chat {
  proxy_pass http://app;
  proxy_buffering off;
}`,
        },
      },
    ],
    mistakes: [
      'Rendering model output as raw HTML.',
      'Stopping only the display, while the provider keeps generating.',
      'Forcing the page to scroll down while the user is reading.',
    ],
    recap: [
      'Streaming shortens the time to the first token.',
      'Use `fetch` with a reader for POST, and `AbortController` to stop.',
      'Save when the stream ends, and keep partial text on errors.',
      'Sanitise Markdown before you show it.',
    ],
  },
  'ai-apps/structured-tools': {
    goal: 'Get data you can rely on from a model, and let it use your functions safely.',
    steps: [
      {
        title: 'Structured output',
        body: `For a program, you need JSON with known fields. Describe it with a JSON Schema: \`required\` lists the fields that must be present, and an \`enum\` allows only certain values.

Many APIs can make the model follow a schema. Validate anyway: an answer can be cut off, refused, or correct in form and wrong in content.`,
        code: {
          lang: 'ts',
          src: `import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

const Ticket = z.object({
  topic: z.enum(['delivery', 'billing', 'other']),
  urgent: z.boolean(),
  summary: z.string(),
});

const res = await client.messages.parse({
  model: 'claude-opus-5-5',
  max_tokens: 16000,
  messages: [{ role: 'user', content: \`Classify this message: \${message}\` }],
  output_config: { format: zodOutputFormat(Ticket) },
});
const ticket = res.parsed_output;      // null if it could not be parsed`,
        },
      },
      {
        title: 'Validating',
        body: `In TypeScript, use Zod. \`safeParse\` does not throw; it returns success with the data, or the error. In Python, Pydantic turns data into typed models.

If validation fails, send the error back to the model and ask again, once or twice.`,
        code: {
          lang: 'ts',
          src: `const result = Ticket.safeParse(JSON.parse(text));

if (!result.success) {
  messages.push(
    { role: 'assistant', content: text },
    { role: 'user', content: \`That was not valid: \${result.error.message}. Send corrected JSON only.\` },
  );
  // ...ask again
}
// Python:  class Ticket(BaseModel): topic: Literal["delivery", "billing", "other"]; urgent: bool`,
        },
      },
      {
        title: 'Describing a tool',
        body: `With tools, a model can look things up or do something. You describe each function: name, description and input schema. The model never runs it. It only answers with a request: the tool's name and the arguments as JSON.

Write the description with care. From it, the model decides when and how to use the tool.`,
        code: {
          lang: 'ts',
          src: `const tools: Anthropic.Tool[] = [{
  name: 'get_weather',
  description: 'Get the current weather for one city. Use it whenever the user asks about weather.',
  input_schema: {
    type: 'object',
    properties: { city: { type: 'string', description: 'City name, e.g. Paris' } },
    required: ['city'],
  },
}];`,
        },
      },
      {
        title: 'The tool loop',
        body: `Your code runs the function and sends the result back. The loop goes on until the model answers without asking for a tool.

Each result carries the id of its call, so the model knows which is which. The model may ask for several tools in one turn (parallel tool calls). Send all their results together.

If a tool fails, send the error as the result. The model can then try something else.`,
        code: {
          lang: 'ts',
          src: `while (true) {
  const res = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 16000, tools, messages });
  messages.push({ role: 'assistant', content: res.content });

  const calls = res.content.filter((b) => b.type === 'tool_use');
  if (calls.length === 0) break;                      // the final answer

  const results: Anthropic.ToolResultBlockParam[] = await Promise.all(calls.map(async (call) => {
    try {
      return { type: 'tool_result', tool_use_id: call.id, content: await runTool(call.name, call.input) };
    } catch (e) {
      return { type: 'tool_result', tool_use_id: call.id, content: String(e), is_error: true };
    }
  }));
  messages.push({ role: 'user', content: results });
}`,
        },
        tryIt: 'Add a second tool, such as a calculator, and ask a question that needs both.',
      },
      {
        title: 'Tools are dangerous',
        body: `Anything a model can do, a manipulated model can do too.

- Least privilege: each tool gets only the access it needs.
- Narrow tools: \`get_order(id)\` instead of "run any SQL", which could delete or leak everything.
- Validate arguments. If the model sends "next Friday" as a date, parse and check it, and return a clear error if it is not valid.
- Ask the user before something destructive, such as deleting or paying.`,
        code: {
          lang: 'ts',
          src: `const GetOrder = z.object({ id: z.string().uuid() });

async function runTool(name: string, input: unknown) {
  if (name !== 'get_order') throw new Error(\`Unknown tool: \${name}\`);
  const { id } = GetOrder.parse(input);
  const order = await db.orders.find({ id, userId: currentUser.id });    // only their own
  return order ? JSON.stringify(order) : 'No such order';
}`,
        },
      },
      {
        title: 'Images and PDFs',
        body: 'Many models read more than text. Add an image block to the message, with a URL or base64 data, and put your question after it. PDFs work in a similar way.',
        code: {
          lang: 'ts',
          src: `messages: [{
  role: 'user',
  content: [
    { type: 'image', source: { type: 'url', url: 'https://example.com/receipt.png' } },
    { type: 'text', text: 'What is the total on this receipt?' },
  ],
}]`,
        },
      },
    ],
    mistakes: [
      'Using model output without validating it.',
      'Giving the model one tool that can do everything.',
      'Throwing an exception when a tool fails, instead of returning the error.',
    ],
    recap: [
      'Schemas describe outputs and tool inputs; validate both.',
      'The model requests a tool, and your code runs it.',
      'Send results back with the matching id, until no more tools are requested.',
      'Narrow tools, least privilege, and confirmation for risky actions.',
    ],
  },
};
