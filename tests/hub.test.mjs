import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build, parseDirectory, renderDirectory } from '../tools/hub.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const heading = '| Explorer | What you can investigate | Live app | Repository |';
const row = '| First Explorer | What sets precision? | Pending | `first-explorer` |';
const table = (...rows) => [
  '<!-- explorers:start -->', heading, '| --- | --- | --- | --- |', ...rows, '<!-- explorers:end -->'
].join('\n');

test('an unpublished explorer renders as text, with no guessed links', () => {
  const entries = parseDirectory(table(row));
  assert.equal(entries.length, 1);
  assert.equal(entries[0].app, null);
  assert.equal(entries[0].repo, null);
  const html = renderDirectory(entries);
  assert.match(html, /App link pending/);
  assert.match(html, /Repository link pending/);
  assert.doesNotMatch(html, /<a\b/);
});

test('repository and app addresses can be published independently', () => {
  const repoOnly = row.replace('`first-explorer`', '[Source](https://github.com/example-lab/first-explorer)');
  const appOnly = '| Next Explorer | What changes? | [Open](https://example.org/start.html?theme=light&palette=standard#example) | Pending |';
  const entries = parseDirectory(table(repoOnly, appOnly));
  assert.equal(entries[0].app, null);
  assert.equal(entries[0].repo, 'https://github.com/example-lab/first-explorer');
  assert.equal(entries[1].repo, null);
  assert.equal(entries[1].app, 'https://example.org/start.html?theme=light&palette=standard#example');
  const html = renderDirectory(entries);
  assert.match(html, /href="https:\/\/example.org\/start.html\?theme=light&amp;palette=standard#example"/);
  assert.match(html, /aria-label="Open app · Next Explorer"/);
});

test('a fourth row extends both the count and the render order without a template change', () => {
  const four = ['One', 'Two', 'Three', 'Four'].map(name => `| ${name} | Does it work? | Pending | Pending |`);
  const entries = parseDirectory(table(...four).replaceAll('\n', '\r\n'));
  assert.deepEqual(entries.map(e => e.name), ['One', 'Two', 'Three', 'Four']);
  assert.equal(renderDirectory(entries).match(/class="entry"/g).length, 4);
});

test('rejects broken tables, duplicate entries and unsupported destinations', () => {
  const repo = (name, url) => `| ${name} | Why? | Pending | [Repo](${url}) |`;
  const duplicate = [repo('One', 'https://github.com/Example-Lab/Repo'), repo('Two', 'https://github.com/example-lab/repo/')];
  const cases = [
    table(), table(row, row), table(...duplicate),
    table(row).replace(heading, '| Explorer | Question | App | Source |'),
    table(row).replace('<!-- explorers:end -->', ''),
    table(row) + '\n<!-- explorers:end -->',
    table('| X | question | Pending |'), table('| X | | Pending | Pending |'),
    table(row.replace('`first-explorer`', '`..`')),
    table(row.replace('Pending', '[Open](http://example.org)')),
    table(row.replace('Pending', '[Open](https://user:password@example.org)')),
    table(row.replace('Pending', '[Open](javascript:alert(1))')),
    table(repo('One', 'https://example.org/owner/repo')),
    table(repo('One', 'https://github.com/owner/repo/tree/main'))
  ];
  for (const input of cases) assert.throws(() => parseDirectory(input), undefined, input);
});

test('escapes plain text and link labels for the HTML output', () => {
  const entries = parseDirectory(table('| A & B | Is x < y? | [Run](https://example.org/app/) | Pending |'));
  const html = renderDirectory(entries);
  assert.match(html, /A &amp; B/);
  assert.match(html, /Is x &lt; y\?/);
  assert.match(html, /aria-label="Open app · A &amp; B"/);
});

test('the real README builds a standalone site with all assets and a repository backlink', async t => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'minflux-hub-out-'));
  t.after(() => rm(out, { recursive: true, force: true }));
  const entries = parseDirectory(await readFile(path.join(root, 'README.md'), 'utf8'));
  assert.equal(await build(root, out, 'example-lab/minflux-explorers'), entries.length);
  assert.deepEqual((await readdir(out)).sort(), ['assets', 'index.html', 'site.css']);
  assert.deepEqual((await readdir(path.join(out, 'assets'))).sort(),
    ['explorer-figures-mobile.png', 'explorer-figures.png']);
  const html = await readFile(path.join(out, 'index.html'), 'utf8');
  assert.equal(html.match(/class="entry"/g).length, entries.length);
  assert.match(html, /href="https:\/\/github.com\/example-lab\/minflux-explorers"/);
  assert.doesNotMatch(html, /<!-- (DIRECTORY|HUB_REPOSITORY) -->/);
});

test('a configured child can live under a different owner and its own domain', async t => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'minflux-hub-source-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  for (const dir of ['site', 'assets']) await cp(path.join(root, dir), path.join(tmp, dir), { recursive: true });
  const configured = '| Fourth Explorer | How? | [Open](https://example.org/experiments/start.html) | [Repo](https://github.com/another-lab/fourth) |';
  await writeFile(path.join(tmp, 'README.md'), table(row, configured));
  await build(tmp);
  const html = await readFile(path.join(tmp, '_site/index.html'), 'utf8');
  assert.match(html, /href="https:\/\/example.org\/experiments\/start.html"/);
  assert.match(html, /href="https:\/\/github.com\/another-lab\/fourth"/);
  assert.doesNotMatch(html, /Hub repository<\/a>/);
});
