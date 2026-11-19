import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function fixture(t) {
  const site = mkdtempSync(join(tmpdir(), 'incident-generator-'));
  t.after(() => rmSync(site, { recursive: true, force: true }));
  for (const dir of ['scripts', 'templates/incident', 'browse', 'Material/incidents', 'assets/images', 'assets/avatars']) {
    mkdirSync(join(site, dir), { recursive: true });
  }
  const root = new URL('../', import.meta.url);
  for (const name of ['scripts/generate-incidents.mjs', 'templates/incident/index.html']) {
    cpSync(new URL(name, root), join(site, name));
  }
  const browse = join(site, 'browse/index.html'), home = join(site, 'index.html');
  for (const path of [browse, home]) writeFileSync(path, '<main><!-- records:start --><!-- records:end --></main>');
  writeFileSync(join(site, 'assets/images/test.webp'), '');
  for (const author of ['小肥龙', 'shalr', '小t']) writeFileSync(join(site, 'assets/avatars', author + '.webp'), '');
  return {
    home, browse, site,
    record: {
      title: 'A < B', summary: 'A & B', author: 'shalr', tag: '其它', date: '2026.11.19',
      image: { file: 'test.webp', alt: '"预览"', width: 1, height: 1 },
    },
    writeRecord: (id, record) => writeFileSync(join(site, 'Material/incidents', id + '.json'), JSON.stringify(record)),
    generate: () => execFileSync(process.execPath, ['scripts/generate-incidents.mjs'], { cwd: site, stdio: 'pipe' }),
  };
}

const html = file => readFileSync(file, 'utf8');

test('one permission record updates the home, browse and detail without duplicate categories', t => {
  const { site, home, browse, record, writeRecord, generate } = fixture(t);
  const detail = id => join(site, 'browse/incidents', id, 'index.html');
  for (const [id, author] of [['dragon', '小肥龙'], ['shalr', 'shalr'], ['t', '小t']]) {
    writeRecord(id, { ...record, author, timeline: [{ label: '2026-11-18', text: '<恢复>', image: 'test.webp' }] });
  }
  const legacy = { ...record, date: '2026-11-18', order: 10, category: '其他', tags: ['其它', '旧标签'], body: ['历史正文'] };
  delete legacy.tag;
  writeRecord('legacy', legacy);
  generate();
  for (const [id, author] of [['dragon', '小肥龙'], ['shalr', 'shalr'], ['t', '小t']]) {
    assert.ok(html(home).includes(`class="gallery-toggle record-link" href="browse/incidents/${id}/index.html" aria-labelledby="${id}-title"`));
    assert.ok(html(browse).includes(`href="incidents/${id}/index.html"`));
    assert.ok(html(browse).includes(`src="../assets/avatars/${author}.webp"`));
    const page = html(detail(id));
    assert.ok(page.includes(`src="../../../assets/avatars/${author}.webp"`));
    assert.match(page, /datetime="2026-11-19">2026\.11\.19/);
    assert.match(page, /2026\.11\.18/);
    assert.match(page, /&lt;恢复&gt;/);
    assert.doesNotMatch(page, /<h3>/);
    assert.match(page, /alt="&quot;预览&quot;"/);
  }
  assert.equal((html(home).match(/class="gallery-panel" data-category="其他"/g) || []).length, 4);
  assert.doesNotMatch(html(home), /旧标签|#其它/);
  assert.match(html(detail('legacy')), /#其他　#旧标签/);
  assert.doesNotMatch(html(detail('legacy')), /#其他　#其他/);
  assert.match(html(detail('legacy')), /历史正文/);
  const mtime = statSync(detail('shalr'), { bigint: true }).mtimeNs;
  generate();
  assert.equal(statSync(detail('shalr'), { bigint: true }).mtimeNs, mtime);

  writeRecord('shalr', { ...record, title: '改名 < B' });
  generate();
  for (const path of [home, browse, detail('shalr')]) assert.match(html(path), /改名 &lt; B/);
  const foreign = join(site, 'browse/incidents/shalr/notes.txt');
  writeFileSync(foreign, 'keep');
  rmSync(join(site, 'Material/incidents/shalr.json'));
  generate();
  assert.equal(existsSync(detail('shalr')), false);
  for (const path of [home, browse]) assert.doesNotMatch(html(path), /incidents\/shalr\/index.html/);
  assert.equal(html(foreign), 'keep');

  writeFileSync(detail('shalr'), 'handwritten');
  writeRecord('shalr', record);
  assert.throws(generate, /已有文件不能覆盖/);
  assert.equal(html(detail('shalr')), 'handwritten');
});

test('invalid authors, categories, dates and missing media fail before rewriting snapshots', t => {
  const { site, home, browse, record, writeRecord, generate } = fixture(t);
  const cases = [
    [{ author: '访客' }, /作者无效/],
    [{ tag: ['其他', 'Live2D'] }, /分类无效/],
    [{ date: '2026.02.30' }, /日期无效/],
    [{ image: { ...record.image, file: '../test.webp' } }, /图片文件无效/],
    [{ timeline: [{ label: '2026.11.19', text: '正文', image: 'missing.png' }] }, /图片文件无效/],
    [{ timeline: [{ label: '时间', text: '正文', image: 'test.webp' }] }, /日期无效/],
  ];
  const original = html(home);
  for (const [invalid, error] of cases) {
    writeRecord('probe', { ...record, ...invalid });
    assert.throws(generate, error);
  }
  rmSync(join(site, 'assets/avatars/shalr.webp'));
  writeRecord('probe', record);
  assert.throws(generate, /作者头像不存在/);
  assert.equal(html(home), original);
  assert.equal(html(browse), original);
});
