import type { DifficultyLevel, EditorialState, GameType, UILang } from '../types/osasun';

export const UI_COPY: Record<
  UILang,
  {
    brand: string;
    nav: {
      home: string;
      studio: string;
      play: string;
      magazine: string;
      library: string;
      newGame: string;
    };
    sections: {
      home: string;
      generator: string;
      play: string;
      magazine: string;
      library: string;
      vocabulary: string;
      review: string;
      print: string;
    };
    roles: {
      creator: string;
      student: string;
    };
    difficulty: Record<DifficultyLevel, string>;
    editorial: Record<EditorialState, string>;
    common: {
      generate: string;
      regenerate: string;
      save: string;
      saved: string;
      duplicate: string;
      delete: string;
      exportPdfStudent: string;
      exportPdfTeacher: string;
      exportWordStudent: string;
      exportWordTeacher: string;
      exportJson: string;
      importJson: string;
      previewInteractive: string;
      previewPrint: string;
      studentSheet: string;
      teacherSheet: string;
      checkAnswers: string;
      clearAnswers: string;
      showSolutions: string;
      hideSolutions: string;
      seed: string;
      lockSeed: string;
      eligibleTerms: string;
      selectAll: string;
      clearSelection: string;
      onlyThis: string;
      noData: string;
      demoWarning: string;
      oposikReadonly: string;
      connectOposik: string;
      openInPlayer: string;
      openInGenerator: string;
      addToMagazine: string;
      approveForPrint: string;
      markReviewed: string;
      backToDraft: string;
      provisional: string;
    };
  }
