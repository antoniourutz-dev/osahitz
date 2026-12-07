#!/usr/bin/env python3
"""Import the exact official source diagrams inspected for normalized markers."""
import hashlib,json,pathlib,urllib.request,urllib.parse
from importServier import png_info,sha
ROOT=pathlib.Path(__file__).resolve().parents[1]
SELECTION=ROOT/"docs/iruditegia/atlas-selection-007.json"
TS=ROOT/"src/data/atlasImages.ts"
selection=json.loads(SELECTION.read_text())["items"];items=[]
for s in selection:
    req=urllib.request.Request(s["url"],headers={"User-Agent":"OsaHitz educational illustration importer/1.0"})
    with urllib.request.urlopen(req,timeout=35) as response:
        if urllib.parse.urlparse(response.geturl()).hostname!="smart.servier.com":raise ValueError("Unexpected redirect")
        data=response.read(8_000_001)
    w,h=png_info(data)
    if abs(w/h-s["aspect"])>.018:raise ValueError("Diagram aspect ratio changed: "+s["id"])
    path=ROOT/"public"/s["src"].lstrip("/")
    if path.exists() and path.read_bytes()!=data:raise ValueError("Diagram changed; review marker coordinates first")
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    items.append({**s,"width":w,"height":h,"sha256":hashlib.sha256(data).hexdigest(),"sha":sha(data),"bytes":len(data)})
    print("Verified",s["id"],w,h,len(data),flush=True)
(ROOT/"docs/iruditegia/atlas-import-007.json").write_text(json.dumps({"schema_version":1,"items":items},ensure_ascii=False,indent=2)+"\n")
TS.write_text("// Generated from checked original PNGs.\nexport interface AtlasImage {id:string;eu:string;es:string;page:string;url:string;src:string;author:string;license:string;width:number;height:number;sha256:string;sha:string;bytes:number;aspect:number;}\nexport const ATLAS_IMAGES: readonly AtlasImage[] = "+json.dumps(items,ensure_ascii=False,indent=2)+";\n")
