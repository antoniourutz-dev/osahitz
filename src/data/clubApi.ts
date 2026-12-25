export const demo=import.meta.env?.VITE_OSAHITZ_DEMO==='true';
export async function club<T>(action:string,payload:object={},signal?:AbortSignal):Promise<T>{
  const response=await fetch('/api/club',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:(action==='sync'||action==='resume')&&JSON.stringify(payload).length<25000,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({action,payload}),signal:signal??AbortSignal.timeout(action==='resume'?12000:30000)});
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('offline');
  const data=await response.json();
  if(data?.error)throw Error(data.error);
  if(!response.ok)throw Error('offline');
  return data as T;
}
export function normalizeAlias(nick:string){
  const alias=nick.trim().normalize('NFKC').replace(/ +/g,' ');
  if(!/^[\p{L}\d][\p{L}\d _-]{1,19}$/u.test(alias))throw Error('alias');
  return alias;
}
export function normalizeJoin(raw:string,nick:string){
  const alias=normalizeAlias(nick);
  const code=raw.toUpperCase().replace(/[ -]/g,'');
  if(!/^[A-Z]{3}[0-9]{3}$/.test(code))throw Error('code');
  return {code,alias};
}
export function startOfWeekEnding(today:string){
  const day=new Date(today+'T12:00:00Z');
  day.setUTCDate(day.getUTCDate()-6);
  return day.toISOString().slice(0,10);
}
