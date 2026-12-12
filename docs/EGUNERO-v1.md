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
- El tablero y los motores se cargan bajo demanda. La portada mantiene un CTA funcional durante la carga de la tarjeta enriquecida.

## Antes de una modalidad competitiva

Programar y publicar instantáneas diarias inmutables (revisión editorial, calendario, identificador, fechas de vigencia), añadir persistencia multi-dispositivo autenticada con RLS, puntuaciones comprobables por servidor, y clasificación opcional. La puntuación de V1 es local y recreativa; no es apta para una clasificación pública resistente a manipulación. Evaluar duración real, abandono por prueba, frecuencia de retorno y errores de vocabulario antes de ampliar dificultad o añadir nuevos minijuegos.
