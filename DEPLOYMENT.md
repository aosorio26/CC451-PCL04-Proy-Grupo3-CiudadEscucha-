# Preparación de Railway con PostgreSQL de Supabase

Esta guía prepara un despliegue futuro. No se ha creado, contratado ni desplegado ningún servicio remoto.

## Arquitectura

Railway ejecutará un único servicio Node.js 24: Express 5 sirve la PWA compilada en `dist`, la API, sesiones y fotografías. El backend usa `pg` con un pool de 5 conexiones y operaciones asíncronas. Cada transacción mantiene su conexión mediante AsyncLocalStorage, revierte al fallar y libera el cliente. La creación de reportes bloquea la fila del usuario para conservar la idempotencia ante confirmaciones simultáneas.

PostgreSQL contiene usuarios, sesiones, reportes, historial, amistades, notificaciones, borradores, preferencias, aprendizaje e imágenes WebP en `BYTEA`. El esquema privado `ciudad_escucha` queda fuera de la API REST pública de Supabase: **no lo añadas a Exposed schemas ni concedas acceso a anon/authenticated**. La app utiliza su autenticación existente; no requiere cambiarla a Supabase Auth ni poner claves de Supabase en el navegador.

`server/schema.sql` crea las tablas de forma idempotente. Cada arranque inicializa el esquema bajo un bloqueo asesor transaccional. El usuario PostgreSQL del backend necesita permisos para crear/usar ese esquema y sus tablas. `npm run db:init` permite comprobarlo antes de arrancar. No borra ni resetea registros.

Las fotos y los avatares sobreviven a reinicios y nuevas versiones porque se sirven desde PostgreSQL. No hace falta un volumen Railway para esos datos. Esto simplifica una aplicación de este tamaño; vigila el almacenamiento de la base si crece mucho. `DATA_DIR` queda como directorio temporal local, no como almacenamiento definitivo.

## Variables

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Obligatoria. URL PostgreSQL de Supabase; nunca `VITE_DATABASE_URL`. |
| `DB_POOL_MAX` | Máximo de conexiones por proceso, predeterminado 5. |
| `SUPABASE_CA_CERT` | PEM completo del certificado CA de Supabase. Admite saltos de línea reales o `\n` escapados. Tiene prioridad sobre `PGSSLROOTCERT`; mantiene `rejectUnauthorized: true`. |
| `PGSSLROOTCERT` | Opcional: ruta del certificado raíz de Supabase, si no lo reconoce el almacén del sistema. Verificación TLS permanece activada. |
| `PORT` | Puerto proporcionado por Railway. No fijarlo a 3000 en sus variables; la app lo lee. Localmente, 3000 por defecto. |
| `HOST` | `0.0.0.0` para Railway (predeterminado). |
| `NODE_ENV` | `production` en Railway: cookies seguras y HTTPS. |
| `APP_ORIGIN` | URL pública HTTPS exacta, sin barra final. Local: `http://localhost:3000`. Protege las mutaciones contra otros orígenes. |
| `AI_DEMO_MODE` | `true`: respaldo simulado ante errores o ausencia de IA; `false`: devuelve indisponibilidad sin simular. |
| `DEMO_MODE` | `false` en uso real. `true` habilita el seed de cuentas ficticias y su indicación visual. No crea cuentas por sí solo. |
| `RABBIT1_PROVIDER` | `groq` o `openai`. Rabbit 2 utiliza Gemini. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Groq; modelo predeterminado `openai/gpt-oss-120b`. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | OpenAI; modelo predeterminado `gpt-5-mini`. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini; se conserva `gemini-3.5-flash-lite` de la versión recibida. Ajusta el identificador si tu cuenta no dispone de él. |
| `GEOCODER_URL`, `GEOCODER_USER_AGENT` | Reverse geocoding OpenStreetMap; valores de ejemplo incluidos. Usa un identificador de contacto apropiado al operar públicamente. |
| `API_RATE_LIMIT` | Solicitudes por minuto, 240 por defecto. Ajustar pruebas intensivas por separado. |
| `DATA_DIR` | Carpeta local temporal, `./data`; no contiene la base definitiva. |

Las claves de los proveedores que no uses pueden quedar vacías. El selector de mascotas no cambia `.env`: cada persona mantiene su elección en la base sin modificar la de los demás.

## Conexión Supabase y TLS

En un proyecto Supabase ya disponible: **Connect → Session pooler**, puerto 5432. Copia su URL sin reconstruir el nombre de usuario; suele incluir la referencia del proyecto. Este modo admite IPv4 y conexiones persistentes. La conexión directa también funciona cuando tu red tiene conectividad al host. Esta configuración está documentada para conexión directa o pooler de sesión, no para el pooler de transacciones de puerto 6543.

Ejemplo deliberadamente sin credenciales:

```dotenv
DATABASE_URL=postgresql://USUARIO:CONTRASENA@HOST:5432/postgres?sslmode=verify-full
```

Codifica los caracteres especiales de la contraseña como componentes de URL. Si necesitas la CA, descarga el certificado de Supabase y pega el PEM completo (incluidas las líneas BEGIN/END CERTIFICATE) en la variable `SUPABASE_CA_CERT` de Railway. No lo pegues en el repositorio. También puedes usar un archivo mediante `PGSSLROOTCERT`; se utiliza cuando `SUPABASE_CA_CERT` está vacía o ausente. Al disponer de una CA explícita, se eliminan de la URL todos los parámetros `ssl*` y `uselibpqcompat` antes de pasarla a PostgreSQL, evitando que sustituyan `{ ca, rejectUnauthorized: true }`. Sin ninguna CA explícita, se conserva la configuración original de la URL y la ejecución local. No desactives la verificación de certificados para resolver un error TLS. Habilita SSL Enforcement en Supabase cuando gestiones el servicio real. Para PostgreSQL local sin TLS, usa una URL de `127.0.0.1` sin `sslmode`.

