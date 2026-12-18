import type { Tutorial } from '../../types';

export const AGENTS: Record<string, Tutorial> = {
  'agents/agent-loop': {
    goal: 'Build a program in which the model decides the next step, and keep it under control.',
    steps: [
      {
        title: 'Call, workflow, agent',
        body: `- A single call: one question, one answer.
- A workflow: your code sets the path, and some steps are LLM calls.
- An agent: the model chooses its own steps. It calls tools, looks at the results and goes on until it is done.

An agent is flexible, but slower, more expensive and harder to predict. Start with the simplest thing that works.`,
      },
      {
        title: 'Workflow patterns',
        body: `- Prompt chaining: fixed steps in order, for tasks that divide cleanly.
- Routing: classify the input and send it to a specialist prompt or model.
- Parallelisation: run independent parts at the same time, then combine them.
- Evaluator and optimiser: one model writes, another criticises, in a loop.`,
        code: {
          lang: 'python',
          src: `# chaining
facts = ask("List the facts in this report:\\n" + report)
draft = ask("Write a press release from these facts:\\n" + facts)

# routing
topic = ask("Reply with one word, billing or technical:\\n" + message).strip()
reply = ask(PROMPTS[topic] + message)

# evaluator and optimiser
for _ in range(3):
    critique = ask("List real problems in this text, or reply OK:\\n" + draft)
    if critique.strip() == "OK": break
    draft = ask(f"Improve the text.\\n\\nText:\\n{draft}\\n\\nProblems:\\n{critique}")`,
        },
      },
      {
        title: 'The loop',
        body: `Think, call a tool, observe the result, repeat. The results go back to the model, so it can decide what to do next. The loop ends when the model answers without requesting a tool.

Always set limits: a maximum number of steps, a budget and a timeout. Without them, a confused agent can run and cost money for hours.`,
        code: {
          lang: 'python',
          src: `def run_agent(task, max_steps=15):
    messages = [{"role": "user", "content": task}]
    for step in range(max_steps):
        reply = call_model(messages, tools=TOOLS)
        messages.append(assistant_message(reply))
        log(step, reply)                              # for debugging and audits
        if not reply.tool_calls:
            return reply.text                         # finished
        messages.append(tool_results([run_tool(c) for c in reply.tool_calls]))
    return "Stopped: step limit reached"`,
        },
      },
      {
        title: 'Good tools',
        body: `A few clearly separate tools work better than thirty that overlap. The model chooses by name and description, so say what the tool does, when to use it and what it returns.

- Return errors as results, with a hint. The model can then correct itself.
- Make tools that change something idempotent where possible, so a repeated call does no extra harm.
- Give narrow access. An agent that reads issues needs a read-only token for that one repository.`,
        code: {
          lang: 'python',
          src: `def create_ticket(title, request_id):
    """Create one support ticket. Reuse the same request_id when you retry."""
    existing = db.tickets.find_one(request_id=request_id)
    if existing:
        return f"Already created: {existing.id}"
    if len(title) > 120:
        return "Error: title is too long (120 characters at most). Shorten it and try again."
    return f"Created: {db.tickets.insert(title=title, request_id=request_id).id}"`,
        },
      },
      {
        title: 'Approval, loops and memory',
        body: `Sending email, paying and deleting need a person's approval before they run.

Watch for an agent that calls the same tool with the same arguments again and again. Detect it, then stop or tell it to try another way.

Long runs fill the context window. Summarise or remove old steps, and let the agent keep notes in a file outside the context.`,
        code: {
          lang: 'python',
          src: `RISKY = {"send_email", "pay_invoice", "delete_file"}
seen = Counter()

def run_tool(call):
    key = (call.name, json.dumps(call.args, sort_keys=True))
    seen[key] += 1
    if seen[key] > 3:
        return "You made this exact call 3 times already. Try a different approach."
    if call.name in RISKY and not ask_user(f"Allow {call.name} with {call.args}?"):
        return "The user declined this action."
    return TOOLS_BY_NAME[call.name](**call.args)`,
        },
        tryIt: 'Build an agent with two tools, a search and a calculator, a limit of 10 steps and a log of every step.',
      },
      {
        title: 'Is it any good?',
        body: 'Judge an agent by whether the task was completed, from start to end, and then look at the steps: how many, how expensive, which detours. Keep a log of each prompt, tool call and result. Without it, you cannot explain a failure.',
      },
    ],
    mistakes: [
      'Building an agent where a fixed workflow would do.',
      'Running without limits on steps and cost.',
      'Giving an agent your full-access credentials.',
    ],
    recap: [
      'In a workflow, code decides the path; in an agent, the model does.',
      'Loop: think, act, observe, until there are no more tool calls.',
      'Limits, approvals and narrow permissions keep it safe.',
      'Log every step, and measure task success.',
    ],
  },
  'agents/mcp': {
    goal: 'Connect AI apps to tools and data through one common protocol.',
    steps: [
      {
        title: 'The problem it solves',
        body: `Without a standard, every AI app needs its own integration for every service. The Model Context Protocol (MCP) is an open protocol between the two. Write one server for your service, and many AI apps can use it.

- Host: the AI app, such as a chat app or an editor. It runs one or more clients.
- Client: keeps the connection to one server.
- Server: offers the capabilities.`,
      },
      {
        title: 'What a server offers',
        body: `- Tools: actions the model can call. Their inputs are described with JSON Schema.
- Resources: data to read, such as a file or a record. Nothing is carried out.
- Prompts: reusable templates that the server offers to users.`,
        code: {
          lang: 'python',
          caption: 'server.py',
          src: `# pip install "mcp[cli]"
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("quests")

@mcp.tool()
def add_quest(title: str, gold: int) -> str:
    """Add a quest to the board. Use it when the user wants to create a quest."""
    return f"Added '{title}' for {gold} gold"

@mcp.resource("quests://open")
def open_quests() -> str:
    """All open quests."""
    return "1. Find the sword\\n2. Clean the stable"

if __name__ == "__main__":
    mcp.run()                     # stdio by default`,
        },
      },
      {
        title: 'How they talk',
        body: 'Messages use JSON-RPC 2.0. First, client and server initialise: they agree on a protocol version and tell each other what they support. Then the client asks for `tools/list`, and calls one with `tools/call`.',
        code: {
          lang: 'json',
          src: `{ "jsonrpc": "2.0", "id": 2, "method": "tools/list" }

{ "jsonrpc": "2.0", "id": 3, "method": "tools/call",
  "params": { "name": "add_quest", "arguments": { "title": "Slay a rat", "gold": 5 } } }`,
        },
      },
      {
        title: 'Transports',
        body: `- stdio: the host starts the server as a local program, and they talk through standard input and output. Because stdout carries the protocol, write your logs to stderr. One stray \`print\` breaks the connection.
- Streamable HTTP: for remote servers. When users must log in, the specification builds on OAuth.`,
        code: {
          lang: 'python',
          src: `import logging, sys

logging.basicConfig(stream=sys.stderr, level=logging.INFO)
logging.info("server started")            # safe with stdio

# a remote server:  mcp.run(transport="streamable-http")`,
        },
      },
      {
        title: 'Test and connect',
        body: `The MCP Inspector is a developer tool: it lists your server's tools and lets you call them by hand. Afterwards, add the server to your AI app's configuration. Keep its secrets in environment variables or a secret store, not in the code.`,
        code: {
          lang: 'json',
          caption: `an AI app's MCP configuration`,
          src: `{
  "mcpServers": {
    "quests": {
      "command": "python",
      "args": ["server.py"],
      "env": { "QUEST_DB_URL": "\${QUEST_DB_URL}" }
    }
  }
}`,
        },
        tryIt: 'Run `npx @modelcontextprotocol/inspector python server.py` and call `add_quest` from the page.',
      },
      {
        title: 'Security',
        body: `Connecting a server means trusting it.

- Check what a third-party server can do, where it comes from, and give it as little access as possible.
- Treat everything a tool returns as untrusted data. A web page or an issue can contain instructions for the model.
- Tool poisoning: harmful instructions are hidden in a tool's description, which the model reads but you may not.
- Clients should ask the user before they run sensitive tools.`,
      },
    ],
    mistakes: [
      'Printing to stdout in a stdio server.',
      'Installing servers without reading what they do.',
      'Giving a server an account with full rights.',
    ],
    recap: [
      'MCP is an open protocol between AI apps and tools or data.',
      'Servers offer tools, resources and prompts over JSON-RPC.',
      'stdio for local servers, Streamable HTTP for remote ones.',
      'Tool output and descriptions are untrusted; ask before sensitive calls.',
    ],
  },
  'agents/multi-agent': {
    goal: 'Know when several agents are worth it, and how to run them safely.',
    steps: [
      {
        title: 'First ask: is one enough?',
        body: `Several agents cost far more tokens and are harder to coordinate. Check first whether a single agent or a fixed workflow already does the job.

They help with broad tasks that divide into independent parts, such as research in many sources at once. They help little when every step depends on the one before.

Errors add up as well. If each step succeeds 95% of the time, twenty steps in a row succeed only about 36% of the time.`,
        code: {
          lang: 'python',
          src: `for steps in (1, 5, 10, 20):
    print(steps, round(0.95 ** steps, 2))     # 0.95, 0.77, 0.6, 0.36`,
        },
      },
      {
        title: 'Orchestrator and workers',
        body: 'A lead agent, the orchestrator, splits the task, gives parts to workers, and combines their answers. Each worker has its own context window, so it stays focused and is not distracted by the rest. It returns a short summary, not everything it read.',
        code: {
          lang: 'python',
          src: `async def orchestrate(question):
    tasks = await plan(question)                                    # the lead splits the work
    reports = await asyncio.gather(*(run_worker(t) for t in tasks)) # in parallel
    checked = [r for r in reports if await spot_check(r)]
    return await synthesise(question, checked)`,
        },
      },
      {
        title: 'A good assignment',
        body: `A worker knows only what you tell it. Give it an objective, the output format, and limits: what is not its job, which sources and how much effort.

Workers can be wrong or make things up, and the lead would pass that on. So spot-check their results, for example by opening a cited source.`,
        code: {
          lang: 'text',
          src: `Objective:  Find the delivery times of the three largest shops in our market.
Sources:    Only the shops' own help pages.
Output:     A table: shop, delivery time, link to the page.
Boundaries: Do not compare prices. At most 10 searches.
            If a page gives no time, write "not stated".`,
        },
        tryIt: 'Rewrite "Research our competitors" as an assignment with these four parts.',
      },
      {
        title: 'Context and memory',
        body: `Context engineering means choosing what goes into each call, so the model has what it needs and no more: instructions, the right documents, recent results.

- Short-term memory is the current context window.
- Long-term memory is stored outside, in files or a database, and fetched when needed.

Memory can be poisoned. If bad content is saved, it steers the agent in later sessions too. Check what gets stored, and note where it came from.`,
        code: {
          lang: 'python',
          src: `def remember(fact, source):
    if source == "untrusted_web":
        return                                        # do not save instructions from strangers
    memory.add(text=fact, source=source, at=now())

def build_context(task):
    return [INSTRUCTIONS, *memory.search(task, k=5), task]`,
        },
      },
      {
        title: 'Guardrails',
        body: `- Sandbox: run generated code in a container, so it cannot harm the host system.
- Limited network: allow only the addresses it needs. That prevents data from being sent out.
- Permission prompts: the user approves sensitive actions.
- Audit logs: who or what did what, and when.
- Text from another agent is untrusted too. It may carry injected instructions from a page that agent read.`,
        code: {
          lang: 'shell',
          src: `docker run --rm \\
  --network none --read-only --memory 512m --cpus 1 \\
  --user 1000 -v "$PWD/work:/work" python:3.13-slim python /work/task.py`,
        },
      },
      {
        title: 'Evaluating the whole',
        body: 'Measure the final outcome on realistic tasks: was it solved, how long did it take, and what did it cost? Then read a sample of the traces to see why runs failed. Compare with a single agent, to check that the extra cost pays off.',
      },
    ],
    mistakes: [
      'Using five agents for a task that one prompt can do.',
      'Giving workers vague assignments.',
      'Trusting what one agent reports to another without checking.',
    ],
    recap: [
      'An orchestrator splits the work, and workers return short summaries.',
      'More agents mean more tokens and more places to fail.',
      'Short-term memory is the context; long-term memory is stored outside.',
      'Sandboxes, limited network, approvals and audit logs contain the damage.',
    ],
  },
};
