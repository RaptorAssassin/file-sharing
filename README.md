# File Sharing

A Next.js starter for a file-sharing app, set up with Tailwind CSS and shadcn/ui.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment variables

Copy `.env.example` to `.env` and fill in the Supabase and Cloudflare R2 values.

All Supabase reads and writes happen on the server (Server Components and Server Actions) through `src/lib/supabase-admin.ts`, which uses `SUPABASE_SECRET_KEY` (or the legacy `SUPABASE_SERVICE_ROLE_KEY`). Keep that key server-only — never prefix it with `NEXT_PUBLIC_` or import the admin client into a Client Component. The `shares` and `files` tables keep RLS enabled with no public policies or `anon`/`authenticated` grants.

`CODE_LENGTH` sets how many digits share codes have (1-10, default 4). The receive input and code generation both use this value. Valid values are whole numbers in that range; anything else falls back to 4.

## Cloudflare R2 storage

Files upload directly from the browser to a public Cloudflare R2 bucket using short-lived presigned PUT URLs. Server Actions only create presigned URLs and share rows, so uploads are not limited by Vercel's 4.5 MB Function request body limit.

1. Create an R2 bucket (for example `file-sharing`).
2. Enable public access on the bucket using a custom domain (recommended) or the development `r2.dev` URL, and set `R2_PUBLIC_URL` to that base URL.
3. Add a bucket CORS policy allowing `GET`, `HEAD`, and `PUT` from `http://localhost:3000` and your deployed app origin, with `Content-Type` in `AllowedHeaders`.
4. Create an R2 API token with **Object Read & Write** access scoped to the bucket, then set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` in `.env`.
5. Optionally add an R2 object lifecycle rule to delete objects under `shares/` after the share expiry window. Expired shares are rejected by the app, but their R2 objects are not deleted automatically without a lifecycle rule.

Uploads are limited to 20 files and 100 MB total per share.

## Scripts

| Command         | Description                               |
| --------------- | ----------------------------------------- |
| `pnpm dev`      | Start the development server              |
| `pnpm build`    | Build for production                      |
| `pnpm start`    | Start the production server               |
| `pnpm lint`     | Run ESLint                                |
| `pnpm db:types` | Regenerate Supabase types from the schema |

## Supabase types

Database types live in `src/lib/database.types.ts` and are passed to the server-only Supabase client.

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
