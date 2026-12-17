# REC ODD STUDIOS

Website for a Sydney studio that builds websites — and shoots short-form video. Neo-brutalist × retro-broadcast × pixel, built to make ordinary venues look expensive.

**WE SHOOT THE ODD**

---

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000. The admin is at http://localhost:3000/admin, and the password is `ADMIN_PASSWORD` in `.env.local`.

```bash
npm run build && npm start   # production build
```

Deploy on a Node host with a persistent disk. The admin saves to the filesystem,
so read **Hosting the admin** below before choosing Vercel.

- **Hostinger VPS** (admin panel fully working): [`deploy/README.md`](deploy/README.md)
- **Vercel free tier** (admin fully working, via Upstash Redis + Vercel Blob):
  [`deploy/VERCEL.md`](deploy/VERCEL.md)

### Environment

`.env.local` holds `ADMIN_PASSWORD` and `ADMIN_SECRET` (both generated for you).
In production, also set `DATA_DIR` to a persistent volume. See `.env.example`.

---

## Admin panel — `/admin`

Everything that changes day to day is managed in the browser. No code, no redeploy.

| Page | What it does |
| --- | --- |
| **Dashboard** | New leads, reels still empty, and a “before launch” checklist that ticks itself off. |
| **Leads** | Every contact-form enquiry. Filter by status (new / contacted / won / lost), search, add private notes, reply by email, export CSV. |
| **Videos** | Every video slot on the site: the home showreel, each case study’s reels, team portraits. Per slot: **upload a file** or **paste a YouTube link** (Shorts work). |
| **Site copy** | Every word on every page, in tabs per page, with search across the whole site. Add, remove, reorder and duplicate projects, pricing tiers, FAQs and team members. |
| **Media library** | Drag-and-drop uploads with progress bars (up to 1 GB per file). Shows what is in use before you delete it. |

Saving publishes immediately. **Cmd/Ctrl+S** saves. You get a warning if you try to leave with unsaved changes. Every save snapshots the previous version first — **History** restores any of the last 30.

### Signing in

The password lives in `.env.local` as `ADMIN_PASSWORD` (a random one was generated for you). Change it any time and restart the server. `ADMIN_SECRET` signs the session cookie; changing it signs everyone out. Sessions last 7 days.

### Where the data lives

Everything the admin writes goes in `data/` (or wherever `DATA_DIR` points):

```
data/content.json      live site copy — created from content/content.json on first run
data/submissions.json  leads (personal information: keep this private)
data/uploads/          uploaded video, images, captions — served at /media/<file>
data/backups/          a snapshot before every save
```

`data/` is gitignored because it holds customer details. Back it up. To make admin edits part of the codebase, use **Site copy → Download JSON** and commit it over `content/content.json`.

### Which video source wins

In any slot: YouTube link, then Mux playback ID, then uploaded file. The admin keeps only one filled in at a time.

- **Uploaded file:** the full treatment — hover previews, the cursor preview and the hero’s GLSL shader. Best for the showreel.
- **YouTube:** fastest to set up. Plays via privacy-enhanced embeds. It can’t pass through the WebGL shader (browsers block cross-origin iframes as textures), so a YouTube showreel plays as a clean background loop.

---

## Hosting the admin — read before deploying

The admin writes to disk, so the site needs a **persistent filesystem**.

- **Works as-is:** any Node host with a persistent disk — a VPS, Railway, Render or Fly.io with a volume. Run `npm run build && npm start` and set `DATA_DIR` to the mounted volume.
- **Vercel (the original target):** the public site deploys fine, but Vercel’s filesystem is read-only and resets every deploy. **Uploads, edits and leads would be lost.** The admin shows a red warning if it detects Vercel. To stay on Vercel, the three storage modules (`src/lib/content.ts`, `submissions.ts`, `media.ts`) need swapping for Vercel Blob plus a database. Their interfaces were kept narrow so that swap is contained to those files.

Run one server process: writes are serialised in memory, which is correct for a single instance.

### Security

- `/admin` is gated by middleware, and every server action and API route re-checks the session itself.
- Passwords are compared in constant time. Logins are rate-limited (8 per 15 min per IP). Contact form submissions are rate-limited (5 per 10 min).
- Uploads are streamed to disk with a size cap, restricted to known media types, and stored under generated names.
- Cross-site writes are refused, and the CSV export defuses spreadsheet formula injection.
- Admin pages are `noindex`, and `/admin` is disallowed in `robots.txt`.

---

## Work, samples and proof — what shows and when

Nothing reaches the public site by accident. Each piece of proof has a switch,
and the empty ones stay hidden on their own.

