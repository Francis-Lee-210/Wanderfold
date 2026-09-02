# Journalocracy Web

This workspace contains the desktop-first React and TypeScript Web application. Vite provides the local development server and production build.

The Foundation currently includes a runnable application shell, ESLint, TypeScript checking, a React Testing Library smoke test, and a production build. Authentication, editor tools, community features, and final visual design are intentionally outside this Foundation PR.

Run commands from the repository root:

```bash
npm run dev --workspace @journalocracy/web
npm run lint --workspace @journalocracy/web
npm run typecheck --workspace @journalocracy/web
npm run test --workspace @journalocracy/web
npm run build --workspace @journalocracy/web
```
