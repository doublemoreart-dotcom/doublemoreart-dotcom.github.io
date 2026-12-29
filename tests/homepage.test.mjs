import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');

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
  for (const id of ['entrance', 'gallery', 'designer-profile']) assert.match(html, new RegExp(`id="${id}"`));
});

test('homepage links to every listed project', () => {
  for (const name of listedProjects) {
    assert.ok(html.includes(`demoUrl: "https://dinopeng.com/${name}/"`), `${name} link is missing`);
  }
});

test('homepage does not list the unpublished 48 DIRECTORY project', () => {
  assert.doesNotMatch(html, /48 ?directory/i);
});

test('homepage loads its analytics tag once', () => {
  assert.equal(html.match(/googletagmanager\.com\/gtag\/js\?id=G-RLCNPY896C/g)?.length, 1);
  assert.equal(html.match(/gtag\("config", "G-RLCNPY896C"\)/g)?.length, 1);
});

test('homepage assets exist', () => {
  const assets = localAssets(html);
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
