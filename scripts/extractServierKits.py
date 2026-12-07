#!/usr/bin/env python3
"""Extract slide-referenced original media, not approved lexical illustrations."""
import argparse, concurrent.futures, hashlib, html.parser, io, json, pathlib, posixpath, re, urllib.parse, urllib.request, xml.etree.ElementTree as ET, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
INDEX="https://smart.servier.com/image-kits-by-category/"
P="http://schemas.openxmlformats.org/presentationml/2006/main"
R="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
EXT={".png",".jpg",".jpeg",".gif",".bmp",".tif",".tiff",".svg",".emf",".wmf",".webp"}
WEB={".png",".jpg",".jpeg",".gif",".webp"}
PRIORITY={"SMART-Digestive-system.pptx","SMART-Respiratory-system.pptx","SMART-Urinary-system.pptx","SMART-Heart-physiology.pptx","SMART-Bones.pptx","SMART-Muscles.pptx"}
CREDIT="Servier Medical Art (https://smart.servier.com/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Original embedded media extracted from official PowerPoint files. Editorial candidates; not validated or enabled for gameplay."
def sha(b):return hashlib.sha256(b).hexdigest()
def get(url,limit):
    p=urllib.parse.urlparse(url)
    if p.scheme!="https" or p.hostname!="smart.servier.com":raise ValueError("Nonofficial URL")
    req=urllib.request.Request(url,headers={"User-Agent":"OsaHitz educational illustration importer/1.0"})
    with urllib.request.urlopen(req,timeout=60) as response:
        final=urllib.parse.urlparse(response.geturl())
        if final.scheme!="https" or final.hostname!="smart.servier.com":raise ValueError("Unexpected redirect")
        data=response.read(limit+1)
    if len(data)>limit:raise ValueError("Response exceeds limit")
    return data
class Links(html.parser.HTMLParser):
    def __init__(self):super().__init__();self.urls={}
    def handle_starttag(self,tag,attrs):
        if tag!="a":return
        url=urllib.parse.urljoin(INDEX,dict(attrs).get("href",""));p=urllib.parse.urlparse(url)
        if p.hostname=="smart.servier.com" and p.scheme=="https" and p.path.startswith("/wp-content/uploads/") and p.path.lower().endswith(".pptx"):
            self.urls[pathlib.PurePosixPath(urllib.parse.unquote(p.path)).name.lower()]=url
def xml(z,name):
    if z.getinfo(name).file_size>20_000_000:raise ValueError("XML exceeds limit")
    data=z.read(name)
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():raise ValueError("Unsupported XML")
    return ET.fromstring(data)
def valid(b,e):
    if e==".png":return b.startswith(b"\x89PNG\r\n\x1a\n")
    if e in {".jpg",".jpeg"}:return b.startswith(b"\xff\xd8\xff")
    if e==".gif":return b.startswith((b"GIF87a",b"GIF89a"))
    if e==".webp":return b.startswith(b"RIFF") and b[8:12]==b"WEBP"
    return bool(b)
