// Fabrique un Worker autonome qui sert dist/ depuis son propre code (sans liaison « assets »).
// Utile quand l'envoi d'assets par Wrangler n'est pas possible depuis l'environnement de déploiement.
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const TEXT = new Set(['.html', '.js', '.css', '.svg', '.webmanifest']);
const files = {};
(function walk(dir, prefix) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p, `${prefix}${name}/`); continue; }
    const ext = extname(name);
    if (!TYPES[ext]) continue; // .woff : inutile, tous les navigateurs visés lisent woff2
    files[`/${prefix}${name}`] = TEXT.has(ext) ? { t: TYPES[ext], s: readFileSync(p, 'utf8') } : { t: TYPES[ext], b: readFileSync(p).toString('base64') };
  }
})('dist', '');

const code = `const FILES = ${JSON.stringify(files)};
const cache = new Map();
function body(f) {
  if (f.s !== undefined) return f.s;
  let u = cache.get(f);
  if (!u) { const bin = atob(f.b); u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); cache.set(f, u); }
  return u;
}
export default {
  fetch(request) {
    const { pathname } = new URL(request.url);
    const f = FILES[pathname] ?? FILES['/index.html']; // repli SPA
    return new Response(request.method === 'HEAD' ? null : body(f), { headers: {
      'content-type': f.t,
      'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
      'x-robots-tag': 'noindex',
    } });
  },
};
`;
mkdirSync('dist-worker', { recursive: true });
writeFileSync('dist-worker/index.js', code);
console.log(`dist-worker/index.js : ${Object.keys(files).length} fichiers, ${(code.length / 1024).toFixed(0)} ko`);
