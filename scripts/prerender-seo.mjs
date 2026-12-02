import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const seoData = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/data/seoContent.json'), 'utf8'));

const SITE_URL = seoData.siteUrl;
const templatePath = path.join(distDir, 'index.html');
const baseHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPageHtml({ title, description, canonicalPath, image, jsonLdBlocks = [], bodyHtml }) {
  const cleanPath = canonicalPath === '/' ? '/' : canonicalPath.replace(/\/+$/, '');
  const canonicalUrl = `${SITE_URL}${cleanPath}`;
  const ogImage = image ? (image.startsWith('http') ? image : `${SITE_URL}${image}`) : `${SITE_URL}/assets/features/ai_engine.jpg`;

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta property="og:image" content="[^"]*"\s*\/>/, `<meta property="og:image" content="${escapeHtml(ogImage)}" />`);
  html = html.replace(/<meta name="twitter:url" content="[^"]*"\s*\/>/, `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}" />`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`);

  if (jsonLdBlocks.length > 0) {
    const scripts = jsonLdBlocks
      .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
      .join('\n    ');
    html = html.replace('</head>', `    ${scripts}\n  </head>`);
  }

  // Inject crawler-readable semantic HTML inside #root (React smoothly replaces this on mount)
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root"><main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.6;color:#e2e8f0;background:#0f172a">${bodyHtml}</main></div>`
  );

  return html;
}

function writeRoute(routePath, html) {
  if (routePath === '/') {
    fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
    return;
  }
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const outDir = path.join(distDir, clean);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}

const navLinks = `
  <nav aria-label="TripTrail Navigation" style="margin-bottom:24px;display:flex;gap:14px;flex-wrap:wrap">
    <a href="/" style="color:#fb923c">Home</a>
    <a href="/features" style="color:#fb923c">Features</a>
    <a href="/guides" style="color:#fb923c">Itinerary Guides</a>
    <a href="/compare" style="color:#fb923c">Compare vs Wanderlog &amp; Splitwise</a>
    <a href="/about" style="color:#fb923c">About &amp; FAQ</a>
    <a href="/contact" style="color:#fb923c">Contact</a>
    <a href="/auth" style="color:#fb923c">Start Planning Free</a>
  </nav>
`;

const sitemapUrls = [];
const today = new Date().toISOString().slice(0, 10);
const addSitemap = (routePath, priority, changefreq) => {
  sitemapUrls.push({
    loc: `${SITE_URL}${routePath === '/' ? '/' : routePath}`,
    lastmod: today,
    changefreq,
    priority,
  });
};

// 1. Homepage fallback HTML inside dist/index.html
const homeBody = `
  ${navLinks}
  <h1>TripTrail — Free Ad-Free AI Trip Planner, Group Expense Splitter &amp; Travel Memory Book</h1>
  <p>TripTrail is a 100% free, ad-free AI trip planning studio combining day-by-day itinerary generation, interactive Leaflet route maps, Bookings Vault, visual magazine PDF export, unlimited multi-currency group expense splitting, Polaroid photo memory scrapbooks, My Atlas visited country &amp; state tracking, and 1-click public trip cloning.</p>
  <h2>Core Travel Planning Features</h2>
  <ul>
    ${seoData.features.map((f) => `<li><a href="/features/${f.slug}" style="color:#38bdf8"><strong>${escapeHtml(f.shortTitle)}</strong></a> — ${escapeHtml(f.description)}</li>`).join('\n    ')}
  </ul>
  <h2>Curated Free Destination Itinerary Guides</h2>
  <ul>
    ${seoData.guides.map((g) => `<li><a href="/guides/${g.slug}" style="color:#38bdf8"><strong>${escapeHtml(g.title)}</strong></a> — ${escapeHtml(g.description)}</li>`).join('\n    ')}
  </ul>
  <p><a href="/compare" style="color:#fb923c">Compare TripTrail vs Wanderlog, TripIt, Splitwise &amp; Polarsteps →</a></p>
