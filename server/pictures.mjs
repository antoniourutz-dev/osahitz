// Access must be checked by the route before reading or transforming any bytes.
export async function renderPicture(input,variant){
  const sharp=(await import('sharp')).default;
  const image=sharp(input,{failOn:'warning',limitInputPixels:40000000}).rotate();
  const fit=image.resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true});
  if(variant==='jpeg')return fit.flatten({background:'#fff'}).jpeg({quality:90,mozjpeg:true}).toBuffer();
  return fit.webp({quality:86,effort:3,smartSubsample:true}).toBuffer();
}

export async function sendPicture(req,res,response,name){
  const original=Buffer.from(await response.arrayBuffer());
  if(!original.length)throw Error('empty');
  let mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if(!['image/jpeg','image/webp','image/png'].includes(mime)){
    if(original.subarray(0,3).equals(Buffer.from([255,216,255])))mime='image/jpeg';
    else if(original.subarray(8,12).toString()==='WEBP')mime='image/webp';
    else if(original.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';
    else throw Error('format');
  }
  let body=original;
  const variant=req.query?.variant;
  if((variant==='jpeg'||variant==='webp')&&mime!=='image/'+variant){
    try{
      body=await renderPicture(original,variant);
      mime='image/'+variant;
    }catch{
      // Keep serving the original if the native image processor is unavailable.
      console.warn('Osahitz image: original fallback');
    }
  }
  res.setHeader('Content-Type',mime);
  res.setHeader('Content-Length',String(body.length));
  res.setHeader('Content-Disposition','inline; filename="'+name+'.'+mime.slice(6)+'"');
  res.setHeader('Cache-Control','private, max-age=300, must-revalidate');
  res.setHeader('Vary','Cookie');
  res.end(body);
}

export function recordPictureIssue(req,res){
  const {source,reason,result}=req.body||{};
  if(req.headers['sec-fetch-site']!=='same-origin'||!req.headers['content-type']?.startsWith('application/json')
    ||!['musai','rebus','sign','library'].includes(source)
    ||!['session','denied','missing','server','invalid','timeout','network'].includes(reason)
    ||!['failed','recovered'].includes(result)){
    res.statusCode=400;res.end();return;
  }
  console.warn('Osahitz image',source,reason,result);
  res.statusCode=204;res.end();
}
