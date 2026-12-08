// IRUDITEGIA-005: 165 distinct concepts from the editorial selection.
// Source: Health Icons CC0-1.0, pinned df98bb14d121d5584aa8ea325785fe5fd3f213d9.
// practice=false: contextual association, not a stand-alone question.
export type VisualGroup = 'anatomy' | 'equipment' | 'care' | 'people' | 'pediatrics' | 'symptoms' | 'services' | 'medication' | 'diagnosis';
export interface VisualRecord {
  id:string; group:VisualGroup; code:string; eu:string; es:string; src:string; sha:string; sourceTitle:string;
  answers:string[]; alternatives:{code:string;answers:string[]}[]; practice:boolean; family?:string;
}
export const VISUAL_PILOT: readonly VisualRecord[] = [
  {
    "id": "healthicons:body/antibody",
    "group": "anatomy",
    "code": "OS-C315",
    "eu": "antigorputz",
    "es": "anticuerpo",
    "src": "/iruditegia/healthicons/outline/body/antibody.svg",
    "sha": "f201bea2758343d381d7cd7a8be20e44cdb5db42",
    "sourceTitle": "Antibody",
    "answers": [
      "antigorputza"
    ],
    "alternatives": [],
    "practice": true,
    "family": "microbe"
  },
  {
    "id": "healthicons:body/anus",
    "group": "anatomy",
    "code": "OS-EMG26-81AB4B2800EC1ADA",
    "eu": "uzki",
    "es": "ano",
    "src": "/iruditegia/healthicons/outline/body/anus.svg",
    "sha": "1141b3405aa4a52b695a3b391a4d3a371bcb0ecb",
    "sourceTitle": "Anus",
    "answers": [
      "uzkia"
    ],
    "alternatives": [
      {
        "code": "OS-G14-EDD8E9B516C0C7A93C",
        "answers": [
          "ipurtzulo",
          "ipurtzuloa"
        ]
      }
    ],
    "practice": true
  },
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:body/bacteria",
    "group": "anatomy",
    "code": "OS-C301",
    "eu": "bakterio",
    "es": "bacteria",
    "src": "/iruditegia/healthicons/outline/body/bacteria.svg",
    "sha": "4ec6be48be91faf95346bb1d3bb6efdaa269338d",
    "sourceTitle": "Bacteria",
    "answers": [
      "bakterioa",
      "bakterioak"
    ],
    "alternatives": [],
    "practice": true,
    "family": "microbe"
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true,
    "family": "heart"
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:body/nerve",
    "group": "anatomy",
    "code": "OS-EMG26-B18F916E120CDD64",
    "eu": "nerbio",
    "es": "nervio",
    "src": "/iruditegia/healthicons/outline/body/nerve.svg",
    "sha": "a377dcb8852440f176cec79ab3802fa0a1ac0ca6",
    "sourceTitle": "Nerve",
    "answers": [
      "nerbioa"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
  },
  {
    "id": "healthicons:body/penis",
    "group": "anatomy",
    "code": "OS-EMG26-B1E0B2DD07FFDCE6",
    "eu": "zakil",
    "es": "pene",
    "src": "/iruditegia/healthicons/outline/body/penis.svg",
    "sha": "47597bcaa43dddbd46e7bc992d1d7589b071d1f5",
    "sourceTitle": "Penis",
    "answers": [
      "zakila"
    ],
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:body/testicles",
    "group": "anatomy",
    "code": "OS-EMG26-443BC62B226C93DA",
    "eu": "barrabil",
    "es": "testículo",
    "src": "/iruditegia/healthicons/outline/body/testicles.svg",
    "sha": "6af2e8047823d9517b73a68756eb6475245f0f83",
    "sourceTitle": "Testicles",
    "answers": [
      "barrabila",
      "barrabilak"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:body/tissue",
    "group": "anatomy",
    "code": "OS-G14-021623727E04271A77",
    "eu": "ehun",
    "es": "tejido",
    "src": "/iruditegia/healthicons/outline/body/tissue.svg",
    "sha": "1e1332f6272b06fb5b1530c119c2f63c60fa3350",
    "sourceTitle": "Tissue",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:body/tumour",
    "group": "anatomy",
    "code": "OS-S26B-0001",
    "eu": "tumore",
    "es": "tumor",
    "src": "/iruditegia/healthicons/outline/body/tumour.svg",
    "sha": "c04a74886528715a406b14d12b1cc4c76edceb8f",
    "sourceTitle": "Tumor",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:body/vagina",
    "group": "anatomy",
    "code": "OS-EMG26-388DB208B2461765",
    "eu": "bagina",
    "es": "vagina",
    "src": "/iruditegia/healthicons/outline/body/vagina.svg",
    "sha": "c19012a22f0cbe0e56a1bdc9578db3cd83006f1d",
    "sourceTitle": "Vagina",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:conditions/allergies",
    "group": "symptoms",
    "code": "OS-C216",
    "eu": "alergia",
    "es": "alergia",
    "src": "/iruditegia/healthicons/outline/conditions/allergies.svg",
    "sha": "cfec856d634e40ef8084df534fae79142a4053a0",
    "sourceTitle": "Allergies",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/autoimmune-disease",
    "group": "symptoms",
    "code": "OS-S26I-0014",
    "eu": "gaixotasun autoimmunea",
    "es": "enfermedad autoinmune",
    "src": "/iruditegia/healthicons/outline/conditions/autoimmune-disease.svg",
    "sha": "edce65cc90522115f83784e59afe89fb4d67b920",
    "sourceTitle": "Autoimmune disease",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/back-pain",
    "group": "symptoms",
    "code": "OS-EMG26-539FAE71B165CCDD",
    "eu": "bizkarreko min",
    "es": "dolor de espalda",
    "src": "/iruditegia/healthicons/outline/conditions/back-pain.svg",
    "sha": "f49cfdb16dae15fc3ddc7f7127022911e452c240",
    "sourceTitle": "Back Pain",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/burn",
    "group": "symptoms",
    "code": "OS-EMG26-C81277E705F1812B",
    "eu": "erredura",
    "es": "quemadura",
    "src": "/iruditegia/healthicons/outline/conditions/burn.svg",
    "sha": "192e084c3d87c7ab24f20bc7ecc5fc28dbf04584",
    "sourceTitle": "Burn",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/cervical-cancer",
    "group": "symptoms",
    "code": "OS-EMG26-63BD031E9055731B",
    "eu": "umetoki-lepoko minbizi",
    "es": "cáncer de cuello uterino",
    "src": "/iruditegia/healthicons/outline/conditions/cervical-cancer.svg",
    "sha": "39482f5b0a752a30e76dcba9083ddce265679f5d",
    "sourceTitle": "Cervical Cancer",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/chills",
    "group": "symptoms",
    "code": "OS-G14-AB464EACC33296C030",
    "eu": "hotzikara",
    "es": "escalofrío",
    "src": "/iruditegia/healthicons/outline/conditions/chills.svg",
    "sha": "7f3ae02ac82b476cb9af95eb9b5322905727c6d3",
    "sourceTitle": "Chills",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/chlamydia",
    "group": "symptoms",
    "code": "OS-G14-7F6DDC88BC32ADA6FE",
    "eu": "klamidia",
    "es": "clamidia",
    "src": "/iruditegia/healthicons/outline/conditions/chlamydia.svg",
    "sha": "1e327f9138b0f587857028f0c16868f02ab71fdc",
    "sourceTitle": "Chlamydia",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/constipation",
    "group": "symptoms",
    "code": "OS-C008",
    "eu": "idorreri",
    "es": "estreñimiento",
    "src": "/iruditegia/healthicons/outline/conditions/constipation.svg",
    "sha": "2888e20736553b5dda6caf83b7de61a42a272c2c",
    "sourceTitle": "Constipation",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/coughing-alt",
    "group": "symptoms",
    "code": "OS-C003",
    "eu": "eztul",
    "es": "tos",
    "src": "/iruditegia/healthicons/outline/conditions/coughing-alt.svg",
    "sha": "4e212a3069253045e4714e8d682a344eec7ef0bd",
    "sourceTitle": "Coughing",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "cough"
  },
  {
    "id": "healthicons:conditions/diarrhea",
    "group": "symptoms",
    "code": "OS-C004",
    "eu": "beherako",
    "es": "diarrea",
    "src": "/iruditegia/healthicons/outline/conditions/diarrhea.svg",
    "sha": "e2da1faa483029cf8c6c2e7a2195a81a9304043f",
    "sourceTitle": "Diarrhea",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/dry-mouth",
    "group": "symptoms",
    "code": "OS-G14-58EA54C83A5C8E933E",
    "eu": "aho lehor",
    "es": "boca seca",
    "src": "/iruditegia/healthicons/outline/conditions/dry-mouth.svg",
    "sha": "d469b85826e32756adcf0174599830be2dc515c5",
    "sourceTitle": "Dry Mouth",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/gonorrhea",
    "group": "symptoms",
    "code": "OS-G14-210D44B5D5ABBB59A5",
    "eu": "gonorrea",
    "es": "gonorrea",
    "src": "/iruditegia/healthicons/outline/conditions/gonorrhea.svg",
    "sha": "f3c31b6329bd97066b135a7bb66cb83dd9794cd6",
    "sourceTitle": "Gonorrhea",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/headache",
    "group": "symptoms",
    "code": "OS-C219",
    "eu": "buruko min",
    "es": "dolor de cabeza",
    "src": "/iruditegia/healthicons/outline/conditions/headache.svg",
    "sha": "0f2ca9fc00ffca81f8e135c2659d447341d635f0",
    "sourceTitle": "Headache",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/hpv",
    "group": "symptoms",
    "code": "OS-S26DEC05-0015",
    "eu": "giza papilomaren birus",
    "es": "virus del papiloma humano",
    "src": "/iruditegia/healthicons/outline/conditions/hpv.svg",
    "sha": "7dd6c33fb3466d8fc1e42a1a9c8a153fbd13ab26",
    "sourceTitle": "HPV",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/low-vision",
    "group": "symptoms",
    "code": "OS-AUTO3K-D52E5A7C1C328732",
    "eu": "ikusmen urri",
    "es": "baja visión",
    "src": "/iruditegia/healthicons/outline/conditions/low-vision.svg",
    "sha": "ed36717cb616fb63baa1d83ee25b16ae502cafd5",
    "sourceTitle": "Low Vision",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/lymphoma",
    "group": "symptoms",
    "code": "OS-S26D-0065",
    "eu": "linfoma",
    "es": "linfoma",
    "src": "/iruditegia/healthicons/outline/conditions/lymphoma.svg",
    "sha": "4025626c0af9410558b930d15133428f33f4f321",
    "sourceTitle": "Lymphoma",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/malnutrition",
    "group": "symptoms",
    "code": "OS-S26C-0023",
    "eu": "desnutrizioa",
    "es": "desnutrición",
    "src": "/iruditegia/healthicons/outline/conditions/malnutrition.svg",
    "sha": "5177c1746dccf5118d7cc9c814d6a72a158fad4f",
    "sourceTitle": "Malnutrition",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/nausea",
    "group": "symptoms",
    "code": "OS-C005",
    "eu": "goragale",
    "es": "náusea",
    "src": "/iruditegia/healthicons/outline/conditions/nausea.svg",
    "sha": "de04e248cd21c9f62d2b0d8b828d3f70c5181771",
    "sourceTitle": "Nausea",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/pain",
    "group": "symptoms",
    "code": "OS-C002",
    "eu": "min",
    "es": "dolor",
    "src": "/iruditegia/healthicons/outline/conditions/pain.svg",
    "sha": "913b8e8c22b290c9100b1a43f894d03c51fd5dc0",
    "sourceTitle": "Pain",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/pneumonia",
    "group": "symptoms",
    "code": "OS-S26E-0014",
    "eu": "pneumonia",
    "es": "neumonía",
    "src": "/iruditegia/healthicons/outline/conditions/pneumonia.svg",
    "sha": "ef452364dbc358a3b6f6a2a2b0c7f269c51c0c4b",
    "sourceTitle": "Pneumonia",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/sti",
    "group": "symptoms",
    "code": "OS-G14-CE8230B5AA79751CE4",
    "eu": "sexu-transmisiozko infekzio",
    "es": "infección de transmisión sexual",
    "src": "/iruditegia/healthicons/outline/conditions/sti.svg",
    "sha": "51c7c2d1e33c0ca4137ff3d050e722041a5aa04c",
    "sourceTitle": "Sexually Transmitted Infection",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/sweating",
    "group": "symptoms",
    "code": "OS-G14-CDD6F9243A72534618",
    "eu": "izertza",
    "es": "sudoración",
    "src": "/iruditegia/healthicons/outline/conditions/sweating.svg",
    "sha": "ce8a7e3880dbdca1abb86bd06270732e321fee8d",
    "sourceTitle": "Sweating",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/syphilis-alt",
    "group": "symptoms",
    "code": "OS-G14-9C626A91F7CD039F12",
    "eu": "sifilis",
    "es": "sífilis",
    "src": "/iruditegia/healthicons/outline/conditions/syphilis-alt.svg",
    "sha": "50fd77bc782336201b4f8ed16ca64275a650c705",
    "sourceTitle": "Syphilis",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/varicose-vein",
    "group": "symptoms",
    "code": "OS-EMG26-EDF7F69CEDC65965",
    "eu": "barize",
    "es": "variz",
    "src": "/iruditegia/healthicons/outline/conditions/varicose-vein.svg",
    "sha": "0862ea097d714a3fbb905d2b72261c3b6d1a3c52",
    "sourceTitle": "Varicose Vein",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/vomiting",
    "group": "symptoms",
    "code": "OS-G14-DCF80B2416CA823E8D",
    "eu": "oka",
    "es": "vómito",
    "src": "/iruditegia/healthicons/outline/conditions/vomiting.svg",
    "sha": "ff01f21ef74ac5749f6af9e434c68cd1d85912f0",
    "sourceTitle": "Vomiting",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "vomit"
  },
  {
    "id": "healthicons:contraceptives/contraceptive-diaphragm",
    "group": "pediatrics",
    "code": "OS-G14-041C42682E4C8E01FA",
    "eu": "diafragma",
    "es": "diafragma anticonceptivo",
    "src": "/iruditegia/healthicons/outline/contraceptives/contraceptive-diaphragm.svg",
    "sha": "19f0bbd9fefdbfd3c10422d68894669256cf804a",
    "sourceTitle": "Contraceptive Diaphragm",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:contraceptives/family-planning",
    "group": "pediatrics",
    "code": "OS-AUTO3K-E95D99E4DD991481",
    "eu": "familia-plangintza",
    "es": "planificación familiar",
    "src": "/iruditegia/healthicons/outline/contraceptives/family-planning.svg",
    "sha": "6ab4f5ad71fa105abbe5aaf1ffe2513a93e3b828",
    "sourceTitle": "Family Planning",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:contraceptives/hormonal-ring",
    "group": "pediatrics",
    "code": "OS-G14-479545CF551A6DD7C8",
    "eu": "baginako eraztun",
    "es": "anillo vaginal",
    "src": "/iruditegia/healthicons/outline/contraceptives/hormonal-ring.svg",
    "sha": "030ecaca4bc9cfe258c8b19a4b887dee56d1b95b",
    "sourceTitle": "Hormonal Ring",
    "answers": [
      "baginako eraztuna"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:contraceptives/iud",
    "group": "pediatrics",
    "code": "OS-G14-11113E8CBDE540E46B",
    "eu": "utero barneko gailu",
    "es": "dispositivo intrauterino",
    "src": "/iruditegia/healthicons/outline/contraceptives/iud.svg",
    "sha": "580eb6d0df25c6311b21dadc48060032d12faf62",
    "sourceTitle": "Intrauterine Device",
    "answers": [
      "utero barneko gailua"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:contraceptives/male-condom",
    "group": "pediatrics",
    "code": "OS-G14-6066933F8DBBEEC565",
    "eu": "preserbatibo",
    "es": "preservativo",
    "src": "/iruditegia/healthicons/outline/contraceptives/male-condom.svg",
    "sha": "c421ed0c2bf491638a2d0233ceaadefc8f9efbbd",
    "sourceTitle": "Male Condom",
    "answers": [
      "preserbatiboa"
    ],
    "alternatives": [
      {
        "code": "OS-G14-AC6E799BDCDF6D73D5",
        "answers": [
          "kondoi",
          "kondoia"
        ]
      }
    ],
    "practice": true
  },
  {
    "id": "healthicons:contraceptives/oral-contraception_pillsx21",
    "group": "pediatrics",
    "code": "OS-G14-1949CE313DD44839FC",
    "eu": "kontrazepzio-pilula",
    "es": "píldora anticonceptiva",
    "src": "/iruditegia/healthicons/outline/contraceptives/oral-contraception_pillsx21.svg",
    "sha": "eaf912180865b51e9a6c7067fb4b6ce42c5db4b1",
    "sourceTitle": "Oral Contraceptive 21",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:contraceptives/sperm",
    "group": "pediatrics",
    "code": "OS-EMG26-B644AF977B21C52A",
    "eu": "espermatozoide",
    "es": "espermatozoide",
    "src": "/iruditegia/healthicons/outline/contraceptives/sperm.svg",
    "sha": "207a044c669317e29fc084c961d00262b31bdf13",
    "sourceTitle": "Sperm",
    "answers": [
      "espermatozoidea"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/blood-pressure",
    "group": "equipment",
    "code": "OS-C195",
    "eu": "hipertentsio arterial",
    "es": "hipertensión arterial",
    "src": "/iruditegia/healthicons/outline/devices/blood-pressure.svg",
    "sha": "d0a5119173713349e5af5e6346ad80fa2e2b077b",
    "sourceTitle": "Hypertension",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true,
    "family": "infant-feeding"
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/cochlear-implant",
    "group": "equipment",
    "code": "OS-AUTO3K-64EE91F5F0044AF9",
    "eu": "kokleako inplante",
    "es": "implante coclear",
    "src": "/iruditegia/healthicons/outline/devices/cochlear-implant.svg",
    "sha": "2a56cc70a67a549c706df2ef62f89f2aab4f069e",
    "sourceTitle": "Cochlear Implant",
    "answers": [
      "kokleako inplantea"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
  },
  {
    "id": "healthicons:devices/dental-hygiene",
    "group": "equipment",
    "code": "OS-S26B-0048",
    "eu": "aho-higienea",
    "es": "higiene bucodental",
    "src": "/iruditegia/healthicons/outline/devices/dental-hygiene.svg",
    "sha": "6afe1322422ff307a26ecb28ef2557403c13e6de",
    "sourceTitle": "Dental Hygiene",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/dialysis",
    "group": "equipment",
    "code": "OS-S26B-0039",
    "eu": "dialisia",
    "es": "diálisis",
    "src": "/iruditegia/healthicons/outline/devices/dialysis.svg",
    "sha": "3032afdb0a94e43e5c3b92dc8675767e3b2560c0",
    "sourceTitle": "Dialysis",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    ],
    "practice": true
  },
  {
    "id": "healthicons:devices/intravenous-drip",
    "group": "equipment",
    "code": "OS-G14-4A59B7E895A929B34B",
    "eu": "serumterapia",
    "es": "sueroterapia",
    "src": "/iruditegia/healthicons/outline/devices/intravenous-drip.svg",
    "sha": "7ec0758bd6b2de4ddbfbad8ab77d06ce3248b8c0",
    "sourceTitle": "Intravenous Drip",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/medical-sample",
    "group": "diagnosis",
    "code": "OS-C292",
    "eu": "lagin biologiko",
    "es": "muestra biológica",
    "src": "/iruditegia/healthicons/outline/devices/medical-sample.svg",
    "sha": "f1a98dd6fd92f2fd37f191ad1d0ff93691cbc243",
    "sourceTitle": "Medical Sample",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/sonogram",
    "group": "diagnosis",
    "code": "OS-C013",
    "eu": "ekografia",
    "es": "ecografía",
    "src": "/iruditegia/healthicons/outline/devices/sonogram.svg",
    "sha": "ae99892b7ecd1e9e8f5cc495050086589be9a300",
    "sourceTitle": "Sonogram",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "ultrasound"
  },
  {
    "id": "healthicons:devices/staples",
    "group": "equipment",
    "code": "OS-C114",
    "eu": "grapa",
    "es": "grapa quirúrgica",
    "src": "/iruditegia/healthicons/outline/devices/staples.svg",
    "sha": "e85a73e03385fca2c1e3909b673c7c3893d03e77",
    "sourceTitle": "Staples",
    "answers": [
      "grapak"
    ],
    "alternatives": [],
    "practice": true,
    "family": "wound-closure"
  },
  {
    "id": "healthicons:devices/stitches",
    "group": "equipment",
    "code": "OS-S26B-0053",
    "eu": "sutura",
    "es": "sutura",
    "src": "/iruditegia/healthicons/outline/devices/stitches.svg",
    "sha": "8763b1866793c428f9d3eae1dead6b140c7e3735",
    "sourceTitle": "Stitches",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "wound-closure"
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/tac",
    "group": "diagnosis",
    "code": "OS-G14-40B4240E1B3F756F8A",
    "eu": "ordenagailu bidezko tomografia axial",
    "es": "tomografía axial computarizada",
    "src": "/iruditegia/healthicons/outline/devices/tac.svg",
    "sha": "6b9e1c4b31f058c493973a08eb4bec5b8e5cdd68",
    "sourceTitle": "CT Scan",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true,
    "family": "ultrasound"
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
    "alternatives": [],
    "practice": true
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
    ],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:devices/xray",
    "group": "diagnosis",
    "code": "OS-EMG26-D68916E6594F8A27",
    "eu": "erradiografia",
    "es": "radiografía",
    "src": "/iruditegia/healthicons/outline/devices/xray.svg",
    "sha": "2f35233364787e51c96f74a4567cd05207ac40a2",
    "sourceTitle": "X-ray",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "imaging"
  },
  {
    "id": "healthicons:diagnostics/biopsy",
    "group": "diagnosis",
    "code": "OS-S26B-0002",
    "eu": "biopsia",
    "es": "biopsia",
    "src": "/iruditegia/healthicons/outline/diagnostics/biopsy.svg",
    "sha": "11cb45d1be332540fa3e286acde249dcd188353e",
    "sourceTitle": "Biopsy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-angry",
    "group": "symptoms",
    "code": "OS-G14-A9D9797CEECB24ECB9",
    "eu": "haserre",
    "es": "ira",
    "src": "/iruditegia/healthicons/outline/emotions/face-angry.svg",
    "sha": "168a4f9e998276198d4607f12668af1afc75ec03",
    "sourceTitle": "Angry",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-coughing",
    "group": "symptoms",
    "code": "OS-G14-28838E26CB1C990294",
    "eu": "eztul egin",
    "es": "toser",
    "src": "/iruditegia/healthicons/outline/emotions/face-coughing.svg",
    "sha": "5b5c854a247e8eceb207a0bd84d2a9bb331a9199",
    "sourceTitle": "Coughing",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "cough"
  },
  {
    "id": "healthicons:emotions/face-dizzy",
    "group": "symptoms",
    "code": "OS-C006",
    "eu": "zorabio",
    "es": "mareo",
    "src": "/iruditegia/healthicons/outline/emotions/face-dizzy.svg",
    "sha": "92f9794e31fefc6512dbe5f7376358ec6eac77fb",
    "sourceTitle": "Dizzy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-expectorate",
    "group": "symptoms",
    "code": "OS-C176",
    "eu": "espektorazio",
    "es": "expectoración",
    "src": "/iruditegia/healthicons/outline/emotions/face-expectorate.svg",
    "sha": "f0ad1174aff1f3fd1597333b7e8f2fa2db8f5305",
    "sourceTitle": "Expectorate",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-fever",
    "group": "symptoms",
    "code": "OS-C001",
    "eu": "sukar",
    "es": "fiebre",
    "src": "/iruditegia/healthicons/outline/emotions/face-fever.svg",
    "sha": "a564d5369d5017e3e94d3bf268fff5e2563a5e0c",
    "sourceTitle": "Fever",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-measles",
    "group": "symptoms",
    "code": "OS-S26DEC01-0022",
    "eu": "elgorri",
    "es": "sarampión",
    "src": "/iruditegia/healthicons/outline/emotions/face-measles.svg",
    "sha": "7b65b214532eed73b1adf60696ffe42caacb602b",
    "sourceTitle": "Measles",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-nervous",
    "group": "symptoms",
    "code": "OS-G14-0E4FF014A99CFD5918",
    "eu": "urduritasun",
    "es": "nerviosismo",
    "src": "/iruditegia/healthicons/outline/emotions/face-nervous.svg",
    "sha": "fd01c6032f8f2f86885bb3ff590462b74fd3e923",
    "sourceTitle": "Nervous",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-sad",
    "group": "symptoms",
    "code": "OS-G14-803EE99357519ADD47",
    "eu": "tristura",
    "es": "tristeza",
    "src": "/iruditegia/healthicons/outline/emotions/face-sad.svg",
    "sha": "4a63eb8b29975f6de8148efb1879b960a62c052c",
    "sourceTitle": "Sad",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:emotions/face-tongue",
    "group": "anatomy",
    "code": "OS-G14-FE96A6AE91AED511E5",
    "eu": "mingain",
    "es": "lengua",
    "src": "/iruditegia/healthicons/outline/emotions/face-tongue.svg",
    "sha": "cd0e1ea275e55e09f9ace570514179423b90cf9f",
    "sourceTitle": "Tongue",
    "answers": [
      "mingaina"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:emotions/face-vomiting",
    "group": "symptoms",
    "code": "OS-V021",
    "eu": "botaka egin",
    "es": "vomitar",
    "src": "/iruditegia/healthicons/outline/emotions/face-vomiting.svg",
    "sha": "f9b932fb4d6e91f496862291c05a57ce1950514f",
    "sourceTitle": "Vomiting",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "vomit"
  },
  {
    "id": "healthicons:exercise/exercise",
    "group": "care",
    "code": "OS-G14-562395CCCF6B81FDD2",
    "eu": "ariketa fisiko",
    "es": "ejercicio físico",
    "src": "/iruditegia/healthicons/outline/exercise/exercise.svg",
    "sha": "fe63b0068abfe7cc06f9f6a3afb7e763ae4b4f76",
    "sourceTitle": "Exercise",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:exercise/walking",
    "group": "care",
    "code": "OS-G14-98D228593914B8010C",
    "eu": "oinez ibili",
    "es": "caminar",
    "src": "/iruditegia/healthicons/outline/exercise/walking.svg",
    "sha": "ea047831ca6ed3c4df2a9cd95b750345694af059",
    "sourceTitle": "Activity Walk",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:exercise/weights",
    "group": "care",
    "code": "OS-G14-B5F2C4A85BEA84FA93",
    "eu": "haltera",
    "es": "mancuerna",
    "src": "/iruditegia/healthicons/outline/exercise/weights.svg",
    "sha": "54637ddbfb62fa7d7cda5016ec633bdd11788c53",
    "sourceTitle": "Activity Weights",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:medications/medicines",
    "group": "medication",
    "code": "OS-C020",
    "eu": "sendagai",
    "es": "medicamento",
    "src": "/iruditegia/healthicons/outline/medications/medicines.svg",
    "sha": "069d05ad6f038286e06c25d5f9681d50411ee772",
    "sourceTitle": "Medicines",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:medications/pill-1",
    "group": "medication",
    "code": "OS-C244",
    "eu": "konprimatu",
    "es": "comprimido",
    "src": "/iruditegia/healthicons/outline/medications/pill-1.svg",
    "sha": "d705edb3714f4a3d8715d1b407dcc75254e93c18",
    "sourceTitle": "Pill 1",
    "answers": [
      "konprimatua"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true,
    "family": "infant-feeding"
  },
  {
    "id": "healthicons:nutrition/vegetables",
    "group": "medication",
    "code": "OS-G14-598901672E2F52DE0C",
    "eu": "barazki",
    "es": "verdura",
    "src": "/iruditegia/healthicons/outline/nutrition/vegetables.svg",
    "sha": "227c628e9a4045e9b562ae7df0d038e0ce86d2bb",
    "sourceTitle": "Vegetables",
    "answers": [
      "barazkia",
      "barazkiak"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:objects/bandage-adhesive",
    "group": "care",
    "code": "OS-C051",
    "eu": "apositu",
    "es": "apósito",
    "src": "/iruditegia/healthicons/outline/objects/bandage-adhesive.svg",
    "sha": "bdfe7fa91f9e12d2d864859d31960cf69bb55650",
    "sourceTitle": "Bandage",
    "answers": [
      "apositua"
    ],
    "alternatives": [],
    "practice": true,
    "family": "wound-closure"
  },
  {
    "id": "healthicons:objects/calendar",
    "group": "care",
    "code": "OS-G14-21AB5E233C3E2785E4",
    "eu": "egutegi",
    "es": "calendario",
    "src": "/iruditegia/healthicons/outline/objects/calendar.svg",
    "sha": "8920b8a7cfe96029b57b984fe40ba3dae333c69a",
    "sourceTitle": "Calendar",
    "answers": [
      "egutegia"
    ],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:objects/prescription-document",
    "group": "medication",
    "code": "OS-AUTO3K-CDC8FBB37D32B769",
    "eu": "mediku-errezeta",
    "es": "receta médica",
    "src": "/iruditegia/healthicons/outline/objects/prescription-document.svg",
    "sha": "152960aaaa07d0b48d5d18f877ec0abbc3b88f33",
    "sourceTitle": "Prescription",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "prescription"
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
    "alternatives": [],
    "practice": true,
    "family": "baby"
  },
  {
    "id": "healthicons:people/clean-hands",
    "group": "care",
    "code": "OS-C325",
    "eu": "eskuen higienea",
    "es": "higiene de manos",
    "src": "/iruditegia/healthicons/outline/people/clean-hands.svg",
    "sha": "aca6788b4a1abc7d31a232fa9969ea8476689a9f",
    "sourceTitle": "Clean Hands",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "handcare"
  },
  {
    "id": "healthicons:people/cpr",
    "group": "care",
    "code": "OS-C095",
    "eu": "bihotz-biriketako bizkortzea",
    "es": "reanimación cardiopulmonar",
    "src": "/iruditegia/healthicons/outline/people/cpr.svg",
    "sha": "4a8df7796f13dfa6f87be2fa0e78a3ed939ee750",
    "sourceTitle": "CPR",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true,
    "family": "professional"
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true,
    "family": "baby"
  },
  {
    "id": "healthicons:people/health-worker",
    "group": "people",
    "code": "OS-C229",
    "eu": "osasun-langile",
    "es": "profesional sanitario; trabajador de salud",
    "src": "/iruditegia/healthicons/outline/people/health-worker.svg",
    "sha": "789dfcbbac44ab5fd24e6996445e7eb700cd2256",
    "sourceTitle": "Person Health Worker",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "professional"
  },
  {
    "id": "healthicons:people/neuro-surgery",
    "group": "services",
    "code": "OS-G14-D5D80AB914B2E3B018",
    "eu": "neurokirurgia",
    "es": "neurocirugía",
    "src": "/iruditegia/healthicons/outline/people/neuro-surgery.svg",
    "sha": "7e4f7bad6013d836196d546344a67feaec3f86eb",
    "sourceTitle": "Neurosurgery",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    "alternatives": [],
    "practice": true,
    "family": "professional"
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
    "alternatives": [],
    "practice": true,
    "family": "pregnancy"
  },
  {
    "id": "healthicons:people/symptom",
    "group": "symptoms",
    "code": "OS-C170",
    "eu": "sintoma",
    "es": "síntoma",
    "src": "/iruditegia/healthicons/outline/people/symptom.svg",
    "sha": "587ea09998102439e5119fce5c4af64046cd91a5",
    "sourceTitle": "Symptoms",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:people/traumatism",
    "group": "symptoms",
    "code": "OS-C149",
    "eu": "traumatismo",
    "es": "traumatismo",
    "src": "/iruditegia/healthicons/outline/people/traumatism.svg",
    "sha": "44819f40acc2817a9bfe197640eadeb191631674",
    "sourceTitle": "Trauma",
    "answers": [],
    "alternatives": [],
    "practice": false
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
    ],
    "practice": true,
    "family": "handcare"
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
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:ppe/ppe-apron",
    "group": "care",
    "code": "OS-C334",
    "eu": "mantala",
    "es": "bata o delantal protector",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-apron.svg",
    "sha": "80bb6ba2fe5dfbc565dcf6bfbef83b0214f20ff2",
    "sourceTitle": "PPE Apron",
    "answers": [],
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true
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
    "alternatives": [],
    "practice": true,
    "family": "mask"
  },
  {
    "id": "healthicons:ppe/ppe-sanitizer",
    "group": "care",
    "code": "OS-C328",
    "eu": "disoluzio hidroalkoholikoa",
    "es": "solución hidroalcohólica",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-sanitizer.svg",
    "sha": "585bca8d9ab39c08567e5ab249663a0d07960e54",
    "sourceTitle": "PPE Sanitizer",
    "answers": [
      "disoluzio hidroalkoholiko"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:ppe/respirator",
    "group": "care",
    "code": "OS-S26G-0017",
    "eu": "arnas-babeseko maskara",
    "es": "mascarilla de protección respiratoria",
    "src": "/iruditegia/healthicons/outline/ppe/respirator.svg",
    "sha": "641d3801a9e2721e1441bf50fdac925da4b65b28",
    "sourceTitle": "PPE Respirator",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "mask"
  },
  {
    "id": "healthicons:specialties/gym",
    "group": "services",
    "code": "OS-G14-06E78F9CE1CF1261EC",
    "eu": "gimnasio",
    "es": "gimnasio",
    "src": "/iruditegia/healthicons/outline/specialties/gym.svg",
    "sha": "19bfcae16e164095f00112db71bb4d7c653af6d6",
    "sourceTitle": "Gym",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/intensive-care_unit",
    "group": "services",
    "code": "OS-S26G-0001",
    "eu": "zainketa intentsiboetako unitatea",
    "es": "unidad de cuidados intensivos",
    "src": "/iruditegia/healthicons/outline/specialties/intensive-care_unit.svg",
    "sha": "218a8a7121be27debbacbef1198d32561843e48d",
    "sourceTitle": "Intensive Care Unit",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/maxillofacial",
    "group": "services",
    "code": "OS-G14-859E00E88EF4CDCB10",
    "eu": "aurpegi-masailetako kirurgia",
    "es": "cirugía maxilofacial",
    "src": "/iruditegia/healthicons/outline/specialties/maxillofacial.svg",
    "sha": "6943ec59c63e28ce345bf6d1d360dc546768620d",
    "sourceTitle": "Maxillofacial",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/medical-records",
    "group": "services",
    "code": "OS-G14-BFCE02A0A9916B0E71",
    "eu": "historia kliniko",
    "es": "historia clínica",
    "src": "/iruditegia/healthicons/outline/specialties/medical-records.svg",
    "sha": "27d6c81ee13e10bc067ed7a64c4fa27f9e45003d",
    "sourceTitle": "Medical Records",
    "answers": [
      "historia klinikoa"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:specialties/occupational-therapy",
    "group": "services",
    "code": "OS-G14-11382B49CF0DCF1076",
    "eu": "terapia okupazional",
    "es": "terapia ocupacional",
    "src": "/iruditegia/healthicons/outline/specialties/occupational-therapy.svg",
    "sha": "6af94fe92568620dd9319c040ddd97ae798ce2b7",
    "sourceTitle": "Occupational Therapy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/pain-managment",
    "group": "services",
    "code": "OS-G14-97ABA2B42D1D2ED8CA",
    "eu": "minaren unitate",
    "es": "unidad del dolor",
    "src": "/iruditegia/healthicons/outline/specialties/pain-managment.svg",
    "sha": "e3a515faacf68f88f6c384818e986fff85282631",
    "sourceTitle": "Pain Management",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/pediatrics",
    "group": "pediatrics",
    "code": "OS-S26-0001",
    "eu": "pediatria",
    "es": "pediatría",
    "src": "/iruditegia/healthicons/outline/specialties/pediatrics.svg",
    "sha": "35ae5921f23747e82cbccbee03fd943d7f04e366",
    "sourceTitle": "Pediatrics",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/pharmacy-dept",
    "group": "services",
    "code": "OS-AUTO3K-80AC915E938C56F4",
    "eu": "ospitaleko farmazia",
    "es": "farmacia hospitalaria",
    "src": "/iruditegia/healthicons/outline/specialties/pharmacy-dept.svg",
    "sha": "d3e9996076e4c183af49fe8ede4142f500863d99",
    "sourceTitle": "Pharmacy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/physical-therapy",
    "group": "services",
    "code": "OS-S26B-0031",
    "eu": "fisioterapia",
    "es": "fisioterapia",
    "src": "/iruditegia/healthicons/outline/specialties/physical-therapy.svg",
    "sha": "54a32c45697ef291bf73b71f3b801fb02b7d719d",
    "sourceTitle": "Physical Therapy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/social-work",
    "group": "services",
    "code": "OS-G14-9841E56DCD82EF3E4D",
    "eu": "gizarte-lan",
    "es": "trabajo social",
    "src": "/iruditegia/healthicons/outline/specialties/social-work.svg",
    "sha": "d7468f64e07ba2d239c06cf6e1d94f95d95fa51e",
    "sourceTitle": "Social Work",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/vascular-surgery",
    "group": "services",
    "code": "OS-G14-9EBFDA8D4D639CC3FD",
    "eu": "kirurgia baskular",
    "es": "cirugía vascular",
    "src": "/iruditegia/healthicons/outline/specialties/vascular-surgery.svg",
    "sha": "90d1d90a5640e8e941ddd307ee5dae1ebe8b892e",
    "sourceTitle": "Vascular Surgery",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/blood-transfusion",
    "group": "care",
    "code": "OS-S26D-0063",
    "eu": "odol-transfusioa",
    "es": "transfusión sanguínea",
    "src": "/iruditegia/healthicons/outline/symbols/blood-transfusion.svg",
    "sha": "35e7d615d60a74219d78dffb4026b4c6f659ca70",
    "sourceTitle": "Blood transfusion",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/body-mass_index",
    "group": "diagnosis",
    "code": "OS-S26C-0024",
    "eu": "gorputz-masaren indizea",
    "es": "índice de masa corporal",
    "src": "/iruditegia/healthicons/outline/symbols/body-mass_index.svg",
    "sha": "559afdac5f9d1d4168228940f4cfcbfe522f14fd",
    "sourceTitle": "Body Mass Index",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/cardiogram",
    "group": "diagnosis",
    "code": "OS-C077",
    "eu": "elektrokardiograma",
    "es": "electrocardiograma",
    "src": "/iruditegia/healthicons/outline/symbols/cardiogram.svg",
    "sha": "d550d365cffd46b55bd4db4589df95b82f0e7dfd",
    "sourceTitle": "Cardiogram",
    "answers": [],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:symbols/discharge",
    "group": "services",
    "code": "OS-S26C-0034",
    "eu": "ospitaleko alta",
    "es": "alta hospitalaria",
    "src": "/iruditegia/healthicons/outline/symbols/discharge.svg",
    "sha": "ceae6723f04037ab94ac1ff26fdbf76d7a450e6a",
    "sourceTitle": "Discharge",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/egg-cell",
    "group": "anatomy",
    "code": "OS-EMG26-B89DE8228BA4A9D5",
    "eu": "obulu",
    "es": "óvulo",
    "src": "/iruditegia/healthicons/outline/symbols/egg-cell.svg",
    "sha": "8aafb414ed47f7857cbb3ae6f0633932a88df751",
    "sourceTitle": "Egg Cell",
    "answers": [
      "obulua"
    ],
    "alternatives": [],
    "practice": true
  },
  {
    "id": "healthicons:symbols/head-circumference",
    "group": "pediatrics",
    "code": "OS-S26DEC04-0024",
    "eu": "garezurraren perimetro",
    "es": "perímetro craneal",
    "src": "/iruditegia/healthicons/outline/symbols/head-circumference.svg",
    "sha": "d11b469ed3b74a7dcf6513e435b10286dff0f76b",
    "sourceTitle": "Head Circumference",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/heartbeat",
    "group": "diagnosis",
    "code": "OS-EMG26-3071EE01D65429F1",
    "eu": "bihotzaren taupada",
    "es": "latido cardíaco",
    "src": "/iruditegia/healthicons/outline/symbols/heartbeat.svg",
    "sha": "fe3b03a034f7a1bd9433497c725ca55a144bdeab",
    "sourceTitle": "Heartbeat",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "heart"
  },
  {
    "id": "healthicons:symbols/lactation",
    "group": "pediatrics",
    "code": "OS-G14-E930CC8ABEFC351F24",
    "eu": "amagandiko edoskitze",
    "es": "lactancia materna",
    "src": "/iruditegia/healthicons/outline/symbols/lactation.svg",
    "sha": "60710b0f61969fe426f16d8f069596fffe386fae",
    "sourceTitle": "Lactation",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "baby"
  },
  {
    "id": "healthicons:symbols/mammogram",
    "group": "diagnosis",
    "code": "OS-EMG26-E0D7B30E0393752C",
    "eu": "mamografia",
    "es": "mamografía",
    "src": "/iruditegia/healthicons/outline/symbols/mammogram.svg",
    "sha": "5fdd469cc8eb32b5c51fe20035f2d096804dde5e",
    "sourceTitle": "Mammogram",
    "answers": [],
    "alternatives": [],
    "practice": true,
    "family": "imaging"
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
    ],
    "practice": true
  },
  {
    "id": "healthicons:symbols/outbreak",
    "group": "symptoms",
    "code": "OS-S26E-0050",
    "eu": "agerraldi epidemikoa",
    "es": "brote epidémico",
    "src": "/iruditegia/healthicons/outline/symbols/outbreak.svg",
    "sha": "017d0d973287cc7e941459193a8d43ebf7959183",
    "sourceTitle": "Outbreak",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/palliative-care",
    "group": "care",
    "code": "OS-S26B-0006",
    "eu": "zainketa aringarriak",
    "es": "cuidados paliativos",
    "src": "/iruditegia/healthicons/outline/symbols/palliative-care.svg",
    "sha": "4bbfc20ca1413ee8b4b73fab133e158879e49d26",
    "sourceTitle": "Palliative Care",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/pharmacy",
    "group": "services",
    "code": "OS-C260",
    "eu": "farmazia",
    "es": "farmacia",
    "src": "/iruditegia/healthicons/outline/symbols/pharmacy.svg",
    "sha": "840dfa432f409748361eb8d1e366af0fdf71a2c4",
    "sourceTitle": "Pharmacy",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/referral",
    "group": "services",
    "code": "OS-G14-907344B924EEC2DAF6",
    "eu": "deribazio",
    "es": "derivación",
    "src": "/iruditegia/healthicons/outline/symbols/referral.svg",
    "sha": "6c988c9077a7e9948f7a81b0cd6e1cf93c2ccb1b",
    "sourceTitle": "Referral",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/rx",
    "group": "medication",
    "code": "OS-G14-C39F6C16B58DFEC1FA",
    "eu": "preskripzio mediko",
    "es": "prescripción médica",
    "src": "/iruditegia/healthicons/outline/symbols/rx.svg",
    "sha": "097af5756a554c61607aa02f261dafa1014d5c79",
    "sourceTitle": "Prescription Alt",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "prescription"
  },
  {
    "id": "healthicons:symbols/virus",
    "group": "care",
    "code": "OS-C302",
    "eu": "birus",
    "es": "virus",
    "src": "/iruditegia/healthicons/outline/symbols/virus.svg",
    "sha": "90407ec27457eec16205b7ea34d4cb3a71ebc34f",
    "sourceTitle": "Virus",
    "answers": [],
    "alternatives": [],
    "practice": false,
    "family": "microbe"
  },
  {
    "id": "healthicons:body/colon",
    "group": "anatomy",
    "code": "OS-MO3-L032",
    "eu": "kolon",
    "es": "colon",
    "src": "/iruditegia/healthicons/outline/body/colon.svg",
    "sha": "98eb49bf7c9a53173edb62e2a3559858dfe8dce7",
    "sourceTitle": "Colon",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:contraceptives/contraceptive-patch",
    "group": "pediatrics",
    "code": "OS-G14-EDCE222465CF3C7CF8",
    "eu": "larruazalean zeharreko txaplata antisorgailu",
    "es": "parche anticonceptivo transdérmico",
    "src": "/iruditegia/healthicons/outline/contraceptives/contraceptive-patch.svg",
    "sha": "ffb2ed51cf9ef05e62ecfd70cd41ad304272f247",
    "sourceTitle": "Contraceptive Patch",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/blood-pressure_2",
    "group": "diagnosis",
    "code": "OS-G14-B2A84D6DAE73952907",
    "eu": "presio arterial",
    "es": "presión arterial",
    "src": "/iruditegia/healthicons/outline/devices/blood-pressure_2.svg",
    "sha": "47ea653f40c3f3ab2104b6bb4415d908c0a05d00",
    "sourceTitle": "Blood Pressure Monitor ALT",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/cold-chain",
    "group": "care",
    "code": "OS-S26DEC05-0003",
    "eu": "hotz-kate",
    "es": "cadena de frío",
    "src": "/iruditegia/healthicons/outline/devices/cold-chain.svg",
    "sha": "400c55635100fb3de53e775367364c54ea06cc70",
    "sourceTitle": "Cold Temperature",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/intravenous-bag",
    "group": "care",
    "code": "OS-C109",
    "eu": "zain barneko bide",
    "es": "vía intravenosa",
    "src": "/iruditegia/healthicons/outline/devices/intravenous-bag.svg",
    "sha": "82196f40e5b3b217073ea20c292146e3c929eb5d",
    "sourceTitle": "Intravenous Bag",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/oxygen-tank",
    "group": "care",
    "code": "OS-C093",
    "eu": "oxigenoterapia",
    "es": "oxigenoterapia",
    "src": "/iruditegia/healthicons/outline/devices/oxygen-tank.svg",
    "sha": "96cd4fff81e7861f6ec797ac4ad431d14c575975",
    "sourceTitle": "Oxygen Tank",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/thermometer",
    "group": "equipment",
    "code": "OS-G14-CB35BC0301DCBD83AB",
    "eu": "termometro",
    "es": "termómetro",
    "src": "/iruditegia/healthicons/outline/devices/thermometer.svg",
    "sha": "cb678fe5bd7ca36323f96282c38ef46c6d37c1e4",
    "sourceTitle": "Temperature",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:specialties/ears-nose_and_throat",
    "group": "services",
    "code": "OS-G14-4453E44BED02B521FA",
    "eu": "ORL",
    "es": "otorrinolaringología",
    "src": "/iruditegia/healthicons/outline/specialties/ears-nose_and_throat.svg",
    "sha": "81a8d7da8c637ea821ab5eb636f1fac9f7558094",
    "sourceTitle": "Ear Nose and Throat",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/skin-layers",
    "group": "anatomy",
    "code": "OS-EMG26-55D35F7B8E4DE141",
    "eu": "larruazal",
    "es": "piel",
    "src": "/iruditegia/healthicons/outline/symbols/skin-layers.svg",
    "sha": "c61724df0ec0595fea71761fe081b56110a0309c",
    "sourceTitle": "Dermatology",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:symbols/smoking-cessation",
    "group": "care",
    "code": "OS-G14-782CC163AEEDB87DD5",
    "eu": "erretzeari utzi",
    "es": "dejar de fumar",
    "src": "/iruditegia/healthicons/outline/symbols/smoking-cessation.svg",
    "sha": "db9da2920adff15a9f37e617bede605fcdb3ef3f",
    "sourceTitle": "No Smoking ALT",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:objects/i-certificate_paper",
    "group": "services",
    "code": "OS-G14-DEF1E74AF8AF097E65",
    "eu": "ziurtagiri",
    "es": "certificado",
    "src": "/iruditegia/healthicons/outline/objects/i-certificate_paper.svg",
    "sha": "4072cfefc82c26fe3979546ef50b41b46aa0b00e",
    "sourceTitle": "Certificate",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:objects/running-water",
    "group": "care",
    "code": "OS-S26DEC05-0047",
    "eu": "txorrota",
    "es": "grifo",
    "src": "/iruditegia/healthicons/outline/objects/running-water.svg",
    "sha": "e3f63e3e4aa34900392557334edef190bcefea74",
    "sourceTitle": "Water Tap",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:devices/virus-sanitizer-spray",
    "group": "care",
    "code": "OS-G14-936FF288554A2FE15F",
    "eu": "desinfektatzaile",
    "es": "desinfectante",
    "src": "/iruditegia/healthicons/outline/devices/virus-sanitizer-spray.svg",
    "sha": "8089b025c879390d09714b1f4c63f21a4eff6014",
    "sourceTitle": "PPE Virus Sanitizer Spray",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:ppe/ppe-gloves",
    "group": "equipment",
    "code": "OS-G14-3FCCA13BFC8901CBD3",
    "eu": "gomazko eskularru",
    "es": "guante de goma",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-gloves.svg",
    "sha": "2bc5d86aa32c91b49e2453ffa2baf399d6904c7a",
    "sourceTitle": "PPE Gloves",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:conditions/deaf",
    "group": "symptoms",
    "code": "OS-G14-705B16B4DA15B82478",
    "eu": "gortasun",
    "es": "sordera",
    "src": "/iruditegia/healthicons/outline/conditions/deaf.svg",
    "sha": "6d8324689613bc7cc2c4e5d7b60ac0d30bd985a3",
    "sourceTitle": "Deaf",
    "answers": [],
    "alternatives": [],
    "practice": false
  },
  {
    "id": "healthicons:ppe/ppe-face_mask",
    "group": "equipment",
    "code": "OS-G14-D509BF194524F0B224",
    "eu": "mozorro",
    "es": "mascarilla",
    "src": "/iruditegia/healthicons/outline/ppe/ppe-face_mask.svg",
    "sha": "a4767e1c0e389f76b1d2d631b70bdf535b3a23bc",
    "sourceTitle": "PPE Face Mask",
    "answers": [],
    "alternatives": [],
    "practice": false
  }
];
