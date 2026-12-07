# OSAHITZ — contrato de datos para la línea lingüística

La migración de Oposik `20261206071707_osahitz_daily_wordle_and_kontsulta` está aplicada en el proyecto Oposik. Las dos tablas son nuevas: no cambian `osasun_entries`, `osasun_items`, `osasun_sources`, `osasun_evidence` ni los contenidos de otros productos. La aplicación solo tiene permisos SELECT, mediante RLS. El usuario editorial utiliza el entorno autorizado de administración; nunca se entrega service_role al navegador.

## Hitz Ezkutua: public.osahitz_wordle_daily

- `play_date`: fecha ISO YYYY-MM-DD, clave primaria. Día de Europe/Madrid.
- `entry_code`: FK al código real en osasun_entries. La entrada debe permanecer publicada para que el reto se vea.
- `word_eu`: lema sin espacios ni guiones, exactamente 5 letras A–Z (mayúsculas o minúsculas), desde el 7 de diciembre de 2026. Evitar siglas, formas flexionadas injustificadas y erratas.
- `definition_eu`: definición revisada, completa, que no contenga la solución.
- `meaning_es`: equivalente en castellano revisado.
- `status`: draft (por defecto), review, approved, published o blocked.
- `reviewed_at`: fecha real de revisión; `review_note`: explicación del control editorial (obligatorios para published).

El calendario debe tener una única palabra por fecha. Recomendada la planificación de 365 fechas sin repetir palabras, solo cuando exista material validado. No utilizar el estado publicado del diccionario como prueba automática de auditoría independiente. Congelar el lema, definición y traducción al publicar: no modificar el reto activo. Si hay una incidencia lingüística, bloquear el reto y comunicarla antes de cambiar la solución. El guard de base de datos impide cambiar o borrar la solución publicada de hoy o días pasados: se permite bloquearla sin alterar el contenido. RLS solo devuelve la fila publicada de hoy, nunca las futuras. La aplicación no inventa un Wordle alternativo cuando no hay fila.

Desde WORDLE_5_016 hay dos conjuntos diferentes. Las soluciones diarias se seleccionan exclusivamente entre fichas sanitarias con `metadata.wordle_role = clinical_candidate` y estado publicado; la función de guardia de Supabase rechaza nuevas publicaciones que no cumplan la clasificación. La clasificación es editorial, no equivale a auditoría independiente: cada definición y traducción del calendario se revisa antes de publicar. Las fechas ya publicadas de hoy y del pasado siguen congeladas. Los nuevos lotes de fichas sanitarias requieren clasificación explícita antes de entrar al calendario.

Los intentos admitidos son la unión del catálogo publicado elegible y una lista general de cinco letras atestiguadas en Euskal WordNet. Esta lista independiente no se añade al diccionario sanitario, no tiene fechas, y nunca genera una solución. Una entrada no admitida no consume intentos. No se suprimen caracteres dentro del validador para fabricar palabras. Se excluyeron los lemas marcados en revisión específica al preparar la lista externa y no se reintroducen entradas bloqueadas/archivadas presentes en el corpus. La ampliación conserva el conjunto publicado previo y la restauración de partidas.

Fuente general: Euskal WordNet (EusWN), IXA, UPV/EHU, Multilingual Central Repository. Pociello, E., Agirre, E. y Aldezabal, I. (2010). Methodology and construction of the Basque WordNet. Language Resources and Evaluation 45(2), 121–142. Distribuido por Open Multilingual WordNet: Francis Bond y Ryan Foster (2013), Linking and extending an open multilingual wordnet, ACL 2013, 1352–1362. [Proyecto original](https://adimen.ehu.eus/web/MCR) · [fichero fuente](https://github.com/omwn/omw-data/blob/main/wns/mcr/wn-data-eus.tab) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Blob fuente ac7f259060e6ff06e39998e2232aa9a12f053330. Se extrajeron 1498 lemas únicos de cinco letras mediante filtro literal y se incorporaron 1483 tras excluir las fichas marcadas en revisión específica. Transformación: deduplicación, mayúsculas y ordenación. No se generan flexiones ni se copian definiciones. No se considera que WordNet sustituya a la comprobación normativa de Euskaltzaindia.

La primera versión guarda intentos y resultados localmente, sin cuenta. Es un reto de aprendizaje, no una competición antifraude; el cliente conoce la solución del día. No almacenar identificadores de pacientes.

## Kontsulta: public.osahitz_kontsulta_scenarios

Cada fila es una situación comunicativa reutilizable, no una pregunta de conocimientos clínicos. Campos:
- `code`: identificador editorial único y estable (p. ej. KNT- prefijo + número).
- `specialty_code`: código real de osasun_specialties.
- `source_code`: código real de osasun_sources. `source_item_code`: opcional, referencia a osasun_items si se deriva de uno existente.
- `source_title`, `source_locus`, `source_url`: fuente verificable, título exacto, página o apartado y enlace HTTPS. Comprobar condiciones de reutilización. No atribuir una redacción propia a la fuente como cita literal.
- `origin`: literal, adapted u original_from_source.
- `title_eu`, `title_es`, `context_eu`, `context_es`, `objective_eu`, `objective_es`: contenido bilingüe.
- `level`: A2, B1, B2, C1 o C2.
- `turns`: JSONB de turnos ordenados (mínimo 2 al publicar; máximo 30 para el lector). Cada turno contiene **id**, **role** (professional/patient/family/other), **speaker_eu**, **speaker_es**, **text_eu**, **text_es**. Todos son textos no vacíos; IDs únicos dentro del diálogo.
- `tasks`: JSONB de actividades seleccionadas editorialmente (1–12 al publicar). Cada tarea contiene **id**, **target_turn_id**, **prompt_eu**, **prompt_es**, **options** (exactamente tres objetos con id y text_eu), **correct_option_id**, **explanation_eu**, **explanation_es**. El turno objetivo debe ser profesional, no el primero. La opción correcta debe coincidir exactamente con text_eu del turno objetivo. Los distractores deben ser plausibles como lenguaje, pero no cumplir el objetivo comunicativo; evitar opciones clínicas peligrosas o ambiguas. IDs y textos de opciones únicos.
- `entry_codes`: lista de códigos del diccionario relacionados; utilizar códigos reales publicados cuando existan.
- `status`: draft / review / approved / published / blocked. `reviewed_at`, `review_note`, `reuse_checked`: al publicar deben acreditar revisión y reutilización.

No añadir diálogos sin comprobar fuente, contexto, traducción, pertinencia, nivel y validez de distractores. No usar casos de pacientes reales. Los registros incompletos pueden quedar en borrador, con arrays vacíos. La migración adicional osahitz_validate_activity_payloads verifica los turnos, tareas y opciones al publicar. Los datos que no cumplen el esquema no se publican ni se muestran. La app solo consume publicados; no copia automáticamente los 26 diálogos en borrador ni las colocaciones del corpus anterior.

## Estado inicial

Las dos tablas se crearon vacías. La preparación y publicación de materiales reales pertenece exclusivamente a la línea lingüística. Los tests del repositorio utilizan fixtures sintéticos separados, nunca insertados en Supabase.
