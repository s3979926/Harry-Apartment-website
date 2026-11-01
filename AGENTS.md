# Project design direction

For website design and frontend work, use the frontend-app-builder skill in .agents/skills/frontend-app-builder. Use the matching frontend testing, React, shadcn/ui, Stripe, or Supabase skill from .agents/skills when that technology or workflow is part of the task.

## Brand palette

- Yellow, brown, and white are the primary brand colors.
- Use yellow as the main brand accent and for important actions.
- Use brown for brand depth, headings, body text, and secondary interface details where it remains readable.
- Use true white for page backgrounds and white surfaces. Do not shift white to cream or ivory.
- Keep text and controls readable against each color. Choose specific shades only when implementing the design, and check contrast for each pairing.
- Use other colors sparingly for borders, muted details, or semantic states; keep the overall interface visibly grounded in yellow, brown, and white.

Follow any more specific colors, assets, or layout references the user provides for a particular page.

## Credentials and environment variables

- Keep API keys, tokens, passwords, connection strings, and other credentials out of source code, Git, logs, and documentation. Store local values in ignored environment files and production values in the hosting provider's environment settings or a secrets manager.
- Keep `.env.example` limited to variable names and empty or non-sensitive placeholder values. Never commit actual credentials, even in an ignored file that was previously tracked.
- In Next.js, `NEXT_PUBLIC_` values are exposed to browsers. Use that prefix only for values intended to be public, such as a Supabase publishable key; never use it for secret or service-role keys. Enforce access with server-side authorization and database policies.
- Before committing configuration changes, verify ignore rules and check that no credential files or secrets are tracked. If a secret is exposed, tell the user and rotate it through the provider; deleting it from a file alone does not remove it from Git history.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