Fuentes: [conexiones Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres), [TLS y SSL Enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement), [certificado y conexión](https://supabase.com/docs/guides/database/psql).

## Migrar SQLite sin perder datos

1. Detén las escrituras en la aplicación anterior y conserva una copia de seguridad consistente de `data/ciudad.sqlite` y de `data/uploads`. Si SQLite tiene WAL activo, utiliza su mecanismo de backup o detén el proceso antes de copiar; no copies solo el archivo `.sqlite` mientras sigue escribiendo.
2. Configura `DATABASE_URL` hacia un destino nuevo. No ejecutes seed ni registres usuarios antes de importar.
3. Pon `ciudad.sqlite` y la carpeta `uploads` juntos en un directorio privado. No los subas a GitHub.
4. Ejecuta primero la vista previa:

```powershell
npm run db:migrate:sqlite -- "C:\ruta-privada\data\ciudad.sqlite"
```

5. Revisa los conteos y confirma la importación:

```powershell
npm run db:migrate:sqlite -- "C:\ruta-privada\data\ciudad.sqlite" --commit
```

La fuente se abre en modo lectura. Se validan referencias y archivos existentes; se trasladan IDs, hashes de contraseña, preferencias, sesiones, relaciones y fotografías referenciadas. Las secuencias de historial y conversaciones se reajustan. Todo el destino se importa en una transacción. Si faltan imágenes o hay datos incompatibles, no se confirma nada. La vista previa inicializa el esquema, pero no importa registros.

Repetir la misma fuente produce `already-imported`. Si cambia la fuente o el destino ya contiene registros, se rechaza la mezcla. No hay sobrescritura ni fusión automática. Conserva la base anterior para volver atrás: deja de escribir en el nuevo servicio antes de volver a la versión anterior; los registros creados después de la migración no se copian de regreso automáticamente.

Revisa conteos, inicia sesión con una cuenta anterior, abre una imagen y crea un reporte de prueba autorizado. Para respaldos posteriores: `npm run backup -- "C:\ruta-privada\ciudad.dump"`, con `pg_dump` instalado y compatible con la versión del servidor. La copia incluye medios; restaurar con `pg_restore` en un destino nuevo. Verifica periódicamente una restauración. El comando de backup no pudo probarse aquí porque no está instalado pg_dump; no se ha validado una restauración.

## Configuración futura de Railway

Cuando decidas desplegar:

1. Sube **solo la carpeta de esta entrega** al repositorio. No subas el directorio padre ni datos de trabajo.
2. El Dockerfile compila con `npm ci` y `npm run build`, conserva solo dependencias de producción y ejecuta como usuario `node`. `railway.json` selecciona ese Dockerfile.
3. Añade las variables en el panel de Railway, especialmente `DATABASE_URL`, `NODE_ENV=production`, `HOST=0.0.0.0`, `APP_ORIGIN` y las claves. Railway asigna `PORT`.
4. Comando de inicio: **`npm start`**. La inicialización se hace antes de abrir el puerto. Healthcheck: **`/api/health`**, consulta PostgreSQL; timeout 120 segundos.
5. Migra los datos antes de habilitar acceso público. No arranques seed en cada despliegue. Usa una sola réplica inicialmente: los límites de solicitudes se mantienen en memoria por proceso.
6. Comprueba HTTPS, acceso, permisos de operador, mapas, subida de fotos, conversación y micrófono desde un teléfono real.

[Railway: healthchecks y PORT](https://docs.railway.com/deployments/healthchecks). No se probó el build Docker aquí porque Docker no está instalado; sí se compiló la PWA y se ejecutó Node contra PostgreSQL local.

## Demostración, voz y límites

Con `AI_DEMO_MODE=true`, el fallo del proveedor no bloquea el recorrido. La respuesta tiene `source=DEMO` y `simulated=true`; chat y voz anuncian «Demostración: respuesta simulada». El respaldo local reconoce categorías, distrito, dirección y algunas correcciones explícitas: «Cambiar título: …», «Dirección: avenida …», «Consultar mis reportes resueltos». Tiene menos comprensión que un LLM; siempre se puede editar el formulario completo. Los resultados de consultas provienen de PostgreSQL y la publicación exige confirmación. Una simulación del asistente no convierte automáticamente en ficticio un reporte confirmado por una persona.

El micrófono requiere permiso y un navegador compatible con Web Speech; la nube requiere HTTPS. La demostración no elimina estos requisitos ni promete reconocimiento de voz offline. Las pruebas automatizadas simulan eventos de audio, no comprueban la captación física de un teléfono.

## Credenciales y repositorio

`.gitignore` y `.dockerignore` excluyen `.env`, variantes privadas, SQLite, backups, certificados, claves y logs. `.env.example` contiene únicamente marcadores. Nunca utilices variables `VITE_*` para claves ni pegues URLs de conexión en el cliente. El ZIP final excluye datos de usuarios, credenciales y node_modules. Si un secreto fue publicado antes, ignorar el archivo no lo borra del historial: retíralo y rota la clave afectada.
