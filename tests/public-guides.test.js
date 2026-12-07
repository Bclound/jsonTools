import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareDocuments, formatDocument, parseDocument } from '../src/core.js';
import { embeddedJsonDocument, formatInput } from '../src/tools-core.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const site = 'https://json.aiworld.cool';
const pages = ['json-large-integer', 'json-diff-ignore-fields', 'json-string-unescape'];
const page = (slug) => read('public/' + slug + '.html');
const code = (html, id) => {
  const match = html.match(new RegExp('<code id="' + id + '">([\\s\\S]*?)</code>'));
  assert.ok(match, id);
  return match[1];
};

test('public guides have dedicated canonical URLs and are linked without JavaScript', () => {
  const index = read('index.html');
  const guide = read('public/guide.html');
  const sitemap = read('public/sitemap.xml');
  const llms = read('public/llms.txt');
  assert.ok(index.includes('href="/guide.html"'));
  assert.match(llms, /^# JSON 工作台\n/);
  for (const slug of pages) {
    const path = '/' + slug + '.html';
    const url = site + path;
    const html = page(slug);
    assert.ok(guide.includes('href="' + path + '"'));
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'));
    assert.ok(llms.includes('](' + url + ')'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.match(html, /<main id="main">\s*<h1>[^<]+<\/h1>/);
    assert.doesNotMatch(html, /<script[^>]+src=/i);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(data.url, url);
    assert.equal(data.name, html.match(/<h1>([^<]+)<\/h1>/)[1]);
  }
  assert.doesNotMatch(sitemap + llms, /\/api\/|#s=/);
  assert.match(read('public/robots.txt'), /Disallow: \/api\//);
});

test('documented large integers and escaped examples match the real formatter', () => {
  const large = page('json-large-integer');
  const input = code(large, 'large-input');
  const [a, b] = JSON.parse(input).ids;
  assert.equal(a, b);
  assert.equal(formatDocument(parseDocument(input), 2), code(large, 'large-output'));
  const escaped = page('json-string-unescape');
  assert.equal(formatInput(parseDocument(code(escaped, 'escaped-input')), 2), code(escaped, 'escaped-output'));
  const embedded = parseDocument(code(escaped, 'embedded-input'));
  assert.equal(JSON.parse(formatInput(embedded, 2)).payload, '{"id":9223372036854775807}');
  const payload = embedded.root.children[0].children[1];
  const rawPayload = embedded.text.slice(payload.offset, payload.offset + payload.length);
  assert.equal(embeddedJsonDocument(rawPayload).text, '{"id":9223372036854775807}');
});

test('documented ignore rule hides only the selected paths', () => {
  const html = page('json-diff-ignore-fields');
  const left = parseDocument(code(html, 'diff-left'));
  const right = parseDocument(code(html, 'diff-right'));
  const paths = (ignore) => compareDocuments(left, right, { ignoreArrayOrder: true, ignore }).rows.map(({ path }) => path).sort();
  assert.deepEqual(paths(['$.data[*].traceId']), ['$.enabled', '$.traceId']);
  assert.deepEqual(paths(['traceId']), ['$.enabled']);
});