> = {
  eu: {
    brand: 'Osahitz',
    nav: {
      home: 'Hasiera',
      studio: 'Tailerra',
      play: 'Jolastu',
      magazine: 'Aldizkaria',
      library: 'Liburutegia',
      newGame: 'Jolastu orain',
    },
    sections: {
      home: 'Hasiera',
      generator: 'Joko-tailerra',
      play: 'Jolastu',
      magazine: 'Aldizkariak',
      library: 'Liburutegia',
      vocabulary: 'Hiztegia',
      review: 'Berrikuspena',
      print: 'Inprimaketa',
    },
    roles: {
      creator: 'Sortzailea',
      student: 'Jokalaria',
    },
    difficulty: {
      oinarrizkoa: 'Lasaia',
      ertaina: 'Erronka',
      aurreratua: 'Aditua',
    },
    editorial: {
      approved: 'Inprimatzeko baimendua',
      reviewed: 'Berrikusia',
      pending: 'Berrikusteko zain',
      draft: 'Zirriborroa',
      blocked: 'Blokeatua',
    },
    common: {
      generate: 'Jokoa sortu',
      regenerate: 'Beste bat sortu',
      save: 'Liburutegian gorde',
      saved: 'Gordeta',
      duplicate: 'Bikoiztu',
      delete: 'Ezabatu',
      exportPdfStudent: 'PDF Jokalaria',
      exportPdfTeacher: 'PDF Soluzioak',
      exportWordStudent: 'Word Jokalaria',
      exportWordTeacher: 'Word Soluzioak',
      exportJson: 'JSON esportatu',
      importJson: 'JSON inportatu',
      previewInteractive: 'Taula interaktiboa',
      previewPrint: 'Inprimatzeko fitxa',
      studentSheet: 'Fitxa hutsik',
      teacherSheet: 'Soluzionarioa',
      checkAnswers: 'Egiaztatu',
      clearAnswers: 'Garbitu',
      showSolutions: 'Soluzioak',
      hideSolutions: 'Ezkutatu',
      seed: 'Hazia (erreproduzigarria)',
      lockSeed: 'Hazia mantendu',
      eligibleTerms: 'termino prest',
      selectAll: 'Guztiak hautatu',
      clearSelection: 'Garbitu',
      onlyThis: 'Hau bakarrik',
      noData: 'Ez dago materialik oraindik.',
      demoWarning: 'Demo bilduma (Osahitz konexiorik gabe)',
      oposikReadonly: 'Osahitz · Irakurtzeko soilik',
      connectOposik: 'Osahitz konektatu',
      openInPlayer: 'Jolastu orain',
      openInGenerator: 'Tailerrean editatu',
      addToMagazine: 'Aldizkarira gehitu',
      approveForPrint: 'Inprimatzeko onartu',
      markReviewed: 'Berrikusitzat jo',
      backToDraft: 'Zirriborrora itzuli',
      provisional: 'Sailkapen proposatua',
    },
  },
  es: {
    brand: 'Osahitz',
    nav: {
      home: 'Inicio',
      studio: 'Taller',
      play: 'Jugar',
      magazine: 'Revistas',
      library: 'Biblioteca',
      newGame: '¡Jugar ya!',
    },
    sections: {
      home: 'Inicio',
      generator: 'Taller de juegos',
      play: 'Jugar',
      magazine: 'Revistas',
      library: 'Biblioteca',
      vocabulary: 'Vocabulario',
      review: 'Revisión',
      print: 'Impresión',
    },
    roles: {
      creator: 'Modo taller',
      student: 'Modo juego',
    },
    difficulty: {
      oinarrizkoa: 'Relajado',
      ertaina: 'Desafío',
      aurreratua: 'Experto',
    },
    editorial: {
      approved: 'Autorizado para imprenta',
      reviewed: 'Revisado',
      pending: 'Pendiente de revisión',
      draft: 'Borrador',
      blocked: 'Bloqueado',
    },
    common: {
      generate: 'Crear partida',
      regenerate: 'Mezclar otra',
      save: 'Guardar en biblioteca',
      saved: 'Guardado',
      duplicate: 'Duplicar',
      delete: 'Eliminar',
      exportPdfStudent: 'PDF Jugador',
      exportPdfTeacher: 'PDF Soluciones',
      exportWordStudent: 'Word Jugador',
      exportWordTeacher: 'Word Soluciones',
      exportJson: 'Exportar JSON',
      importJson: 'Importar JSON',
      previewInteractive: 'Tablero jugable',
      previewPrint: 'Vista imprimible',
      studentSheet: 'Ficha para jugar',
      teacherSheet: 'Solucionario',
      checkAnswers: 'Comprobar',
      clearAnswers: 'Limpiar',
      showSolutions: 'Ver soluciones',
      hideSolutions: 'Ocultar',
      seed: 'Semilla reproducible',
      lockSeed: 'Fijar semilla',
      eligibleTerms: 'palabras listas',
      selectAll: 'Seleccionar todo',
      clearSelection: 'Limpiar',
      onlyThis: 'Solo este',
      noData: 'Todavía no hay partidas guardadas.',
      demoWarning: 'Colección demo (sin conexión Osahitz)',
      oposikReadonly: 'Osahitz · Solo lectura',
      connectOposik: 'Conectar Osahitz',
      openInPlayer: 'Probar partida',
      openInGenerator: 'Editar en taller',
      addToMagazine: 'Añadir a revista',
      approveForPrint: 'Aprobar para revista',
      markReviewed: 'Marcar revisado',
      backToDraft: 'Devolver a borrador',
      provisional: 'Clasificación sugerida',
    },
  },
};

export type GameMood = 'letters' | 'logic' | 'visual' | 'speed';
export type LearningSkill = 'recognition' | 'comprehension' | 'recall' | 'application';

export const LEARNING_SKILLS: Record<
  LearningSkill,
  { label_eu: string; label_es: string; desc_eu: string; desc_es: string }
> = {
  recognition: {
    label_eu: 'Aitorpena',
    label_es: 'Reconocimiento',
    desc_eu: 'Identifikatu eta sailkatu osasun-hitzak eta familiak.',
    desc_es: 'Identifica y agrupa términos y familias sanitarias.',
  },
  comprehension: {
    label_eu: 'Ulermena',
    label_es: 'Comprensión',
    desc_eu: 'Lotu definizioak, esanahiak eta erabilera-testuinguruak.',
    desc_es: 'Relaciona definiciones, significados y contextos de uso.',
  },
  recall: {
    label_eu: 'Berreskurapena',
    label_es: 'Recuperación',
    desc_eu: 'Gogoratu eta idatzi hitz zehatza oroimenetik.',
    desc_es: 'Recuerda y escribe el término exacto desde la memoria.',
  },
  application: {
    label_eu: 'Aplikazioa',
    label_es: 'Aplicación',
    desc_eu: 'Erabili euskara benetako egoera eta esamolde sanitarioetan.',
    desc_es: 'Aplica el euskera en diálogos y expresiones sanitarias reales.',
  },
};

