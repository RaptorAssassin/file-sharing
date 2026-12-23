# File Sharing

A Next.js starter for a file-sharing app, set up with Tailwind CSS and shadcn/ui.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command         | Description                               |
| --------------- | ----------------------------------------- |
| `pnpm dev`      | Start the development server              |
| `pnpm build`    | Build for production                      |
| `pnpm start`    | Start the production server               |
| `pnpm lint`     | Run ESLint                                |
| `pnpm db:types` | Regenerate Supabase types from the schema |

## Supabase types

Database types live in `src/lib/database.types.ts` and are passed to the Supabase browser and server clients.

After changing the database schema, regenerate them:

```bash
pnpm db:types
```

The command uses the project ref from `NEXT_PUBLIC_SUPABASE_URL` in `.env`. The first time, authenticate the Supabase CLI:

```bash
pnpm exec supabase login
```

Alternatively, add `SUPABASE_ACCESS_TOKEN` to `.env`. To target a database directly, set `SUPABASE_DB_URL` instead.

## Stack

- [Next.js](https://nextjs.org) (App Router)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) (Base UI)
- pnpm

## UI components

The following shadcn/ui components are available in `src/components/ui`:

- `Button`
- `Input`
- `InputOTP` (code input)

Add more components with:

```bash
pnpm dlx shadcn@latest add <component>
```
