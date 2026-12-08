// IRUDITEGIA-011–015: reviewed figures extracted from original SMART PowerPoints in Drive.
// Separate from the reproducible official PNG importer.
import type { ServierAsset } from './servierAssets';
import type { VisualRecord } from './visualPilot';
export interface ServierDriveAsset extends ServierAsset {sourceFile:string;sourceSlide:number;sourceFileSha256:string;modification:string;sourceGroupIds?:readonly number[];annotation?:'pointer'|'outline';sourceCrop?:readonly number[];sourcePreview?:readonly number[];sourcePointer?:readonly number[];}
export type ServierStandaloneAsset=Omit<ServierDriveAsset,'baseId'>&VisualRecord;
export const SERVIER_DRIVE_ASSETS:readonly ServierDriveAsset[]=[
  {
    "id": "servier:drive-tensiometer",
    "baseId": "healthicons:devices/blood-pressure_monitor",
    "title": "Tensiometers",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-tensiometer.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "fb8a554127410f825f9f7259f188c128817d9776",
    "sha256": "116d6e5176f55bdf5e2f0b839f6ab3fbc71acdd943b2a275c28fed9d5004fd25",
    "width": 335,
    "height": 496,
    "bytes": 23865,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 10,
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Figure isolated and rasterized from the PowerPoint; slide headings and margins omitted; resized. Original illustration retained."
  },
  {
    "id": "servier:drive-glucometer",
    "baseId": "healthicons:devices/diabetes-measure",
    "title": "Glucometer",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-glucometer.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "99e4bf8116521dd84c902cdf2a252e3fbd9f89b2",
    "sha256": "7da5280ac44de53ff4f6f71217c59d9cfbcf8cb541a4da5ff539817e121fd9cf",
    "width": 320,
    "height": 496,
    "bytes": 32927,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 13,
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Figure isolated and rasterized from the PowerPoint; slide headings and margins omitted; resized. Original illustration retained."
  },
  {
    "id": "servier:drive-thermometer",
    "baseId": "healthicons:devices/thermometer-digital",
    "title": "Bathroom scales and clinical thermometer",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-thermometer.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "ac1580642ebeec033aa9adab7274659c561d6ae9",
    "sha256": "da7b2267da906aa21b58bcda8fbd88cc6c340ccca5c65dd7ecb7fba903672929",
    "width": 496,
    "height": 78,
    "bytes": 6334,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 19,
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Figure isolated and rasterized from the PowerPoint; slide headings and margins omitted; resized. Original illustration retained."
  },
  {
    "id": "servier:drive-dialysis",
    "baseId": "healthicons:devices/dialysis",
    "title": "Dialysis",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-dialysis.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "71607040a76249a22450e12e38147f38c1d4fa08",
    "sha256": "2563501c0a193ae8b649933b11d936684e248a585430337c736f8fbf820acc48",
    "width": 496,
    "height": 489,
    "bytes": 38416,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 25,
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Figure isolated and rasterized from the PowerPoint; slide headings and margins omitted; resized. Original illustration retained."
  },
  {
    "id": "servier:drive-cpr",
    "title": "Cardiopulmonary resuscitation",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-acts.pptx",
    "src": "/iruditegia/servier/drive-cpr.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "45eaa072734a9b03f68a2df57ca26f870e2059be",
    "sha256": "9387d4650bfea011939af978b2a57b1c6af25c29d712184eefde82406bc4f132",
    "width": 433,
    "height": 640,
    "bytes": 130548,
    "sourceFile": "SMART-Medical-acts.pptx",
    "sourceSlide": 8,
    "sourceFileSha256": "4f809c9a777da3ccd218e55eaf5728d6bd9b5a2ab1255570f3cb5e20620d8551",
    "modification": "Original vector figure isolated, rasterized and resized; slide title, background and margins omitted. Vocabulary illustration only; not clinical instruction.",
    "baseId": "healthicons:people/cpr"
  },
  {
    "id": "servier:drive-perfusion",
    "title": "Perfusion — IV fluid bag and stand",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-perfusion.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "2dbaa989aa7fdc19f3fd84f91e4907d1b05cbca0",
    "sha256": "7cf510ced11615e31847b67ef5194c95698de761d1fab02b7c17ed882b92ed50",
    "width": 468,
    "height": 640,
    "bytes": 34974,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 9,
    "sourceGroupIds": [
      24581
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "baseId": "healthicons:devices/intravenous-drip"
  },
  {
    "id": "servier:drive-crutch",
    "title": "Orthopedics (1) — forearm crutch",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-crutch.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "fcfff55363bc6aee46a403f291b1f581c6a93234",
    "sha256": "51486fab3fa8da5496de6328766455f10146b681aa9132ff3d14ec9dbe7758ca",
    "width": 136,
    "height": 640,
    "bytes": 9390,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 22,
    "sourceGroupIds": [
      37891
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "baseId": "healthicons:devices/crutches"
  },
  {
    "id": "servier:drive-wheelchair",
    "title": "Orthopedics (2) — wheelchair",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-wheelchair.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "933badbd623ce5dd52ae34fd0b0d6e3d9537a9bb",
    "sha256": "c7d0e1bda345e8f368583a131a563443787b86e66efe24392a84a7402513d446",
    "width": 556,
    "height": 640,
    "bytes": 106949,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 23,
    "sourceGroupIds": [
      38916
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "baseId": "healthicons:devices/wheelchair"
  },
  {
    "id": "servier:drive-skull",
    "title": "Skulls — anterior view",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-skull.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "5aec468d0e0d9ef89bc9fa8a1de7edce3b97cb82",
    "sha256": "8ad16227b87f3a5b09d53c212802f0d52412e88e2bb35f66505a78473d08374b",
    "width": 415,
    "height": 640,
    "bytes": 61095,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 7,
    "sourceGroupIds": [
      36867
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "baseId": "healthicons:body/skull"
  },
  {
    "id": "servier:drive-spine",
    "title": "Vertebral Column (1)",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-spine.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "cc799effaf67a3d399b13d00e9cd98639d20cebe",
    "sha256": "1a5c9ff56556ded97182b0bbaa08e2d28fd276e05645cd69e55fecba7bf75736",
    "width": 139,
    "height": 640,
    "bytes": 34491,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 8,
    "sourceGroupIds": [
      37892
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "baseId": "healthicons:body/spine"
  }
];
export const SERVIER_DRIVE_STANDALONE:readonly ServierStandaloneAsset[]=[
  {
    "id": "servier:drive-femoral-pulse",
    "title": "Femoral pulse (infant)",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-acts.pptx",
    "src": "/iruditegia/servier/drive-femoral-pulse.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "78b92a849357eee5fe652d153210adb4f1a0854f",
    "sha256": "addfbe24a9e47181099f86da661ed468785c1eb92681b388be87f78168798a8a",
    "width": 429,
    "height": 640,
    "bytes": 86641,
    "sourceFile": "SMART-Medical-acts.pptx",
    "sourceSlide": 5,
    "sourceFileSha256": "4f809c9a777da3ccd218e55eaf5728d6bd9b5a2ab1255570f3cb5e20620d8551",
    "modification": "Original vector figure isolated, rasterized and resized; slide title, background and margins omitted. Vocabulary illustration only; not clinical instruction.",
    "code": "OS-S26DEC04-0023",
    "eu": "pultsu femoral",
    "es": "pulso femoral",
    "group": "pediatrics",
    "sourceTitle": "Femoral pulse (infant)",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-recovery-position",
    "title": "Recovery position",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-acts.pptx",
    "src": "/iruditegia/servier/drive-recovery-position.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "809ba302d8f7d8a4ed7b0b453324707bcf9b4395",
    "sha256": "587aebff4b03cbb55a0d6474ed2b94fd92fb94668df7d0e3cfda8459c2a73094",
    "width": 640,
    "height": 275,
    "bytes": 65477,
    "sourceFile": "SMART-Medical-acts.pptx",
    "sourceSlide": 6,
    "sourceFileSha256": "4f809c9a777da3ccd218e55eaf5728d6bd9b5a2ab1255570f3cb5e20620d8551",
    "modification": "Original vector figure isolated, rasterized and resized; slide title, background and margins omitted. Vocabulary illustration only; not clinical instruction.",
    "code": "OS-S26E-0012",
    "eu": "suspertzeko alboko jarrera",
    "es": "posición lateral de seguridad",
    "group": "care",
    "sourceTitle": "Recovery position",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-pcr-strip",
    "title": "8 well PCR tube strip",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-pcr-strip.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "d857a147da3e8211561cc4e3ef394749e5573130",
    "sha256": "6ce9893c5159ef182467dd88ea587248f3893eb0962d66d036d79e85e0901d98",
    "width": 640,
    "height": 330,
    "bytes": 35139,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 3,
    "sourceGroupIds": [
      6
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-G14-0080E61CE380463609",
    "eu": "PCR-proba",
    "es": "prueba PCR",
    "group": "diagnosis",
    "sourceTitle": "8 well PCR tube strip",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-blood-sample",
    "title": "Blood test (1) — blood-filled tubes",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-blood-sample.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "34adaa17bb93f87457e9ebb5ecf24f1efe6de20e",
    "sha256": "f2c2d04524474d39a42fafea84a1f6e9265b5949a8ca2ec7e6658396ee07d186",
    "width": 436,
    "height": 524,
    "bytes": 9644,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 5,
    "sourceGroupIds": [
      20483,
      20484,
      20485
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-S26D-0074",
    "eu": "odol-lagina",
    "es": "muestra de sangre",
    "group": "diagnosis",
    "sourceTitle": "Blood test (1) — blood-filled tubes",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-urine-sample",
    "title": "Analysis flasks — Urine test (empty container)",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-urine-sample.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "ea09ec27144ba667800d89b67042c8204c10b341",
    "sha256": "cd0befbdb41342d35caf47dbff540fbe579f70b49dd4db7f1c94cd45d7f2e925",
    "width": 310,
    "height": 632,
    "bytes": 13374,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 7,
    "sourceGroupIds": [
      22532
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-S26B-0041",
    "eu": "gernu-analisia",
    "es": "análisis de orina",
    "group": "diagnosis",
    "sourceTitle": "Analysis flasks — Urine test (empty container)",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-stool-culture",
    "title": "Analysis flasks — Stool culture (empty container)",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-stool-culture.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "b781bd1fcc4dfbcdf109983b5ef1aeddb2ba0894",
    "sha256": "8056db05e377d549d3f6e2c02457cdf1ca914f6f7f51aed023c93392da925661",
    "width": 448,
    "height": 640,
    "bytes": 46799,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 7,
    "sourceGroupIds": [
      22531
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-C298",
    "eu": "koprokultibo",
    "es": "coprocultivo",
    "group": "diagnosis",
    "sourceTitle": "Analysis flasks — Stool culture (empty container)",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-compression-stocking",
    "title": "Compression stocking",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-compression-stocking.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "16f24646d11c596b04829462382cd4b7d3dc469d",
    "sha256": "bb9c3b3786447634ef9022ecedc0835545e88c12014b58ea1327835cc35486ae",
    "width": 249,
    "height": 640,
    "bytes": 14554,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 21,
    "sourceGroupIds": [
      36867
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-G14-A9BEADB4E1C21652CC",
    "eu": "galtzerdi konpresibo",
    "es": "media de compresión",
    "group": "equipment",
    "sourceTitle": "Compression stocking",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-walker",
    "title": "Orthopedics (2) — walking frame",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Medical-equipment.pptx",
    "src": "/iruditegia/servier/drive-walker.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "7d6e8fd0aa6469ff0606cb26f029853cd3d1024e",
    "sha256": "eb34d7c5dda8d4d8acb2fc8615e2c6a260a76b2e104e234f47b96cdaf6463137",
    "width": 427,
    "height": 640,
    "bytes": 32795,
    "sourceFile": "SMART-Medical-equipment.pptx",
    "sourceSlide": 23,
    "sourceGroupIds": [
      38915
    ],
    "sourceFileSha256": "cd971a9465d795cf1c2ebb05b45fa8bcf0c4e97fc59b5f1c8b72f9658bd0be31",
    "modification": "Native vector group(s) isolated from the slide, rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors; original drawing retained. Vocabulary illustration only.",
    "code": "OS-G14-E2F4317C039720C8DC",
    "eu": "eskorga",
    "es": "andador",
    "group": "equipment",
    "sourceTitle": "Orthopedics (2) — walking frame",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-vertebra",
    "title": "Vertebra",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-vertebra.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "4fcfd90d77a9bb27dec13c3d06f5580b17bfccde",
    "sha256": "8ea70ac698befd1cc532dc0afa8ceb0987b3eddb086dde6b11cc9dea32d6004c",
    "width": 425,
    "height": 463,
    "bytes": 17895,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 10,
    "sourceGroupIds": [
      39941
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-G14-522925A0EB4D87B340",
    "eu": "orno",
    "es": "vértebra",
    "group": "anatomy",
    "sourceTitle": "Vertebra",
    "answers": [
      "ornoa"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "servier:drive-pelvis",
    "title": "Bones of pelvis — male pelvis, anterior view",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-pelvis.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "800052e9f9a2ef5af1b9706839dcd8684c7cd339",
    "sha256": "4cc7bc47b836f97f3fc36657699568a3df526f0fe88f6fcf3fe4ddf6140f7353",
    "width": 640,
    "height": 530,
    "bytes": 68095,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 11,
    "sourceGroupIds": [
      40963
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-EMG26-F9C332C556F47007",
    "eu": "pelbis",
    "es": "pelvis",
    "group": "anatomy",
    "sourceTitle": "Bones of pelvis — male pelvis, anterior view",
    "answers": [
      "pelbisa"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "servier:drive-femur",
    "title": "Femur",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-femur.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "5d4c1011d72be96ba42e79fb5c132062c92770dc",
    "sha256": "da9dd88ce945c8c11bf42997e5d42b3ce99e03584072141b90fa290a714c4419",
    "width": 189,
    "height": 640,
    "bytes": 18105,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 14,
    "sourceGroupIds": [
      44035
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-G14-D572166907E81EC4EA",
    "eu": "femur",
    "es": "fémur",
    "group": "anatomy",
    "sourceTitle": "Femur",
    "answers": [
      "femurra"
    ],
    "alternatives": [
      {
        "code": "OS-G14-2A52C3BDD812F0A5BD",
        "answers": [
          "izterrezur",
          "izterrezurra"
        ]
      }
    ],
    "practice": true
  },
  {
    "id": "servier:drive-knee",
    "title": "Knee (1) — posterior view",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-knee.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "f3336bfe1986c891f6b698763d8b33030d99e441",
    "sha256": "661ad738415ccbe4972997291a04000767aa0370da76f9cd07239a94ea7bbfae",
    "width": 274,
    "height": 640,
    "bytes": 50281,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 15,
    "sourceGroupIds": [
      45058
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-EMG26-EA3FC9DEF1C552EF",
    "eu": "belaun",
    "es": "rodilla",
    "group": "anatomy",
    "sourceTitle": "Knee (1) — posterior view",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-elbow",
    "title": "Elbow (1) — anterior view",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-elbow.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "120f0114538a8ab791027cad244371ce99a515ff",
    "sha256": "b92773724dc535cae8cc41fe8db8ca502c322dc017a013abbef0256adda75cb4",
    "width": 298,
    "height": 640,
    "bytes": 52217,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 17,
    "sourceGroupIds": [
      47106
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-G14-5778CB12CD3943A5D2",
    "eu": "ukondo",
    "es": "codo",
    "group": "anatomy",
    "sourceTitle": "Elbow (1) — anterior view",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-muscle",
    "title": "Muscles (1) — isolated muscle",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Muscles.pptx",
    "src": "/iruditegia/servier/drive-muscle.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "99c18e821cc35f58a771259fe2545ea4f09783ac",
    "sha256": "a815d32197a5475b3896d3355aa5fc4ba860b043ef716479bfef0f8da00702fc",
    "width": 179,
    "height": 640,
    "bytes": 36174,
    "sourceFile": "SMART-Muscles.pptx",
    "sourceSlide": 4,
    "sourceGroupIds": [
      10243
    ],
    "sourceFileSha256": "2e2ecc30da64c255320ed7ddd19dbcde8fa17facfba58da9a8e283bd3ef05b76",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-C085",
    "eu": "muskulu",
    "es": "músculo",
    "group": "anatomy",
    "sourceTitle": "Muscles (1) — isolated muscle",
    "answers": [
      "muskulua"
    ],
    "alternatives": [
      {
        "code": "OS-W5-004-L002",
        "answers": [
          "gihar",
          "giharra"
        ]
      }
    ],
    "practice": true
  },
  {
    "id": "servier:drive-smooth-muscle",
    "title": "Smooth muscle — smooth muscle fiber",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Muscles.pptx",
    "src": "/iruditegia/servier/drive-smooth-muscle.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "4d85df2299f3e606147fd10aa3ccc40e4fda2002",
    "sha256": "132746848f055af10d35a2c9d1651c7f874985b5a4fdbe87bbfee99244619208",
    "width": 640,
    "height": 119,
    "bytes": 13515,
    "sourceFile": "SMART-Muscles.pptx",
    "sourceSlide": 8,
    "sourceGroupIds": [
      17411
    ],
    "sourceFileSha256": "2e2ecc30da64c255320ed7ddd19dbcde8fa17facfba58da9a8e283bd3ef05b76",
    "modification": "Original vector group isolated; white background; rasterized at 180 dpi, whitespace cropped, resized to at most 640 px, palette reduced to 256 colors. Original drawing retained.",
    "code": "OS-G14-FCF789C1B82B69FA9C",
    "eu": "muskulu leun",
    "es": "músculo liso",
    "group": "anatomy",
    "sourceTitle": "Smooth muscle — smooth muscle fiber",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-humerus",
    "title": "Skeleton (1) — humerus indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-humerus.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "5675ab8e0777fb1318578a535c4a75615161eb74",
    "sha256": "8e16e559a701c0896d56d25aaf2882dcde4f22961060f21af24450ed6f8d5a5e",
    "width": 277,
    "height": 638,
    "bytes": 37500,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 3,
    "sourceGroupIds": [
      32770
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      38,
      105,
      90,
      247
    ],
    "sourcePreview": [
      268,
      640
    ],
    "sourcePointer": [
      64,
      175
    ],
    "code": "OS-G14-580308A720F07B0661",
    "eu": "humero",
    "es": "húmero",
    "group": "anatomy",
    "sourceTitle": "Skeleton (1) — humerus indicated",
    "answers": [
      "humeroa"
    ],
    "alternatives": [
      {
        "code": "OS-G14-91AA5D6CE9B37E924F",
        "answers": [
          "besahezur",
          "besahezurra"
        ]
      }
    ],
    "practice": true
  },
  {
    "id": "servier:drive-tibia",
    "title": "Skeleton (1) — tibia indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-tibia.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "4fc60d49b088a732b69bec9449ecb592aee34512",
    "sha256": "da359b1d7f7bb271407f05fa4d4edd5d4d083d1d1bf2be4ccf84cfb84f17f257",
    "width": 253,
    "height": 638,
    "bytes": 28122,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 3,
    "sourceGroupIds": [
      32770
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      78,
      446,
      133,
      615
    ],
    "sourcePreview": [
      268,
      640
    ],
    "sourcePointer": [
      113,
      530
    ],
    "code": "OS-G14-1E34C70D7C5E03E96F",
    "eu": "berna-hezur",
    "es": "tibia",
    "group": "anatomy",
    "sourceTitle": "Skeleton (1) — tibia indicated",
    "answers": [
      {
        "code": "OS-HAR7-L033",
        "answers": [
          "tibia"
        ]
      }
    ],
    "alternatives": [
      {
        "code": "OS-HAR7-L033",
        "answers": [
          "tibia",
          "tibiaa"
        ]
      }
    ],
    "practice": true
  },
  {
    "id": "servier:drive-fibula",
    "title": "Skeleton (1) — fibula indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-fibula.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "0724dd0562abc24e2aa18414e9bcddf975150c2f",
    "sha256": "3ccd935e5f7470256cf06635355dd0e9352419da81217c1226caa9202837c399",
    "width": 253,
    "height": 638,
    "bytes": 28151,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 3,
    "sourceGroupIds": [
      32770
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      78,
      446,
      133,
      615
    ],
    "sourcePreview": [
      268,
      640
    ],
    "sourcePointer": [
      103,
      530
    ],
    "code": "OS-G14-BE6EE6C2B4859B223A",
    "eu": "perone",
    "es": "peroné",
    "group": "anatomy",
    "sourceTitle": "Skeleton (1) — fibula indicated",
    "answers": [
      "peronea"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "servier:drive-radius",
    "title": "Arms — radius indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-radius.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "be8006dc8dcb5df6311140dbc0559096c4acaf34",
    "sha256": "611be8a7c739b7f2e6cabcb8a0abf5d97c536c71c4b92500da68b9a19076e9ba",
    "width": 336,
    "height": 638,
    "bytes": 30103,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 13,
    "sourceGroupIds": [
      43010
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      63,
      100,
      213,
      419
    ],
    "sourcePreview": [
      228,
      640
    ],
    "sourcePointer": [
      117,
      277
    ],
    "code": "OS-G14-83968745854A55C5FF",
    "eu": "erradio",
    "es": "radio (hueso)",
    "group": "anatomy",
    "sourceTitle": "Arms — radius indicated",
    "answers": [
      "erradioa"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "servier:drive-ulna",
    "title": "Arms — ulna indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-ulna.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "aed94427e65ccaa0fbe3b97376667db84747fc1c",
    "sha256": "05830cee0714ba80e0f1b9ebea274a73c2c0f0d4a51347b52cac5f4aafa8bfb0",
    "width": 336,
    "height": 638,
    "bytes": 30102,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 13,
    "sourceGroupIds": [
      43010
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      63,
      100,
      213,
      419
    ],
    "sourcePreview": [
      228,
      640
    ],
    "sourcePointer": [
      155,
      277
    ],
    "code": "OS-G14-A02AF15CC4FC03B492",
    "eu": "kubitu",
    "es": "cúbito",
    "group": "anatomy",
    "sourceTitle": "Arms — ulna indicated",
    "answers": [
      "kubitua"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "servier:drive-carpus",
    "title": "Arms — carpal region outlined",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-carpus.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "ccba8d10061c4359907a4666cc198ea053a65e64",
    "sha256": "81a0c04120d2249bcbbaacecc66bda2eab3a8fafff1500f3d88dbec89ec07264",
    "width": 636,
    "height": 638,
    "bytes": 108325,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 13,
    "sourceGroupIds": [
      43010
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal regional outline added by OsaHitz; palette reduced.",
    "annotation": "outline",
    "sourceCrop": [
      38,
      382,
      148,
      492
    ],
    "sourcePreview": [
      228,
      640
    ],
    "code": "OS-W5-005-L002",
    "eu": "karpo",
    "es": "carpo",
    "group": "anatomy",
    "sourceTitle": "Arms — carpal region outlined",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-tendon",
    "title": "Tendon anatomy — tendon indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bones.pptx",
    "src": "/iruditegia/servier/drive-tendon.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "fde5fcb1c8a0aec9a752b8796eeddcf97de15cb4",
    "sha256": "e914972454a40d311eec81d792cc0b98280244d3b3400c879ee8d045976b5c0c",
    "width": 638,
    "height": 468,
    "bytes": 46885,
    "sourceFile": "SMART-Bones.pptx",
    "sourceSlide": 20,
    "sourceGroupIds": [
      50178
    ],
    "sourceFileSha256": "404e3407b08fe954f0fc0ad0ab5b7b352e59a8cc74bd8c7ba12e0ce18f269a5f",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      0,
      0,
      640,
      449
    ],
    "sourcePreview": [
      640,
      449
    ],
    "sourcePointer": [
      88,
      110
    ],
    "code": "OS-G14-514CD6E6F39619AAF9",
    "eu": "zurda",
    "es": "tendón",
    "group": "anatomy",
    "sourceTitle": "Tendon anatomy — tendon indicated",
    "answers": [],
    "alternatives": [
      {
        "code": "OS-S26C-0050",
        "answers": [
          "tendoia"
        ]
      }
    ],
    "practice": false
  },
  {
    "id": "servier:drive-cortical-bone",
    "title": "Bone structure (1) — compact outer region indicated",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bone-structure.pptx",
    "src": "/iruditegia/servier/drive-cortical-bone.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "177b418f91c323e18a912ad8aee91e306f1fb6a1",
    "sha256": "3e735274330100e7d6393ee5d7443213a5d03417bd27a386f8cbf8475f095f3b",
    "width": 382,
    "height": 638,
    "bytes": 38909,
    "sourceFile": "SMART-Bone-structure.pptx",
    "sourceSlide": 10,
    "sourceGroupIds": [
      40963
    ],
    "sourceFileSha256": "f0a96d044d7c3de4d2d7c34863ecfec671dff618af846ac78616795d555a6890",
    "modification": "Original vector figure isolated, cropped, rasterized and resized; white margin and teal pointer added by OsaHitz; palette reduced.",
    "annotation": "pointer",
    "sourceCrop": [
      0,
      0,
      260,
      472
    ],
    "sourcePreview": [
      260,
      472
    ],
    "sourcePointer": [
      26,
      224
    ],
    "code": "OS-AUTO3K-96A4933DC15BC9AC",
    "eu": "hezur kortikal",
    "es": "hueso cortical",
    "group": "anatomy",
    "sourceTitle": "Bone structure (1) — compact outer region indicated",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "servier:drive-trabecular-bone",
    "title": "Trabecular bone (1) — normal trabecular bone",
    "page": "https://smart.servier.com/image-kits-by-category/",
    "url": "https://smart.servier.com/wp-content/uploads/2016/10/SMART-Bone-structure.pptx",
    "src": "/iruditegia/servier/drive-trabecular-bone.png",
    "license": "CC BY 4.0",
    "author": "Servier Medical Art",
    "sha": "d0d25bad00221b87d6bc51818c2ea81b8ee699ab",
    "sha256": "eeaea848c87bdc9abe363ba4cd455d2ef5c2f7c2e3e203956c252f8f8ad36118",
    "width": 513,
    "height": 466,
    "bytes": 84715,
    "sourceFile": "SMART-Bone-structure.pptx",
    "sourceSlide": 12,
    "sourceGroupIds": [
      43010
    ],
    "sourceFileSha256": "f0a96d044d7c3de4d2d7c34863ecfec671dff618af846ac78616795d555a6890",
    "modification": "Original vector group isolated, rasterized at 180 dpi, whitespace cropped, resized, palette reduced to 256 colors.",
    "code": "OS-AUTO3K-04932F2BAAA6367F",
    "eu": "hezur arol",
    "es": "hueso esponjoso",
    "group": "anatomy",
    "sourceTitle": "Trabecular bone (1) — normal trabecular bone",
    "answers": [],
    "alternatives": [],
    "practice": false
  }
];
