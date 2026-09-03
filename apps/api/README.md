# Journalocracy API

This workspace contains the Fastify and TypeScript API application. It is the future authority for identity, ownership, saved drafts, playtest snapshots, sessions, results, and PostgreSQL access.

The Foundation currently includes separate application-construction and server-startup entry points, a versioned health endpoint, JSON response validation, a Fastify injection smoke test, ESLint, TypeScript checking, and a production build.

PostgreSQL, Prisma, Better Auth, application data models, and product routes are intentionally outside this Foundation PR.

## Structure

- `src/app.ts` constructs the Fastify application and registers routes without opening a network port.
- `src/server.ts` reads runtime configuration and starts the HTTP server.
- `test/health.test.ts` tests the health route through Fastify injection without requiring an external server.

## Environment

The root `.env.example` documents the supported local variables:

| Variable | Default | Purpose |
|---|---|---|
| `HOST` | `127.0.0.1` | Address used by the API listener |
| `PORT` | `3000` | Port used by the API listener |

Supply overrides through the shell or deployment environment. Local `.env` files and real secrets must not be committed.

## Commands

Run commands from the repository root.

Install all npm workspace dependencies:

```bash
npm install
```

Start the API development server:

```bash
npm run dev --workspace @journalocracy/api
```

Override the listener when required:

```bash
HOST=127.0.0.1 PORT=3000 npm run dev --workspace @journalocracy/api
```

Run the API quality checks:

```bash
npm run lint --workspace @journalocracy/api
npm run typecheck --workspace @journalocracy/api
npm run test --workspace @journalocracy/api
npm run build --workspace @journalocracy/api
```

Run the compiled production entry point after a successful build:

```bash
npm run start --workspace @journalocracy/api
```

## Health endpoint

With the API running, request:

```bash
curl -i http://127.0.0.1:3000/api/v1/health
```

Expected response body:

```json
{
  "status": "ok"
}
```
