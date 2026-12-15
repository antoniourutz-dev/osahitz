import {build} from 'esbuild';
await build({entryPoints:['server/edition.ts'],outfile:'server/edition.generated.mjs',
  bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',minify:true});
