import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('generate refreshes the list, escapes content and only removes its own pages', t => {
  const site = mkdtempSync(join(tmpdir(), 'incident-generator-'));
  t.after(() => rmSync(site, { recursive: true, force: true }));
  for (const dir of ['scripts', 'templates/incident', 'browse', 'Material/incidents', 'assets/images']) {
    mkdirSync(join(site, dir), { recursive: true });
  }
  const root = new URL('../', import.meta.url);
  for (const name of ['scripts/generate-incidents.mjs', 'templates/incident/index.html']) {
    cpSync(new URL(name, root), join(site, name));
  }
  const browse = join(site, 'browse/index.html');
  const page = join(site, 'browse/incidents/probe/index.html');
  const data = join(site, 'Material/incidents/probe.json');
  const foreign = join(site, 'browse/incidents/probe/notes.txt');
  const image = join(site, 'assets/images/test.webp');
  writeFileSync(image, '');
  writeFileSync(browse, '<main><!-- records:start --><!-- records:end --></main>');
  const record = {
    order: 1, title: 'A < B', summary: 'A & B', tags: ['测试'], author: 'shalr', date: '2026-11-19',
    category: '其他', image: { file: 'test.webp', alt: '"预览"', width: 1, height: 1 }, body: ['正文'],
  };
  const generate = () => execFileSync(process.execPath, ['scripts/generate-incidents.mjs'], { cwd: site, stdio: 'pipe' });
  writeFileSync(data, JSON.stringify(record));
  generate();
  assert.match(readFileSync(page, 'utf8'), /A &lt; B/);
  assert.match(readFileSync(page, 'utf8'), /alt="&quot;预览&quot;"/);
  assert.match(readFileSync(browse, 'utf8'), /href="incidents\/probe\/index.html"/);
  const mtime = statSync(page, { bigint: true }).mtimeNs;
  generate();
  assert.equal(statSync(page, { bigint: true }).mtimeNs, mtime);

  writeFileSync(foreign, 'keep');
  rmSync(data);
  generate();
  assert.equal(existsSync(page), false);
  assert.doesNotMatch(readFileSync(browse, 'utf8'), /probe/);
  assert.equal(readFileSync(foreign, 'utf8'), 'keep');

  writeFileSync(page, 'handwritten');
  writeFileSync(data, JSON.stringify(record));
  assert.throws(generate, /已有文件不能覆盖/);
  assert.equal(readFileSync(page, 'utf8'), 'handwritten');
  assert.doesNotMatch(readFileSync(browse, 'utf8'), /probe/);
});
