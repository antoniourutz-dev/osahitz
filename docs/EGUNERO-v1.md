# Osahitz Egunero · V1

Reto diario bilingüe EU/ES de cuatro pruebas, diseñado para 2–3 minutos sin cuenta ni cronómetro obligatorio.
Ruta: `?section=daily`, acceso protagonista de Inicio. Los juegos individuales siguen intactos.

## Secuencia y reglas

1. Hitza asmatu: cinco letras y cinco intentos. Reutiliza la solución de la tabla diaria de Wordle y su diccionario validado; los intentos del modo Egunero son independientes del Wordle original. 25 puntos al acertar en el primer intento, −4 por cada intento anterior, −3 si se usa la pista de definición. Los intentos no admitidos o repetidos no consumen turno.
2. Irudi-gurutzegrama: dos lemas de 4–7 letras cruzados, con imágenes de Health Icons CC0 de Iruditegia. Evita pistas contextuales o alternativas de igual longitud que puedan hacer ambigua la cuadrícula. Crédito parcial según número de palabras exactas.
3. Kontsulta: una tarea publicada, seleccionada con su conversación anterior, objetivo, tres opciones, explicación y fuente. Se priorizan diálogos breves. Es aprendizaje lingüístico, no una decisión clínica.
4. Lotu bikoteak: tres imágenes y tres términos sin coincidencias ambiguas; se pueden corregir los emparejamientos antes de comprobar. Crédito parcial.

Todas las pruebas valen hasta 25 puntos; se puede omitir una (0 puntos). Cada una explica la respuesta antes de avanzar. Resultado /100, desglose, racha de días completados, récord y copia de un resumen sin soluciones.

## Datos y fiabilidad

- Fecha Europe/Madrid; semilla común por fecha y versión, independiente del idioma y del orden de entradas. La selección se genera con el corpus publicado, no con textos inventados.
- Si falta la palabra diaria, una pregunta de Kontsulta publicada o material visual compatible, se informa y se permite reintentar. No se reutilizan palabras pasadas ni se simulan publicaciones. El diario individual permanece disponible.
- Guarda el borrador y resultado por fecha en `localStorage`, separado de otras partidas, sin registro. Conserva respuestas y racha en el mismo navegador; bloqueo de reanudación de rondas finalizadas y reconciliación entre pestañas. No modifica Supabase.
- Los retos se generan de la misma manera para usuarios con el mismo corpus publicado. Si se modifica el contenido durante el día y cambia el identificador del reto, un borrador no se califica contra material diferente: se reinicia con aviso. Los resultados ya completados se preservan.
- El tablero y los motores se cargan bajo demanda. La portada incluye la acción de inicio y carga el tablero bajo demanda.

## Antes de una modalidad competitiva

Programar y publicar instantáneas diarias inmutables (revisión editorial, calendario, identificador, fechas de vigencia), añadir persistencia multi-dispositivo autenticada con RLS, puntuaciones comprobables por servidor, y clasificación opcional. La puntuación de V1 es local y recreativa; no es apta para una clasificación pública resistente a manipulación. Evaluar duración real, abandono por prueba, frecuencia de retorno y errores de vocabulario antes de ampliar dificultad o añadir nuevos minijuegos.

## Integración en la práctica profesional

- Egunero es la acción principal de Inicio y Juegos. El acceso a la palabra suelta conserva sus seis intentos y su guardado independiente. La palabra coincide y no se utiliza para competir.
- Se puede continuar en el mismo navegador y dominio. Los resultados incluyen la última intervención y su respuesta modelo, junto con enlaces a los términos del día. Al día siguiente la respuesta está plegada para practicar de memoria. Las sesiones antiguas sin resumen muestran su puntuación original.
- Los días finalizados se unen al calendario de práctica sin duplicar fechas. Progreso muestra los últimos siete días, racha y récord. Los puntos sobre 100 son independientes de los de las partidas individuales. No hay envío automático de resultados.
- Solo los aciertos del crucigrama pueden aportar recuperación léxica, respetando los intervalos. La palabra con retroalimentación y las parejas se consideran reconocimiento. La conversación no acredita dominio automático de sus términos. No se asigna evidencia a una prueba omitida.
- El historial del reto se guarda por fecha en este dispositivo. La copia general de progreso no incluye estos borradores ni su historial. No se migra el almacenamiento entre dominios de Vercel.

