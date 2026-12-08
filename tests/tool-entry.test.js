
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initialTool } from '../src/tool-entry.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('tool entries have distinct canonical URLs and crawlable links', () => {
  const home = read('index.html');
  const diff = read('json-diff.html');
  const sitemap = read('public/sitemap.xml');
  assert.match(home, /<title>JSON 在线格式化/);
  assert.match(home, /JSON 在线工具/);
  assert.match(diff, /<title>JSON 在线对比工具/);
  assert.match(diff, /<body data-tool-entry="diff">/);
  for (const [path, html] of [['/', home], ['/json-diff.html', diff]]) {
    const url = 'https://json.aiworld.cool' + path;
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'));
    assert.ok(html.includes('src="/src/main.js"'));
  }
  assert.match(home, /href="\/json-diff\.html"/);
  assert.match(diff, /href="\/"/);
  assert.match(read('public/guide.html'), /href="\/json-diff\.html"/);
  assert.match(read('public/json-diff-ignore-fields.html'), /href="\/json-diff\.html"/);
});

test('dedicated diff URL, legacy hash and share links select the correct tool', () => {
  assert.equal(initialTool(undefined, ''), 'editor');
  assert.equal(initialTool('diff', ''), 'diff');
  assert.equal(initialTool(undefined, '#diff'), 'diff');
  assert.equal(initialTool('diff', '#editor'), 'editor');
  assert.equal(initialTool('diff', '#s=synthetic'), 'editor');
});
