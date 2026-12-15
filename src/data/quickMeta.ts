export const extras=[
  {id:'soup',name_eu:'Letra-zopa',name_es:'Sopa de letras',skill:'recognition',estimatedMin:1,
   tagline_eu:'Aurkitu hiru hitz 6 × 6 laukian.',tagline_es:'Encuentra tres palabras en un tablero de 6 × 6.'},
  {id:'rebus',name_eu:'Hieroglifoak',name_es:'Jeroglíficos',skill:'recall',estimatedMin:1,
   tagline_eu:'Lotu irudiak eta osatu esaldia.',tagline_es:'Combina las pistas de la imagen y completa la frase.'},
] as const;
export type Extra=typeof extras[number]['id'];
export type Quick=Extra|'word';
