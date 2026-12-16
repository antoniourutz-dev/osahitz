# Osahitz en producción

La portada, el catálogo y el diccionario están abiertos. Para jugar se necesita un código del centro y un apodo único en toda la plataforma. Los códigos de la convocatoria se reparten por separado. El acceso es de participación voluntaria y no verifica la identidad laboral. Los códigos son invitaciones de grupo. No se debe compartir información personal ni de pacientes.

## Sesión y puntuación

Cada dispositivo tiene su propia cookie HttpOnly. Para entrar desde cualquier equipo se usan el código del centro y el apodo. Si el apodo está libre, se pide confirmar el alta. Cualquier persona que conozca los dos datos puede usar ese perfil y jugar su reto. Solo Lumi necesita además una contraseña de 10 a 128 caracteres, que establece pulsando su apodo desde la sesión original. Antes de dejar un equipo compartido hay que cerrar la sesión desde el perfil.

El progreso se carga al iniciar la aplicación. Los cambios se guardan por sección en la cuenta. Las jugadas verificadas se guardan por separado. Los borradores de práctica se mantienen en memoria. Aplica devices.sql después de partidas.sql y luego access.sql y conserva la clave de la liga, que se usa al derivar las contraseñas.

Solo cuenta el primer resultado del reto de cada fecha en Madrid. El servidor construye la edición con datos publicados, la fija el primer día de uso y valida respuestas en la base. La edición siguiente se prepara al primer acceso al reto del nuevo día. La aplicación guarda los intentos y pistas en el servidor. Cada ronda se cierra antes de mostrar la solución. El jeroglífico del día se reserva y vuelve a la práctica libre al día siguiente. No se pueden evitar las ayudas de otras personas o el intercambio de capturas.

Hoy abarca el día natural en Madrid. Los últimos siete días incluyen hoy y los seis días naturales anteriores. General suma puntos por persona y Mi centro limita la lista a compañeros. Centros ordena la media de puntos acumulados por participante activo. Se incluyen resultados de cero puntos y los empates comparten posición. Cada persona puede dejar un saludo en euskera en su centro, con una de seis frases. Solo se muestra su último saludo durante 24 horas. El texto libre está desactivado.

## Taller e impresión

La cuenta autorizada puede pulsar su apodo y elegir **Inprimatu eta editatu** en Liga. También aparece el acceso al pie de la portada. Las partidas de práctica siguen siendo ilimitadas. Cada prueba diaria vale hasta 20 puntos, con una única puntuación total por jugador y día. Si la persona ya jugó el reto de cuatro pruebas, conserva su resultado hasta el cambio de día.

El permiso se asigna a una cuenta existente en la base. El índice parcial de osahitz.players permite un solo editor. El registro, el código del centro y los datos del navegador no pueden conceder ese permiso. Mantén un perfil de navegador privado para la sesión autorizada.

La compilación separa las vistas del taller y las exportaciones en server/studio.generated.mjs. Vercel dirige las solicitudes de /taller/ a api/studio.mjs. Cada descarga verifica la sesión y el permiso actual sin guardar esos archivos en la caché. Los despliegues de prueba y la demo local mantienen el taller cerrado. Tras compilar, comprueba los permisos con `node scripts/check-club-api.mjs`.

## Jeroglíficos

En Supabase abre el proyecto de contenido y entra en Storage. Dentro del bucket privado **osahitz-jeroglificos** crea la carpeta **juegos** al subir la primera imagen. Usa un archivo plano por ficha, por ejemplo `juegos/003__sudurra__la-nariz.webp`.

- Identificador estable de 3 a 5 dígitos, doble guion bajo, respuesta exacta en euskera. La traducción es opcional, precedida de otro doble guion bajo.
- Usa minúsculas, letras de la a a la z y números. Representa un espacio con un guion corto. Admite webp, jpg, jpeg o png hasta 5 MB. No pongas sufijos como (1).
- La imagen debe incluir la frase con el hueco, el dibujo y las pistas visuales. Solo los administradores deben tener acceso al almacén de originales. Osahitz entrega una copia con nombre neutro tras validar la sesión. No incluyas información clínica identificable.
- Las fichas 001 y 002 vienen de serie. Empieza por 003 y usa números diferentes. Para sustituir una ficha, retira el archivo anterior y usa su número. Al entrar de nuevo en el juego se consulta el listado de Storage. No hace falta JSON ni desplegar la aplicación. Conserva las imágenes usadas ese día hasta el cambio de fecha. Las fichas de serie se utilizan en práctica libre.

## Operación técnica

La migración de instalación se aplica una sola vez cuando el esquema osahitz aún no existe. No volver a ejecutarla en el entorno instalado. Las tablas privadas tienen RLS, sin permisos directos para usuarios de la aplicación. Las funciones internas exigen una clave exclusiva de la liga y solo acceden a sus tablas y a nombres de imágenes del bucket. La aplicación no cambia las políticas de los contenidos ni el sistema de autenticación de otras aplicaciones.

El cliente y la función de Vercel utilizan VITE_OPOSIK_SUPABASE_URL y VITE_OPOSIK_SUPABASE_PUBLISHABLE_KEY. Solo el servidor utiliza OSAHITZ_CLUB_SECRET. La base guarda la huella SHA-256 del secreto en osahitz.gateway y de cada código en osahitz.centres.invitation. La función de Supabase usa la credencial interna de Storage tras comprobar la clave de la liga. Nunca se entrega al cliente ni a Vercel. Los códigos se normalizan a tres mayúsculas y tres cifras sin guion antes de calcular la huella. La API solo acepta acciones concretas. GET /api/club prepara y comprueba la edición sin registrar usuarios ni puntos.

El comando de compilación genera el módulo del servidor antes del paquete Vite. La ruta api/club.mjs requiere el entorno de funciones de Vercel. El modo local VITE_OSAHITZ_DEMO=true usa datos de este navegador y el código OZA-000. No activar en producción. La integración anterior en integrations/leagues no interviene en esta liga.

## Partidas verificadas

En una instalación nueva aplica partidas.sql después de instalar.sql. Publica irudia.mjs en Supabase como osahitz-irudia con autenticación propia. Tras desplegar Vercel, comprueba /api/club?check=images. Con la lectura verificada, activa enforce en osahitz.deployment y repite la comprobación para hacer privado el bucket. Verifica los indicadores readable y private. Las entregas antiguas quedan cerradas y los resultados ya registrados se conservan.

Ejecuta node scripts/check-club-api.mjs y node --import tsx scripts/check-rounds.mjs después de compilar. El ensayo local de base de datos usa scripts/check-centres.mjs con PGlite.