def process(kit,url):
    name=kit["filename"];data=get(url,26_000_000)
    if not data.startswith(b"PK\x03\x04"):raise ValueError("Not a PPTX")
    source={"filename":name,"url":url,"sha256":sha(data),"bytes":len(data),"drive_inventory_bytes":kit["bytes"],"same_size_as_drive_inventory":len(data)==kit["bytes"],"priority":name in PRIORITY}
    payload={};records={};slides=[]
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        infos=z.infolist()
        if len(infos)>25000 or sum(i.file_size for i in infos)>300_000_000:raise ValueError("Archive exceeds limits")
        names=set(z.namelist())
        if "ppt/presentation.xml" not in names:raise ValueError("Not a presentation")
        paths=sorted((n for n in names if re.fullmatch(r"ppt/slides/slide\d+\.xml",n)),key=lambda n:int(re.search(r"(\d+)\.xml$",n).group(1)))
        for slide in paths:
            number=int(re.search(r"(\d+)\.xml$",slide).group(1));root=xml(z,slide)
            rpath=posixpath.join(posixpath.dirname(slide),"_rels",posixpath.basename(slide)+".rels");rels={}
            if rpath in names:
                for rel in xml(z,rpath):
                    if rel.attrib.get("TargetMode")=="External":continue
                    target=rel.attrib.get("Target","")
                    target=posixpath.normpath(posixpath.join(posixpath.dirname(slide),target))
                    if target in names and target.startswith("ppt/media/"):rels[rel.attrib.get("Id")]=target
            shapes=root.find(".//{"+P+"}spTree");native=groups=0
            if shapes is not None:
                for shape in shapes:
                    typ=shape.tag.rsplit("}",1)[-1]
                    if typ=="grpSp":groups+=1
                    elif typ in {"sp","graphicFrame","cxnSp"}:native+=1
            targets=set()
            for el in root.iter():
                for key in ("embed","link","id"):
                    rid=el.attrib.get("{"+R+"}"+key)
                    if rid in rels:targets.add(rels[rid])
            count=0
            for target in sorted(targets):
                ext=pathlib.PurePosixPath(target).suffix.lower()
                if ext not in EXT or z.getinfo(target).file_size>20_000_000:continue
                binary=z.read(target)
                if not valid(binary,ext):continue
                key=sha(binary);count+=1
                if key not in records:
                    records[key]={"sha256":key,"ext":ext,"bytes":len(binary),"web_candidate":ext in WEB,"origins":[]};payload[key]=binary
                records[key]["origins"].append({"kit":name,"slide":number,"media":target})
            slides.append({"slide":number,"referenced_media":count,"native_shapes":native,"native_groups":groups})
    source.update({"slides":len(slides),"slides_with_embedded_media":sum(s["referenced_media"]>0 for s in slides),"slides_with_native_objects":sum(s["native_shapes"]+s["native_groups"]>0 for s in slides),"native_groups":sum(s["native_groups"] for s in slides),"unique_embedded_media":len(records),"slide_inventory":slides})
    return source,records,payload
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--output",type=pathlib.Path,required=True);args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    kit_inventory=json.loads((ROOT/"docs/iruditegia/servier-kits-inventory-006.json").read_text())["kits"]
    links=Links();links.feed(get(INDEX,4_000_000).decode("utf-8"))
    kits=sorted(kit_inventory,key=lambda k:(k["filename"] not in PRIORITY,k["filename"]))
    sources=[];all_records={};failed=[];refs=0;media=args.output/"original-media";media.mkdir(exist_ok=True)
    def job(kit):
        url=links.urls.get(kit["filename"].lower())
        if not url:raise ValueError("Official index does not list filename")
        return process(kit,url)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        futures={executor.submit(job,kit):kit for kit in kits}
        for fut in concurrent.futures.as_completed(futures):
            kit=futures[fut]
            try:
                source,records,payload=fut.result();sources.append(source)
                for key,record in records.items():
                    refs+=len(record["origins"])
                    if key in all_records:all_records[key]["origins"].extend(record["origins"]);continue
                    archive_path="original-media/"+key+record["ext"]
                    (args.output/archive_path).write_bytes(payload[key]);all_records[key]={**record,"archive_path":archive_path}
                print("Extracted",source["filename"],"slides",source["slides"],"embedded media",len(records),flush=True)
            except Exception as exc:
                failed.append({"filename":kit["filename"],"error":str(exc)[:300]});print("Pending",kit["filename"],str(exc)[:300],flush=True)
    sources.sort(key=lambda s:s["filename"]);records=sorted(all_records.values(),key=lambda x:x["sha256"])
    for rec in records:rec["origins"].sort(key=lambda o:(o["kit"],o["slide"],o["media"]))
    counts={"requested_kits":len(kits),"extracted_kits":len(sources),"failed_kits":len(failed),"priority_kits_extracted":sum(s["priority"] for s in sources),"total_slides":sum(s["slides"] for s in sources),"slides_with_embedded_media":sum(s["slides_with_embedded_media"] for s in sources),"slides_with_native_objects":sum(s["slides_with_native_objects"] for s in sources),"native_groups":sum(s["native_groups"] for s in sources),"unique_embedded_media":len(records),"web_candidate_media":sum(r["web_candidate"] for r in records),"media_references":refs,"duplicate_references_removed":refs-len(records),"unique_media_bytes":sum(r["bytes"] for r in records)}
    manifest={"schema_version":1,"batch":"IRUDITEGIA-007","status":"editorial_raw_material","source_index":INDEX,"attribution":CREDIT,"counts":counts,"kits":sources,"failed":failed,"assets":records,"limitations":["Only embedded media referenced by slides, not all independently editable vector groups.","No semantic labels or clinical/linguistic approval inferred from filenames.","No assets automatically published in the application."]}
    (args.output/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    (args.output/"ATTRIBUTION.txt").write_text(CREDIT+"\n")
    (ROOT/"docs/iruditegia/servier-extraction-007.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(counts),flush=True)
    if not sources:raise RuntimeError("No official kit processed")
if __name__=="__main__":main()
