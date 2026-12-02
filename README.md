# Ciudad Escucha · PC04

Actualización en `mejoras-pc04`, pendiente de revisión y autorización antes de fusionar o desplegar. Consulta [historias, criterios y matriz PC04](docs/pc04-trazabilidad.md) y [arquitectura C4](docs/arquitectura.md). La [tabla de validación PC04](docs/validacion-pc04.md) separa pruebas realizadas y comprobaciones manuales.

Esta versión añade búsqueda PostgreSQL, eliminación lógica por roles, archivo y restauración, poses contextuales del kit y estilos compartidos con soporte de modo oscuro. Las instrucciones antiguas de seed/importación describen la entrega previa: **no ejecutarlas sobre el servicio existente**. Para pruebas PC04 usa exclusivamente el servidor aislado indicado en la matriz.

PWA cívica de Lima con reportes, mapa, seguimiento, comunidad, perfiles, avatares, gestión por roles, asistente y modo de voz. Esta entrega conserva las funciones existentes y prepara su alojamiento en Railway con PostgreSQL de Supabase. No se ha desplegado ningún servicio.

## Empezar

1. Instala Node.js 24 y ejecuta `npm ci`.
2. Copia `.env.example` a `.env` y configura `DATABASE_URL`. Para la nube utiliza el **Session pooler** de Supabase; consulta [DEPLOYMENT.md](DEPLOYMENT.md) para TLS, variables y pasos.
3. Ejecuta `npm run db:init` y `npm run build`.
4. Ejecuta `npm start` y abre `http://localhost:3000`.

Para trasladar la base anterior, lee primero la sección de migración de [DEPLOYMENT.md](DEPLOYMENT.md). Importa antes de crear usuarios o ejecutar el seed. La base SQLite original permanece intacta.

## IA y demostración

- Rescue Rabbit 1: Groq de forma predeterminada (`RABBIT1_PROVIDER=groq`); también OpenAI (`RABBIT1_PROVIDER=openai`).
- Rescue Rabbit 2: Gemini. La selección de mascota permanece guardada por usuario y sirve tanto para chat como para voz.
- Configura las claves exclusivamente en el servidor. `Configurar-IA.ps1 -Proveedor groq`, `openai`, `gemini` o `ambos` permite introducirlas sin mostrarlas.
- `AI_DEMO_MODE=true` habilita un asistente local limitado cuando falta la clave o falla el proveedor, incluyendo cuota agotada. Cada respuesta se identifica como **Demostración: respuesta simulada**, también en voz. No es un LLM local. Usa reglas para completar borradores y consulta reportes reales; nunca publica sin confirmación.
- `DEMO_MODE=true` permite cargar cuentas ficticias con `npm run seed`. Es independiente del respaldo de IA. No ejecutes el seed sobre datos reales.

Las imágenes se guardan en PostgreSQL, junto con los datos, sin depender del disco temporal de Railway. El kit aportado incluye el fondo de Lima y tarjetas de estado; las hojas de poses se conservan en `public/kit/mascotas` para usos futuros, sin precargarlas en la PWA.

## Validación

`npm test` ejecuta pruebas de API, PostgreSQL, importación, voz y asistente con PGlite (motor PostgreSQL WASM aislado). `TEST_DATABASE_URL` y `TEST_MIGRATION_URL` permiten ejecutar las mismas pruebas sobre dos bases PostgreSQL reales **vacías y exclusivas para pruebas**.

Para las pruebas de navegador: utiliza una base de pruebas con `DEMO_MODE=true`, ejecuta `npm run seed`, activa `AI_DEMO_MODE=true`, deja vacías las claves reales y arranca el servidor. Después ejecuta `npm run test:e2e`; utiliza Edge instalado. `TEST_BASE_URL` cambia la URL de pruebas. La suite usa tráfico intensivo: `API_RATE_LIMIT=1800` solo en ese servidor de pruebas.

Resultados y límites en [docs/validacion-railway.md](docs/validacion-railway.md). Las evidencias anteriores a esta entrega se conservan como historial académico; para instalación, almacenamiento y despliegue prevalecen este README y DEPLOYMENT.md.