| What | Where to edit | When it appears |
| --- | --- | --- |
| A project on `/work` and the home page | Site copy → Work → Projects | Only when **Published** is ticked |
| The label on a project | the project's **Label** field | Always. Use `STUDIO SAMPLE` or `CONCEPT WORK` for self-initiated work; leave it blank only for genuine client work |
| A link to the finished site | the project's **Site Url** field | When filled in |
| The card image | the project's **Cover** field (a phone-shaped screenshot works best), or the first reel's cover | When filled in; a plain slate with the name otherwise |
| Headline statistics | Site copy → Home → Numbers, then Home → Show → Numbers | Only when switched on and at least one statistic has a label |
| Client reviews (the yellow wall under the work) | Site copy → Home → Reviews → Items → Add, then Home → Show → Reviews | Only when switched on and at least one review has its words plus a name or a business. Paste reviews as the client wrote them |
| Client quote | Site copy → Home → Testimonial, then Home → Show → Testimonial | Only when switched on and both the quote and the business are filled in |
| Kit list on `/studio` | Site copy → Studio → Kit → Show | Only when switched on |
| Payback calculator on `/book` | Site copy → Quote page → Calculator → Show | Only when switched on |
| Phone, email, ABN | Site copy → Site-wide | Only when real: a phone with 8+ digits, an email with **Email Public** ticked, an 11-digit ABN |

**To add a sample:** Site copy → Work → Projects → Add. Fill in the name, label,
headline and brief; leave Published unticked and save. The dashboard's
**Work & samples** panel then shows a **Preview** link that only works while you
are signed in. When it looks right, tick Published and save. To take it down,
untick Published; nothing is deleted.

Website projects (a **Site Url**, no video) show as browser windows: the **Cover** is a
1440 × 840 screenshot of the home page, kept in `public/samples/`. Published projects in
`content/content.json` are added to the live list on deploy when their slug is not already
there. To take one down, untick Published; a deleted one comes back on the next deploy.

Until the first project is published, `/work` shows a short holding section and
the home page skips the work row. No empty rail, no counter, no placeholder.

The example case studies, statistics and kit list that shipped with the
template are in `content/archive/example-content.json` for reference. They are
not true of this business and must not be published as client work.

---

## Footage without the admin

Files in `public/footage/` still work: paste `/footage/<file>` via **Paste URL** in any media field. The scroll-scrubbed section can play a real 48-frame JPEG sequence. Export it to `public/footage/scrub/frame-0001.jpg …`, then switch on **Home → One shoot, one month → Frames → Enabled**. Until then it draws itself.

---

## Changing the colour tokens

All five colours are defined once, in the `@theme` block at the top of
`src/app/globals.css`:

```css
@theme {
  --color-signal-red:     #FF1A1A;  /* CTAs, REC state, alerts */
  --color-voltage-yellow: #FFE800;  /* interaction colour, hovers, focus */
  --color-void:           #0A0A0A;  /* backgrounds */
  --color-carbon:         #161616;  /* raised surfaces */
  --color-paper:          #FAFAFA;  /* text on dark, light-mode blocks */
}
```

Change a hex there and it propagates everywhere — Tailwind utilities
(`bg-signal-red`, `text-voltage-yellow`), the custom cursor, the HUD and the
canvas sections all read from the same tokens.

Two exceptions that need editing by hand:

- `src/components/home/ScrubSection.tsx` — the canvas needs literal hex values
  (`RED`, `YELLOW`, `PAPER`, `VOID`, `CARBON` at the top of the file).
- `src/components/HeroShader.tsx` — the GLSL test pattern has its colours inline
  in the fragment shader. Irrelevant once real footage is in.

Rules the design depends on: any two adjacent blocks are maximum contrast.
Yellow is the interaction colour, red is the brand/alert colour, and red text
never sits on yellow.

---

## Changing copy

Use **Admin → Site copy**. Under the hood, `content/content.json` is the seed and
schema: it defines every field the admin can edit, and new fields added there
appear in the admin (and in existing sites) automatically. Server components read
live content with `getContent()`; client components use `useContent()`.

---

## Structure

Each route uses a different structural pattern, on purpose:

| Route | Pattern |
| --- | --- |
| `/` | Scroll-choreographed sections, spliced with tickers — website offer and prices first, video below |
| `/websites` | Editorial read: intro blocks, spec grid, numbered process, open pricing, FAQ |
| `/book` | Plain, high-contrast landing page for ads — no cursor, HUD or smooth scroll |
| `/work` | Horizontal pinned rail (vertical scroll drives it sideways) |
| `/services` | Sticky split-screen: pinned stepper left, detail right (the video retainers) |
| `/studio` | Editorial asymmetric two-column |
| `/contact` | Full-viewport terminal |

