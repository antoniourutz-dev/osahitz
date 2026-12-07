// Generated from IRUDITEGIA-003 editorial selection; explicit limited pilot.
// Source images: Health Icons, CC0-1.0, pinned upstream df98bb14d121d5584aa8ea325785fe5fd3f213d9.
// Source labels are the published Oposik snapshot; alternate answers are scoped to their entry codes.
export type VisualGroup = 'anatomy' | 'equipment' | 'care' | 'people' | 'pediatrics';
export interface VisualRecord {
  id: string; group: VisualGroup; code: string; eu: string; es: string; src: string; sha: string; sourceTitle: string;
  answers: string[]; alternatives: {code: string; answers: string[]}[];
}
export const VISUAL_PILOT: readonly VisualRecord[] = [
  {
    "id": "healthicons:body/arm",
    "group": "anatomy",
    "code": "OS-EMG26-0F549BB8396B7D9D",
    "eu": "beso",
    "es": "brazo",
    "src": "/iruditegia/healthicons/outline/body/arm.svg",
    "sha": "0ee7d4df775b1dc51aa66c9777896c7239af9f01",
    "sourceTitle": "Arm",
    "answers": [
      "besoa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/blood-drop",
    "group": "anatomy",
    "code": "OS-EMG26-CA76798543AC9395",
    "eu": "odol-tanta",
    "es": "gota de sangre",
    "src": "/iruditegia/healthicons/outline/body/blood-drop.svg",
    "sha": "4a73335c3cac06f4dece158db2beb209c9e8dfea",
    "sourceTitle": "Blood Drop",
    "answers": [],
    "alternatives": []
  },
  {
    "id": "healthicons:body/bone",
    "group": "anatomy",
    "code": "OS-C083",
    "eu": "hezur",
    "es": "hueso",
    "src": "/iruditegia/healthicons/outline/body/bone.svg",
    "sha": "a98d07eaa9752783b18f008861578366cc6ed59e",
    "sourceTitle": "Bone",
    "answers": [
      "hezurra"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/ear",
    "group": "anatomy",
    "code": "OS-EMG26-2BDA01CA7A6CE60B",
    "eu": "belarri",
    "es": "oreja",
    "src": "/iruditegia/healthicons/outline/body/ear.svg",
    "sha": "a4db6430abd4ef5b3e7f5d929bed2cddde95c82b",
    "sourceTitle": "Ear",
    "answers": [
      "belarria"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/eye",
    "group": "anatomy",
    "code": "OS-EMG26-8D2BA4F781FB65BA",
    "eu": "begi",
    "es": "ojo",
    "src": "/iruditegia/healthicons/outline/body/eye.svg",
    "sha": "d6702a9342568123e959bcf9384e7d10dbc67112",
    "sourceTitle": "Eye",
    "answers": [
      "begia"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/foot",
    "group": "anatomy",
    "code": "OS-EMG26-4F9A55AD1416AD2B",
    "eu": "oin",
    "es": "pie",
    "src": "/iruditegia/healthicons/outline/body/foot.svg",
    "sha": "174516df126a43b2ed2763551dbfc2015dc969c3",
    "sourceTitle": "Foot",
    "answers": [
      "oina"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/head",
    "group": "anatomy",
    "code": "OS-EMG26-4D8DFC4E10E41FE1",
    "eu": "buru",
    "es": "cabeza",
    "src": "/iruditegia/healthicons/outline/body/head.svg",
    "sha": "1d42b159c7e3dbdaf178a30fbc70ac5bd165020b",
    "sourceTitle": "Head",
    "answers": [
      "burua"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/heart-organ",
    "group": "anatomy",
    "code": "OS-C079",
    "eu": "bihotz",
    "es": "corazón",
    "src": "/iruditegia/healthicons/outline/body/heart-organ.svg",
    "sha": "af739bb04be02c57a4267e8d6c2f30edd471ac3d",
    "sourceTitle": "Heart",
    "answers": [
      "bihotza"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/intestine",
    "group": "anatomy",
    "code": "OS-EMG26-E7EEE6E6C705147F",
    "eu": "heste",
    "es": "intestino",
    "src": "/iruditegia/healthicons/outline/body/intestine.svg",
    "sha": "42aa7d8ce04c8bf9fd6d98d170b3e6911b685411",
    "sourceTitle": "Intestine",
    "answers": [
      "hestea"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/joints",
    "group": "anatomy",
    "code": "OS-C084",
    "eu": "giltzadura",
    "es": "articulación",
    "src": "/iruditegia/healthicons/outline/body/joints.svg",
    "sha": "4c97035b5a137850e6a08b227d95816444c6e35b",
    "sourceTitle": "Joints",
    "answers": [
      "giltzadurak"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/kidneys",
    "group": "anatomy",
    "code": "OS-C086",
    "eu": "giltzurrun",
    "es": "riñón",
    "src": "/iruditegia/healthicons/outline/body/kidneys.svg",
    "sha": "a6e6d84f3679f9748d51bc4d9aad8ac2516c7ead",
    "sourceTitle": "Kidneys",
    "answers": [
      "giltzurruna",
      "giltzurrunak"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/leg",
    "group": "anatomy",
    "code": "OS-G14-05F372ED4C2E50B087",
    "eu": "zango",
    "es": "pierna",
    "src": "/iruditegia/healthicons/outline/body/leg.svg",
    "sha": "292a14c15873945e02b5a304c3ff711f5d8b3ede",
    "sourceTitle": "Leg",
    "answers": [
      "zangoa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/liver",
    "group": "anatomy",
    "code": "OS-EMG26-199913A955B2EC3F",
    "eu": "gibel",
    "es": "hígado",
    "src": "/iruditegia/healthicons/outline/body/liver.svg",
    "sha": "cf7f55103603362bc618df6623f51f53c3fcd29c",
    "sourceTitle": "Liver",
    "answers": [
      "gibela"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/lungs",
    "group": "anatomy",
    "code": "OS-C080",
    "eu": "birika",
    "es": "pulmón",
    "src": "/iruditegia/healthicons/outline/body/lungs.svg",
    "sha": "6651458a3e13fd0a2873886f399347133b028aeb",
    "sourceTitle": "Lungs",
    "answers": [
      "birikak"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/mouth",
    "group": "anatomy",
    "code": "OS-EMG26-5311C68B67687D28",
    "eu": "aho",
    "es": "boca",
    "src": "/iruditegia/healthicons/outline/body/mouth.svg",
    "sha": "c9a777febd1d0b95a965ee4693622d0d569da989",
    "sourceTitle": "Mouth",
    "answers": [
      "ahoa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/nose",
    "group": "anatomy",
    "code": "OS-EMG26-88B5F62F5708B6BB",
    "eu": "sudur",
    "es": "nariz",
    "src": "/iruditegia/healthicons/outline/body/nose.svg",
    "sha": "580043d7f28a99c4dbfb7bf065d433378dd603f9",
    "sourceTitle": "Nose",
    "answers": [
      "sudurra"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/spine",
    "group": "anatomy",
    "code": "OS-EMG26-EE77E42B301B817D",
    "eu": "bizkarrezur",
    "es": "columna vertebral",
    "src": "/iruditegia/healthicons/outline/body/spine.svg",
    "sha": "54fd78dec4c7c7c1c6829ec680fda0a34d05c8a0",
    "sourceTitle": "Spine",
    "answers": [
      "bizkarrezurra"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/tooth",
    "group": "anatomy",
    "code": "OS-EMG26-633A99E4F4B8C201",
    "eu": "hortz",
    "es": "diente",
    "src": "/iruditegia/healthicons/outline/body/tooth.svg",
    "sha": "010f6e90f6f75c7be1d73e701fc94dd3440edc95",
    "sourceTitle": "Tooth",
    "answers": [
      "hortza"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/stomach",
    "group": "anatomy",
    "code": "OS-S26G-0062",
    "eu": "urdaila",
    "es": "estómago",
    "src": "/iruditegia/healthicons/outline/body/stomach.svg",
    "sha": "afc3d07508872e0cfa2a83415ec3ab4ac7978006",
    "sourceTitle": "Stomach",
    "answers": [
      "urdail"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/pancreas",
    "group": "anatomy",
    "code": "OS-C134",
    "eu": "pankrea",
    "es": "páncreas",
    "src": "/iruditegia/healthicons/outline/body/pancreas.svg",
    "sha": "31b5c2027e17a4e260ba041219475f5f189a4f71",
    "sourceTitle": "Pancreas",
    "answers": [],
    "alternatives": [
      {
        "code": "OS-G14-4015E9CE43EDFB0668",
        "answers": [
          "are",
          "area"
        ]
      }
    ]
  },
  {
    "id": "healthicons:body/bladder",
    "group": "anatomy",
    "code": "OS-EMG26-B5C13A390169CAF9",
    "eu": "maskuri",
    "es": "vejiga",
    "src": "/iruditegia/healthicons/outline/body/bladder.svg",
    "sha": "93bff160d8894793c261517df2bcc7e878f3cdc7",
    "sourceTitle": "Bladder",
    "answers": [
      "maskuria"
    ],
    "alternatives": [
      {
        "code": "OS-G14-3E760BCB88A2B65594",
        "answers": [
          "puxika"
        ]
      }
    ]
  },
  {
    "id": "healthicons:body/fingernail",
    "group": "anatomy",
    "code": "OS-G14-31F49E1120E5F23058",
    "eu": "azazkal",
    "es": "uña",
    "src": "/iruditegia/healthicons/outline/body/fingernail.svg",
    "sha": "7bf67d843eff69905f6434cea39023b4641a016c",
    "sourceTitle": "Fingernail",
    "answers": [
      "azazkala"
    ],
    "alternatives": [
      {
        "code": "OS-G14-5599918D7A5C1636B9",
        "answers": [
          "atzazal",
          "atzazala"
        ]
      },
      {
        "code": "OS-G14-CD12F846F69BCDB4ED",
        "answers": [
          "azkazal",
          "azkazala"
        ]
      }
    ]
  },
  {
    "id": "healthicons:body/hair",
    "group": "anatomy",
    "code": "OS-EMG26-BC68B052A814E099",
    "eu": "ile",
    "es": "cabello",
    "src": "/iruditegia/healthicons/outline/body/hair.svg",
    "sha": "1925c90ec70402da4100e3d6e0d95a003f54df6d",
    "sourceTitle": "Hair",
    "answers": [
      "ilea"
    ],
    "alternatives": [
      {
        "code": "OS-G14-1EF7388A392C22620B",
        "answers": [
          "bilo",
          "biloa"
        ]
      }
    ]
  },
  {
    "id": "healthicons:body/skull",
    "group": "anatomy",
    "code": "OS-EMG26-AD5F5B6B0F9CB46C",
    "eu": "garezur",
    "es": "cráneo",
    "src": "/iruditegia/healthicons/outline/body/skull.svg",
    "sha": "1ea402476f2c9dabe073d86e9d86199d5d7c8ab7",
    "sourceTitle": "Skull",
    "answers": [
      "garezurra"
    ],
    "alternatives": [
      {
        "code": "OS-G14-69A606BD0C23A8E918",
        "answers": [
          "burezur",
          "burezurra"
        ]
      },
      {
        "code": "OS-G14-8A5EEFA75B89CC3922",
        "answers": [
          "kaskezur",
          "kaskezurra"
        ]
      }
    ]
  },
  {
    "id": "healthicons:body/thyroid",
    "group": "anatomy",
    "code": "OS-S26B-0064",
    "eu": "tiroide-guruina",
    "es": "glándula tiroides",
    "src": "/iruditegia/healthicons/outline/body/thyroid.svg",
    "sha": "477cd5cba24e6c65c05038e9d8ad0bed5d9bf7c5",
    "sourceTitle": "Thyroid",
    "answers": [
      "tiroide-guruin"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/spleen",
    "group": "anatomy",
    "code": "OS-G14-8604AECAE9EE64A74C",
    "eu": "bare",
    "es": "bazo",
    "src": "/iruditegia/healthicons/outline/body/spleen.svg",
    "sha": "208520a96065a19e5184ebeba218bee9e28ef4e9",
    "sourceTitle": "Spleen",
    "answers": [
      "barea"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:body/gallbladder",
    "group": "anatomy",
    "code": "OS-EMG26-87D2781A86E0D88B",
    "eu": "behazun-xixku",
    "es": "vesícula biliar",
    "src": "/iruditegia/healthicons/outline/body/gallbladder.svg",
    "sha": "45e08e2053183a8aa9ad7b50f77b9433d985fdd1",
    "sourceTitle": "Gallbladder",
    "answers": [
      "behazun-xixkua"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/asthma-inhaler",
    "group": "equipment",
    "code": "OS-C181",
    "eu": "inhalagailu",
    "es": "inhalador; dispositivo de inhalación",
    "src": "/iruditegia/healthicons/outline/devices/asthma-inhaler.svg",
    "sha": "6af5314b00c0a81a200339c1c45d481deaa50eab",
    "sourceTitle": "Inhaler",
    "answers": [
      "inhalagailua"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/blood-pressure_monitor",
    "group": "equipment",
    "code": "OS-S26G-0027",
    "eu": "tentsiometroa",
    "es": "tensiómetro",
    "src": "/iruditegia/healthicons/outline/devices/blood-pressure_monitor.svg",
    "sha": "b3f9b4eed23528852e3d588f173e9189742e38d1",
    "sourceTitle": "Blood Pressure Monitor",
    "answers": [
      "tentsiometro"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/cane",
    "group": "equipment",
    "code": "OS-S26DEC04-0050",
    "eu": "bastoi",
    "es": "bastón",
    "src": "/iruditegia/healthicons/outline/devices/cane.svg",
    "sha": "2239f588f7e34d805680cc32f180e7aa6c32dd33",
    "sourceTitle": "Cane",
    "answers": [
      "bastoia"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/crutches",
    "group": "equipment",
    "code": "OS-AUTO3K-4B0B93F32191974B",
    "eu": "makulu",
    "es": "muleta",
    "src": "/iruditegia/healthicons/outline/devices/crutches.svg",
    "sha": "95d9267aa889dd9ac2409bff82c0b175e5de9bca",
    "sourceTitle": "Crutch",
    "answers": [
      "makulua",
      "makuluak"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/defibrillator",
    "group": "equipment",
    "code": "OS-C163",
    "eu": "desfibrilagailu",
    "es": "desfibrilador",
    "src": "/iruditegia/healthicons/outline/devices/defibrillator.svg",
    "sha": "096153339c476e6c60a7a221062fca90877fd9f0",
    "sourceTitle": "Defibrillator",
    "answers": [
      "desfibrilagailua"
    ],
    "alternatives": [
      {
        "code": "OS-G14-8566A0F8767E64F8CA",
        "answers": [
          "desfibriladore",
          "desfibriladorea"
        ]
      }
    ]
  },
  {
    "id": "healthicons:devices/diabetes-measure",
    "group": "equipment",
    "code": "OS-S26E-0062",
    "eu": "glukometroa",
    "es": "glucómetro",
    "src": "/iruditegia/healthicons/outline/devices/diabetes-measure.svg",
    "sha": "16b053754ac6c2fd87cf2bdbf1f222f962e38b51",
    "sourceTitle": "Glucometer",
    "answers": [
      "glukometro"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/infusion-pump",
    "group": "equipment",
    "code": "OS-G14-4C761775D1E99D262C",
    "eu": "infusio-ponpa",
    "es": "bomba de infusión",
    "src": "/iruditegia/healthicons/outline/devices/infusion-pump.svg",
    "sha": "0e31aa9623913722c3e1a62c815b55970c5ad52b",
    "sourceTitle": "Infusion pump",
    "answers": [],
    "alternatives": [
      {
        "code": "OS-S26D-0043",
        "answers": [
          "perfusio-ponpa"
        ]
      }
    ]
  },
  {
    "id": "healthicons:devices/microscope",
    "group": "equipment",
    "code": "OS-G14-1287798A983315CA1E",
    "eu": "mikroskopio",
    "es": "microscopio",
    "src": "/iruditegia/healthicons/outline/devices/microscope.svg",
    "sha": "b11cc230bfc73b84d13c0b53854656e5c22fb5a6",
    "sourceTitle": "Microscope",
    "answers": [
      "mikroskopioa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/patient-band",
    "group": "equipment",
    "code": "OS-S26DEC01-0044",
    "eu": "identifikazio-eskumuturreko",
    "es": "pulsera de identificación",
    "src": "/iruditegia/healthicons/outline/devices/patient-band.svg",
    "sha": "4d4db24cd7014d8a8079512df60ce68e0729a706",
    "sourceTitle": "Patient Band",
    "answers": [
      "identifikazio-eskumuturrekoa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/pulse-oximeter",
    "group": "equipment",
    "code": "OS-S26G-0025",
    "eu": "pultsioximetroa",
    "es": "pulsioxímetro",
    "src": "/iruditegia/healthicons/outline/devices/pulse-oximeter.svg",
    "sha": "3be1f65b51b55167d5120a8441b25a5b812c7690",
    "sourceTitle": "Pulse Oximeter",
    "answers": [
      "pultsioximetro"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/syringe",
    "group": "equipment",
    "code": "OS-C250",
    "eu": "xiringa",
    "es": "jeringa",
    "src": "/iruditegia/healthicons/outline/devices/syringe.svg",
    "sha": "b916455d4f3ad6d722065c7336eb83ea697d98ac",
    "sourceTitle": "Syringe",
    "answers": [],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/thermometer-digital",
    "group": "equipment",
    "code": "OS-S26G-0026",
    "eu": "termometro digitala",
    "es": "termómetro digital",
    "src": "/iruditegia/healthicons/outline/devices/thermometer-digital.svg",
    "sha": "a1d66c495ea8a279f076560237270f72fc245fbb",
    "sourceTitle": "Thermometer Digital",
    "answers": [
      "termometro digital"
    ],
    "alternatives": [
      {
        "code": "OS-G14-CB35BC0301DCBD83AB",
        "answers": [
          "termometro",
          "termometroa"
        ]
      }
    ]
  },
  {
    "id": "healthicons:devices/ultrasound-scanner",
    "group": "equipment",
    "code": "OS-G14-4BF87C11042D922105",
    "eu": "ekografo",
    "es": "ecógrafo",
    "src": "/iruditegia/healthicons/outline/devices/ultrasound-scanner.svg",
    "sha": "91c1c3dedcee3ea41d651e2f4bf2613d97f566f8",
    "sourceTitle": "Ultrasound Device",
    "answers": [
      "ekografoa"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/urine-sample",
    "group": "equipment",
    "code": "OS-S26D-0075",
    "eu": "gernu-lagina",
    "es": "muestra de orina",
    "src": "/iruditegia/healthicons/outline/devices/urine-sample.svg",
    "sha": "1a1035d16dbe44d8a40df5519333021340862659",
    "sourceTitle": "Urine Sample",
    "answers": [
      "gernu-lagin"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/ventilator",
    "group": "equipment",
    "code": "OS-S26G-0002",
    "eu": "arnasgailu mekanikoa",
    "es": "ventilador mecánico",
    "src": "/iruditegia/healthicons/outline/devices/ventilator.svg",
    "sha": "5e1be01d789fac834973c7d747cfab3e78e267af",
    "sourceTitle": "Ventilator",
    "answers": [
      "arnasgailu mekaniko"
    ],
    "alternatives": [
      {
        "code": "OS-G14-829A265A077AF0E530",
        "answers": [
          "arnasgailu",
          "arnasgailua"
        ]
      }
    ]
  },
  {
    "id": "healthicons:devices/wheelchair",
    "group": "equipment",
    "code": "OS-S26DEC01-0027",
    "eu": "gurpil-aulki",
    "es": "silla de ruedas",
    "src": "/iruditegia/healthicons/outline/devices/wheelchair.svg",
    "sha": "542967eefde91f0b95e97e3ea417a043b421a881",
    "sourceTitle": "Wheelchair",
    "answers": [
      "gurpil-aulkia"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:ppe/ppe-mask",
    "group": "care",
    "code": "OS-C332",
    "eu": "maskara kirurgikoa",
    "es": "mascarilla quirúrgica",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-mask.svg",
    "sha": "e8b51a1bb59f58c6d73b6e6a8563c09e9f5cf9f9",
    "sourceTitle": "PPE Surgical Mask",
    "answers": [
      "maskara kirurgiko"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:ppe/ppe-goggles",
    "group": "care",
    "code": "OS-S26G-0013",
    "eu": "babes-betaurrekoak",
    "es": "gafas de protección",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-goggles.svg",
    "sha": "add01b3a8381c401892bb55eeef5f64fdb4f0b3e",
    "sourceTitle": "PPE Goggles",
    "answers": [
      "babes-betaurreko"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:ppe/ppe-face_shield",
    "group": "care",
    "code": "OS-S26G-0014",
    "eu": "aurpegi-babesa",
    "es": "pantalla de protección facial",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-face_shield.svg",
    "sha": "a1b811de16a44d006f003e77be3696cf4e747fe8",
    "sourceTitle": "PPE Face Shield",
    "answers": [
      "aurpegi-babes"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:people/wash-hands",
    "group": "care",
    "code": "OS-G14-F001B1B7AA8421860E",
    "eu": "eskuak garbitu",
    "es": "lavarse las manos",
    "src": "/iruditegia/healthicons/outline/people/wash-hands.svg",
    "sha": "62b51fe3168611910f14a3948ba8e523a248d10f",
    "sourceTitle": "Wash Hands",
    "answers": [],
    "alternatives": [
      {
        "code": "OS-C326",
        "answers": [
          "eskuak garbitzea"
        ]
      }
    ]
  },
  {
    "id": "healthicons:objects/cleaning",
    "group": "care",
    "code": "OS-C350",
    "eu": "garbiketa",
    "es": "limpieza",
    "src": "/iruditegia/healthicons/outline/objects/cleaning.svg",
    "sha": "e22110008ba531c3990f6d4070d10f33c4672622",
    "sourceTitle": "Cleaning",
    "answers": [],
    "alternatives": []
  },
  {
    "id": "healthicons:people/nurse",
    "group": "people",
    "code": "OS-G14-981D078F2F998E7FD9",
    "eu": "erizain",
    "es": "enfermero",
    "src": "/iruditegia/healthicons/outline/people/nurse.svg",
    "sha": "137ff62532bc9a1ef2211507fa874d62a700a11b",
    "sourceTitle": "Person Nurse",
    "answers": [
      "erizaina"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:people/doctor",
    "group": "people",
    "code": "OS-G14-50100C3917ECA6BFEB",
    "eu": "sendagile",
    "es": "médico",
    "src": "/iruditegia/healthicons/outline/people/doctor.svg",
    "sha": "8ad2fdd0b8945dea505434efe6a961515971b66d",
    "sourceTitle": "Doctor",
    "answers": [
      "sendagilea"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:people/elderly",
    "group": "people",
    "code": "OS-G14-1C3CF1510BA437E111",
    "eu": "adindu",
    "es": "persona mayor",
    "src": "/iruditegia/healthicons/outline/people/elderly.svg",
    "sha": "6b7330a55de61d782c4a1ea4969545b8491fd2cb",
    "sourceTitle": "Elderly People",
    "answers": [
      "adindua",
      "adinduak"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:places/hospital",
    "group": "people",
    "code": "OS-G14-80E7D5326A2D717E27",
    "eu": "erietxe",
    "es": "hospital",
    "src": "/iruditegia/healthicons/outline/places/hospital.svg",
    "sha": "e64175f4b376946a18ecb87409bd3d7f9a867e9d",
    "sourceTitle": "Hospital",
    "answers": [
      "erietxea"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:devices/breast-pump",
    "group": "pediatrics",
    "code": "OS-EMG26-23D93D9BA028B40B",
    "eu": "esnea ateratzeko tresna",
    "es": "extractor de leche",
    "src": "/iruditegia/healthicons/outline/devices/breast-pump.svg",
    "sha": "c42aa2e502f6a348b1fab2a5b0fa14f9e81d8844",
    "sourceTitle": "Breast Pump",
    "answers": [],
    "alternatives": []
  },
  {
    "id": "healthicons:people/fetus",
    "group": "pediatrics",
    "code": "OS-G14-932791C595BCEF3608",
    "eu": "umeki",
    "es": "feto",
    "src": "/iruditegia/healthicons/outline/people/fetus.svg",
    "sha": "7581a60a740d3f8ebd844b10cc126dfedc15c20b",
    "sourceTitle": "Fetus",
    "answers": [
      "umekia"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:people/baby-0203m",
    "group": "pediatrics",
    "code": "OS-S26E-0024",
    "eu": "bularreko haurra",
    "es": "lactante",
    "src": "/iruditegia/healthicons/outline/people/baby-0203m.svg",
    "sha": "e346a35315faa974229da606cfbdee07aa0187bb",
    "sourceTitle": "Baby 2-3 Months",
    "answers": [
      "bularreko haur"
    ],
    "alternatives": []
  },
  {
    "id": "healthicons:people/pregnant",
    "group": "pediatrics",
    "code": "OS-EMG26-A11F86282F2EAC00",
    "eu": "haurdun",
    "es": "embarazada",
    "src": "/iruditegia/healthicons/outline/people/pregnant.svg",
    "sha": "21e589976686adcb75f6dfac0e6e6b70d0ee7779",
    "sourceTitle": "Pregnant",
    "answers": [],
    "alternatives": []
  },
  {
    "id": "healthicons:symbols/nappy-diaper",
    "group": "pediatrics",
    "code": "OS-S26DEC01-0018",
    "eu": "pixoihal",
    "es": "pañal",
    "src": "/iruditegia/healthicons/outline/symbols/nappy-diaper.svg",
    "sha": "b5158a9f2f152adf2508ae6784e7a76388fd5e75",
    "sourceTitle": "Diaper",
    "answers": [
      "pixoihala"
    ],
    "alternatives": [
      {
        "code": "OS-G14-1D23A4F0599E518883",
        "answers": [
          "pardel",
          "pardela"
        ]
      }
    ]
  },
  {
    "id": "healthicons:nutrition/baby-formula",
    "group": "pediatrics",
    "code": "OS-S26DEC02-0022",
    "eu": "formula-esne",
    "es": "leche de fórmula",
    "src": "/iruditegia/healthicons/outline/nutrition/baby-formula.svg",
    "sha": "decc01e4c2ecedbb55df47a7e519b5648f2f30b3",
    "sourceTitle": "Baby Formula",
    "answers": [
      "formula-esnea"
    ],
    "alternatives": []
  }
];