export interface GameCatalogMeta {
  id: GameType;
  number: string;
  name_eu: string;
  name_es: string;
  tagline_eu: string;
  tagline_es: string;
  skill: LearningSkill;
  didacticGoal_eu: string;
  didacticGoal_es: string;
  estimatedMin: number;
  phase: 1 | 2 | 3;
  mood: GameMood;
  defaultCount: number;
  countOptions: number[];
  supportsPhrases: boolean;
  accentHex: string;
  softBgHex: string;
  motif: string;
}

const ALL_GAME_CATALOG: readonly GameCatalogMeta[] = Object.freeze([
  {
    id:'hitz_korapiloak',number:'16',name_eu:'Hitz Korapiloak',name_es:'Hitz Korapiloak',
    tagline_eu:'Askatu letra-korapiloak eta gurutzatu osasun-hitzak.',tagline_es:'Resuelve regiones de letras y descubre palabras sanitarias.',
    skill:'recall',didacticGoal_eu:'Berreskuratu osasun-hitzak definizioen eta letra-egituren bidez.',didacticGoal_es:'Recupera términos sanitarios apoyándote en definiciones y letras de cada región.',estimatedMin:6,
    phase:3,mood:'logic',defaultCount:4,countOptions:[4,7],supportsPhrases:false,accentHex:'#6D28D9',softBgHex:'#EDE9FE',motif:'knots',
  },
  {
    id: 'gurutzegrama',
    number: '01',
    name_eu: 'Gurutzegrama',
    name_es: 'Crucigrama',
    tagline_eu: 'Gurutzatu letrak, lotu pistak eta osatu taula osoa erritmo onean.',
    tagline_es: 'Cruza letras, encaja pistas y completa todo el tablero paso a paso.',
    skill: 'recall',
    didacticGoal_eu: 'Finkatu osasun-hiztegiaren ortografia eta oroimen aktiboa definizioetatik abiatuta.',
    didacticGoal_es: 'Afianza la ortografía y recuperación activa de vocabulario sanitario a partir de definiciones.',
    estimatedMin: 5,
    phase: 1,
    mood: 'letters',
    defaultCount: 10,
    countOptions: [8, 10, 12, 15],
    supportsPhrases: true,
    accentHex: '#0D7A82',
    softBgHex: '#E6F5F6',
    motif: 'grid',
  },
  {
    id: 'hitz_ezkutua', number: '13', name_eu: 'Hitz Ezkutua', name_es: 'Palabra oculta',
    tagline_eu: 'Asmatu bost letrako hitz bat sei saiakeratan.', tagline_es: 'Adivina una palabra de cinco letras en seis intentos.',
    skill: 'recall', didacticGoal_eu: 'Asmatu osasun-hitza sei saiakeratan. Jokatu berriro beste hitz batekin.', didacticGoal_es: 'Adivina una palabra sanitaria en seis intentos. Juega otra vez con una palabra diferente.', estimatedMin: 3,
    phase: 3, mood: 'letters', defaultCount: 5, countOptions: [5,6,7,8], supportsPhrases: false,
    accentHex: '#15805E', softBgHex: '#E6F6F0', motif: 'wordle',
  },
  {
    id: 'hitz_multzoak',
    number: '02',
    name_eu: 'Hitz Multzoak',
    name_es: 'Conexiones 4×4',
    tagline_eu: '16 fitxa nahastuta: aurkitu 4 talde ezkutuak hutsik egin gabe!',
    tagline_es: '16 fichas mezcladas: ¡descubre las 4 familias ocultas antes de fallar!',
    skill: 'recognition',
    didacticGoal_eu: 'Bereizi eta sailkatu terminoak arlo eta familia klinikoen arabera.',
    didacticGoal_es: 'Distingue y clasifica términos sanitarios según su familia y ámbito clínico.',
    estimatedMin: 4,
    phase: 2,
    mood: 'logic',
    defaultCount: 16,
    countOptions: [16],
    supportsPhrases: false,
    accentHex: '#E85D4A',
    softBgHex: '#FDECE9',
    motif: 'quad',
  },
  {
    id: 'hexahitz',
    number: '03',
    name_eu: 'Hexahitz',
    name_es: 'Panal de letras',
    tagline_eu: 'Osatu erlauntzaren petalo guztiak erdiko gaiaren inguruan.',
    tagline_es: 'Completa cada celda del panal alrededor del núcleo temático.',
    skill: 'recall',
    didacticGoal_eu: 'Berreskuratu espezialitate bereko terminoak erdiko ardatzaren inguruan.',
    didacticGoal_es: 'Recupera vocabulario de una misma especialidad alrededor de un núcleo temático.',
    estimatedMin: 5,
    phase: 3,
    mood: 'letters',
    defaultCount: 6,
    countOptions: [4, 5, 6],
    supportsPhrases: false,
    accentHex: '#D97706',
    softBgHex: '#FEF3C7',
    motif: 'hex',
  },
  {
    id: 'osasunmetro',
    number: '04',
    name_eu: 'Osasunmetro',
    name_es: 'Metro exprés',
    tagline_eu: 'Bidaiatu lineaz linea eta asmatu falta diren geltoki sekretuak.',
    tagline_es: 'Recorre las líneas de colores y descubre las estaciones ocultas.',
    skill: 'comprehension',
    didacticGoal_eu: 'Lotu arlo desberdinetako terminoak zubi lexikoen bidez.',
    didacticGoal_es: 'Conecta vocabulario de distintas áreas mediante términos puente.',
    estimatedMin: 5,
    phase: 3,
    mood: 'visual',
    defaultCount: 9,
    countOptions: [8, 9, 12],
    supportsPhrases: false,
    accentHex: '#2563EB',
    softBgHex: '#E8F0FE',
    motif: 'metro',
  },
  {
    id: 'hitzkodea',
    number: '05',
    name_eu: 'Hitzkodea',
    name_es: 'Código secreto',
    tagline_eu: 'Asmatu hitzak, bildu letra giltzarriak eta desblokeatu kodea.',
    tagline_es: 'Resuelve cada fila, extrae las letras clave y descifra el código final.',
    skill: 'comprehension',
    didacticGoal_eu: 'Ulertu definizio klinikoak eta berreskuratu dagokien terminoa zehaztasunez.',
    didacticGoal_es: 'Comprende definiciones clínicas y deduce cada término hasta descifrar la clave.',
    estimatedMin: 5,
    phase: 2,
    mood: 'letters',
    defaultCount: 6,
    countOptions: [5, 6, 7, 8],
    supportsPhrases: false,
    accentHex: '#7C3AED',
    softBgHex: '#F3EEFF',
    motif: 'code',
  },
  {
    id: 'hitzsudokua',
    number: '06',
    name_eu: 'Hitzsudokua',
    name_es: 'Sudoku 4×4',
    tagline_eu: 'Logika purua euskaraz eta gaztelaniaz: ez errepikatu errenkadetan!',
    tagline_es: 'Lógica bilingüe rápida: ¡sin repetir ningún concepto en fila ni caja!',
    skill: 'recognition',
    didacticGoal_eu: 'Aitortu baliokidetasun elebidunak logika bidez.',
    didacticGoal_es: 'Reconoce equivalencias bilingües mediante lógica.',
    estimatedMin: 4,
    phase: 3,
    mood: 'logic',
    defaultCount: 4,
    countOptions: [4],
    supportsPhrases: false,
    accentHex: '#15805E',
    softBgHex: '#E6F6F0',
    motif: 'sudoku',
  },
  {
    id: 'hitzeraikuntza',
    number: '07',
    name_eu: 'Hitzeraikuntza',
    name_es: 'Rompecabezas',
    tagline_eu: 'Hartu zati solteak eta muntatu esamolde osoak piezak ahokatuz.',
    tagline_es: 'Toma las piezas sueltas y encaja expresiones completas como un puzle.',
    skill: 'application',
    didacticGoal_eu: 'Eraiki hitz elkartuak eta esamolde sanitarioak egitura zuzenean.',
    didacticGoal_es: 'Construye compuestos y expresiones sanitarias respetando su estructura.',
    estimatedMin: 5,
    phase: 2,
    mood: 'logic',
    defaultCount: 6,
    countOptions: [4, 6, 8],
    supportsPhrases: true,
    accentHex: '#EA580C',
    softBgHex: '#FFEDD5',
    motif: 'blocks',
  },
  {
    id: 'aditz_zirkuitua',
    number: '08',
    name_eu: 'Aditz Zirkuitua',
    name_es: 'Circuito de verbos',
    tagline_eu: 'Konektatu bikote egokiak eta piztu zirkuitu osoa hutsegiterik gabe.',
    tagline_es: 'Conecta cada pareja con su acción exacta para cerrar el circuito.',
    skill: 'application',
    didacticGoal_eu: 'Lotu izenak eta aditzak osasun-kolokazio naturaletan.',
    didacticGoal_es: 'Combina sustantivos y verbos en colocaciones sanitarias naturales.',
    estimatedMin: 5,
    phase: 3,
    mood: 'speed',
    defaultCount: 6,
    countOptions: [5, 6, 8],
    supportsPhrases: true,
    accentHex: '#0284C7',
    softBgHex: '#E0F2FE',
    motif: 'circuit',
  },
  {
    id: 'hitzizarrak',
    number: '09',
    name_eu: 'Hitzizarrak',
    name_es: 'Constelaciones',
    tagline_eu: 'Lotu izar-hitzak mapa galaktikoan eta argitu konstelazio bakoitza.',
    tagline_es: 'Une las estrellas del mapa para iluminar cada constelación oculta.',
    skill: 'recognition',
    didacticGoal_eu: 'Taldekatu eremu semantiko bereko osasun-kontzeptuak.',
    didacticGoal_es: 'Agrupa conceptos sanitarios pertenecientes al mismo campo semántico.',
    estimatedMin: 4,
    phase: 3,
    mood: 'visual',
    defaultCount: 8,
    countOptions: [6, 8, 10],
    supportsPhrases: false,
    accentHex: '#6D28D9',
    softBgHex: '#EDE9FE',
    motif: 'stars',
  },
  {
    id: 'hitzlabirintoa',
    number: '10',
    name_eu: 'Hitzlabirintoa',
    name_es: 'Laberinto',
    tagline_eu: 'Aurkitu irteeratik helmugara doan bide bakarra tranpetan erori gabe.',
    tagline_es: 'Traza el único camino seguro desde la salida hasta la meta.',
    skill: 'recognition',
    didacticGoal_eu: 'Bereizi espezialitate jakin bateko terminoak distraigarrietatik.',
    didacticGoal_es: 'Discrimina términos de una especialidad frente a distractores.',
    estimatedMin: 4,
    phase: 3,
    mood: 'visual',
    defaultCount: 16,
    countOptions: [16, 25],
    supportsPhrases: false,
    accentHex: '#059669',
    softBgHex: '#D1FAE5',
    motif: 'maze',
  },
  {
    id: 'osasun_roskoa',
    number: '11',
    name_eu: 'Osasun Erroska',
    name_es: 'El Rosco',
    tagline_eu: 'Biratu gurpila letroz letra eta osatu erroska osoa berdez!',
    tagline_es: '¡Gira la rueda letra por letra y enciende todo el rosco en verde!',
    skill: 'recall',
    didacticGoal_eu: 'Indartu hiztegiaren berreskurapen azkarra hasierako letraren arabera.',
    didacticGoal_es: 'Entrena la recuperación ágil de vocabulario sanitario a partir de la inicial.',
    estimatedMin: 5,
    phase: 3,
    mood: 'speed',
    defaultCount: 12,
    countOptions: [8, 12, 16],
    supportsPhrases: false,
    accentHex: '#DB2777',
    softBgHex: '#FCE7F3',
    motif: 'rosco',
  },
  {
    id: 'osasun_espedientea',
    number: '12',
    name_eu: 'Espedientea',
    name_es: 'Caso misterioso',
    tagline_eu: 'Jarri detektibe-txapela eta argitu fitxa misteriotsuaren zati guztiak.',
    tagline_es: 'Ponte la lupa de detective y descifra todas las pistas del expediente.',
    skill: 'application',
    didacticGoal_eu: 'Aplikatu terminologia testuinguru dokumental eta esaldi sanitarioetan.',
    didacticGoal_es: 'Aplica terminología sanitaria en frases y documentación asistencial.',
    estimatedMin: 5,
    phase: 3,
    mood: 'logic',
    defaultCount: 4,
    countOptions: [3, 4, 5],
    supportsPhrases: true,
    accentHex: '#B45309',
    softBgHex: '#FEF3C7',
    motif: 'dossier',
  },
  {
    id: 'hitz_loturak', number: '14', name_eu: 'Hitz Loturak', name_es: 'Dominó lingüístico',
    tagline_eu: 'Lotu hitzak eta definizioak kate bakarrean.', tagline_es: 'Encadena términos y definiciones en un dominó.',
    skill: 'comprehension', didacticGoal_eu: 'Lotu definizio bakoitza dagokion termino zehatzarekin.', didacticGoal_es: 'Asocia cada definición en euskera con su término sanitario exacto.', estimatedMin: 4,
    phase: 3, mood: 'logic', defaultCount: 6, countOptions: [4,6,8], supportsPhrases: true,
    accentHex: '#0D7A82', softBgHex: '#E6F5F6', motif: 'domino',
  },
  {
    id: 'kontsulta', number: '15', name_eu: 'Kontsulta', name_es: 'Consulta sanitaria',
    tagline_eu: 'Landu osasun-arloko komunikazioa benetako esamoldeekin.', tagline_es: 'Practica la comunicación sanitaria con expresiones documentadas.',
    skill: 'application', didacticGoal_eu: 'Aukeratu eta barneratu komunikazio-esaldi egokiak pazientearen arretan.', didacticGoal_es: 'Elige e interioriza frases de comunicación profesional en consulta sanitaria.', estimatedMin: 7,
    phase: 3, mood: 'speed', defaultCount: 12, countOptions: [3,4,6,12], supportsPhrases: true,
    accentHex: '#2563EB', softBgHex: '#E8F0FE', motif: 'consultation',
  },
]);

