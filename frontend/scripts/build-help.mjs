#!/usr/bin/env node
/**
 * Builds the in-app help from docs/help/<locale>/*.md into frontend/app/_help/content/.
 *
 *   npm run help:build   writes the content
 *   npm run lint:help    fails when it is out of date, or a link, image or page address is wrong
 *
 * Supported Markdown: headings, paragraphs, lists, tables, quotes, code blocks,
 * images, links, **bold** and `code`. HTML is escaped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.resolve(FRONTEND, '../docs/help');
const OUTPUT = path.join(FRONTEND, 'app/_help/content');
const check = process.argv.includes('--check');

const CHAPTERS = [
  ['index', 'Rozcestník', 'Contents'],
  ['01-install', '01 Instalace', '01 Installation'],
  ['02-welcome', '02 Podstata aplikace', '02 Application purpose'],
  ['03-cocpit', '03 Přehled a úkoly', '03 Overview and tasks'],
  ['04-services', '04 Služby', '04 Services'],
  ['05-capabilities_c3', '05 Schopnosti a C3', '05 Capabilities and C3'],
  ['06-governance', '06 Řízení', '06 Governance'],
  ['07-import', '07 Import', '07 Import'],
  ['08-admin', '08 Administrace', '08 Administration'],
  ['09-user', '09 Uživatel', '09 User'],
  ['10-analysis', '10 Analýzy', '10 Analysis'],
  ['11-api', '11 API', '11 API'],
  ['12-abbrevations', '12 Zkratky', '12 Abbreviations'],
];

const errors = [];
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** Addresses of pages without parameters; the help links them. */
function staticPages(dir = path.join(FRONTEND, 'app'), route = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return entry.name.startsWith('[') || entry.name.startsWith('_') ? [] : staticPages(path.join(dir, entry.name), `${route}/${entry.name}`);
    return entry.name === 'page.tsx' ? [route || '/'] : [];
  });
}
const PAGES = new Set(staticPages());

function renderInline(source, context) {
  const codes = [];
  let text = escapeHtml(source).replace(/`([^`]+)`/g, (_, code) => {
    const page = code.split(/[?#]/)[0];
    const html = `<code>${code}</code>`;
    codes.push(PAGES.has(page) && !page.startsWith('/install') && !page.startsWith('/login') ? `<a href="${code}">${html}</a>` : html);
    return `\u0000${codes.length - 1}\u0000`;
  });
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, target) => {
    const external = /^https?:\/\//.test(target);
    const [file, hash] = target.split('#');
    const key = file.replace(/\.md$/, '');
    if (!external && !CHAPTERS.some(([chapter]) => chapter === key)) errors.push(`${context.file}: unknown link ${target}`);
    const href = external ? target : `/help-${context.locale}${key === 'index' ? '' : `/${key}`}${hash ? `#${hash}` : ''}`;
    return `<a href="${href}"${external ? ' target="_blank" rel="noreferrer"' : ''}>${label}</a>`;
  });
  return text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => codes[Number(index)]);
}

function slug(text, used) {
  const base = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
  let id = base;
  for (let index = 2; used.has(id); index += 1) id = `${base}-${index}`;
  used.add(id);
  return id;
}

const splitRow = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));

function renderPage(markdown, context) {
  const inline = (text) => renderInline(text, context);
  const lines = markdown.split('\n');
  const html = [];
  const sections = [];
  const ids = new Set();
  let title = '';
  const take = (pattern) => {
    const block = [];
    while (lines.length && pattern.test(lines[0])) block.push(lines.shift());
    return block;
  };

  while (lines.length) {
    const line = lines[0];
    if (!line.trim()) { lines.shift(); continue; }
    const heading = line.match(/^(#{1,4}) (.+)$/);
    const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (heading) {
      lines.shift();
      const text = inline(heading[2]);
      const id = slug(heading[2], ids);
      if (heading[1].length === 1) title = heading[2];
      if (heading[1].length === 2) sections.push({ id, title: heading[2].replace(/[`*]/g, '') });
      html.push(`<h${heading[1].length} id="${id}">${text}</h${heading[1].length}>`);
    } else if (image) {
      lines.shift();
      const file = path.resolve(path.dirname(context.path), image[2]);
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (!size) errors.push(`${context.file}: missing image ${image[2]}`);
      const src = `/${path.relative(path.join(FRONTEND, 'public'), file).split(path.sep).join('/')}`;
      html.push(`<figure><a href="${src}" target="_blank"><img src="${src}" alt="${escapeHtml(image[1])}" loading="lazy"></a></figure>`);
    } else if (line.startsWith('```')) {
      lines.shift();
      const code = [];
      while (lines.length && !lines[0].startsWith('```')) code.push(lines.shift());
      lines.shift();
      html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
    } else if (line.startsWith('|')) {
      const [head, , ...rows] = take(/^\|/).map(splitRow);
      for (const row of rows) if (row.length !== head.length) errors.push(`${context.file}: table row has ${row.length} cells instead of ${head.length}: ${row[0]}`);
      html.push(`<div class="tableScroll"><table><thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (line.startsWith('>')) {
      html.push(`<blockquote>${inline(take(/^>/).map((item) => item.replace(/^>\s?/, '')).join(' '))}</blockquote>`);
    } else if (/^(-|\d+\.) /.test(line)) {
      const ordered = /^\d/.test(line);
      const items = take(ordered ? /^\d+\. / : /^- /).map((item) => `<li>${inline(item.replace(/^(-|\d+\.) /, ''))}</li>`);
      html.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`);
    } else {
      html.push(`<p>${inline(take(/^(?!(#{1,4} |\||>|- |\d+\. |```|!\[))\S/).join(' ') || lines.shift())}</p>`);
    }
  }
  return { title, sections, html: html.join('\n') };
}

fs.mkdirSync(OUTPUT, { recursive: true });
for (const [index, locale] of ['cs', 'en'].entries()) {
  const pages = CHAPTERS.map(([key, ...names]) => {
    const file = path.join(SOURCE, locale, `${key}.md`);
    return { key, name: names[index], ...renderPage(fs.readFileSync(file, 'utf8'), { locale, path: file, file: `docs/help/${locale}/${key}.md` }) };
  });
  const output = path.join(OUTPUT, `${locale}.json`);
  const content = `${JSON.stringify(pages, null, 1)}\n`;
  if (!check) fs.writeFileSync(output, content);
  else if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== content) errors.push(`${path.relative(FRONTEND, output)} is out of date, run npm run help:build`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Help: ${CHAPTERS.length} chapters in 2 languages are ${check ? 'up to date' : 'built'}.`);