## Práctica posterior y colección

El resultado y Progreso ofrecen sesiones de hasta cinco palabras. Se guardan en este navegador los códigos de los fallos, omisiones y palabra resuelta con ayuda. Los pendientes tienen prioridad sobre el perfil elegido. Las palabras nuevas usan áreas del catálogo con asignaciones no provisionales. Son siete filtros de práctica, incluido el general, sin acreditación por especialidad. Cada término pasa de traducción e inicial a inicial y luego definición sola. Un fallo vuelve una vez en la sesión y al día siguiente. Un acierto en otro día amplía el intervalo a 1, 3 o 7 días. La clave local osahitz_practice_v1 queda fuera de las copias generales. Una conversación fallida permite evocar la respuesta del día, sin puntuarla.

La voz es sintética y opcional. Se prioriza una voz local en euskera y una voz de red puede depender del proveedor del navegador. Se conserva el diálogo escrito. Los sonidos de ronda respetan la preferencia del juego y las transiciones respetan movimiento reducido. La colección utiliza Health Icons del catálogo y los hitos de 1, 3, 7, 14 y 30 retos y 90 puntos. El PNG se genera localmente sin pistas ni respuestas.

## Integración opcional de ligas, desactivada

No se ha elegido alojamiento. El adaptador de referencia usa PostgreSQL con Auth y RPC compatibles con Supabase. No hay migraciones automáticas. Para un piloto futuro en un entorno dedicado, separado del catálogo de lectura, se prevén estos pasos.

1. Revisar y aplicar manualmente integrations/leagues/schema.sql en el proyecto vacío. Configurar acceso por correo con código OTP (plantilla con `{{ .Token }}`). Verificar la política de correo y las invitaciones con dos cuentas de prueba.
2. En un proceso de confianza con Node 24, configurar VITE_OPOSIK_SUPABASE_URL y VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY de lectura, VITE_LEAGUE_URL y LEAGUE_SERVER_KEY del proyecto de liga. La última es exclusiva del servidor. Programar `node --import tsx scripts/publish-egunero.mts` tras publicar el contenido diario en horario Europe/Madrid. Reintentar si falta material. La edición del día es inmutable. Evitar cambios de catálogo que alteren el identificador durante la jornada.
3. Solo tras validar el piloto, compilar el cliente con las dos variables del catálogo, VITE_LEAGUE_URL (HTTPS) y VITE_LEAGUE_PUBLIC_KEY. Sin ellas no aparece el panel. Nunca incluir la clave de servidor en Vite.
4. El usuario envía sus respuestas expresamente por grupo. El servidor recalcula y conserva una puntuación por cuenta y fecha. Cada grupo ve solo sus envíos. La semana suma desde el lunes y los equipos se ordenan por la media de puntos acumulados de participantes activos. Las bajas de miembros eliminan sus envíos al grupo, no la puntuación común. El creador puede renovar el código, no abandonar su propia liga.
5. Antes de competir oficialmente, validar pertenencias y normas de equipo, definir moderación, bajas, conservación de datos y límites de envío. Los nombres de equipos son declarados por los usuarios. El recálculo no acredita que se hayan enviado todos los intentos o pistas ni impide consultar soluciones en el cliente. Para mayor garantía, gestionar intentos, pistas y soluciones en servidor desde el inicio de la ronda.

Verificación local sin datos de usuarios ni servidor externo con `npm run lint && npm run build && npm test`. Para probar el SQL, instalar @electric-sql/pglite como dependencia temporal de desarrollo y ejecutar `node scripts/check-leagues.mjs` en la raíz. La prueba simula Auth en PostgreSQL desechable y no valida la entrega de correo ni la red de un proveedor real.