```
src/
├─ app/
│  ├─ layout.tsx          fonts, metadata, JSON-LD, all global chrome
│  ├─ globals.css         design tokens + primitives  ← start here
│  ├─ (site)/             the public site: home, websites, work, services, studio, contact
│  ├─ (landing)/          /book — the ad landing page, in its own calmer shell
│  ├─ admin/              the admin panel + its server actions
│  ├─ api/admin/          upload, leads CSV, content download
│  └─ media/[name]/       serves uploads (with Range support for video)
├─ components/            HUD, Ticker, PixelReveal, GlitchText, ReelCard…
│  └─ admin/              editor, media picker, uploader, leads inbox
├─ lib/                   content store, auth, media, leads, YouTube parsing
└─ middleware.ts          gates /admin
```

---

## Signature effects

| # | Effect | File |
| --- | --- | --- |
| 01 | Boot sequence | `components/BootSequence.tsx` |
| 02 | Custom pixel cursor | `components/CustomCursor.tsx` |
| 03 | Hero GLSL shader | `components/HeroShader.tsx` |
| 04 | Glitch / decode text | `components/GlitchText.tsx` |
| 05 | Scroll-scrubbed canvas | `components/home/ScrubSection.tsx` |
| 06 | Horizontal work rail | `components/work/WorkRail.tsx` |
| 07 | Pixel dissolve | `components/PixelReveal.tsx` |
| 08 | Magnetic buttons | `components/MagneticButton.tsx` |
| 09 | Marquee ticker | `components/Ticker.tsx` |
| 10 | Live HUD | `components/HUD.tsx` |
| 11 | Sticky section counters | `components/SectionCounter.tsx` |
| 12 | Panel page transition | `components/PageTransition.tsx` |

Opt an element into a cursor state with a data attribute:

```tsx
<div data-cursor="video">        {/* red REC dot */}
<a  data-cursor="link">          {/* snapping brackets */}
<article data-cursor="reel" data-cursor-src="/footage/x.mp4" />
```

Section counters read `data-section` / `data-section-label` from any section.

### Performance

- The shader mounts on `requestIdleCallback`, desktop only — never in the LCP path.
- Mux Player is a dynamic import; three.js only ships when the shader mounts.
- The hero poster is a plain CSS background so first paint never waits on video.
- Every `<video>` is `preload="none"` and starts only on hover or intersection.

### Reduced motion

`prefers-reduced-motion: reduce` is honoured everywhere, not just in CSS. The
boot sequence collapses to a 400ms hold, the custom cursor and Lenis never
mount, the shader is skipped, the work rail becomes a normal swipeable row, the
scrub section jumps to its final state, and pixel dissolves become opacity fades.

### Accessibility

Keyboard navigable throughout, with a skip link and yellow `:focus-visible`
rings. The scrub animation has a screen-reader-only `<ol>` equivalent, the work
rail is reachable by tab, the FAQ is a proper disclosure pattern, and the kit
list is a real `<table>` with scoped headers.

---

## Before you go live

The admin dashboard shows this same list and ticks items off as you fix them.
Red dots are things that shouldn't be public; hollow dots are polish.

**Only publish what is true.** The site ships with no case studies, statistics
or testimonial. Add real ones as they happen, and label self-initiated work as
a studio sample or concept work — presenting it as a client commission would be
misleading under Australian Consumer Law (ss 18 and 29).

- [ ] Real email, phone, Instagram, TikTok, domain and ABN (Admin → Site copy → Site-wide).
- [ ] Publish real work as it is finished; label samples as samples.
- [ ] Real team names and portraits, or remove the spare cards.
- [ ] Upload the showreel and a hero cover image.
- [ ] Confirm the kit list and the prices.
- [ ] Have `/privacy` and `/terms` reviewed by an Australian lawyer.
- [ ] Set `ADMIN_PASSWORD` to something long, and `ADMIN_SECRET` to a random string.
- [ ] Point `DATA_DIR` at a persistent volume, and back it up.
- [ ] Optional: `RESEND_API_KEY` for email alerts on new enquiries.

### What is already handled

- **Security headers** on every response (nosniff, frame options, referrer
  policy, permissions policy, HSTS), the framework version header removed, and
  `/admin` set to never cache and never index.
- **Icons and link previews**: favicon, Apple touch icon, and an Open Graph /
  Twitter card generated from the live content, so shared links look right.
- **Error pages**: branded recovery screens for the site, the admin and a
  last-resort one if the root layout itself fails.
- **Images**: uploaded posters and portraits are resized and served as AVIF/WebP
  through Next's optimiser (`sharp`), so a 4 MB phone photo isn't sent as-is.
- **Enquiry alerts**: wired to Resend. Leads are saved either way.
- **Resilience**: a damaged `content.json` falls back to the last good backup, a
  damaged leads file is quarantined instead of overwritten, and a read-only data
  folder degrades to serving the repo's copy with a warning in the admin.
