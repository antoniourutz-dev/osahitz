import type { SpecialtyGroup, UILang } from '../types/osasun';

// Presentation taxonomy over all 53 Oposik roots. No assignment is changed or approved.
export const STUDY_AREAS: readonly SpecialtyGroup[] = [
  {
    "id": "area_primaria",
    "label_es": "Atención primaria y comunitaria",
    "label_eu": "Lehen mailako eta komunitateko arreta",
    "description_es": "Atención primaria y comunitaria",
    "description_eu": "Lehen mailako eta komunitateko arreta",
    "roots": [
      "medicina_familiar",
      "enfermeria_comunitaria",
      "salud_publica"
    ]
  },
  {
    "id": "area_cuidados",
    "label_es": "Enfermería y cuidados",
    "label_eu": "Erizaintza eta zainketak",
    "description_es": "Enfermería y cuidados",
    "description_eu": "Erizaintza eta zainketak",
    "roots": [
      "enfermeria",
      "hospitalizacion_domiciliaria",
      "procedimientos_clinicos",
      "lesiones_traumatismos",
      "bioseguridad_higiene",
      "equipamiento_material"
    ]
  },
  {
    "id": "area_pediatria",
    "label_es": "Pediatría",
    "label_eu": "Pediatria",
    "description_es": "Pediatría",
    "description_eu": "Pediatria",
    "roots": [
      "pediatria"
    ]
  },
  {
    "id": "area_mujer",
    "label_es": "Matronería y salud de la mujer",
    "label_eu": "Emagintza eta emakumeen osasuna",
    "description_es": "Matronería y salud de la mujer",
    "description_eu": "Emagintza eta emakumeen osasuna",
    "roots": [
      "obstetricia",
      "ginecologia"
    ]
  },
  {
    "id": "area_mental",
    "label_es": "Salud mental",
    "label_eu": "Osasun mentala",
    "description_es": "Salud mental",
    "description_eu": "Osasun mentala",
    "roots": [
      "psiquiatria"
    ]
  },
  {
    "id": "area_urgencias",
    "label_es": "Urgencias, críticos y cirugía",
    "label_eu": "Larrialdiak, zainketa intentsiboak eta kirurgia",
    "description_es": "Urgencias, críticos y cirugía",
    "description_eu": "Larrialdiak, zainketa intentsiboak eta kirurgia",
    "roots": [
      "urgencias",
      "intensivos",
      "anestesiologia",
      "cirugia"
    ]
  },
  {
    "id": "area_rehabilitacion",
    "label_es": "Rehabilitación y geriatría",
    "label_eu": "Errehabilitazioa eta geriatria",
    "description_es": "Rehabilitación y geriatría",
    "description_eu": "Errehabilitazioa eta geriatria",
    "roots": [
      "rehabilitacion",
      "traumatologia",
      "reumatologia",
      "geriatria"
    ]
  },
  {
    "id": "area_celadores",
    "label_es": "Celadores",
    "label_eu": "Zeladoreak",
    "description_es": "Celadores",
    "description_eu": "Zeladoreak",
    "roots": [
      "celadores"
    ]
  },
  {
    "id": "area_gestion",
    "label_es": "Atención, gestión y trabajo social",
    "label_eu": "Arreta, kudeaketa eta gizarte-lana",
    "description_es": "Atención, gestión y trabajo social",
    "description_eu": "Arreta, kudeaketa eta gizarte-lana",
    "roots": [
      "gestion_sanitaria",
      "comunicacion_clinica",
      "lenguaje_profesional",
      "trabajo_social"
    ]
  },
  {
    "id": "area_diagnostico",
    "label_es": "Pruebas y diagnóstico",
    "label_eu": "Probak eta diagnostikoa",
    "description_es": "Pruebas y diagnóstico",
    "description_eu": "Probak eta diagnostikoa",
    "roots": [
      "laboratorio",
      "imagen",
      "pruebas_diagnosticas",
      "exploracion_valoracion",
      "genetica"
    ]
  },
  {
    "id": "area_medicina",
    "label_es": "Medicina y anatomía",
    "label_eu": "Medikuntza eta anatomia",
    "description_es": "Medicina y anatomía",
    "description_eu": "Medikuntza eta anatomia",
    "roots": [
      "anatomia_fisiologia",
      "sintomas_signos",
      "cardiologia",
      "hematologia",
      "neumologia",
      "endocrinologia",
      "nefrologia",
      "otorrinolaringologia",
      "urologia",
      "neurologia",
      "oftalmologia",
      "medicina_interna",
      "gastroenterologia",
      "oncologia",
      "dermatologia",
      "odontologia"
    ]
  },
  {
    "id": "area_farmacia",
    "label_es": "Farmacia, nutrición y prevención",
    "label_eu": "Farmazia, nutrizioa eta prebentzioa",
    "description_es": "Farmacia, nutrición y prevención",
    "description_eu": "Farmazia, nutrizioa eta prebentzioa",
    "roots": [
      "farmacia",
      "nutricion",
      "infecciosas",
      "microbiologia",
      "inmunologia",
      "alergologia"
    ]
  }
];

export function areaForSpecialty(code: string): SpecialtyGroup | undefined {
  return STUDY_AREAS.find((area) => area.roots.includes(code.split('.')[0]));
}
export function studyAreaLabel(id: string, lang: UILang): string | undefined {
  const area = STUDY_AREAS.find((item) => item.id === id);
  return area ? (lang === 'eu' ? area.label_eu : area.label_es) : undefined;
}
