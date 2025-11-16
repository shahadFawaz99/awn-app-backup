# Provision Therapists (Bulk & Per-therapist)

This document describes how to provision (create) Supabase Auth users for therapists and link them to the `therapists` table so each therapist can log in.

## Backend requirements

- Add this column to the `therapists` table (run in Supabase SQL editor):

```sql
ALTER TABLE public.therapists
ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE;

-- If you prefer to enforce referential integrity
-- ALTER TABLE public.therapists
-- ADD CONSTRAINT therapists_auth_user_fk FOREIGN KEY (auth_user_id) REFERENCES auth.users (id) ON DELETE SET NULL;
```

- Add environment variables to `awn-backend/.env`:

```
SUPABASE_URL=https://<your-supabase-url>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
ADMIN_PROVISION_TOKEN=<optional-strong-token>
```

> The `SUPABASE_SERVICE_ROLE_KEY` is required for the admin provisioning script and API.

## Using the admin API routes (single)

1. Start backend

```powershell
cd "C:\Users\shaha\awn-last-copy\Awn-app\awn-backend"
npm run dev
```

2. Provision a single therapist by slug

```powershell
$headers = @{ "x-admin-token" = "<ADMIN_PROVISION_TOKEN>" }
$body = @{ slug = "khaled-habib"; password = "StrongPass123!" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:5001/api/auth/specialists/provision" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
```

- If you want to specify an email explicitly, pass `email: "whatever@example.com"`.
- The API will create or update the Supabase Auth user and link the `auth_user_id` in `therapists` table.

## Bulk provisioning via script (recommended)

1. Make sure `SUPABASE_SERVICE_ROLE_KEY` is set.
2. Run the bulk script. This script reads `therapists` and creates/updates users with a generated email `slug@awn.local` by default.

```powershell
cd "C:\Users\shaha\awn-last-copy\Awn-app\awn-backend"
# Default domain is `awn.local`, or use --domain to override
npm run provision:therapists -- --password "DefaultStrongPass123!"
```

- The script prints `<slug>: <email> | <password>` for each created/updated user.
- To only provision therapists that are missing `auth_user_id`, set `PROVISION_ONLY_MISSING=true`.

## Provisioning from the server (script / CLI)

You can provision therapists without a front-end admin UI by using the script located at `awn-backend/scripts/provision-therapists.js`.

This script is server-only and uses the `SUPABASE_SERVICE_ROLE_KEY` to create or update Supabase Auth users and link `auth_user_id` in the `therapists` table. It avoids adding an admin UI and keeps the provisioning process controlled by server-side access only.

Notes:
- The script prints email and password pairs for each created/updated user. Save this output securely.
- To only provision therapists without an `auth_user_id`, set `PROVISION_ONLY_MISSING=true` in your env or pass a script flag.

## Bulk provisioning via API

Alternatively, use the `POST /api/auth/specialists/provision-bulk` endpoint.

```powershell
$headers = @{ "x-admin-token" = "<ADMIN_PROVISION_TOKEN>" }
$items = @(
  @{ slug = "khaled-habib"; password = "Pass1" },
  @{ slug = "abdullah-alshahrani"; password = "Pass2" }
)
$body = @{ items = $items } | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri "http://localhost:5001/api/auth/specialists/provision-bulk" -Method Post -Headers $headers -ContentType 'application/json' -Body $body
```

## After provisioning

- After provisioning, the user (or you) can sign in at `/${locale}/therapist-login` using the created email and password.
- The `therapists` row will now have `auth_user_id` pointing to the Supabase Auth user.

## Frontend integration ideas

- Add a simple _Admin Tools_ page to call the bulk script or the `provision-bulk` endpoint.
- When creating a therapist via the admin system: create the `therapists` row, call provision, and show the generated email/password to the admin.

## Security notes

- Never expose `SUPABASE_SERVICE_ROLE_KEY` in the frontend, it must only be on the backend.
- Protect `provision` and `provision-bulk` with `ADMIN_PROVISION_TOKEN` and/or other admin-auth checks.

## Troubleshooting

- `email already exists` errors: the script will update existing users; ensure you use unique emails.
- `SUPABASE_SERVICE_ROLE_KEY` missing: add it in `.env` and restart the backend.

---

If you want, I can add:
- An admin UI for provisioning and downloading CSV of credentials (secure behind admin token), or
- A small migration script to run once to add `auth_user_id` and link any existing accounts by email.
