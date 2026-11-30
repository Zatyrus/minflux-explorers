import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const start = '<!-- explorers:start -->';
const end = '<!-- explorers:end -->';
const headers = ['Explorer', 'What you can investigate', 'Live app', 'Repository'];
const slugPattern = /^[A-Za-z0-9_.-]{1,100}$/;
const ownerPattern = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;

function fields(line) {
  if (!line.startsWith('|') || !line.endsWith('|')) throw Error('Directory rows must start and end with |.');
  const values = line.slice(1, -1).split('|').map(cell => cell.trim());
  if (values.length !== 4 || values.some(cell => !cell)) throw Error('Each directory row needs four nonempty cells.');
  return values;
}

function validSlug(value) {
  return slugPattern.test(value) && !['.', '..'].includes(value);
}

function destination(cell, repository = false) {
  if (cell === 'Pending') return null;
  const suggested = /^`([^`]+)`$/.exec(cell);
  if (repository && suggested && validSlug(suggested[1])) return null;
  const link = /^\[[^\][]+\]\((https:\/\/[^\s()<>]+)\)$/.exec(cell);
  if (!link) throw Error(`Use an HTTPS Markdown link or Pending in this cell: ${cell}`);
  const url = new URL(link[1]);
  if (url.username || url.password) throw Error('Directory links must be public URLs without credentials.');
  if (repository) {
    const parts = url.pathname.replace(/\/$/, '').split('/');
    if (url.origin !== 'https://github.com' || parts.length !== 3 ||
        !ownerPattern.test(parts[1]) || !validSlug(parts[2]) || url.search || url.hash) {
      throw Error(`Use the GitHub repository home URL: ${cell}`);
    }
  }
  return url.href;
}

export function parseDirectory(readme) {
  const lines = readme.split(/\r?\n/).map(line => line.trim());
  const first = lines.indexOf(start);
  const last = lines.indexOf(end);
  if (first < 0 || last <= first || lines.lastIndexOf(start) !== first || lines.lastIndexOf(end) !== last) {
    throw Error('Keep one directory table between the two explorer markers in README.md.');
  }
  const [heading, rule, ...rows] = lines.slice(first + 1, last).filter(Boolean);
  if (!heading || fields(heading).some((cell, i) => cell !== headers[i]) ||
      !rule || fields(rule).some(cell => !/^:?-{3,}:?$/.test(cell)) || !rows.length) {
    throw Error('Keep the four directory headings, a separator row and at least one explorer.');
  }
  const names = new Set();
  const repositories = new Set();
  return rows.map(row => {
    const [name, summary, appCell, repoCell] = fields(row);
    if (names.has(name.toLowerCase())) throw Error(`Duplicate explorer name: ${name}`);
    names.add(name.toLowerCase());
    const app = destination(appCell);
    const repo = destination(repoCell, true);
    const key = repo?.toLowerCase().replace(/\/$/, '');
    if (key && repositories.has(key)) throw Error(`Duplicate explorer repository: ${repo}`);
    if (key) repositories.add(key);
    return { name, summary, app, repo };
  });
}

function escapeHTML(value) {
  const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, char => escaped[char]);
}

function action(url, label, name, pending) {
  if (!url) return `<span class="pending">${pending}</span>`;
  return `<a href="${escapeHTML(url)}" aria-label="${escapeHTML(`${label} · ${name}`)}">${label}</a>`;
}

export function renderDirectory(entries) {
  return entries.map(({ name, summary, app, repo }) => `      <li class="entry">
        <div><h3>${escapeHTML(name)}</h3><p>${escapeHTML(summary)}</p></div>
        <div class="links">${action(app, 'Open app', name, 'App link pending')}${action(repo, 'Repository', name, 'Repository link pending')}</div>
      </li>`).join('\n');
}

export async function build(source = root, output = path.join(source, '_site'), repository = '') {
  const [readme, template] = await Promise.all([
    readFile(path.join(source, 'README.md'), 'utf8'),
    readFile(path.join(source, 'site/index.template.html'), 'utf8')
  ]);
  const entries = parseDirectory(readme);
  const parts = repository.split('/');
  const homeLink = parts.length === 2 && ownerPattern.test(parts[0]) && validSlug(parts[1])
    ? `<a href="https://github.com/${parts.join('/')}">Hub repository</a>` : '';
  const html = template.replace('<!-- DIRECTORY -->', () => renderDirectory(entries))
    .replace('<!-- HUB_REPOSITORY -->', () => homeLink);
  await mkdir(path.join(output, 'assets'), { recursive: true });
  await Promise.all([
    writeFile(path.join(output, 'index.html'), html),
    copyFile(path.join(source, 'site/site.css'), path.join(output, 'site.css')),
    ...['explorer-figures.png', 'explorer-figures-mobile.png'].map(name =>
      copyFile(path.join(source, 'assets', name), path.join(output, 'assets', name)))
  ]);
  return entries.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3 || process.argv[2] !== 'build') {
    console.error('Usage: node tools/hub.mjs build');
    process.exitCode = 1;
  } else {
    try {
      const count = await build(root, path.join(root, '_site'), process.env.GITHUB_REPOSITORY);
      console.log(`Built _site/index.html with ${count} explorers.`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
