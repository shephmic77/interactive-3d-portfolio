import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

// A complete offline artifact, including the existing Resume and project artwork.
// Production remains Vite's split, cacheable build; this is for local review only.
const result=await build({entryPoints:['src/main.ts'],bundle:true,write:false,
  outfile:'reef-preview.js',format:'esm',minify:true,
  loader:{'.pdf':'dataurl','.png':'dataurl','.jpg':'dataurl','.webp':'dataurl'}});
const javascript=result.outputFiles.find(file=>file.path.endsWith('.js')).text;
const css=result.outputFiles.find(file=>file.path.endsWith('.css'))?.text??'';
const html=(await readFile('index.html','utf8')).replace(
  '<script type="module" src="/src/main.ts"></script>',
  // A replacer function, so `$&`, `$'` and friends inside the minified bundle are inserted literally.
  () => `<style>${css}</style><script type="module">${javascript.replaceAll('</script>','<\\/script>')}</script>`);
await writeFile('Project Reef Preview.html',html);
console.log('Updated Project Reef Preview.html (self-contained local review artifact).');
