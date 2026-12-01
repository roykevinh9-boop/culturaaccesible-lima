import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const productionSite = 'https://culturaaccesible.netlify.app';
const railwayOrigin = 'https://culturaaccesible-lima-production.up.railway.app';
const isProductionSite = process.env.CONTEXT === 'production' &&
  process.env.URL?.replace(/\/$/, '') === productionSite;
const backend = process.env.CAL_BACKEND_URL || (isProductionSite ? railwayOrigin : '');
let origin;
if (backend) {
  const url = new URL(backend);
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('CAL_BACKEND_URL debe ser el origen HTTPS del servidor, sin rutas ni credenciales.');
  }
  origin = url.origin;
}

const out = 'netlify-dist';
await rm(out, { recursive: true, force: true });
await mkdir(out);
await cp('frontend', out, { recursive: true });
await cp('frontend/views/index.html', `${out}/index.html`);
if (origin) {
  await writeFile(`${out}/_redirects`, `/api/* ${origin}/api/:splat 200!\n`);
}
