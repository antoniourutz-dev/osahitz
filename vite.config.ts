import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

// Workshop modules are served by the authenticated function, never by the CDN.
const workshop=new Set(['GameGeneratorView','EditorialReviewView','PrintSettingsView','MagazineBuilderView',
  'LibraryView','VocabularySelectorView','PrintSheetPreview','VisualPaper','CrosswordPaper','pdfExporter','wordExporter']);
const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  // Public previews are for practice. Production always uses the real club API.
  if(process.env.VERCEL_ENV==='preview')process.env.VITE_OSAHITZ_DEMO='true';
  return {
    plugins: [
      react(),
      {
        name:'server-only-examples',
        enforce:'pre',
        load(id){
          if(process.env.VERCEL_ENV==='production'&&id.endsWith('/data/jeroglificos.json'))return '[]';
        },
      },
      {
        name:'private-workshop',
        apply:'build',
        writeBundle(options,bundle){
          const out=path.resolve(rootDir,options.dir??'dist');
          const files:Record<string,string>={};
          const required=new Set(workshop);
          for(const [name,item] of Object.entries(bundle)){
            if(item.type!=='chunk')continue;
            if(name.startsWith('taller/')){
              files[path.basename(name)]=fs.readFileSync(path.resolve(out,name),'utf8');
              required.delete(item.name);
              fs.unlinkSync(path.resolve(out,name));
            }else if(item.imports.some(dep=>dep.startsWith('taller/'))){
              this.error('Public entry imports a private workshop module: '+name);
            }
          }
          if(required.size)this.error('Missing private modules: '+[...required].join(', '));
          fs.writeFileSync(path.resolve(rootDir,'server/studio.generated.mjs'),'export default '+JSON.stringify(files)+';');
        },
      },
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {
              recursive: true,
              force: true,
              filter: (src) => !src.endsWith('puzzle_arcade_hero_1796369279702.jpg'),
            });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          chunkFileNames:chunk=>(workshop.has(chunk.name)||chunk.name==='index.es'?'taller':'assets')+'/[name]-[hash].js',
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules\/(react|react-dom|scheduler)\//,
                priority: 30,
              },
              {
                name: 'vendor-supabase',
                test: /node_modules\/@supabase\//,
                priority: 25,
              },
              {
                name: 'game-engines',
                test: /src\/engines\/(?!prng\.ts)/,
                priority: 15,
                includeDependenciesRecursively: false,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
