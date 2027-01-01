import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const experiments = read('experiments/index.html');
const contact = read('contact/index.html');
const pages = { homepage: html, experiments, contact };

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

test('homepage offers article tags and one swappable card, with a fallback without the feed', () => {
  assert.ok(html.includes('fetch("/blog/rss.xml"'));
  assert.equal(html.match(/<a class="topic" href="\/blog\/tags\/[\w-]+\/">[^<]+<\/a>/g)?.length, 13);
  const cards = html.match(/<a class="card" href="\/blog\/[\w-]+\/">[\s\S]*?<\/a>/g);
  assert.equal(cards?.length, 1);
  assert.match(cards[0], /<h3>[\s\S]*<time datetime="\d{4}-\d{2}-\d{2}">[\s\S]*<span>#[^<]+<\/span>/);
  assert.match(html, /id="article-card" aria-live="polite"/);
  // 沒有 RSS 就不能換卡，按鈕要等讀取成功才出現。
  assert.match(html, /class="draw-actions" hidden>\s*<button class="swap" id="swap-article" type="button">換一張/);
});

test('homepage lists the four ways to work together without placeholders', () => {
  const types = { consulting: '顧問', project: '專案', coaching: '陪練', chat: '聊聊', unsure: '還不確定' };
  for (const [key, name] of Object.entries(types)) {
    assert.match(html, new RegExp(`href="/contact/\\?type=${key}">[\\s\\S]*?<strong>${name}</strong>`), `${name} is missing`);
    assert.ok(contact.includes(`value="${name}" data-key="${key}"`), `${name} is missing from the form`);
  }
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
  for (const [name, page] of Object.entries(pages)) assert.match(page, /<img src="\/favicon\.svg" [^>]*alt="" \/>Dino Peng<\/a>/, name);
  for (const icon of ['favicon.ico', 'favicon-96.png', 'favicon.svg', 'apple-touch-icon.png']) {
    assert.ok(existsSync(new URL(icon, root)), icon);
    for (const name of ['index.html', 'experiments/index.html', 'contact/index.html']) assert.ok(readFileSync(new URL(name, root), 'utf8').includes(`href="/${icon}"`), `${name}: ${icon}`);
  }
});

test('homepage shows the email before the ways to work together', () => {
  const section = html.slice(html.indexOf('id="contact"'));
  assert.ok(section.indexOf('class="email"') < section.indexOf('class="services"'));
  assert.match(html.slice(0, html.indexOf('id="articles-title"')), /<a class="text-link" href="\/contact\/">/);
});

test('site pages use the expected navigation', () => {
  const labels = (content) => [...content.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0].matchAll(/>([^<>\s]+)<\/a>/g)].map(([, label]) => label);
  assert.deepEqual(labels(html), ['文章', '實驗作品', '聯絡']);
  // 實驗作品頁的位置寫在左邊「Dino Peng / 實驗作品」，選單不重複。
  assert.deepEqual(labels(experiments), ['文章', '聯絡']);
  assert.deepEqual(labels(contact), ['文章', '實驗作品']);
  assert.match(experiments, /<p class="brand">\s*<a href="\/"><img [^>]*\/>Dino Peng<\/a>[\s\S]*?<a href="\/experiments\/" aria-current="page">實驗作品<\/a>\s*<\/p>/);
});

test('homepage structured data is valid JSON', () => {
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(data.mainEntity.name, 'Dino Peng');
});

test('search files list the site pages and the blog', () => {
  const sitemap = read('sitemap.xml');
  for (const path of ['', 'experiments/', 'contact/', ...listedProjects.map(name => `${name}/`)]) {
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

test('contact form reports a lead only after success and without personal data', () => {
  const events = contact.match(/gtag\("event"[^;]*;/g);
  assert.deepEqual(events, ['gtag("event", "generate_lead", { service_type: data.get("type") });']);
  assert.ok(contact.indexOf(events[0]) > contact.indexOf('if (!response.ok) throw'));
});

test('contact form labels every field and keeps email as a fallback', () => {
  const form = contact.slice(contact.indexOf('<form '), contact.indexOf('</form>'));
  assert.match(contact, /rel="canonical" href="https:\/\/dinopeng\.com\/contact\/"/);
  for (const id of ['message', 'budget', 'start', 'time', 'name', 'email']) {
    assert.ok(form.includes(`<label for="${id}">`) && form.includes(`id="${id}" name="${id}"`), id);
  }
  for (const id of ['type', 'message', 'name', 'email']) assert.ok(form.includes(`id="${id}-error"`), id);
  assert.match(form, /action="https:\/\/formspree\.io\/f\/\w+" method="post"/);
  assert.match(form, /id="mail-fallback" href="mailto:/);
  // 沒選合作方式的提示要在選項上方，手機才看得到。
  assert.ok(form.indexOf('id="type-error"') < form.indexOf('class="services"'));
  assert.ok(form.includes('href="/blog/privacy/"'));
});