/** Temporarily withdrawn games remain readable in legacy files, but are never offered. */
export const GAME_CATALOG: readonly GameCatalogMeta[] = Object.freeze(ALL_GAME_CATALOG
  .filter(game => !['hitz_multzoak','osasun_espedientea','aditz_zirkuitua', 'hitzsudokua', 'hitzlabirintoa', 'hexahitz', 'osasunmetro', 'hitzizarrak'].includes(game.id))
  .sort((a,b)=>a.id==='hitz_korapiloak'?1:b.id==='hitz_korapiloak'?-1:0)
  .map((game, index) => ({ ...game, number: String(index + 1).padStart(2, '0') })));
/** Extra layouts remain available for the print studio, not the online carousel. */
export const PRINT_GAME_CATALOG: readonly GameCatalogMeta[] = Object.freeze([
  ...GAME_CATALOG.filter(game => !['hitz_ezkutua','hitz_korapiloak'].includes(game.id)),
  ...ALL_GAME_CATALOG.filter(game => ['hexahitz', 'osasunmetro', 'hitzizarrak'].includes(game.id)),
]);
export function isAvailableGame(type: GameType): boolean {
  return GAME_CATALOG.some(game => game.id === type);
}

export function getGameMeta(type: GameType): GameCatalogMeta {
  return GAME_CATALOG.find((g) => g.id === type) || ALL_GAME_CATALOG.find((g) => g.id === type) || GAME_CATALOG[0];
}
