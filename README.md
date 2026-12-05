# eBarangay

An Expo and React Native portal for Barangay Poblacion, Talisay City, Cebu. The app uses Expo Router for screens and Supabase for authentication and resident requests.

## Run the project

Install dependencies and start Expo:

```bash
npm install
npx expo start
```

For local development, create `.env.local` with the Supabase project URL and publishable key:

```env
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Do not put a Supabase secret or service-role key in this Expo app.

## Provision a staff account

Staff should not use the resident registration form. The registration trigger
requires resident profile details, while staff access belongs in trusted Auth
`app_metadata` and does not need a `resident_profiles` row.

1. Review existing row-level security policies before applying
   `supabase/staff-access-policies.sql`. That SQL enables staff request access,
   status history, and resident notifications.
2. Run `supabase/staff-user-trigger-patch.sql` in the Supabase SQL Editor. It
   preserves the resident signup checks and skips profile creation only when
   the trusted Auth role is `staff` or `admin`.
3. Copy `.env.staff.local.example` to `.env.staff.local`. Fill in the project
   URL, a Supabase secret/service-role key, the staff email, and a temporary
   password if that account does not exist yet. `.env.staff.local` is ignored
   by Git.
4. Run `npm run staff:provision`. It creates a staff Auth user or assigns the
   staff role to the matching existing email. The secret key stays in this
   local Node script and is never bundled into the Expo app.
5. Have the staff member sign in again so the new role is included in their
   session.

## Where to find code

```text
src/
├── app/                    Expo Router screens; each screen file is a route
├── components/
│   ├── portal/              eBarangay branding, navigation header, icons, notices
│   └── ui/                  Reusable and platform-specific interface components
├── constants/               Portal colors, service catalog, and theme values
├── hooks/                   Reusable React hooks
├── lib/                     Supabase client and shared integrations
└── global.css               Global web styles

supabase/                    SQL for database policies and workflow setup
assets/                      Images, fonts, and other bundled assets
scripts/                     Project maintenance scripts
```

Keep screen files inside `src/app` so Expo Router can discover them. Their names map to URLs; for example, `src/app/my-complaints.tsx` is `/my-complaints` and `src/app/staff-dashboard.tsx` is `/staff-dashboard`. Shared components and database helpers belong outside `src/app`.

## Main screens

| Screen file | Purpose |
| --- | --- |
| `src/app/index.tsx` | Public homepage and service catalog |
| `src/app/login.tsx`, `signup.tsx` | Resident authentication and registration |
| `src/app/dashboard.tsx` | Resident dashboard and notifications |
| `src/app/request-document.tsx` | Submit a document request |
| `src/app/my-document-requests.tsx` | View the signed-in resident's requests |
| `src/app/submit-complaint.tsx` | Submit a complaint |
| `src/app/my-complaints.tsx` | View the signed-in resident's complaints |
| `src/app/staff-dashboard.tsx` | Staff queue, request details, and status workflow |
| `src/app/forgot-password.tsx`, `reset-password.tsx` | Password recovery |

`src/app/_layout.tsx` defines the root navigation stack. Keep route paths stable when changing screen organization.

## Shared code

- `src/constants/portal-theme.ts` contains eBarangay colors and layout values.
- `src/constants/service-catalog.ts` contains the document services used by the homepage and request form.
- `src/lib/supabase.ts` creates the Supabase client. It reads only the public project URL and publishable key.
- `src/components/portal/` contains eBarangay-specific branding and resident UI.
- `src/components/ui/` contains reusable interface elements, including platform-specific variants.
- `supabase/staff-access-policies.sql` contains the optional database setup for staff request history and resident notifications. Review existing RLS policies before running SQL in the Supabase dashboard.

## Project checks

```bash
npx expo lint
npx tsc --noEmit
npx expo export --platform web
```