`;
writeRoute('/', buildPageHtml({
  title: 'TripTrail — Free Ad-Free AI Trip Planner, Group Expense Splitter & Travel Scrapbook',
  description: 'TripTrail is a 100% free, ad-free AI trip planning studio, visual magazine itinerary creator, Splitwise-style group expense splitter, Polaroid memory scrapbook, and interactive My Atlas world country tracker.',
  canonicalPath: '/',
  bodyHtml: homeBody,
}));
addSitemap('/', '1.0', 'weekly');

// 2. /about & /contact
writeRoute('/about', buildPageHtml({
  title: 'About TripTrail — 100% Free Ad-Free AI Trip Studio & FAQ',
  description: 'Learn how TripTrail helps solo travelers, couples, families, and friend groups plan AI itineraries, split expenses, track visited countries in My Atlas, and preserve Polaroid memories—100% free and ad-free.',
  canonicalPath: '/about',
  image: '/assets/features/creator_story.jpg',
  bodyHtml: `
    ${navLinks}
    <h1>About TripTrail — The Joyful DIY Trip Studio &amp; Social Memory Book</h1>
    <p>Created by Amit Singh, TripTrail is a 100% free, ad-free visual trip planner built to replace cluttered ad-heavy travel portals and fragmented subscription apps.</p>
    <h2>What You Can Do in TripTrail</h2>
    <ul>
      ${seoData.features.map((f) => `<li><strong>${escapeHtml(f.shortTitle)}:</strong> ${escapeHtml(f.description)}</li>`).join('\n      ')}
    </ul>
  `,
}));
addSitemap('/about', '0.9', 'monthly');

writeRoute('/contact', buildPageHtml({
  title: 'Contact & Support • TripTrail',
  description: 'Reach out to the TripTrail creator with feedback, feature requests, bug reports, or travel collaboration ideas.',
  canonicalPath: '/contact',
  bodyHtml: `
    ${navLinks}
    <h1>Contact TripTrail Support &amp; Creator</h1>
    <p>Have a feature idea, question, or feedback for TripTrail? Write directly to triptrail.support@gmail.com or submit the contact form in-app.</p>
  `,
}));
addSitemap('/contact', '0.7', 'monthly');

// 3. /features & /features/:slug
writeRoute('/features', buildPageHtml({
  title: 'TripTrail Features — Free AI Trip Planner, Expense Splitter, My Atlas & Scrapbook',
  description: 'Explore every free, ad-free travel tool inside TripTrail: AI itinerary studio, printable magazine itineraries, group expense splitter, My Atlas visited country map, Polaroid scrapbooks, and 1-click trip cloning.',
  canonicalPath: '/features',
  bodyHtml: `
    ${navLinks}
    <h1>TripTrail Features — Everything You Need to Plan, Split, Map &amp; Remember Your Trips</h1>
    <ul>
      ${seoData.features.map((f) => `<li><h2><a href="/features/${f.slug}" style="color:#38bdf8">${escapeHtml(f.title)}</a></h2><p>${escapeHtml(f.description)}</p></li>`).join('\n      ')}
    </ul>
  `,
}));
addSitemap('/features', '0.95', 'weekly');

for (const feat of seoData.features) {
  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use TripTrail ${feat.shortTitle}`,
    description: feat.description,
    step: feat.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })),
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: feat.faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
  writeRoute(`/features/${feat.slug}`, buildPageHtml({
    title: `${feat.title} • TripTrail`,
    description: feat.description,
    canonicalPath: `/features/${feat.slug}`,
    image: feat.image,
    jsonLdBlocks: [howTo, faq],
    bodyHtml: `
      ${navLinks}
      <h1>${escapeHtml(feat.headline)}</h1>
      <p>${escapeHtml(feat.description)}</p>
      <h2>Key Highlights</h2>
      <ul>${feat.highlights.map((h) => `<li><strong>${escapeHtml(h.title)}:</strong> ${escapeHtml(h.detail)}</li>`).join('')}</ul>
      <h2>How It Works</h2>
      <ol>${feat.steps.map((s) => `<li><strong>${escapeHtml(s.name)}:</strong> ${escapeHtml(s.text)}</li>`).join('')}</ol>
      <h2>FAQs</h2>
      ${feat.faqs.map((item) => `<h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p>`).join('')}
    `,
  }));
  addSitemap(`/features/${feat.slug}`, '0.9', 'monthly');
}

