# Osahitz en producción

La portada, el catálogo y el diccionario están abiertos. Para jugar se utiliza un apodo único y una contraseña personal. La clave del centro solo se pide al registrarse. El centro entrega su código por separado. El acceso es voluntario y el código de grupo no acredita la identidad laboral. Evita los nombres reales y los datos de pacientes.

## Sesión y puntuación

La primera vez se comprueban el centro y el apodo. Si está disponible, se solicita una contraseña de 6 caracteres y su confirmación. El servidor de Vercel deriva una huella con scrypt y una sal vinculada al apodo y al secreto del servidor. Supabase guarda la huella junto al jugador y su centro en el esquema privado osahitz. Conserva OSAHITZ_CLUB_SECRET. Cambiarlo sin migrar las credenciales impide comprobarlas.

Cada equipo usa una cookie HttpOnly independiente. Al salir desde el perfil solo se cierra esa sesión. Las cuentas antiguas sin contraseña deben crearla desde la sesión original. Las antiguas sesiones secundarias sin verificar requieren un nuevo inicio de sesión. Si se perdió la sesión original, el centro debe verificar la identidad antes de gestionar una recuperación manual. No hay recuperación automática.

El progreso se carga al iniciar la aplicación. Los cambios se guardan por sección en la cuenta. Las jugadas verificadas del reto diario se guardan por separado y se comprueba su revisión para evitar sobrescrituras. Los borradores de práctica libre se mantienen en memoria.

Aplica devices.sql después de partidas.sql y luego access.sql y passwords.sql en ese orden. En una instalación que ya utiliza access.sql aplica únicamente passwords.sql al desplegar la nueva API. La migración comprueba la versión previa de la función. No reinstales las tablas.

## Retomar partidas

Aplica `resume.sql` una vez tras las migraciones de acceso y antes de desplegar la versión con guardado de partidas. La tabla privada `osahitz.game_saves` conserva la última partida de cada modalidad por cuenta. La operación `resume` usa la sesión verificada de cada dispositivo. `GET /api/club?check=resume` comprueba la conexión al servicio y el rechazo de una petición sin sesión, sin acceder a partidas.

Cada cambio pendiente queda en el navegador hasta que el servidor lo confirma. Si se corta la red, hay que volver a conectar el equipo de origen con la misma cuenta antes de pasar a otro. En la portada o en Jokoak, «Jarraitu» abre las partidas guardadas. «Kontuan gordeta» indica que se ha sincronizado la partida. Si dos dispositivos avanzan en la misma modalidad a la vez, el usuario decide qué copia conservar. Una partida terminada deja únicamente su identificador de versión y fecha para detectar escrituras antiguas.

El reto diario conserva su propia validación y reloj. Los borradores solo recuperan las respuestas sin enviar de la edición y la ronda correspondientes. Las conversaciones guardan decisiones y posiciones. Los textos personales de ensayo quedan fuera del guardado.

Las pruebas aisladas de SQL se ejecutan con `node scripts/check-resume.mjs` y PGlite. Las pruebas de navegador en `tests/browser/resume.mjs` usan Vite en modo demo. `tests/browser/offlineResume.mjs` usa Chromium, una compilación de producción local y cuentas simuladas.

## Liga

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

El comando de compilación genera el módulo del servidor antes del paquete Vite. La ruta api/club.mjs requiere el entorno de funciones de Vercel. El modo local VITE_OSAHITZ_DEMO=true usa datos de este navegador y el código OZA-000 con la contraseña ficticia Osa123. Los apodos de prueba comparten el progreso local del navegador. No activar en producción. La integración anterior en integrations/leagues no interviene en esta liga.

## Partidas verificadas

En una instalación nueva aplica partidas.sql después de instalar.sql. Publica irudia.mjs junto a catalog.mjs en Supabase como osahitz-irudia con autenticación propia. Tras desplegar Vercel, comprueba /api/club?check=images. Con la lectura verificada, activa enforce en osahitz.deployment y repite la comprobación para hacer privado el bucket. Verifica los indicadores readable y private. Las entregas antiguas quedan cerradas y los resultados ya registrados se conservan.

Ejecuta node scripts/check-club-api.mjs y node --import tsx scripts/check-rounds.mjs después de compilar. El ensayo local de base de datos usa scripts/check-centres.mjs con PGlite.
