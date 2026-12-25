import {build} from 'esbuild';
await build({entryPoints:['server/edition.ts'],outfile:'server/edition.generated.mjs',
  bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',minify:true});

// A full storage audit is opt-in, never run it for previews or regular builds.
if(process.env.VERCEL_ENV==='production'&&process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[audit-pictures]')){
  await import('./audit-pictures.mjs');
}
