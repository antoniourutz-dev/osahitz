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
