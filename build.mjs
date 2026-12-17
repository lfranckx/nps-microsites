// Builds one static site per city into sites/<slug>/.
// Usage: node build.mjs   (no dependencies)
import fs from "node:fs";
import path from "node:path";

const root = path.dirname(new URL(import.meta.url).pathname);
const data = JSON.parse(fs.readFileSync(path.join(root, "data/cities.json"), "utf8"));
const tpl = fs.readFileSync(path.join(root, "src/template.html"), "utf8");
const css = fs.readFileSync(path.join(root, "src/styles.css"), "utf8");
const S = data.shared;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tel = (p) => "+1" + p.replace(/\D/g, "");
const list = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a.at(-1) : a[0] || "");

function form(site) {
  // Paste Kate's "microsites contact form" embed into shared.formHtml.
  // {{city}} inside it is replaced per site.
  if (S.formHtml) return S.formHtml.replace(/\{\{city\}\}/g, site.city);
  return `    <div class="call-box"><p><strong>Call <a href="tel:${tel(site.phone)}">${esc(site.phone)}</a></strong></p><p>Online form coming soon.</p></div>`;
}

function reviews(site) {
  const list = site.reviews && site.reviews.length ? site.reviews : S.reviews || [];
  if (!list.length) return "";
  const cards = list
    .map((r) => `        <blockquote class="slide"><p class="stars" aria-label="5 out of 5 stars">★★★★★</p><p>${esc(r.text)}</p><cite>${esc(r.name)} · Google review</cite></blockquote>`)
    .join("\n");
  return `<section class="reviews"><div class="wrap">
    <div class="rev-head"><h2>What customers say</h2>
      <div class="rev-nav"><button class="rev-btn" type="button" data-dir="-1" aria-label="Previous reviews">&#8592;</button><button class="rev-btn" type="button" data-dir="1" aria-label="Next reviews">&#8594;</button></div>
    </div>
    <div class="cards" aria-live="polite">
${cards}
    </div>
    <p class="rev-count" aria-hidden="true"></p>
  </div>
  <script>
  (function () {
    var root = document.currentScript.parentNode;
    var slides = root.querySelectorAll(".slide"), count = root.querySelector(".rev-count"), page = 0, last = 0;
    function per() { return window.matchMedia("(max-width:760px)").matches ? 1 : 3; }
    function show() {
      var n = per(), pages = Math.ceil(slides.length / n);
      if (last && last !== n) page = Math.floor((page * last) / n);
      last = n;
      page = (page + pages) % pages;
      for (var i = 0; i < slides.length; i++) slides[i].hidden = Math.floor(i / n) !== page;
      count.textContent = (page + 1) + " / " + pages;
    }
    var cardsEl = root.querySelector(".cards");
    root.querySelectorAll(".rev-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var dir = +b.dataset.dir;
        page += dir;
        show();
        cardsEl.classList.remove("in-next", "in-prev");
        void cardsEl.offsetWidth;
        cardsEl.classList.add(dir > 0 ? "in-next" : "in-prev");
      });
    });
    window.addEventListener("resize", show);
    show();
  })();
  </script>
</section>`;
}

function gtm(site) {
  if (!site.gtmId) return "";
  return `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${site.gtmId}');</script>
<!-- End Google Tag Manager -->`;
}

function gtmBody(site) {
  if (!site.gtmId) return "";
  return `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${site.gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
}

function ga4() {
  if (!S.ga4Id) return "";
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${S.ga4Id}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${S.ga4Id}');</script>`;
}

function schema(site) {
  const url = `https://${site.domain}/`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": url + "#business",
        name: site.siteName,
        url,
        telephone: tel(site.phone),
        image: url + "pool.jpg",
        priceRange: "Quoted per pool",
        areaServed: { "@type": "City", name: `${site.city}, TX` },
      },
      {
        "@type": "Service",
        serviceType: "Weekly pool service",
        provider: { "@id": url + "#business" },
        areaServed: { "@type": "City", name: `${site.city}, TX` },
      },
      {
        "@type": "FAQPage",
        mainEntity: site.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  });
}

function privacy(site) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Privacy policy | ${esc(site.siteName)}</title><link rel="stylesheet" href="/styles.css"></head><body><main><section><div class="wrap narrow">
<h1>Privacy policy</h1>
<p>${esc(site.siteName)} collects the details you send through our quote form or give us by phone (name, phone, email, pool address and pool details) so we can quote and schedule pool service.</p>
<p>We don't sell your information. We share it only with the service providers that help us run our business, such as our CRM and phone systems.</p>
<p>Questions or requests to delete your information: call <a href="tel:${tel(site.phone)}">${esc(site.phone)}</a>.</p>
<p><a href="/">Back to ${esc(site.siteName)}</a></p>
</div></section></main></body></html>
`;
}

const year = new Date().getFullYear();
const out = path.join(root, "sites");
// Files are overwritten in place (no delete), so removed sites must be deleted by hand.

const topic = (q) => (q.match(/cost|differen|salt|winter|home|quote|switch|travel|new|included|really cover|service pools|in your|your weekly/i) || [q])[0].toLowerCase();
for (const site of data.sites) {
  site.phone = site.phone || S.defaultPhone;
  const fill = (t) => t.replace(/\{city\}/g, site.city).replace(/\{phone\}/g, site.phone);
  const seen = new Set(site.faqs.map((f) => topic(f.q)));
  for (const f of S.faqs || []) {
    const k = topic(f.q);
    if (seen.has(k)) continue;
    seen.add(k);
    site.faqs.push({ q: fill(f.q), a: fill(f.a) });
  }
  const vars = {
    city: esc(site.city),
    domain: esc(site.domain),
    metaDescription: esc(site.metaDescription),
    siteName: esc(site.siteName),
    phone: esc(site.phone),
    phoneTel: tel(site.phone),
    intro: esc(site.intro),
    body: site.body.map((p) => `    <p>${esc(p)}</p>`).join("\n"),
    faqs: site.faqs.map((f) => `    <details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n"),
    nearby: esc(list(site.nearby)),
    reviews: reviews(site),
    form: form(site),
    ga4: ga4(),
    gtm: gtm(site),
    gtmBody: gtmBody(site),
    schema: schema(site),
    year,
  };
  const html = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  const dir = path.join(out, site.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  fs.writeFileSync(path.join(dir, "styles.css"), css);
  fs.copyFileSync(path.join(root, S.heroImage), path.join(dir, "pool.jpg"));
  fs.writeFileSync(path.join(dir, "privacy.html"), privacy(site));
  fs.writeFileSync(path.join(dir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: https://${site.domain}/sitemap.xml\n`);
  fs.writeFileSync(
    path.join(dir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${site.domain}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n`
  );
  const words = (site.intro + " " + site.body.join(" ")).split(/\s+/).length;
  console.log(`built ${site.slug.padEnd(12)} ${site.domain.padEnd(36)} ${words} unique words`);
}
