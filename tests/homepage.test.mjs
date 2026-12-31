import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const experiments = read('experiments/index.html');
const pages = { homepage: html, experiments };

// Each project publishes from its own repository at dinopeng.com/<name>/.
const projectRepositories = [
  'aidata', 'ccp-stability-spending', 'mae', 'small-parties',
  'sporttech', 'taiwan-food-safety', 'tptrees',
];
const listedProjects = projectRepositories.filter(name => name !== 'mae');

// The old pages mention this file, but it was already absent from the previous repository.
const knownMissing = new Set(['assets/pwc-ai-analysis-sizing-the-prize-report.pdf']);

function localAssets(content) {
  return new Set([...content.matchAll(/assets\/[\w./-]+\.\w+/g)].map(match => match[0]));
}

test('homepage keeps its main sections and canonical address', () => {
  assert.match(html, /<title>Dino Peng｜AI、設計與產業觀察<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/dinopeng\.com\/"/);
  for (const id of ['entrance', 'designer-profile', 'contact']) assert.match(html, new RegExp(`id="${id}"`));
});

test('homepage links to the experiments page and the blog', () => {
  for (const path of ['/experiments/', '/blog/']) assert.ok(html.includes(`class="text-link" href="${path}"`), `${path} entry is missing`);
});

test('homepage keeps fallback articles and refreshes them from the blog feed', () => {
  assert.equal(html.match(/<a (?:class="card" )?href="\/blog\/[\w-]+\/"/g)?.length, 6);
  assert.ok(html.includes('fetch("/blog/rss.xml")'));
  assert.ok(html.indexOf('id="latest-articles"') < html.indexOf('class="cards featured"'), 'latest articles come first');
  // 精選與最新的每一篇都有日期和標籤。
  const entries = [...html.matchAll(/<a (?:class="card" )?href="\/blog\/(?!about)[\w-]+\/">[\s\S]*?<\/a>/g)].map(([entry]) => entry);
  assert.equal(entries.length, 6);
  for (const entry of entries) assert.match(entry, /<time datetime="\d{4}-\d{2}-\d{2}">[\s\S]*<span>#[^<]+<\/span>/);
});

test('homepage lists the four ways to work together without placeholders', () => {
  for (const name of ['顧問', '專案', '陪練', '聊聊']) assert.match(html, new RegExp(`<dt><svg class="icon"[^>]*aria-hidden="true">.*</svg>${name}</dt>`), `${name} is missing`);
  assert.doesNotMatch(html, /待確認/);
});

test('homepage content is hidden for the fade-up only by script and with motion allowed', () => {
  assert.doesNotMatch(html, /class="[^"]*\breveal\b/);
  const motion = html.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(motion > 0 && html.indexOf('.reveal:not(.is-visible)') > motion);
  assert.ok(html.indexOf('.reveal:not(.is-visible)') < html.indexOf('@keyframes fade-up'));
});

test('site pages share the current preview image', () => {
  for (const [name, content] of Object.entries(pages)) {
    assert.equal(content.match(/content="https:\/\/dinopeng\.com\/assets\/og-home\.png"/g)?.length, 2, name);
  }
  assert.ok(existsSync(new URL('assets/og-home.png', root)));
  for (const icon of ['favicon.ico', 'favicon-96.png', 'favicon.svg', 'apple-touch-icon.png']) {
    assert.ok(existsSync(new URL(icon, root)), icon);
    for (const name of ['index.html', 'experiments/index.html']) assert.ok(readFileSync(new URL(name, root), 'utf8').includes(`href="/${icon}"`), `${name}: ${icon}`);
  }
});

test('homepage shows the email before the ways to work together', () => {
  const contact = html.slice(html.indexOf('id="contact"'));
  assert.ok(contact.indexOf('class="email"') < contact.indexOf('class="services"'));
  assert.match(html.slice(0, html.indexOf('id="articles-title"')), /<a class="text-link" href="#contact">/);
});

test('site pages use the expected navigation', () => {
  const labels = (content) => [...content.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0].matchAll(/>([^<>\s]+)<\/a>/g)].map(([, label]) => label);
  assert.deepEqual(labels(html), ['文章', '實驗作品', '聯絡']);
  // 實驗作品頁的位置寫在左邊「Dino Peng / 實驗作品」，選單不重複。
  assert.deepEqual(labels(experiments), ['文章', '聯絡']);
  assert.match(experiments, /<p class="brand">\s*<a href="\/">Dino Peng<\/a>[\s\S]*?<a href="\/experiments\/" aria-current="page">實驗作品<\/a>\s*<\/p>/);
});

