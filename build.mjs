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
  if (!S.hubspotFormId) {
    return `    <div class="call-box"><p><strong>Call or text <a href="tel:${tel(site.phone)}">${esc(site.phone)}</a></strong></p><p>Online form coming soon.</p></div>`;
  }
  return `    <div id="hs-form"></div>
    <script src="https://js.hsforms.net/forms/embed/v2.js"></script>
    <script>
      hbspt.forms.create({ region: "${S.hubspotRegion}", portalId: "${S.hubspotPortalId}", formId: "${S.hubspotFormId}", target: "#hs-form",
        onFormReady: function (f) {
          var el = (f.querySelector ? f : f[0]).querySelector('input[name="source"]');
          if (el) el.value = "Satellite - ${esc(site.city)}";
        } });
    </script>`;
}

function reviews(site) {
  if (!site.reviews || !site.reviews.length) return "";
  const cards = site.reviews
    .map((r) => `      <blockquote><p>${esc(r.text)}</p><cite>${esc(r.name)}, ${esc(site.city)} · Google review</cite></blockquote>`)
    .join("\n");
  return `<section class="reviews"><div class="wrap"><h2>What ${esc(site.city)} customers say</h2><div class="cards">\n${cards}\n</div></div></section>`;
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
        name: `Noah's Pool Service - ${site.city}`,
        url,
        telephone: tel(site.phone),
        image: url + "logo-square.png",
        priceRange: "Quoted per pool",
        address: { "@type": "PostalAddress", addressLocality: S.address.locality, addressRegion: S.address.region, addressCountry: S.address.country },
        areaServed: { "@type": "City", name: `${site.city}, TX` },
        parentOrganization: { "@type": "Organization", name: S.brand, url: S.mainSite + "/" },
        sameAs: [S.mainSite + "/"],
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

const year = new Date().getFullYear();
const out = path.join(root, "sites");
fs.rmSync(out, { recursive: true, force: true });

for (const site of data.sites) {
  site.phone = site.phone || S.defaultPhone;
  const vars = {
    city: esc(site.city),
    domain: esc(site.domain),
    metaDescription: esc(site.metaDescription),
    mainSitePage: site.mainSitePage,
    phone: esc(site.phone),
    phoneTel: tel(site.phone),
    googleReviewsUrl: S.googleReviewsUrl,
    intro: esc(site.intro),
    body: site.body.map((p) => `    <p>${esc(p)}</p>`).join("\n"),
    faqs: site.faqs.map((f) => `    <details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n"),
    nearby: esc(list(site.nearby)),
    reviews: reviews(site),
    form: form(site),
    ga4: ga4(),
    schema: schema(site),
    year,
  };
  const html = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  const dir = path.join(out, site.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  fs.writeFileSync(path.join(dir, "styles.css"), css);
  fs.copyFileSync(path.join(root, "assets/logo.png"), path.join(dir, "logo.png"));
  fs.copyFileSync(path.join(root, "assets/logo-square.png"), path.join(dir, "logo-square.png"));
  fs.writeFileSync(path.join(dir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: https://${site.domain}/sitemap.xml\n`);
  fs.writeFileSync(
    path.join(dir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${site.domain}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n`
  );
  const words = (site.intro + " " + site.body.join(" ")).split(/\s+/).length;
  console.log(`built ${site.slug.padEnd(12)} ${site.domain.padEnd(36)} ${words} unique words`);
}
