// Bundles once and renders one still per given frame: node tools/stills.mjs Supervisor 208 618 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const [id, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.jsx') });
const composition = await selectComposition({ serveUrl, id });
for (const f of frames) {
  await renderStill({ composition, serveUrl, frame: +f, output: `out/stills/${id}-${f}.jpg`, imageFormat: 'jpeg', jpegQuality: 70 });
  console.log(f);
}