test('homepage structured data is valid JSON', () => {
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(data.mainEntity.name, 'Dino Peng');
});

test('search files list the site pages and the blog', () => {
  const sitemap = read('sitemap.xml');
  for (const path of ['', 'experiments/', ...listedProjects.map(name => `${name}/`)]) {
    assert.ok(sitemap.includes(`<loc>https://dinopeng.com/${path}</loc>`), `${path} is missing from the sitemap`);
  }
  const robots = read('robots.txt');
  assert.match(robots, /Sitemap: https:\/\/dinopeng\.com\/sitemap\.xml/);
  assert.match(robots, /Sitemap: https:\/\/dinopeng\.com\/blog\/sitemap-index\.xml/);
});

test('homepage forwards old project anchors to the experiments page', () => {
  const pattern = new RegExp(html.match(/if \(\/(.+)\/\.test\(location\.hash\)\)/)[1]);
  assert.ok(html.includes('location.replace("/experiments/" + location.hash)'));
  for (const hash of ['#gallery', '#exhibit-01', '#exhibit-06']) assert.match(hash, pattern);
  for (const hash of ['', '#designer-profile', '#entrance', '#main-content']) assert.doesNotMatch(hash, pattern);
});

test('experiments page keeps its main sections and canonical address', () => {
  assert.match(experiments, /<title>實驗作品｜Dino Peng<\/title>/);
  assert.match(experiments, /rel="canonical" href="https:\/\/dinopeng\.com\/experiments\/"/);
  for (const id of ['entrance', 'gallery', 'about']) assert.match(experiments, new RegExp(`id="${id}"`));
  assert.ok(experiments.includes('href="/blog/about/"'));
});

test('experiments page links to every listed project', () => {
  for (const name of listedProjects) {
    assert.ok(experiments.includes(`demoUrl: "https://dinopeng.com/${name}/"`), `${name} link is missing`);
  }
});

test('site pages do not list the unpublished 48 DIRECTORY project', () => {
  for (const content of Object.values(pages)) assert.doesNotMatch(content, /48 ?directory/i);
});

test('site pages do not mention GitHub', () => {
  for (const content of Object.values(pages)) assert.doesNotMatch(content, /github/i);
});

test('site pages load the analytics tag once', () => {
  for (const [name, content] of Object.entries(pages)) {
    assert.equal(content.match(/googletagmanager\.com\/gtag\/js\?id=G-RLCNPY896C/g)?.length, 1, name);
    assert.equal(content.match(/gtag\("config", "G-RLCNPY896C"\)/g)?.length, 1, name);
  }
});

test('site page assets exist', () => {
  // Pages below the root must reach the shared assets folder with ../
  assert.doesNotMatch(experiments, /"assets\//);
  const assets = new Set(Object.values(pages).flatMap(content => [...localAssets(content)]));
  assert.ok(assets.size >= 8, `expected at least 8 assets, got ${assets.size}`);
  for (const path of assets) assert.ok(statSync(new URL(path, root)).size > 1000, `${path} is missing or empty`);
});

test('historical AI Data pages stay available with their assets', () => {
  const pages = readdirSync(root).filter(name => /^ai_industry_penetration.*\.html$/.test(name));
  assert.equal(pages.length, 15);
  for (const page of pages) {
    for (const path of localAssets(read(page))) {
      if (!knownMissing.has(path)) assert.ok(existsSync(new URL(path, root)), `${page} needs ${path}`);
    }
  }
});

test('project folders stay out of this repository', () => {
  for (const name of [...projectRepositories, '48DIRECTORY']) {
    assert.equal(existsSync(new URL(name, root)), false, `${name} publishes from its own repository`);
  }
});
