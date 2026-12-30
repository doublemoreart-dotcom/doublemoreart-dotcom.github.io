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
  assert.match(html, /<title>Dino Peng｜Learning My New Life<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/dinopeng\.com\/"/);
  for (const id of ['entrance', 'designer-profile']) assert.match(html, new RegExp(`id="${id}"`));
});

test('homepage links to the experiments page and the blog', () => {
  for (const path of ['/experiments/', '/blog/']) assert.ok(html.includes(`class="entry" href="${path}"`), `${path} entry is missing`);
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
  assert.ok(experiments.includes('href="/#designer-profile"'));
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
