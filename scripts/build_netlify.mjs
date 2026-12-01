import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const backend = process.env.CAL_BACKEND_URL;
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
