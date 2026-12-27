// The bilingual guides attest to vocabulary, not to the validity of a diagnosis.
// Keep each exercise within the documented context. In particular, "terapia
// dirigida" also has a different oncology sense elsewhere in the dictionary.
const root='https://www.osakidetza.euskadi.eus/contenidos/informacion/osk_ii_euskara_plana/';
const guides=root+'eu_def/adjuntos/';
const equipment=guides+'Zeladoreak-euskaraz.pdf';
const mental=guides+'Osasunmentalaeuskaraz.pdf';
const home=root+'es_def/adjuntos/Etxeko-ospitalizazioa.pdf';

interface GuideEntry {
  code:string;
  eu:string;
  es:string;
  clue:string;
  url:string;
  group?:string;
}
export const guideEntries:GuideEntry[]=[
  {
    code:'OS-G14-00066F9EBBA56AC07E',eu:'burute',es:'rodete (material de quirófano)',
    clue:'Ebakuntza-gelako materialaren artean, eraztun itxurako kuxina.',
    url:equipment
  },
  {
    code:'OS-G14-160E61B9E9D482F69F',eu:'kondiloaren euskarri',es:'sujetador de cóndilo (material de quirófano)',
    clue:'Ebakuntza-gelan, hezurraren muturreko irtengune biribilari eusteko pieza.',
    url:equipment
  },
  {
    code:'OS-G14-168211D71B72A4942A',eu:'nomina-tarte',es:'tramo de nómina (gestión de personal)',
    clue:'Giza baliabideen hiztegian, soldata-orriaren barruan bereizten den zatia.',
    url:guides+'Gizabaliabideenkudeaketaeuskaraz.pdf'
  },
  {
    code:'OS-G14-4E86C0D307690F8686',eu:'lehor ibili',es:'tener estreñimiento (uso coloquial)',
    clue:'Libratzeko zailtasunak izan, etxeko bisitan erabiltzen den lagunarteko esapide batez.',
    url:home
  },
  {
    code:'OS-G14-A23C0B553213B11AC7',eu:'egia onargarri',es:'verdad tolerable (comunicación con el paciente)',
    clue:'Pazienteak une jakin batean bere egoerari buruz entzun eta barnera dezakeen informazioa.',
    url:home
  },
  {
    code:'OS-G14-805C95445BD1F87069',eu:'depresio emozional',es:'depresión emocional (solo como expresión del glosario)',
    clue:'Osasun mentaleko glosarioan, aldarte apala sentimenduekin lotzen duen esapidea. Ez da diagnostiko bereizia.',
    url:mental
  },
  {
    code:'OS-G14-840E723DC68CC77340',eu:'neurosi profesional',es:'neurosis ocupacional (denominación histórica)',
    clue:'Lanari lotutako ondoeza eta lanean jarduteko zailtasuna izendatzeko erabili izan den termino zaharra.',
    url:mental
  },
  {
    code:'OS-G14-A0F19F3D1117E56991',eu:'terapia gidatu',es:'terapia dirigida (en psicoterapia)',
    clue:'Psikoterapeutak saioaren norabidea zehaztu eta zereginak proposatzen dituen tratamendua.',
    url:mental
  },
  {
    code:'OS-MO4-L040',eu:'igual',es:'a lo mejor (coloquial, empieza por i)',
    clue:'Lagunartean «agian» adierazteko erabiltzen den bost letrako hitza, «i» letraz hasia.',
    url:'https://uzei.eus/baliabideak/sinonimoen-hiztegia-online/igual/',group:'f16'
  },
  {
    // Limit this to the liver fluke. "Duela" alone was a Spanish gloss.
    code:'OS-W5-007-L015',eu:'fasziola',es:'duela hepática',
    clue:'Hosto itxurako zizare laua, ardi eta behien behazun-hodietan bizi daitekeena.',
    url:'https://www.euskadi.eus/web01-a2lurhiz/eu/contenidos/termino/_c02129/eu_f_0186/f0186.html'
  }
];