// 4. /compare
writeRoute('/compare', buildPageHtml({
  title: 'TripTrail vs Wanderlog, TripIt, Splitwise & Polarsteps — Free Travel App Comparison',
  description: 'Compare TripTrail against Wanderlog, TripIt, Splitwise, and Polarsteps across AI itinerary building, route maps, unlimited group expense splitting, My Atlas country maps, Polaroid scrapbooks, and pricing.',
  canonicalPath: '/compare',
  bodyHtml: `
    ${navLinks}
    <h1>TripTrail vs Wanderlog, TripIt, Splitwise &amp; Polarsteps</h1>
    <p>Side-by-side factual comparison of free and paid travel planning, group expense splitting, and memory journaling tools.</p>
    <table>
      <thead><tr><th>Feature</th><th>TripTrail</th><th>Wanderlog</th><th>TripIt</th><th>Splitwise</th><th>Polarsteps</th></tr></thead>
      <tbody>
        ${seoData.comparison.map((r) => `<tr><td>${escapeHtml(r.feature)}</td><td>${escapeHtml(r.triptrail)}</td><td>${escapeHtml(r.wanderlog)}</td><td>${escapeHtml(r.tripit)}</td><td>${escapeHtml(r.splitwise)}</td><td>${escapeHtml(r.polarsteps)}</td></tr>`).join('')}
      </tbody>
    </table>
  `,
}));
addSitemap('/compare', '0.95', 'monthly');

// 5. /guides & /guides/:slug
writeRoute('/guides', buildPageHtml({
  title: 'Free Day-by-Day Travel Itinerary Guides (Japan, Bali, Italy, Switzerland, Goa & More) • TripTrail',
  description: 'Browse curated, transit-optimized travel itineraries with daily pacing, realistic budgets, and insider tips for Japan, Bali, Italy, Paris, Switzerland, Thailand, Goa, Leh Ladakh, Vietnam, and Greece.',
  canonicalPath: '/guides',
  bodyHtml: `
    ${navLinks}
    <h1>Free Day-by-Day Destination Itinerary Guides</h1>
    <ul>
      ${seoData.guides.map((g) => `<li><h2><a href="/guides/${g.slug}" style="color:#38bdf8">${escapeHtml(g.title)}</a></h2><p>${escapeHtml(g.description)} (${escapeHtml(g.duration)} · ${escapeHtml(g.budget)})</p></li>`).join('\n      ')}
    </ul>
  `,
}));
addSitemap('/guides', '0.9', 'weekly');

for (const guide of seoData.guides) {
  const tripSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: guide.title,
    description: guide.description,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: guide.days.length,
      itemListElement: guide.days.map((d, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `${d.day}: ${d.title}`,
        description: d.stops,
      })),
    },
  };
  writeRoute(`/guides/${guide.slug}`, buildPageHtml({
    title: `${guide.title} • TripTrail`,
    description: guide.description,
    canonicalPath: `/guides/${guide.slug}`,
    jsonLdBlocks: [tripSchema],
    bodyHtml: `
      ${navLinks}
      <h1>${escapeHtml(guide.title)}</h1>
      <p>${escapeHtml(guide.description)}</p>
      <p><strong>Duration:</strong> ${escapeHtml(guide.duration)} · <strong>Best Season:</strong> ${escapeHtml(guide.bestSeason)} · <strong>Estimated Budget:</strong> ${escapeHtml(guide.budget)}</p>
      <h2>Day-by-Day Itinerary</h2>
      ${guide.days.map((d) => `<article><h3>${escapeHtml(d.day)}: ${escapeHtml(d.title)}</h3><p>${escapeHtml(d.stops)}</p></article>`).join('\n      ')}
      <h2>Travel Tips</h2>
      <ul>${guide.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
    `,
  }));
  addSitemap(`/guides/${guide.slug}`, '0.85', 'monthly');
}

// 6. Write clean, accurate sitemap.xml to both dist/ and public/
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(`[prerender-seo] Generated ${sitemapUrls.length} static SEO pages & updated sitemap.xml for ${SITE_URL}`);
