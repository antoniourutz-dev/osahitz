export const areas: Record<string,string[]> = {
  "OS-SAUTO-EMAGINTZA": [
    "Emagintza",
    "Matronas"
  ],
  "GS12-OSK-EM": [
    "Emakumeen arreta",
    "Atención a la mujer"
  ],
  "OSK-ERIZ-2023": [
    "Familiako eta komunitateko erizaintza",
    "Enfermería familiar y comunitaria"
  ],
  "OSK-GIDA-ETXEKO": [
    "Etxeko ospitalizazioa",
    "Hospitalización a domicilio"
  ],
  "OS-SAUTO-ERIZ-SOLAIRU": [
    "Solairuko erizaintza",
    "Enfermería de planta"
  ],
  "OS-S26DEC-CEL-GIDA": [
    "Zeladoreak",
    "Celadores"
  ],
  "OSK-GIDA-GIZA": [
    "Giza baliabideak",
    "Recursos humanos"
  ],
  "OS-S26B-SRC07": [
    "Fisioterapeutak",
    "Fisioterapia"
  ],
  "OSK-LARR-2013": [
    "Larrialdiak",
    "Urgencias"
  ],
  "OSK-OSMENT": [
    "Osasun mentala",
    "Salud mental"
  ],
  "OSK-GIDA-GIZARTE": [
    "Gizarte lana",
    "Trabajo social"
  ],
  "OSK-PEDIA-GIDA": [
    "Pediatria",
    "Pediatría"
  ],
  "OS-SAUTO-HARRERA-GLOS": [
    "Harrera",
    "Recepción"
  ],
  "OSK-MED-OROK": [
    "Medikuntza orokorra",
    "Medicina general"
  ]
};
const originalTopics: Record<string,string> = {
  "OSAHITZ-KONT-OS-EMAG005-L001-01": "time",
  "OSAHITZ-KONT-OS-MAN-F01-EMA-023-L001-01": "place",
  "OSAHITZ-KONT-OS-MAN-F02-004-L005-01": "habits",
  "OSAHITZ-KONT-OS-MAN-F03-002-L002-01": "time",
  "OSAHITZ-KONT-OS-MAN-F03-SOL-006-L005-01": "place",
  "OSAHITZ-KONT-OS-MAN-F04-002-L001-01": "talk",
  "OSAHITZ-KONT-OS-MAN-F04-RH-002-L002-01": "docs",
  "OSAHITZ-KONT-OS-MAN-F05-016-L001-01": "talk",
  "OSAHITZ-KONT-OS-MAN-F05-LAR-003-L001-01": "talk",
  "OSAHITZ-KONT-OS-MAN-F06-003-L001-01": "talk",
  "OSAHITZ-KONT-OS-MAN-F06-GIZ-004-L001-01": "docs",
  "OSAHITZ-KONT-OS-PED002-L001-01": "habits",
  "OSAHITZ-OS-KONT-HAR-001": "docs",
  "OSAHITZ-OS-KONT-HAR-002": "talk",
  "OSAHITZ-OS-KONT-HAR-003": "time",
  "OSAHITZ-OS-KONT-HAR-004": "talk",
  "OSAHITZ-OS-KONT-HAR-005": "docs",
  "OSAHITZ-OS-KONT-HAR-006": "docs",
  "OSAHITZ-OS-KONT-HAR-007": "talk",
  "OSAHITZ-OS-KONT-HAR-008": "docs",
  "OSAHITZ-OS-KONT-HAR-009": "time",
  "OSAHITZ-OS-KONT-HAR-010": "time",
  "OSAHITZ-OS-KONT-HAR-011": "place",
  "OSAHITZ-OS-KONT-HAR-012": "time",
  "OSAHITZ-OS-KONT-HAR-D5-001": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-002": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-003": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-004": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-005": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-006": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-007": "time",
  "OSAHITZ-OS-KONT-HAR-D5-008": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-009": "tests",
  "OSAHITZ-OS-KONT-HAR-D5-010": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-011": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-012": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-013": "time",
  "OSAHITZ-OS-KONT-HAR-D5-014": "place",
  "OSAHITZ-OS-KONT-HAR-D5-015": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-016": "talk",
  "OSAHITZ-OS-KONT-HAR-D5-017": "docs",
  "OSAHITZ-OS-KONT-HAR-D5-018": "place",
  "OSAHITZ-OS-KONT-MO2-E001": "body",
  "OSAHITZ-OS-KONT-MO2-E003": "body",
  "OSAHITZ-OS-KONT-MO2-E011": "body",
  "OSAHITZ-OS-KONT-MO2-E015": "tests",
  "OSAHITZ-OS-KONT-MO3-E004": "tests",
  "OSAHITZ-OS-KONT-MO3-E013": "tests",
  "OSAHITZ-OS-KONT-MO3-E020": "tests"
};
export const topics: Record<string,string[]> = {
  time:['Hitzorduak eta denbora','Citas y tiempo'],
  talk:['Komunikazioa eta arreta','Comunicación y atención'],
  docs:['Agiriak eta izapideak','Documentación y trámites'],
  body:['Gorputza eta sintomak','Cuerpo y síntomas'],
  habits:['Ohiturak eta egunerokoa','Hábitos y rutinas'],
  place:['Kokapena eta orientazioa','Ubicación y orientación'],
  tests:['Probak eta baimena','Pruebas y consentimiento'],
  meds:['Botikak eta errezetak','Medicación y recetas'],
  care:['Zainketak eta jarraipena','Cuidados y seguimiento'],
  other:['Bestelakoak','Otros'],
};
export function topicOf(code:string){
  const key=originalTopics[code] ?? /^OSAHITZ-K[23]-([a-z]+)-/.exec(code)?.[1];
  return key && topics[key] ? key : 'other';
}

export const healthCentre=(code:string)=>code.startsWith('OSAHITZ-K3-');
export type Filters = {area:string;topic:string;state:string;level?:string;collection?:string};
export const initialFilters:Filters={area:'',topic:'',state:'',level:'',collection:''};
type Card={id:string;scenarioCode:string;sourceCode:string;answer:string;level?:string};
export function matchingCards<T extends Card>(cards:T[],filters:Filters,answers:Record<string,string>) {
  return cards.filter(card=>{
    if(filters.collection==='centre'&&!healthCentre(card.scenarioCode))return false;
    if(filters.level&&filters.level!==card.level)return false;
    if(filters.area && filters.area!==card.sourceCode)return false;
    if(filters.topic && filters.topic!==topicOf(card.scenarioCode))return false;
    const value=answers[card.id];
    const state=!value?'pending':value===card.answer?'correct':'review';
    return !filters.state || state===filters.state;
  });
}
