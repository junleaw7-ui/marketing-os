// What Vercel runs on each update. Vercel only holds the link: every request
// is passed on to the always-on server (BACKEND_URL, set in Vercel).
const fs = require('fs');
const path = require('path');

let backend;
try { backend = new URL(String(process.env.BACKEND_URL || '').trim()); } catch (err) { backend = null; }
if (!backend || backend.protocol !== 'https:') {
  console.error('Set BACKEND_URL in Vercel (Settings, Environment Variables) to the server address, e.g. https://marketing-os.up.railway.app');
  process.exit(1);
}
const out = path.join(process.cwd(), '.vercel', 'output');
fs.mkdirSync(path.join(out, 'static'), { recursive: true });
fs.writeFileSync(path.join(out, 'config.json'), JSON.stringify({ version: 3, routes: [{ src: '^/(.*)$', dest: `${backend.origin}/$1` }] }, null, 2));
console.log(`Link ready: every page comes from ${backend.origin}`);
