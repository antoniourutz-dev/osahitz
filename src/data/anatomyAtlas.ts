import type {CorpusSnapshot} from '../types/osasun';
import {visualNormalize} from './visualLexicon';
import {ATLAS_IMAGES,type AtlasImage} from './atlasImages';
export interface AtlasTerm {code:string;eu:string;es:string;forms:string[]}
export interface AtlasMarker extends AtlasTerm {id:string;number:number;x:number;y:number;alternatives:AtlasTerm[]}
export interface AtlasPoint extends AtlasMarker {accepted:string[]}
export interface AtlasPlate extends AtlasImage {points:AtlasPoint[]}
export const ATLAS_MARKERS:Record<string,AtlasMarker[]>={
  "digestive": [
    {
      "id": "mouth",
      "number": 1,
      "x": 34,
      "y": 21,
      "code": "OS-EMG26-5311C68B67687D28",
      "eu": "aho",
      "es": "boca",
      "forms": [
        "ahoa"
      ],
      "alternatives": []
    },
    {
      "id": "esophagus",
      "number": 2,
      "x": 54,
      "y": 37,
      "code": "OS-G14-50074BA5C1A2488287",
      "eu": "esofago",
      "es": "esófago",
      "forms": [
        "esofagoa"
      ],
      "alternatives": [
        {
          "code": "OS-S26G-0061",
          "eu": "hestegorria",
          "es": "esófago",
          "forms": [
            "hestegorri"
          ]
        }
      ]
    },
    {
      "id": "liver",
      "number": 3,
      "x": 22,
      "y": 51,
      "code": "OS-EMG26-199913A955B2EC3F",
      "eu": "gibel",
      "es": "hígado",
      "forms": [
        "gibela"
      ],
      "alternatives": []
    },
    {
      "id": "gallbladder",
      "number": 4,
      "x": 19,
      "y": 57,
      "code": "OS-EMG26-87D2781A86E0D88B",
      "eu": "behazun-xixku",
      "es": "vesícula biliar",
      "forms": [
        "behazun-xixkua"
      ],
      "alternatives": []
    },
    {
      "id": "stomach",
      "number": 5,
      "x": 70,
      "y": 59,
      "code": "OS-S26G-0062",
      "eu": "urdaila",
      "es": "estómago",
      "forms": [
        "urdail"
      ],
      "alternatives": []
    },
    {
      "id": "pancreas",
      "number": 6,
      "x": 39,
      "y": 66,
      "code": "OS-C134",
      "eu": "pankrea",
      "es": "páncreas",
      "forms": [],
      "alternatives": [
        {
          "code": "OS-G14-4015E9CE43EDFB0668",
          "eu": "are",
          "es": "páncreas",
          "forms": [
            "area"
          ]
        }
      ]
    },
    {
      "id": "small-intestine",
      "number": 7,
      "x": 49,
      "y": 80,
      "code": "OS-G14-FD8AFCED4465946592",
      "eu": "heste mehe",
      "es": "intestino delgado",
      "forms": [
        "heste mehea"
      ],
      "alternatives": [
        {
          "code": "OS-S26G-0063",
          "eu": "heste meharra",
          "es": "intestino delgado",
          "forms": [
            "heste mehar"
          ]
        }
      ]
    },
    {
      "id": "large-intestine",
      "number": 8,
      "x": 86,
      "y": 78,
      "code": "OS-S26G-0064",
      "eu": "heste lodia",
      "es": "intestino grueso",
      "forms": [
        "heste lodi"
      ],
      "alternatives": []
    }
  ],
  "urinary": [
    {
      "id": "kidney",
      "number": 1,
      "x": 17,
      "y": 14,
      "code": "OS-C086",
      "eu": "giltzurrun",
      "es": "riñón",
      "forms": [
        "giltzurruna",
        "giltzurrunak"
      ],
      "alternatives": []
    },
    {
      "id": "bladder",
      "number": 2,
      "x": 50,
      "y": 80,
      "code": "OS-EMG26-B5C13A390169CAF9",
      "eu": "maskuri",
      "es": "vejiga",
      "forms": [
        "maskuria"
      ],
      "alternatives": [
        {
          "code": "OS-G14-3E760BCB88A2B65594",
          "eu": "puxika",
          "es": "vejiga urinaria",
          "forms": [
            "puxika"
          ]
        }
      ]
    },
    {
      "id": "urethra",
      "number": 3,
      "x": 50,
      "y": 96,
      "code": "OS-EMG26-2F877DACA1793826",
      "eu": "uretra",
      "es": "uretra",
      "forms": [],
      "alternatives": []
    }
  ],
  "skeleton": [
    {
      "id": "skull",
      "number": 1,
      "x": 50,
      "y": 7,
      "code": "OS-EMG26-AD5F5B6B0F9CB46C",
      "eu": "garezur",
      "es": "cráneo",
      "forms": [
        "garezurra"
      ],
      "alternatives": [
        {
          "code": "OS-G14-69A606BD0C23A8E918",
          "eu": "burezur",
          "es": "cráneo",
          "forms": [
            "burezurra"
          ]
        },
        {
          "code": "OS-G14-8A5EEFA75B89CC3922",
          "eu": "kaskezur",
          "es": "cráneo",
          "forms": [
            "kaskezurra"
          ]
        }
      ]
    },
    {
      "id": "clavicle",
      "number": 2,
      "x": 32,
      "y": 18.3,
      "code": "OS-G14-04A4CCB41F1DFDA188",
      "eu": "lepauztai",
      "es": "clavícula",
      "forms": [
        "lepauztaia"
      ],
      "alternatives": [
        {
          "code": "OS-G14-F80D57ADB1637B83C3",
          "eu": "klabikula",
          "es": "clavícula",
          "forms": []
        }
      ]
    },
    {
      "id": "rib",
      "number": 3,
      "x": 34,
      "y": 26.5,
      "code": "OS-G14-4C043143F95A15516F",
      "eu": "saihets-hezur",
      "es": "costilla",
      "forms": [
        "saihets-hezurra",
        "saihets-hezurrak"
      ],
      "alternatives": []
    },
    {
      "id": "humerus",
      "number": 4,
      "x": 21,
      "y": 30,
      "code": "OS-G14-580308A720F07B0661",
      "eu": "humero",
      "es": "húmero",
      "forms": [
        "humeroa"
      ],
      "alternatives": [
        {
          "code": "OS-G14-91AA5D6CE9B37E924F",
          "eu": "besahezur",
          "es": "húmero",
          "forms": [
            "besahezurra"
          ]
        }
      ]
    },
    {
      "id": "spine",
      "number": 5,
      "x": 50,
      "y": 37,
      "code": "OS-EMG26-EE77E42B301B817D",
      "eu": "bizkarrezur",
      "es": "columna vertebral",
      "forms": [
        "bizkarrezurra"
      ],
      "alternatives": []
    },
    {
      "id": "pelvis",
      "number": 6,
      "x": 64,
      "y": 42.5,
      "code": "OS-EMG26-F9C332C556F47007",
      "eu": "pelbis",
      "es": "pelvis",
      "forms": [
        "pelbisa"
      ],
      "alternatives": []
    },
    {
      "id": "femur",
      "number": 7,
      "x": 35.5,
      "y": 58,
      "code": "OS-G14-D572166907E81EC4EA",
      "eu": "femur",
      "es": "fémur",
      "forms": [
        "femurra"
      ],
      "alternatives": [
        {
          "code": "OS-G14-2A52C3BDD812F0A5BD",
          "eu": "izterrezur",
          "es": "fémur",
          "forms": [
            "izterrezurra"
          ]
        }
      ]
    },
    {
      "id": "patella",
      "number": 8,
      "x": 40,
      "y": 71.3,
      "code": "OS-AUTO3K-6B09D259AEE6AF7A",
      "eu": "errotula",
      "es": "rótula",
      "forms": [],
      "alternatives": [
        {
          "code": "OS-G14-16711EDE0F855F8BFC",
          "eu": "belaunburu",
          "es": "rótula",
          "forms": [
            "belaunburua"
          ]
        },
        {
          "code": "OS-G14-9C5F44E8AA21564010",
          "eu": "belaunezur",
          "es": "rótula",
          "forms": [
            "belaunezurra"
          ]
        }
      ]
    },
    {
      "id": "tibia",
      "number": 9,
      "x": 42,
      "y": 83,
      "code": "OS-G14-1E34C70D7C5E03E96F",
      "eu": "berna-hezur",
      "es": "tibia",
      "forms": [
        "berna-hezurra"
      ],
      "alternatives": []
    }
  ],
  "respiratory": [
    {
      "id": "trachea",
      "number": 1,
      "x": 49,
      "y": 17,
      "code": "OS-AUTO3K-3A957D9E0918368A",
      "eu": "trakea",
      "es": "tráquea",
      "forms": [],
      "alternatives": [
        {
          "code": "OS-G14-38BEFE143D9BCABC9D",
          "eu": "zintzur-heste",
          "es": "tráquea",
          "forms": [
            "zintzur-hestea"
          ]
        }
      ]
    },
    {
      "id": "bronchus",
      "number": 2,
      "x": 35,
      "y": 47,
      "code": "OS-C180",
      "eu": "bronkio",
      "es": "bronquio",
      "forms": [
        "bronkioa",
        "bronkioak"
      ],
      "alternatives": []
    }
  ]
};
export const ATLAS_CREDIT='Servier Medical Art (https://smart.servier.com/) · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/';
/** Coordinates refer to the unmodified original PNG's actual bounds, not to a padded canvas. */
export function atlasPlates(corpus:CorpusSnapshot):AtlasPlate[]{
 const live=corpus.sourceMode==='oposik';
 const entries=new Map(corpus.entries.filter(e=>e.status==='published'&&!['blocked','draft','archived'].includes(e.editorial_state)).map(e=>[e.code,e]));
 const available=(t:AtlasTerm)=>{const e=entries.get(t.code);return !live||Boolean(e&&visualNormalize(e.lemma_eu)===visualNormalize(t.eu)&&visualNormalize(e.meaning_es)===visualNormalize(t.es));};
 return ATLAS_IMAGES.flatMap(image=>{
  const points=(ATLAS_MARKERS[image.id]||[]).filter(available).map(p=>({...p,alternatives:p.alternatives.filter(available),accepted:[...new Set([p.eu,...p.forms,...p.alternatives.filter(available).flatMap(a=>[a.eu,...a.forms])])]}));
  return points.length>=2?[{...image,points}]:[];
 });
}
export function acceptsAtlasAnswer(point:AtlasPoint,value:string):boolean{
 const answer=visualNormalize(value);return Boolean(answer)&&point.accepted.some(x=>visualNormalize(x)===answer);
}
export function atlasLabelScore(plate:AtlasPlate,answers:Record<string,string>):number{
 return plate.points.filter(p=>answers[p.id]===p.code).length;
}
