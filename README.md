# HR / IT Helpdesk Agent

A small helpdesk assistant with policy retrieval, employee leave lookup, a ticket tool and browser voice input/output. Sample data is fictional.

## Quick demo

Install Node.js 22 or newer. From this directory run

```sh
node server.mjs
```

Open http://localhost:3000. Select a sample question or type one. Select **Speak**, allow microphone access and ask “How many leave days does E102 have left?” The browser reads the answer aloud. Speech recognition depends on browser support and may use the browser vendor's speech service. Chrome or Edge on localhost is recommended.

This dependency-free demo uses an in-memory policy index and fictional employee balances. Ticket creation returns a demo ID without persistence.

## Postgres, MCP and LangGraph

Install Docker and Node.js 22 or newer, then run

```sh
docker compose -f compose.yml up -d --wait
cp .env.example .env
npm install
npm start
```

On PowerShell use `Copy-Item .env.example .env` for the copy step. Open http://localhost:3000. With DATABASE_URL set, the app seeds policy vectors into pgvector and uses the LangGraph workflow. Employee balance and ticket operations go through an MCP stdio server backed by Postgres. Tickets are persisted in the tickets table.

The database initialization script runs on a fresh Docker volume. The compose file starts the database only. To stop it, run `docker compose -f compose.yml down`. The named volume retains data.

## How it works

1. The browser sends typed or transcribed questions to the same endpoint.
2. The agent routes leave-balance and ticket requests to MCP tools.
3. Policy questions use cosine similarity over deterministic hashed word vectors, with title matching to improve ranking. In live mode pgvector stores and searches the vectors.
4. The response quotes the best matching policy and includes its document ID and title. Low-scoring queries receive an unanswered response.
5. Browser speech synthesis reads the same response.

This is an extractive prototype with simple routing and lexical embeddings. It does not use an LLM or require an API key. The current scope handling is heuristic and does not establish a reliable boundary for all questions. Prompt-injection defenses and PII redaction are not implemented. Do not use this prototype with real employee data.

## Tests

Run `node --test test.mjs` or `npm test`. The tests cover the local demo path. The database/MCP path requires Docker and installed dependencies.

For an additional automated integration check, run `npm ci` followed by
`npm run test:integration`. This starts an in-memory PGlite PostgreSQL-compatible
server with pgvector on port 55432. It exercises LangGraph, vector retrieval,
the MCP leave lookup and ticket persistence. It does not replace testing the
Docker Compose PostgreSQL deployment.

| Question | Answer |
| --- | --- |
| What is the annual leave policy? | Full-time employees receive 20 annual leave days per calendar year. Check your employee leave balance for remaining days. Carryover is limited to 5 days and expires on March 31. [HR-01] |
| How many paid sick days are there? | 10 paid sick days per year. Notify your manager on the first day. A medical certificate is required after 3 consecutive sick days. [HR-02] |
| What is the remote work policy? | Up to 3 days per week with manager approval. Coordinate office days with your team. [HR-03] |
| How do I reset my password? | Use Forgot password in the employee self-service portal, or contact IT if you cannot access it. [IT-01] |
| How do I request a laptop? | Submit an IT equipment ticket with department and business reason. Standard delivery takes 5 business days. [IT-02] |
| How do I request VPN access? | Submit an IT access ticket with manager approval. Typical processing takes 2 business days. [IT-03] |
| How many leave days does E102 have left? | 8 leave days remaining. Employee database. |
| What is the leave balance for E101? | 12 leave days remaining. Employee database. |
| What is the leave balance for E999? | No employee record was found. |
| What is the capital of France? | No answer found in HR/IT policies. |

## Voice demo for Loom

Suggested recording sequence, approximately 3 minutes

1. Show the README and explain the policy, database and voice components.
2. Open the app and ask a remote-work question. Show the cited policy.
3. Click Speak and ask the E102 leave question. Let the spoken response finish.
4. Show the MCP server and the employee database seed.
5. Run the tests and explain the prototype limitations.

Record the actual microphone exchange in Loom and share the resulting link with the repository URL.
