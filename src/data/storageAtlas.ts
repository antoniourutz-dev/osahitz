import type {AtlasMarker} from './anatomyAtlas';

// Percent coordinates on the trimmed WebP, before any display scaling.
export const storageAtlas: {id:string;eu:string;es:string;path:string;width:number;height:number;bytes:number;sha256:string;points:AtlasMarker[]}[] = [
  {
    "id": "brain",
    "eu": "Entzefaloa",
    "es": "Encéfalo",
    "path": "servier/nervous-system/web/nervous-system-s03-id48130.webp",
    "width": 1194,
    "height": 1216,
    "bytes": 351104,
    "sha256": "3c3fc941b78dc17106c3e32f830c1d51637d12fdca84ee60f50fead2a79c511e",
    "points": [
      {
        "code": "OS-G14-F6991741FAAC654BC5",
        "eu": "burmuin",
        "es": "cerebro",
        "id": "brain-1",
        "number": 1,
        "x": 49,
        "y": 32,
        "forms": [
          "burmuina",
          "garun",
          "garuna"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L006",
        "eu": "zerebelo",
        "es": "cerebelo",
        "id": "brain-2",
        "number": 2,
        "x": 34,
        "y": 68,
        "forms": [
          "zerebeloa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L007",
        "eu": "garun-enbor",
        "es": "tronco encefálico",
        "id": "brain-3",
        "number": 3,
        "x": 49,
        "y": 83,
        "forms": [
          "garun-enborra"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "oral",
    "eu": "Aho-barrunbea",
    "es": "Cavidad oral",
    "path": "servier/digestive-system/web/digestive-system-s07-id16385.webp",
    "width": 792,
    "height": 1216,
    "bytes": 185720,
    "sha256": "aa5805092048136cdf2448eb24334ef6e83236907be50ed94095bee6323168ba",
    "points": [
      {
        "code": "OS-EMG26-633A99E4F4B8C201",
        "eu": "hortz",
        "es": "diente",
        "id": "oral-1",
        "number": 1,
        "x": 50,
        "y": 15,
        "forms": [
          "hortza",
          "hortzak"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-32224D3D9F57001882",
        "eu": "ahosabai",
        "es": "paladar",
        "id": "oral-2",
        "number": 2,
        "x": 50,
        "y": 31,
        "forms": [
          "ahosabaia"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-FE96A6AE91AED511E5",
        "eu": "mingain",
        "es": "lengua",
        "id": "oral-3",
        "number": 3,
        "x": 50,
        "y": 69,
        "forms": [
          "mingaina",
          "mihi",
          "mihia"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "biliary",
    "eu": "Gibela eta behazun-xixkua",
    "es": "Hígado y vesícula biliar",
    "path": "servier/digestive-system/web/digestive-system-s04-id13326.webp",
    "width": 1204,
    "height": 991,
    "bytes": 94362,
    "sha256": "0315f71054908ea88cc0d045ed9a800d47a19c74e299e6ddb5df6f54a7e2ae7f",
    "points": [
      {
        "id": "biliary-1",
        "number": 1,
        "x": 36,
        "y": 29,
        "code": "OS-EMG26-199913A955B2EC3F",
        "eu": "gibel",
        "es": "hígado",
        "forms": [
          "gibela"
        ],
        "alternatives": []
      },
      {
        "id": "biliary-2",
        "number": 2,
        "x": 28,
        "y": 58,
        "code": "OS-EMG26-87D2781A86E0D88B",
        "eu": "behazun-xixku",
        "es": "vesícula biliar",
        "forms": [
          "behazun-xixkua",
          "behazun-maskuri",
          "behazun-maskuria"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "pancreatic",
    "eu": "Pankrea eta barea",
    "es": "Páncreas y bazo",
    "path": "servier/digestive-system/web/digestive-system-s21-id3.webp",
    "width": 1031,
    "height": 835,
    "bytes": 249434,
    "sha256": "c29d9ca2116ea432d98e36230b059ede791279881c6cd9475dd4dafc669811c1",
    "points": [
      {
        "id": "pancreatic-1",
        "number": 1,
        "x": 52,
        "y": 48,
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
        "code": "OS-G14-8604AECAE9EE64A74C",
        "eu": "bare",
        "es": "bazo",
        "id": "pancreatic-2",
        "number": 2,
        "x": 90,
        "y": 25,
        "forms": [
          "barea"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "bowel",
    "eu": "Heste lodia",
    "es": "Intestino grueso",
    "path": "servier/digestive-system/web/digestive-system-s28-id35842.webp",
    "width": 829,
    "height": 1213,
    "bytes": 111756,
    "sha256": "7689a5dcd66d848f2998113602e42a4328d01e29742f771d3118a7ba5a0f05f6",
    "points": [
      {
        "code": "OS-MO3-L032",
        "eu": "kolon",
        "es": "colon",
        "id": "bowel-1",
        "number": 1,
        "x": 11,
        "y": 41,
        "forms": [
          "kolona"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-89EE7D909025A797",
        "eu": "ondeste",
        "es": "recto",
        "id": "bowel-2",
        "number": 2,
        "x": 55,
        "y": 84,
        "forms": [
          "ondestea",
          "ipurteste",
          "ipurtestea"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "lungs",
    "eu": "Birikak",
    "es": "Pulmones",
    "path": "servier/respiratory-system/web/lungs.webp",
    "width": 1216,
    "height": 1155,
    "bytes": 255342,
    "sha256": "490b7c42628496b50ea99ee35c38aada3433aa546fee67ab1fa10fb81268404b",
    "points": [
      {
        "id": "lungs-1",
        "number": 1,
        "x": 50,
        "y": 21,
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
        "code": "OS-C080",
        "eu": "birika",
        "es": "pulmón",
        "id": "lungs-2",
        "number": 2,
        "x": 40,
        "y": 59,
        "forms": [
          "birikak"
        ],
        "alternatives": []
      }
    ]
  }
];
