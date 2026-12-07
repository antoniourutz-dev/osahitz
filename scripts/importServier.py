#!/usr/bin/env python3
"""Import only explicitly selected, visually inspected official SMART PNGs.
No site crawling, private Drive access, or guessed image names.
"""
import argparse, hashlib, json, pathlib, struct, urllib.request, zlib, tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
SELECTION=ROOT/'docs/iruditegia/servier-selection-006.json'
MANIFEST=ROOT/'docs/iruditegia/servier-import-006.json'
TS=ROOT/'src/data/servierAssets.ts'
def png_info(data):
    if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)>8_000_000: raise ValueError('Not a bounded PNG')
    offset=8; dimensions=None; ended=False; idat=False
    while offset+12<=len(data):
        n=struct.unpack_from('>I',data,offset)[0]; end=offset+12+n
        if end>len(data): raise ValueError('Truncated PNG chunk')
        kind=data[offset+4:offset+8]; body=data[offset+8:offset+8+n]
        if zlib.crc32(kind+body)&0xffffffff!=struct.unpack_from('>I',data,offset+8+n)[0]: raise ValueError('PNG CRC mismatch')
        if kind==b'IHDR':
            if n!=13 or dimensions is not None: raise ValueError('Invalid IHDR')
            dimensions=struct.unpack_from('>II',body)
        if kind==b'IDAT': idat=True
        if kind==b'IEND':
            if n or end!=len(data): raise ValueError('Invalid IEND')
            ended=True; break
        offset=end
    if not ended or not idat or not dimensions or not all(32<=v<=8192 for v in dimensions): raise ValueError('Invalid PNG dimensions')
    return dimensions
def sha(data):
    return hashlib.sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()
def render_ts(items):
    return '// Generated from verified local Servier PNGs; do not hand-edit.\nexport interface ServierAsset {id:string;baseId:string;title:string;page:string;url:string;src:string;license:string;author:string;sha:string;sha256:string;width:number;height:number;bytes:number;}\nexport const SERVIER_ASSETS: readonly ServierAsset[] = '+json.dumps(items,ensure_ascii=False,indent=2)+';\n'
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');parser.add_argument('--local-dir',type=pathlib.Path);args=parser.parse_args()
    selection=json.loads(SELECTION.read_text())['items']
    if args.check:
        items=json.loads(MANIFEST.read_text())['items']
        for i in items:
            data=(ROOT/'public'/i['src'].lstrip('/')).read_bytes();w,h=png_info(data)
            assert sha(data)==i['sha'] and hashlib.sha256(data).hexdigest()==i['sha256'] and (w,h)==(i['width'],i['height']) and len(data)==i['bytes']
        assert TS.read_text()==render_ts(items)
        print('Verified',len(items),'Servier PNGs');return
    items=[]; pending=[]
    with tempfile.TemporaryDirectory() as td:
        tmp=pathlib.Path(td)
        for i in selection:
            if not i['url'].startswith('https://smart.servier.com/wp-content/uploads/') or not i['src'].startswith('/iruditegia/servier/'): raise ValueError('Unapproved source')
            try:
                if args.local_dir:
                    data=(args.local_dir/pathlib.Path(i['url']).name).read_bytes()
                else:
                    req=urllib.request.Request(i['url'],headers={'User-Agent':'OsaHitz educational illustration importer/1.0'})
                    with urllib.request.urlopen(req,timeout=25) as response:
                        if not response.geturl().startswith('https://smart.servier.com/'): raise ValueError('Unexpected redirect')
                        data=response.read(8_000_001)
                w,h=png_info(data)
                rec={**i,'sha':sha(data),'sha256':hashlib.sha256(data).hexdigest(),'width':w,'height':h,'bytes':len(data)}
                (tmp/pathlib.Path(i['src']).name).write_bytes(data);items.append(rec)
                print('Imported',i['id'],w,h,len(data),flush=True)
            except Exception as exc:
                pending.append({'id':i['id'],'error':str(exc)[:240]});print('Pending',i['id'],str(exc)[:240],flush=True)
        if not items: raise RuntimeError('No verified PNG downloaded; leave existing inventory untouched')
        if MANIFEST.exists():
            previous=json.loads(MANIFEST.read_text())['items']
            for prev in previous:
                if prev['id'] not in {i['id'] for i in items}:
                    existing=ROOT/'public'/prev['src'].lstrip('/')
                    if existing.exists() and sha(existing.read_bytes())==prev['sha']:items.append(prev)
        for i in items:
            source=tmp/pathlib.Path(i['src']).name
            if source.exists():
                dest=ROOT/'public'/i['src'].lstrip('/');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(source.read_bytes())
        items.sort(key=lambda i:i['id'])
        MANIFEST.write_text(json.dumps({'schema_version':1,'batch':'IRUDITEGIA-006','items':items,'pending':pending},ensure_ascii=False,indent=2)+'\n')
        TS.write_text(render_ts(items))
if __name__=='__main__': main()
