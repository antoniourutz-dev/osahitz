# Osahitz · Osasun Jokoak Studio

Juegos de vocabulario sanitario en euskera, con traducción castellana independiente, juego interactivo y material imprimible.

## Desarrollo

Entorno verificado: Node.js 24.22.3 y Bun 1.4.5. El repositorio utiliza `bun.lock`; instala las versiones de ese archivo:

```bash
bun install --frozen-lockfile
bun run dev
```

Para verificar cambios:

```bash
bun run lint
bun run test
bun run build
```

`lint` comprueba TypeScript. `test` ejecuta las pruebas con Node y `tsx`. No se necesita una clave de Gemini para los generadores: son deterministas.

## Conexión con Oposik

Copia `.env.example` a `.env.local` y configura la URL de Supabase y su clave pública/publicable:

```dotenv
VITE_OPOSIK_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

La conexión del cliente es de lectura. Las políticas del proyecto determinan qué contenido publicado puede recibir. No deben utilizarse claves secretas o `service_role` en el cliente.

Cuando la conexión no está configurada, la aplicación utiliza el corpus de demostración identificado como tal. Los materiales auxiliares ausentes no se completan con ejemplos inventados: Circuito de verbos muestra su disponibilidad según las colocaciones publicadas y segmentadas que recibe.

## Contrato de vocabulario

- `lemma_eu`: respuesta o término.
- `definition_eu`: definición en euskera; los valores nulos del origen se normalizan a una cadena vacía al cargar.
- `meaning_es`: traducción castellana.

Los juegos basados en definiciones necesitan una definición no vacía que no revele la respuesta. El nivel básico no cambia el idioma de la pista. Los nuevos juegos guardan `definition_eu` y `translation_es` por separado; `clue` mantiene compatibilidad con el formato anterior.

La revisión editorial del 06/12/2026 está en `reviews/lexicon-eu-2026-12-06.json`: ocho correcciones con texto anterior, texto nuevo, motivo y fuentes. Los SQL adyacentes permiten aplicarlas o revertirlas con comprobación del estado anterior, sin cambiar lemas, traducciones, publicación, evidencias originales ni RLS. No se debe ejecutar de nuevo el SQL de aplicación si la revisión ya está aplicada. La base compartida conserva el historial en `metadata.osahitz_definition_reviews`; esto no supone una validación clínica independiente.

Para cribar un volcado de entradas sin modificarlo: `node --import tsx scripts/auditLexicon.ts entradas.json informe.json`. Detecta definiciones vacías, lemas con números, colisiones al normalizar y definiciones compartidas. Los sinónimos y las variantes son candidatos de revisión, no errores automáticos. El cribado de las 4.700 entradas no equivale a una auditoría semántica manual completa. Los crucigramas excluyen expresiones con números porque sus casillas solo admiten letras; el diccionario y los ejercicios de texto conservan las formas completas. Las partidas guardadas mantienen su instantánea; para usar las definiciones corregidas hay que generar una nueva partida.

En modo `eu`, pantalla y documentos muestran la definición en euskera. La traducción puede consultarse como ayuda. El modo `bilingual` añade la traducción de forma explícita al material impreso. El idioma de los menús no cambia por sí solo el idioma de aprendizaje.

## Edición, documentos y persistencia

Editar una pista devuelve el juego a revisión. Los cuadernos exprés se crean pendientes; generar un juego no acredita su revisión lingüística. Los exportadores vuelven a validar el contenido y las exportaciones individuales pendientes se identifican como borradores.

La biblioteca se guarda localmente en el navegador. Las importaciones comprueban el esquema y el contenido completo antes de realizar una única escritura de juegos y revistas. Los errores de persistencia se comunican a la interfaz. Las claves antiguas se leen como respaldo hasta la primera escritura del formato conjunto.

Los juegos antiguos que dependían de una traducción para suplir una definición vacía necesitan regenerarse o editarse antes de exportar. Los enlaces de reto nuevos conservan la configuración y verifican las huellas del corpus y del tablero. Si una versión o el vocabulario cambian, se informa de la incompatibilidad en lugar de generar silenciosamente otra partida.

## Pruebas de regresión

La suite incluye los casos reales que motivaron las correcciones: definiciones nulas y pistas solo en castellano, paginación superior a 8.000 relaciones, filtros editoriales, ensamblaje con guiones y fragmentos, sincronización de cruces, ayudas y progreso, importación atómica, fallos de almacenamiento, posiciones de extracción en Word y paginación efectiva del índice PDF.

Las pruebas con corpus demo no sustituyen la revisión lingüística de las definiciones ni una comprobación del material antes de su uso editorial.


## OSAHITZ LEXIKO · primera entrega para alumnos (PR #2)

- **Diccionario / Hiztegia** se encuentra en la navegación principal (fuera de Herramientas editoriales).
- Busca por lema vasco, traducción castellana, definiciones y acepciones; admite mayúsculas y búsquedas sin tildes.
- Filtra por especialidad y subespecialidad. Las asignaciones sugeridas aparecen marcadas con `*`; las bloqueadas y rechazadas no se muestran.
- Las fichas separan `lemma_eu`, `definition_eu` y `meaning_es`, incluyen fuentes y contextos disponibles.
- **Guardar palabra** conserva marcadores localmente en el navegador; es independiente de haber resuelto una palabra en un juego.
- El acceso al crucigrama del ámbito abre una partida para practicar. La cuenta autorizada puede editarla en el taller desde el ordenador.
- El generador permite seleccionar varias especialidades y combinarlas. Las especialidades concretas sustituyen los ocho grandes grupos. El contador de palabras aptas responde a los filtros del juego.
- Cuando no hay suficientes candidatos o no puede formarse una cuadrícula conectada, se muestra un error: el motor no toma palabras de otras especialidades.
- El diccionario funciona sobre el mismo `CorpusSnapshot` que los motores. Oposik requiere la URL y una clave publicable; si faltan, se muestra un corpus demo claramente señalado.
- El panel editorial anterior sigue separado bajo **Herramientas editoriales > Vocabulario y Oposik**.
- Pruebas nuevas: `tests/lexikoCore.test.ts`; CI en `.github/workflows/verify.yml`. La revisión visual y las pruebas de CI son necesarias antes de fusionar.


## Filtros de estudio compartidos y búsqueda avanzada

- Los alumnos eligen entre Todas las palabras y 12 ámbitos de estudio. Las 53 raíces de Oposik se conservan; las subespecialidades se muestran solo al afinar un ámbito. Se preservan también los ocho grupos históricos para los retos y configuraciones anteriores.
- Diccionario: `osas*` (empieza por), `*tze` (termina en), `*odol*` (contiene), `h?tz` (una letra), `"azkura"` (coincidencia exacta). Los comodines se aplican al lema y a la traducción, no a las definiciones. Puede seleccionarse Euskara, Castellano o ambos.
- El taller permite combinar varios ámbitos. Los juegos y cuadernos nunca amplían el ámbito a todo el corpus cuando no hay candidatos suficientes. El tablero anterior queda intacto si falla una nueva partida.
- El PDF, Word y vista imprimible usan las etiquetas de ámbito almacenadas con la configuración de cada juego.
- Esta agrupación de presentación no modifica ni aprueba las asignaciones editoriales de Oposik; las entradas sin relaciones válidas siguen accesibles en Todas las palabras.

## Diccionario y accesibilidad

- EU | ES | EU/ES selecciona exclusivamente el idioma de búsqueda. El control usa radios nativos con nombres bilingües, flechas de teclado y foco visible; no cambia el idioma de la interfaz ni las pistas.
- Los ejemplos clicables rellenan la consulta conservando el idioma y los filtros. «Limpiar filtros» restablece la búsqueda y devuelve el foco al campo.
- La especialidad concreta activa queda desplegada en el selector compartido. La navegación usa una segunda fila desplazable también en tabletas y anuncia la sección actual.
- El álbum permite mostrar más de 48 palabras. Inicio y álbum usan botones de selección con estado accesible; hay enlace para saltar al contenido e indicación de carga del vocabulario.
- Regresiones de búsqueda, control de idioma y especialidad visible: `tests/dictionaryUx.test.ts`.

## Publicación en Vercel

Las fichas PDF, Word y la vista imprimible usan la marca Osahitz, banda de cabecera y título centrado. La salida editorial utiliza turquesa; blanco y negro sigue disponible. El crucigrama impreso omite las instrucciones sobre acentos, incluso en partidas guardadas antiguas. Los avisos de borrador, definiciones EU, traducciones separadas y soluciones exclusivas del docente se conservan. El panal muestra el ámbito completo en varias líneas y admite selección con teclado; el circuito de verbos explica la falta de colocaciones publicadas aptas sin sustituirlas por material inventado.

`vercel.json` establece Vite, salida `dist`, instalación desde `bun.lock` y las tres comprobaciones previas: TypeScript, pruebas y compilación. El proyecto utiliza Node.js 24 y Bun 1.4.5. GitHub Actions también verifica cada actualización de `main`.

Configura `VITE_OPOSIK_SUPABASE_URL` y `VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY` en los entornos correspondientes de Vercel antes de compilar. Solo se utiliza una clave pública/publicable y las lecturas siguen sujetas a RLS. Sin configuración, se indica el modo demo. No se requieren claves de Gemini.

La conexión Git de Vercel despliega la rama de producción; una integración en GitHub no demuestra por sí sola que la web esté publicada. Comprueba el estado READY, el SHA del despliegue y la URL pública. AI Studio mantiene su ciclo independiente.
