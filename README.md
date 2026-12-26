# File Sharing Website

A _Next.js_ web app to quickly share files between devices without needing to login somewhere or uploading them to a drive.

<br>

<div align="center">
<a href="https://filesharingq.vercel.app">
<img src="https://img.shields.io/badge/Live_Demo-snow" width="100">
</a>
</div>

<br>

<img alt="File Sharing Start Page" src="https://github.com/user-attachments/assets/61beb517-35be-443d-b5f5-3161d1a35670" />

_Start Page for uploading files and entering a code to download files shared to you_

<img alt="File Sharing Download Page" src="https://github.com/user-attachments/assets/abd4a5f0-a1d1-4b92-aa0f-e527264e3ad6" />

_File download page that appears once a valid code has been entered_

## How To Use

1. On the start page, click the upload field and select your files in the popup. You can also drag and drop your files on there.
2. Once the files are uploaded, you are redirected to the file sharing page. There, you get a code and a link to share your files.
3. To receive the files, either click the link you received from the person sharing files or enter their code. You will then be able to view and download the files.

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

Clone the `.env.` file:

```bash
cp .env.example .env
```

#### Supabase

Create a new Supabase project from the dashboard.

To allow regular deletion of files, enable the `pg_cron` extension to run cron jobs:

```sql
create extension if not exists pg_cron;
```

Execute the following SQL query to create your database tables, enable the cron job and set up correct RLS:

```sql
-- 1. Tables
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

-- 2. Lock down direct table access.
-- The app uses the server-only Supabase secret key,
-- which bypasses RLS. anon/authenticated should have no access.
alter table public.shares enable row level security;
alter table public.files enable row level security;

revoke all on table public.shares, public.files from anon, authenticated;
grant all on table public.shares, public.files to service_role;

-- 3. Cleanup function for expired shares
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

-- 4. Hourly cleanup job.
select cron.unschedule(jobid)
from cron.job
where jobname = 'delete-expired-shares';

select cron.schedule(
  'delete-expired-shares',
  '0 * * * *',
  $$select public.delete_expired_shares()$$
);
```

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
    - Go to _R2 Object Storage_ → _Manage R2 API Tokens → _Create API Token_.
    - Scope: Object Read & Write, Scope: Your bucket
    - Copy the `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY_ID` and paste them into the `.env` file.

4. Paste your account ID
    - Get your account id either by clicking the menu in the top right of the dashboard and selecting _Copy Account ID_ or by copying it out of the middle of the URL.
    - Set `R2_ACCOUNT_ID` to your account ID you just got

### Run Locally

Start the development server:

```bash
pnpm dev
```

View the webpage at [localhost:3000](http://localhost:3000).
