# NPS microsites

Seven one-page city sites for weekly pool service. One template, one data file, seven static outputs. No framework, no dependencies.

| City | Domain | Folder |
|---|---|---|
| Hurst | hurstpoolservice.com | sites/hurst |
| Trophy Club | weeklypoolservicetrophyclub.com | sites/trophy-club |
| Haslet | weeklypoolservicehaslet.com | sites/haslet |
| Kennedale | weeklypoolservicekennedale.com | sites/kennedale |
| Burleson | weeklypoolserviceburleson.com | sites/burleson |
| Midlothian | weeklypoolservicemidlothian.com | sites/midlothian |
| Saginaw | weeklypoolservicesaginaw.com | sites/saginaw |

## Edit and build

- Copy, FAQs, phone, reviews: `data/cities.json`
- Layout: `src/template.html`, `src/styles.css`
- Build: `node build.mjs` (Node 18+). Rewrites everything in `sites/`. Commit the output.

## Deploy (Vercel)

One GitHub repo, seven Vercel projects:

1. Push this folder to GitHub (e.g. `nps-microsites`).
2. In Vercel, import the repo once per city. Set **Root Directory** to `sites/<slug>`, **Framework** to "Other", and leave the build command empty.
3. Add the domain under Project → Domains. In GoDaddy, point DNS at Vercel: an `A` record for `@` → `76.76.21.21` and a `CNAME` for `www` → `cname.vercel-dns.com`. Use the values Vercel shows if they differ.
4. Redirect `www` to the apex, or the other way, so only one version is live.

## Before launch, fill in

- `shared.hubspotFormId`: a short form in the NPS portal (243989537) with name, phone, email and pool address, plus a **hidden field for the `source` property**. The build sets it to `Satellite - <City>`. Until the ID is set, the page shows a call box instead of a form.
- `sites[].phone`: one CallRail number per site. It falls back to 817-269-4520 when empty.
- `shared.ga4Id`: a GA4 measurement ID (one property with a data stream per domain, or one stream with hostname filters).
- `sites[].reviews`: 3–5 **real** Google reviews from that city, each as `{ "name": "...", "text": "..." }`. The section stays hidden until reviews are added. Never write placeholder reviews.
- Read every city's copy. It was drafted on Nov 30 and needs a local check by the NPS team, especially Burleson and Midlothian.

## Rules (updated Dec 1 after the Lachlan/Katie call)

- No Noah's name, logo or links on the microsites, and nothing on them links to noahspoolservice.com. Each site stands on its own as "<City> Weekly Pool Service".
- No prices. The three plan cards list what's included in Chemical Only, Select and Signature.
- Form: Katie's HubSpot "microsites contact form" (its own campaign, reCAPTCHA on, no "how did you hear about us" or "who referred you"). Paste the embed into `shared.formHtml`.
- Phone: one static CallRail number per site in `sites[].phone`.
- Reviews: six real 5-star Google reviews that don't name the company, written into `shared.reviews`. No Trustindex widget.
- No SMS: we don't text these leads, so no SMS consent line on the form or in the privacy page.
- Don't build in Gabe's cities (Arlington, Bedford, Benbrook, Carrollton, Colleyville, Euless, Fort Worth, Grand Prairie, Grapevine, Keller, Mansfield, NRH, Pantego, Roanoke, Southlake, Westlake) or in Flower Mound.
# nps-microsites
