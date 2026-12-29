# File Sharing Website

A _Next.js_ web app to quickly share files between devices without needing to login somewhere or uploading them to a drive.

<div align="center">
<a href="https://filesharinq.vercel.app">
<img src="https://img.shields.io/badge/Live_Demo-snow" width="100">
</a>
</div>

<br>

<img alt="File Sharing Start Page" src="https://github.com/user-attachments/assets/61beb517-35be-443d-b5f5-3161d1a35670" />

_Start Page for uploading files and entering a code to download files shared to you_

<img alt="File Sharing Download Page" src="https://github.com/user-attachments/assets/abd4a5f0-a1d1-4b92-aa0f-e527264e3ad6" />

_File download page that appears once a valid code has been entered_

<div align="center">

<img width="350" alt="Hackclub File Sharing Magazine Page" src="https://github.com/user-attachments/assets/58d341c1-3674-42d6-936f-742851fc4f49" />

_Hackclub Magazine Page_

</div>

## How To Use

1. On the start page, click the upload field and select your files in the popup. You can also drag and drop your files on there.
2. Once the files are uploaded, you are redirected to the file sharing page. There, you get a code and a link to share your files.
3. To receive the files, either click the link you received from the person sharing files or enter their code. You will then be able to view and download the files.

## Tech Stack

**Framework:** Next.js with React  
**Language:** Typescript, Typescript JSX  
**Object Storage/CDN:** Cloudflare R2 Object Storage
**Database:** Supabase/PostgreSQL

## Getting Started

### Prerequisites

Make sure you got _node.js_ and _pnpm_ installed:

```bash
node --version # Version 22.13 or higher
pnpm --version # Version 11.23.0 or higher
```

### Install Locally

Clone the repository:

```bash
git clone https://github.com/RaptorAssassin/file-sharing.git
cd file-sharing
```

Install the dependencies:

```bash
pnpm install
```

### Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

#### Supabase

Create a new Supabase project from the dashboard.

Copy your project URL and secret key into the `.env` file:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

You can find the project URL under _Project Settings_ → _Data API_ and create or copy a secret key under _Project Settings_ → _API Keys_. The secret key is server-only, so never prefix it with `NEXT_PUBLIC_` or commit it.

To automatically delete expired share records, enable Cron in the Supabase dashboard under _Integrations_ → _Cron_ (or _Database_ → _Extensions_ → `pg_cron`).

You can also try running this SQL:

```sql
create extension if not exists pg_cron;
```

If the SQL fails with `schema "cron" does not exist` or a permissions error, enable it from the dashboard instead.

Execute the following SQL query to create your database tables, enable the cron job and set up correct RLS:

<details>
<summary>Click To Expand SQL queries</summary>

```sql
-- Tables
create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9]{1,10}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.shares(id) on delete cascade,
  file_name text,
  cdn_id text,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  url text
);

-- The app uses the server-only Supabase secret key that doesn't require RLS.
-- anon/authenticated should have no access.
alter table public.shares enable row level security;
alter table public.files enable row level security;

revoke all on table public.shares, public.files from anon, authenticated;
grant all on table public.shares, public.files to service_role;

-- Cleanup function for expired shares
create or replace function public.delete_expired_shares()
returns void
language sql
set search_path = ''
as $$
  delete from public.shares
  where expires_at is not null
    and expires_at < now();
$$;

revoke execute on function public.delete_expired_shares()
  from public, anon, authenticated;
grant execute on function public.delete_expired_shares()
  to service_role;

-- Hourly cleanup job.
select cron.unschedule(jobid)
from cron.job
where jobname = 'delete-expired-shares';

select cron.schedule(
  'delete-expired-shares',
  '0 * * * *',
  $$select public.delete_expired_shares()$$
);
```

</details>

#### Cloudflare R2

1. Create an R2 Bucket
   - In the Cloudflare dashboard, select _R2 Object Storage_ and _Create bucket_.
   - Name it `file-sharing` or choose a custom name and set the `R2_BUCKET_NAME` environment variable to it.

2. Enable public access
   - Local Testing: Enable _Public Development URL_ in the bucket settings. Copy the URL.
   - Production: Add a custom domain in the bucket settings. It must be registered to the same Cloudflare account as the bucket.
     Set the `R2_PUBLIC_URL` to this url:

   ```bash
   R2_PUBLIC_URL=https://pub-xxxx.r2.dev
   # or
   R2_PUBLIC_URL=https://files.yourdomain.com
   ```

3. Create an R2 API Token
   - Go to _R2 Object Storage_ → _Manage R2 API Tokens_ → _Create API Token_.
   - Permissions: _Object Read & Write_, scoped to your bucket.
   - Copy `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` into the `.env` file.

4. Paste your account ID
   - Get your account id either by clicking the menu in the top right of the dashboard and selecting _Copy Account ID_ or by copying it out of the middle of the URL.
   - Set `R2_ACCOUNT_ID` to your account ID you just got

5. Configure CORS
   - Open your bucket → _Settings_ → _CORS Policy_ → _Add CORS policy_.
   - Paste the following JSON and replace `https://your-app.vercel.app` with your deployed app URL:

   ```json
   [
     {
       "AllowedOrigins": [
         "http://localhost:3000",
         "https://your-app.vercel.app"
       ],
       "AllowedMethods": ["GET", "HEAD", "PUT"],
       "AllowedHeaders": ["Content-Type"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

Create an object lifecycle rule so the expired files get deleted:

1. Open your bucket → _Settings_ → _Object Lifecycle Rules_ and click _Add_.
2. Name it `delete-expired-shares` and set the scope to `shares/`.
3. Activate _Delete uploaded objects after:_ and enter an amount of time that you want. The recommended value for this app is **1 Day**.
4. Click _Save_.

When deploying to Vercel, add the same Supabase and R2 environment variables in _Project Settings_ → _Environment Variables_, then redeploy. Make sure your deployed app URL is included in the R2 CORS policy.

### Run Locally

Start the development server:

```bash
pnpm dev
```

View the webpage at [localhost:3000](http://localhost:3000).

## License

This project is licensed under the [MIT License](LICENSE).
