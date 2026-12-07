import type { VisualMagazinePage } from '../types/osasun';
import { resolveVisualMagazinePage, validateVisualMagazinePages } from '../data/visualMagazine';
export type VisualImageMap = ReadonlyMap<string,Uint8Array>;
/** Only same-origin allowlisted SVGs. Rasterize at print resolution on demand. */
export async function loadVisualMagazineImages(pages:VisualMagazinePage[]|undefined):Promise<Map<string,Uint8Array>>{
 validateVisualMagazinePages(pages);const cards=new Map((pages||[]).flatMap(p=>resolveVisualMagazinePage(p).cards.map(c=>[c.id,c] as const)));
 const result=new Map<string,Uint8Array>();
 // Sequential loading limits memory for long issues; no remote image sources.
 for(const card of cards.values()){
  const image=new Image();await new Promise<void>((ok,fail)=>{image.onload=()=>ok();image.onerror=()=>fail(Error('No se pudo cargar una imagen de Iruditegia.'));image.src=card.src;});
  if(!image.naturalWidth||!image.naturalHeight)throw Error('Imagen visual vacía.');
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=384;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se puede preparar la imagen para imprimir.');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,384,384);const scale=384/Math.max(image.naturalWidth,image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,(384-w)/2,(384-h)/2,w,h);
  const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('No se pudo convertir una imagen.')),'image/png'));
  result.set(card.id,new Uint8Array(await blob.arrayBuffer()));
 }
 return result;
}
export function visualImage(images:VisualImageMap|undefined,id:string):Uint8Array{
 const data=images?.get(id);if(!data?.length)throw Error('Falta una imagen visual para la exportación.');return data;
}
