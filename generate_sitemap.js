// Builds sitemap.xml from the top-level .html pages.
// Run: node generate_sitemap.js
// - Pages with a "noindex" robots meta tag are skipped automatically.
// - <lastmod> is the date of the page's last git commit (today if it has uncommitted changes).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DOMAIN = 'https://mykohi.com';

// Pages that are not for search, even without a noindex tag.
const EXCLUDE_FILES = ['hero-demo.html', 'thank-you.html', '404.html', 'onboarding.html', 'admin-dashboard.html', 'access-onboarding.html'];

// Priority and change frequency per page. Pages not listed get the defaults below.
const SETTINGS = {
    'index.html': ['1.0', 'weekly'],
    'mental-health-marketing-agency.html': ['0.95', 'weekly'],
    'tms-clinic-marketing.html': ['0.9', 'monthly'],
    'ketamine-clinic-marketing.html': ['0.9', 'weekly'],
    'psychiatry-marketing.html': ['0.9', 'weekly'],
    'behavioral-health-marketing.html': ['0.9', 'weekly'],
    'patient-acquisition-services.html': ['0.9', 'weekly'],
    'google-business-profile-management.html': ['0.9', 'weekly'],
    'healthcare-reputation-management.html': ['0.9', 'weekly'],
    'case-studies.html': ['0.9', 'monthly'],
    'practice-assessment.html': ['0.9', 'weekly'],
    'seo-for-tms-clinics.html': ['0.9', 'monthly'],
    'search-engine-optimization.html': ['0.9', 'weekly'],
    'ai-visibility.html': ['0.9', 'weekly'],
    'paid-advertising.html': ['0.9', 'weekly'],
    'website-design-management.html': ['0.9', 'weekly'],
    'content-marketing.html': ['0.9', 'weekly'],
    'social-media-marketing.html': ['0.9', 'weekly'],
    'branding-creatives.html': ['0.9', 'weekly'],
    'blog.html': ['0.8', 'weekly'],
    'blog-how-seo-helps-mental-health-practices-attract-more-patients.html': ['0.8', 'monthly'],
    'blog-how-to-measure-healthcare-marketing-performance-while-protecting-patient-privacy.html': ['0.8', 'monthly'],
    'blog-how-to-choose-the-right-mental-health-marketing-agency-for-your-practice.html': ['0.8', 'monthly'],
    'blog-why-mental-health-clinic-websites-fail-to-convert.html': ['0.8', 'monthly'],
    'blog-hidden-operational-problems-slowing-practice-growth.html': ['0.7', 'monthly'],
    'blog-how-to-market-mental-health-practice-without-sounding-salesy.html': ['0.7', 'monthly'],
    'privacy-policy.html': ['0.3', 'yearly'],
};
const DEFAULT_PAGE = ['0.8', 'monthly'];
const DEFAULT_BLOG = ['0.6', 'monthly'];

function lastModified(dir, file) {
    try {
        const dirty = execSync(`git status --porcelain -- "${file}"`, { cwd: dir }).toString().trim();
        if (!dirty) {
            const d = execSync(`git log -1 --format=%cs -- "${file}"`, { cwd: dir }).toString().trim();
            if (d) return d;
        }
    } catch (e) { /* not a git checkout: fall back to today */ }
    return new Date().toISOString().slice(0, 10);
}

function generateSitemap() {
    const dir = __dirname;
    const pages = fs.readdirSync(dir)
        .filter(f => f.endsWith('.html') && !EXCLUDE_FILES.includes(f))
        .filter(f => !/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(fs.readFileSync(path.join(dir, f), 'utf8')))
        .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
    for (const file of pages) {
        const loc = DOMAIN + (file === 'index.html' ? '/' : '/' + file.replace(/\.html$/, ''));
        const [priority, changefreq] = SETTINGS[file] || (file.startsWith('blog-') ? DEFAULT_BLOG : DEFAULT_PAGE);
        xml += `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastModified(dir, file)}</lastmod>\n` +
               `    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`;
    }
    xml += '</urlset>\n';

    fs.writeFileSync(path.join(dir, 'sitemap.xml'), xml, 'utf8');
    console.log(`Sitemap generated with ${pages.length} URLs.`);
}

if (require.main === module) generateSitemap();

module.exports = generateSitemap;
