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
  },
  {
    "id": "lobes",
    "eu": "Garuneko lobuluak",
    "es": "Lóbulos cerebrales",
    "path": "servier/nervous-system/web/nervous-system-s10-id55298.webp",
    "width": 1216,
    "height": 909,
    "bytes": 163246,
    "sha256": "71fc18ae5513db501313f2415d7bb4113d9cb1e252df767966a147c348f0572a",
    "points": [
      {
        "code": "OS-MAN-F06-014-L002",
        "eu": "lobulu frontal",
        "es": "lóbulo frontal",
        "id": "lobes-1",
        "number": 1,
        "x": 24,
        "y": 32,
        "forms": [
          "lobulu frontala"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L004",
        "eu": "lobulu parietal",
        "es": "lóbulo parietal",
        "id": "lobes-2",
        "number": 2,
        "x": 61,
        "y": 19,
        "forms": [
          "lobulu parietala"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L005",
        "eu": "lobulu okzipital",
        "es": "lóbulo occipital",
        "id": "lobes-3",
        "number": 3,
        "x": 90,
        "y": 42,
        "forms": [
          "lobulu okzipitala"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L003",
        "eu": "lobulu tenporal",
        "es": "lóbulo temporal",
        "id": "lobes-4",
        "number": 4,
        "x": 54,
        "y": 60,
        "forms": [
          "lobulu tenporala"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L006",
        "eu": "zerebelo",
        "es": "cerebelo",
        "id": "lobes-5",
        "number": 5,
        "x": 76,
        "y": 77,
        "forms": [
          "zerebeloa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L007",
        "eu": "garun-enbor",
        "es": "tronco encefálico",
        "id": "lobes-6",
        "number": 6,
        "x": 59,
        "y": 90,
        "forms": [
          "garun-enborra"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "sagittal",
    "eu": "Entzefaloaren ebaki sagitala",
    "es": "Corte sagital del encéfalo",
    "path": "servier/nervous-system/web/nervous-system-s05-id50178.webp",
    "width": 1214,
    "height": 1171,
    "bytes": 217100,
    "sha256": "b7df916e047895827c4bbeabb7a9d6e561a0e7560e57c99e2e97c7bc947032c2",
    "points": [
      {
        "code": "OS-G14-F6991741FAAC654BC5",
        "eu": "burmuin",
        "es": "cerebro",
        "id": "sagittal-1",
        "number": 1,
        "x": 39,
        "y": 14,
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
        "id": "sagittal-2",
        "number": 2,
        "x": 77,
        "y": 74,
        "forms": [
          "zerebeloa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F06-014-L007",
        "eu": "garun-enbor",
        "es": "tronco encefálico",
        "id": "sagittal-3",
        "number": 3,
        "x": 54,
        "y": 65,
        "forms": [
          "garun-enborra"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "heart",
    "eu": "Bihotzaren barrualdea",
    "es": "Interior del corazón",
    "path": "servier/heart-physiology/web/heart-physiology-s04-id27649.webp",
    "width": 923,
    "height": 1213,
    "bytes": 172636,
    "sha256": "2b765b980aad234f946459eedae2c6e211853279a4d030841b46a36ddd8ff8be",
    "points": [
      {
        "code": "OS-W5-004-L001",
        "eu": "aorta",
        "es": "aorta",
        "id": "heart-1",
        "number": 1,
        "x": 61,
        "y": 13,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-S26D-0026",
        "eu": "aurikula",
        "es": "aurícula cardíaca",
        "id": "heart-2",
        "number": 2,
        "x": 25,
        "y": 52,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-S26D-0025",
        "eu": "bentrikulua",
        "es": "ventrículo cardíaco",
        "id": "heart-3",
        "number": 3,
        "x": 74,
        "y": 62,
        "forms": [
          "bentrikulu"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C197",
        "eu": "bihotzeko balbula",
        "es": "válvula cardíaca",
        "id": "heart-4",
        "number": 4,
        "x": 37,
        "y": 62,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "coronary",
    "eu": "Bihotzaren kanpoaldea",
    "es": "Exterior del corazón",
    "path": "servier/heart-physiology/web/heart-physiology-s05-id28675.webp",
    "width": 909,
    "height": 1211,
    "bytes": 143140,
    "sha256": "c76357819a3227a8cac87bafc07ba8c741363bc94523bb079a2a1338f56ace92",
    "points": [
      {
        "code": "OS-W5-004-L001",
        "eu": "aorta",
        "es": "aorta",
        "id": "coronary-1",
        "number": 1,
        "x": 44,
        "y": 13,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-C119",
        "eu": "arteria koronario",
        "es": "arteria coronaria",
        "id": "coronary-2",
        "number": 2,
        "x": 78,
        "y": 70,
        "forms": [
          "arteria koronarioa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C079",
        "eu": "bihotz",
        "es": "corazón",
        "id": "coronary-3",
        "number": 3,
        "x": 51,
        "y": 72,
        "forms": [
          "bihotza"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "ribs",
    "eu": "Bular-kaxa",
    "es": "Caja torácica",
    "path": "servier/bones/web/bones-s06-id35843.webp",
    "width": 1090,
    "height": 1086,
    "bytes": 143838,
    "sha256": "15f94c107db1817a28776ff57b689b6d84db64abd78a8ef360494fd2cb35eda5",
    "points": [
      {
        "code": "OS-G14-04A4CCB41F1DFDA188",
        "eu": "lepauztai",
        "es": "clavícula",
        "id": "ribs-1",
        "number": 1,
        "x": 23,
        "y": 4,
        "forms": [
          "lepauztaia",
          "klabikula"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-FF91DA65E739647747",
        "eu": "esternoi",
        "es": "esternón",
        "id": "ribs-2",
        "number": 2,
        "x": 50,
        "y": 43,
        "forms": [
          "esternoia",
          "bularrezur",
          "bularrezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-4C043143F95A15516F",
        "eu": "saihets-hezur",
        "es": "costilla",
        "id": "ribs-3",
        "number": 3,
        "x": 80,
        "y": 61,
        "forms": [
          "saihets-hezurra"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "chest",
    "eu": "Saihetsak eta birikak",
    "es": "Costillas y pulmones",
    "path": "servier/respiratory-system/web/respiratory-system-s13-id37890.webp",
    "width": 866,
    "height": 1214,
    "bytes": 210040,
    "sha256": "b8e6762b577a915ed43325fd282742e63f417356f9376310bf318a46e8dee4ad",
    "points": [
      {
        "code": "OS-AUTO3K-969BDCA2A360B1AA",
        "eu": "bularrezur",
        "es": "esternón",
        "id": "chest-1",
        "number": 1,
        "x": 50,
        "y": 40,
        "forms": [
          "bularrezurra",
          "esternoi",
          "esternoia"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-4C043143F95A15516F",
        "eu": "saihets-hezur",
        "es": "costilla",
        "id": "chest-2",
        "number": 2,
        "x": 31,
        "y": 51,
        "forms": [
          "saihets-hezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C080",
        "eu": "birika",
        "es": "pulmón",
        "id": "chest-3",
        "number": 3,
        "x": 66,
        "y": 40,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "pelvic",
    "eu": "Pelbisa eta aldaka",
    "es": "Pelvis y cadera",
    "path": "servier/bone-fractures/web/bone-fractures-s07-id34820.webp",
    "width": 809,
    "height": 1039,
    "bytes": 164932,
    "sha256": "ba7cbd12e79a11a5042ac3004ecb5c93bc25b60091835f31016056347732181b",
    "points": [
      {
        "code": "OS-EMG26-EE77E42B301B817D",
        "eu": "bizkarrezur",
        "es": "columna vertebral",
        "id": "pelvic-1",
        "number": 1,
        "x": 50,
        "y": 16,
        "forms": [
          "bizkarrezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-F9C332C556F47007",
        "eu": "pelbis",
        "es": "pelvis",
        "id": "pelvic-2",
        "number": 2,
        "x": 24,
        "y": 40,
        "forms": [
          "pelbisa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-14A7AC44085028CC16",
        "eu": "aldaka",
        "es": "cadera",
        "id": "pelvic-3",
        "number": 3,
        "x": 21,
        "y": 59,
        "forms": [
          "mokor",
          "mokorra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-2A52C3BDD812F0A5BD",
        "eu": "izterrezur",
        "es": "fémur",
        "id": "pelvic-4",
        "number": 4,
        "x": 16,
        "y": 85,
        "forms": [
          "izterrezurra",
          "femur",
          "femurra"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "upper",
    "eu": "Enborraren hezurrak",
    "es": "Huesos del tronco",
    "path": "servier/bones/web/bones-s05-id34818.webp",
    "width": 758,
    "height": 1159,
    "bytes": 209642,
    "sha256": "bb4c8f9573de291e09d6b6d868552f3b06c148ee64995fd82c13343213bd5b85",
    "points": [
      {
        "code": "OS-EMG26-AD5F5B6B0F9CB46C",
        "eu": "garezur",
        "es": "cráneo",
        "id": "upper-1",
        "number": 1,
        "x": 51,
        "y": 7,
        "forms": [
          "garezurra",
          "burezur",
          "burezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-04A4CCB41F1DFDA188",
        "eu": "lepauztai",
        "es": "clavícula",
        "id": "upper-2",
        "number": 2,
        "x": 37,
        "y": 29,
        "forms": [
          "lepauztaia",
          "klabikula"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-91AA5D6CE9B37E924F",
        "eu": "besahezur",
        "es": "húmero",
        "id": "upper-3",
        "number": 3,
        "x": 23,
        "y": 45,
        "forms": [
          "besahezurra",
          "humero",
          "humeroa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-4C043143F95A15516F",
        "eu": "saihets-hezur",
        "es": "costilla",
        "id": "upper-4",
        "number": 4,
        "x": 66,
        "y": 46,
        "forms": [
          "saihets-hezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-EE77E42B301B817D",
        "eu": "bizkarrezur",
        "es": "columna vertebral",
        "id": "upper-5",
        "number": 5,
        "x": 51,
        "y": 57,
        "forms": [
          "bizkarrezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-F9C332C556F47007",
        "eu": "pelbis",
        "es": "pelvis",
        "id": "upper-6",
        "number": 6,
        "x": 39,
        "y": 71,
        "forms": [
          "pelbisa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-D8FF9DD018E3727D",
        "eu": "esku",
        "es": "mano",
        "id": "upper-7",
        "number": 7,
        "x": 12,
        "y": 87,
        "forms": [
          "eskua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-FF91DA65E739647747",
        "eu": "esternoi",
        "es": "esternón",
        "id": "upper-8",
        "number": 8,
        "x": 51,
        "y": 38,
        "forms": [
          "esternoia",
          "bularrezur",
          "bularrezurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-5778CB12CD3943A5D2",
        "eu": "ukondo",
        "es": "codo",
        "id": "upper-9",
        "number": 9,
        "x": 80,
        "y": 61,
        "forms": [
          "ukondoa"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "forearm",
    "eu": "Besaurrea eta eskua",
    "es": "Antebrazo y mano",
    "path": "servier/bones/web/bones-s13-id43010.webp",
    "width": 423,
    "height": 1158,
    "bytes": 77142,
    "sha256": "bbbd17526773b25b5f7c91e67e1dab7c771b4e87445b18c75d220f28e6a7daa2",
    "points": [
      {
        "code": "OS-G14-91AA5D6CE9B37E924F",
        "eu": "besahezur",
        "es": "húmero",
        "id": "forearm-1",
        "number": 1,
        "x": 78,
        "y": 9,
        "forms": [
          "besahezurra",
          "humero",
          "humeroa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-5778CB12CD3943A5D2",
        "eu": "ukondo",
        "es": "codo",
        "id": "forearm-2",
        "number": 2,
        "x": 75,
        "y": 18,
        "forms": [
          "ukondoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-83968745854A55C5FF",
        "eu": "erradio",
        "es": "radio (hueso)",
        "id": "forearm-3",
        "number": 3,
        "x": 49,
        "y": 49,
        "forms": [
          "erradioa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-A02AF15CC4FC03B492",
        "eu": "kubitu",
        "es": "cúbito",
        "id": "forearm-4",
        "number": 4,
        "x": 68,
        "y": 45,
        "forms": [
          "kubitua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-HAR7-L025",
        "eu": "eskumutur",
        "es": "muñeca",
        "id": "forearm-5",
        "number": 5,
        "x": 46,
        "y": 67,
        "forms": [
          "eskumuturra",
          "eskutur",
          "eskuturra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-D8FF9DD018E3727D",
        "eu": "esku",
        "es": "mano",
        "id": "forearm-6",
        "number": 6,
        "x": 43,
        "y": 76,
        "forms": [
          "eskua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-CB97B762484EC24D04",
        "eu": "atzamar",
        "es": "dedo de la mano",
        "id": "forearm-7",
        "number": 7,
        "x": 48,
        "y": 93,
        "forms": [
          "atzamarra",
          "hatz",
          "hatza",
          "eri",
          "eria"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "kneeinside",
    "eu": "Belaunaren barrualdea",
    "es": "Interior de la rodilla",
    "path": "servier/bones/web/bones-s16-id46082.webp",
    "width": 542,
    "height": 1160,
    "bytes": 255714,
    "sha256": "e8621749d2c9542bd151e4729b59cfd42a5de9b0e9458a6544c06dd06a03ab19",
    "points": [
      {
        "code": "OS-G14-2A52C3BDD812F0A5BD",
        "eu": "izterrezur",
        "es": "fémur",
        "id": "kneeinside-1",
        "number": 1,
        "x": 54,
        "y": 19,
        "forms": [
          "izterrezurra",
          "femur",
          "femurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-MAN-F05-021-L003",
        "eu": "giltzadura-kartilago",
        "es": "cartílago articular",
        "id": "kneeinside-2",
        "number": 2,
        "x": 74,
        "y": 54,
        "forms": [
          "giltzadura-kartilagoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-1E34C70D7C5E03E96F",
        "eu": "berna-hezur",
        "es": "tibia",
        "id": "kneeinside-3",
        "number": 3,
        "x": 57,
        "y": 79,
        "forms": [
          "berna-hezurra",
          "tibia"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C085",
        "eu": "muskulu",
        "es": "músculo",
        "id": "kneeinside-4",
        "number": 4,
        "x": 25,
        "y": 82,
        "forms": [
          "muskulua",
          "gihar",
          "giharra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-S26C-0049",
        "eu": "lotailua",
        "es": "ligamento",
        "id": "kneeinside-5",
        "number": 5,
        "x": 54,
        "y": 51,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "elbow",
    "eu": "Ukondoaren ebakidura",
    "es": "Corte del codo",
    "path": "servier/bones/web/bones-s17-id47108.webp",
    "width": 712,
    "height": 1160,
    "bytes": 285936,
    "sha256": "b9d7e1815f8e4eccd0c1c3cad3f4a1c017b3ce23d87bcf4768f838865ca10b0d",
    "points": [
      {
        "code": "OS-G14-91AA5D6CE9B37E924F",
        "eu": "besahezur",
        "es": "húmero",
        "id": "elbow-1",
        "number": 1,
        "x": 58,
        "y": 28,
        "forms": [
          "besahezurra",
          "humero",
          "humeroa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-5778CB12CD3943A5D2",
        "eu": "ukondo",
        "es": "codo",
        "id": "elbow-2",
        "number": 2,
        "x": 56,
        "y": 59,
        "forms": [
          "ukondoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C085",
        "eu": "muskulu",
        "es": "músculo",
        "id": "elbow-3",
        "number": 3,
        "x": 13,
        "y": 31,
        "forms": [
          "muskulua",
          "gihar",
          "giharra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-A02AF15CC4FC03B492",
        "eu": "kubitu",
        "es": "cúbito",
        "id": "elbow-4",
        "number": 4,
        "x": 66,
        "y": 79,
        "forms": [
          "kubitua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-83968745854A55C5FF",
        "eu": "erradio",
        "es": "radio (hueso)",
        "id": "elbow-5",
        "number": 5,
        "x": 40,
        "y": 79,
        "forms": [
          "erradioa"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "front",
    "eu": "Gorputza aurretik",
    "es": "Cuerpo de frente",
    "path": "servier/muscles/web/muscles-s03-id6147.webp",
    "width": 473,
    "height": 1216,
    "bytes": 327782,
    "sha256": "95f691ee02e230374535837c27db9ce8554d99656167cb52f42b77fea2a400ee",
    "points": [
      {
        "code": "OS-EMG26-4D8DFC4E10E41FE1",
        "eu": "buru",
        "es": "cabeza",
        "id": "front-1",
        "number": 1,
        "x": 50,
        "y": 7,
        "forms": [
          "burua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-HAR7-L030",
        "eu": "sorbalda",
        "es": "hombro",
        "id": "front-2",
        "number": 2,
        "x": 24,
        "y": 22,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-74C2708293164F5C",
        "eu": "torax",
        "es": "tórax",
        "id": "front-3",
        "number": 3,
        "x": 55,
        "y": 27,
        "forms": [
          "toraxa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-0F549BB8396B7D9D",
        "eu": "beso",
        "es": "brazo",
        "id": "front-4",
        "number": 4,
        "x": 80,
        "y": 34,
        "forms": [
          "besoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-C8FD036C669451D116",
        "eu": "abdominal",
        "es": "músculo abdominal",
        "id": "front-5",
        "number": 5,
        "x": 34,
        "y": 40,
        "forms": [
          "abdominala"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-D8FF9DD018E3727D",
        "eu": "esku",
        "es": "mano",
        "id": "front-6",
        "number": 6,
        "x": 14,
        "y": 54,
        "forms": [
          "eskua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-EA3FC9DEF1C552EF",
        "eu": "belaun",
        "es": "rodilla",
        "id": "front-7",
        "number": 7,
        "x": 40,
        "y": 73,
        "forms": [
          "belauna"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-4F9A55AD1416AD2B",
        "eu": "oin",
        "es": "pie",
        "id": "front-8",
        "number": 8,
        "x": 59,
        "y": 97,
        "forms": [
          "oina"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "back",
    "eu": "Gorputza atzetik",
    "es": "Cuerpo de espaldas",
    "path": "servier/muscles/web/muscles-s03-id6148.webp",
    "width": 483,
    "height": 1216,
    "bytes": 289004,
    "sha256": "9f419d1b1be61072aca162ef23a69d78f41a8a7d237e4a33194727c512542d06",
    "points": [
      {
        "code": "OS-G14-E6668637E53E2C6D33",
        "eu": "idun",
        "es": "cuello",
        "id": "back-1",
        "number": 1,
        "x": 50,
        "y": 14,
        "forms": [
          "iduna"
        ],
        "alternatives": []
      },
      {
        "code": "OS-HAR7-L030",
        "eu": "sorbalda",
        "es": "hombro",
        "id": "back-2",
        "number": 2,
        "x": 25,
        "y": 23,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-G14-5778CB12CD3943A5D2",
        "eu": "ukondo",
        "es": "codo",
        "id": "back-3",
        "number": 3,
        "x": 20,
        "y": 39,
        "forms": [
          "ukondoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-453EDB15C6DE766920",
        "eu": "ipurmasailetako muskulu",
        "es": "músculo glúteo",
        "id": "back-4",
        "number": 4,
        "x": 62,
        "y": 55,
        "forms": [
          "ipurmasailetako muskulua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-05F372ED4C2E50B087",
        "eu": "zango",
        "es": "pierna",
        "id": "back-5",
        "number": 5,
        "x": 39,
        "y": 82,
        "forms": [
          "zangoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-66C578FAE54644ED",
        "eu": "orkatila",
        "es": "tobillo",
        "id": "back-6",
        "number": 6,
        "x": 59,
        "y": 93,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "nerves",
    "eu": "Nerbio-sistema",
    "es": "Sistema nervioso",
    "path": "servier/nervous-system/web/nervous-system-s29-id74754.webp",
    "width": 478,
    "height": 1216,
    "bytes": 128766,
    "sha256": "3e2d9ca2c91edbceb4f1700610cc6379cfd37b185e66f30c7e8a42c268214808",
    "points": [
      {
        "code": "OS-G14-F6991741FAAC654BC5",
        "eu": "burmuin",
        "es": "cerebro",
        "id": "nerves-1",
        "number": 1,
        "x": 54,
        "y": 5,
        "forms": [
          "burmuina",
          "garun",
          "garuna"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-B18F916E120CDD64",
        "eu": "nerbio",
        "es": "nervio",
        "id": "nerves-2",
        "number": 2,
        "x": 37,
        "y": 51,
        "forms": [
          "nerbioa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-D8FF9DD018E3727D",
        "eu": "esku",
        "es": "mano",
        "id": "nerves-3",
        "number": 3,
        "x": 14,
        "y": 55,
        "forms": [
          "eskua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-4F9A55AD1416AD2B",
        "eu": "oin",
        "es": "pie",
        "id": "nerves-4",
        "number": 4,
        "x": 60,
        "y": 96,
        "forms": [
          "oina"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "profile",
    "eu": "Sudurra eta ahoa",
    "es": "Nariz y boca",
    "path": "servier/digestive-system/web/digestive-system-s06-id2.webp",
    "width": 1032,
    "height": 1211,
    "bytes": 105004,
    "sha256": "a05206079ff4b18ac1e106f5001a62752794e205cacc1cccd336270f40be4b47",
    "points": [
      {
        "code": "OS-EMG26-88B5F62F5708B6BB",
        "eu": "sudur",
        "es": "nariz",
        "id": "profile-1",
        "number": 1,
        "x": 8,
        "y": 61,
        "forms": [
          "sudurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-32224D3D9F57001882",
        "eu": "ahosabai",
        "es": "paladar",
        "id": "profile-2",
        "number": 2,
        "x": 27,
        "y": 67,
        "forms": [
          "ahosabaia"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-FE96A6AE91AED511E5",
        "eu": "mingain",
        "es": "lengua",
        "id": "profile-3",
        "number": 3,
        "x": 32,
        "y": 79,
        "forms": [
          "mingaina"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-633A99E4F4B8C201",
        "eu": "hortz",
        "es": "diente",
        "id": "profile-4",
        "number": 4,
        "x": 11,
        "y": 75,
        "forms": [
          "hortza"
        ],
        "alternatives": []
      }
    ]
  },
  {
    "id": "airway",
    "eu": "Arnasbideak",
    "es": "Vías respiratorias",
    "path": "servier/respiratory-system/web/respiratory-system-s03-id4.webp",
    "width": 897,
    "height": 1141,
    "bytes": 140726,
    "sha256": "38f670c7ea08ebc5ade4c3db282acfdff3cd5cdccf87d716186acedb9075e125",
    "points": [
      {
        "code": "OS-EMG26-88B5F62F5708B6BB",
        "eu": "sudur",
        "es": "nariz",
        "id": "airway-1",
        "number": 1,
        "x": 30,
        "y": 19,
        "forms": [
          "sudurra"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-5311C68B67687D28",
        "eu": "aho",
        "es": "boca",
        "id": "airway-2",
        "number": 2,
        "x": 36,
        "y": 25,
        "forms": [
          "ahoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-AUTO3K-3A957D9E0918368A",
        "eu": "trakea",
        "es": "tráquea",
        "id": "airway-3",
        "number": 3,
        "x": 50,
        "y": 47,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-C180",
        "eu": "bronkio",
        "es": "bronquio",
        "id": "airway-4",
        "number": 4,
        "x": 55,
        "y": 62,
        "forms": [
          "bronkioa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-C080",
        "eu": "birika",
        "es": "pulmón",
        "id": "airway-5",
        "number": 5,
        "x": 66,
        "y": 72,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "renal",
    "eu": "Giltzurrunak eta maskuria",
    "es": "Riñones y vejiga",
    "path": "servier/urinary-system/web/urinary-system-s03-id30722.webp",
    "width": 722,
    "height": 1216,
    "bytes": 141738,
    "sha256": "51a9768336b52dd33f4ba042b38a34de7a07d1e029420adb04e9ca0bf8ab8e22",
    "points": [
      {
        "code": "OS-C086",
        "eu": "giltzurrun",
        "es": "riñón",
        "id": "renal-1",
        "number": 1,
        "x": 16,
        "y": 15,
        "forms": [
          "giltzurruna"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-B5C13A390169CAF9",
        "eu": "maskuri",
        "es": "vejiga",
        "id": "renal-2",
        "number": 2,
        "x": 50,
        "y": 79,
        "forms": [
          "maskuria",
          "puxika"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-2F877DACA1793826",
        "eu": "uretra",
        "es": "uretra",
        "id": "renal-3",
        "number": 3,
        "x": 50,
        "y": 94,
        "forms": [],
        "alternatives": []
      }
    ]
  },
  {
    "id": "gut",
    "eu": "Digestio-aparatuaren ikuspegi orokorra",
    "es": "Vista general del aparato digestivo",
    "path": "servier/digestive-system/web/digestive-system-s03-id12295.webp",
    "width": 340,
    "height": 1216,
    "bytes": 168060,
    "sha256": "67234b07d73b4dfc99e6037fe357ff52f622ff02fdd5a833d51b81c793937d86",
    "points": [
      {
        "code": "OS-EMG26-5311C68B67687D28",
        "eu": "aho",
        "es": "boca",
        "id": "gut-1",
        "number": 1,
        "x": 31,
        "y": 21,
        "forms": [
          "ahoa"
        ],
        "alternatives": []
      },
      {
        "code": "OS-G14-50074BA5C1A2488287",
        "eu": "esofago",
        "es": "esófago",
        "id": "gut-2",
        "number": 2,
        "x": 55,
        "y": 35,
        "forms": [
          "esofagoa",
          "hestegorri",
          "hestegorria"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-199913A955B2EC3F",
        "eu": "gibel",
        "es": "hígado",
        "id": "gut-3",
        "number": 3,
        "x": 22,
        "y": 52,
        "forms": [
          "gibela"
        ],
        "alternatives": []
      },
      {
        "code": "OS-S26G-0062",
        "eu": "urdaila",
        "es": "estómago",
        "id": "gut-4",
        "number": 4,
        "x": 67,
        "y": 63,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-S26G-0064",
        "eu": "heste lodia",
        "es": "intestino grueso",
        "id": "gut-5",
        "number": 5,
        "x": 16,
        "y": 76,
        "forms": [],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-87D2781A86E0D88B",
        "eu": "behazun-xixku",
        "es": "vesícula biliar",
        "id": "gut-6",
        "number": 6,
        "x": 25,
        "y": 57,
        "forms": [
          "behazun-xixkua"
        ],
        "alternatives": []
      },
      {
        "code": "OS-EMG26-89EE7D909025A797",
        "eu": "ondeste",
        "es": "recto",
        "id": "gut-7",
        "number": 7,
        "x": 54,
        "y": 95,
        "forms": [
          "ondestea"
        ],
        "alternatives": []
      }
    ]
  }
];
