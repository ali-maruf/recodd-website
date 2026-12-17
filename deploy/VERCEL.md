# Deploying to Vercel (with a working admin panel)

Vercel's servers have no disk that survives, so the admin's data lives in two
free services you add to your project in a few clicks:

| What | Where it goes | Free allowance |
| --- | --- | --- |
| Site copy + enquiry leads | **Upstash Redis** (a small database) | 256 MB, 500k commands/month |
| Cover images, portraits | **Vercel Blob** | ~1 GB storage |
| Reels / showreel | **YouTube links** (not uploaded) | unlimited |

The site switches to these automatically when the credentials exist — the same
code still runs on a normal server with files, so nothing is locked in.

> **Put reels on YouTube, not Blob.** Video eats Blob's storage and bandwidth
> quickly, and the overage is charged. In Admin → Videos, each slot has a
> "YouTube link" tab — paste the link and it plays on the site. Blob is for
> cover images and team portraits.

---

## 1. Add the database (copy + leads)

1. Vercel dashboard → your project → **Storage** → **Create Database** →
   **Upstash Redis** (the Marketplace option) → free plan.
2. Connect it to the project when prompted.

That sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you. Nothing else to do.

## 2. Add Blob (images)

Same **Storage** tab → **Create** → **Blob** → connect it to the project.
That sets `BLOB_READ_WRITE_TOKEN`.

> Until Blob exists, the admin still runs: copy and leads save fine, and the
> media library explains that image uploads need Blob.

## 3. Set the remaining variables

**Settings → Environment Variables** (Production), or from your Mac:

```bash
npx vercel env add ADMIN_PASSWORD production   # how you sign in to /admin
npx vercel env add ADMIN_SECRET production     # any long random string
```

Optional but recommended, so new enquiries also reach your inbox:

```bash
npx vercel env add RESEND_API_KEY production
npx vercel env add ENQUIRY_TO_EMAIL production
```

Leave `DATA_DIR` unset.

## 4. Redeploy

```bash
npx vercel --prod
```

Environment variables only apply to new deployments, so this step is required
after adding the storage.

## 5. Set it up in the admin

Go to `https://your-site.vercel.app/admin` and sign in.

1. **Site copy → Site-wide**: real email, phone, Instagram, TikTok, ABN, and
   your real domain.
2. **Videos**: paste YouTube links for the showreel and the case-study reels;
   upload cover images.
3. Replace the example case studies, testimonial and statistics — the
   dashboard lists everything outstanding.

Changes go live immediately: saving publishes, and the site re-reads the
database once per publish rather than once per visitor.

---

## How it behaves

- **Copy**: stored in Redis; the previous 30 versions are kept, and
  **History → Restore** rolls back to any of them.
- **Leads**: each enquiry is written as its own record, so two arriving at the
  same moment can't overwrite each other. Status, notes, delete and CSV export
  all work as normal.
- **Images**: uploaded straight from your browser to Blob, so they bypass
  Vercel's 4.5 MB request limit. Deleting one warns you if the site uses it.
- **If the database is unreachable**, the site serves the copy shipped in the
  repo instead of showing an error.

## Keeping a backup

Leads are customer personal information, and Upstash's free plan has no
long-term backups. Export them now and then:

**Admin → Leads → Export CSV**, and **Site copy → Download JSON** for the copy.

## Troubleshooting

- *"Image storage is not set up"* — add Blob (step 2) and redeploy.
- *Admin saves fail* — check `KV_REST_API_URL` / `KV_REST_API_TOKEN` exist for
  the Production environment, then redeploy.
- *Changes don't show on the site* — the site caches the copy until a save
  happens; use the admin's Save button rather than editing the database.
- *Can't sign in* — `ADMIN_PASSWORD` must be set for Production, and changing
  `ADMIN_SECRET` signs everyone out.

Prefer no external services, no bandwidth limits, and uploaded video rather
than YouTube? The VPS route does all of that: [`README.md`](./README.md).
