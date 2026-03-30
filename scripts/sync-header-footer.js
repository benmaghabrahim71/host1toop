/**
 * One-off: replace header/footer on inner pages with index.html canonical blocks.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const headerMatch = index.match(/<header class="site-header">[\s\S]*?<\/header>/);
const footerMatch = index.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);
if (!headerMatch || !footerMatch) {
  throw new Error('Could not parse header/footer from index.html');
}

let baseHeader = headerMatch[0];
baseHeader = baseHeader.replace('<a href="/" aria-current="page">', '<a href="/">');
const baseFooter = footerMatch[0];

/** @type {Record<string, string | null>} href for aria-current="page", or null */
const currentHref = {
  'web-hosting.html': '/web-hosting',
  'vps.html': '/vps',
  'games.html': '/games',
  'antiddos.html': null,
  'status.html': null,
  'support.html': null,
  'uptime.html': null,
  'tos.html': null,
  'samp.html': '/games',
  'privacy.html': null,
  'minecraft.html': '/games',
  'kb.html': null,
  'fivem.html': '/games'
};

function applyCurrent(header, href) {
  if (href === null || href === undefined) return header;
  if (href === '/') {
    return header.replace('<a href="/">', '<a href="/" aria-current="page">');
  }
  const needle = `<a href="${href}">`;
  const withAttr = `<a href="${href}" aria-current="page">`;
  if (!header.includes(needle)) {
    throw new Error('Missing nav link ' + needle);
  }
  return header.replace(needle, withAttr);
}

const targets = [
  'web-hosting.html',
  'vps.html',
  'uptime.html',
  'tos.html',
  'support.html',
  'status.html',
  'samp.html',
  'privacy.html',
  'minecraft.html',
  'kb.html',
  'games.html',
  'fivem.html',
  'antiddos.html'
];

for (const name of targets) {
  const filePath = path.join(root, name);
  let html = fs.readFileSync(filePath, 'utf8');
  const newHeader = applyCurrent(baseHeader, currentHref[name] ?? null);
  html = html.replace(/<header class="site-header">[\s\S]*?<\/header>/, newHeader);
  html = html.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, baseFooter);
  fs.writeFileSync(filePath, html);
  console.log('updated', name);
}
