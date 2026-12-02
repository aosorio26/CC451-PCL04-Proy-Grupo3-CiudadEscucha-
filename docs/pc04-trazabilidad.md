# PC04: requisitos, historias y trazabilidad

Esta versión se desarrolla en `mejoras-pc04`. No se fusiona ni se publica automáticamente. La instalación, TLS y variables siguen descritas en `DEPLOYMENT.md`.

## Historias y criterios de aceptación

| ID | Historia | Criterios verificables | Implementación | Prueba |
|---|---|---|---|---|
| HU01 / RF01 | Como vecino quiero encontrar incidencias sin conocer su título exacto. | Busca título, descripción, categoría, dirección, distrito y UUID; ignora mayúsculas y tildes; combina estado y categoría; debounce 300 ms; limpia y comunica resultados vacíos; lista y mapa comparten resultados. | `server/reports.js:listReports`, `src/Reports.jsx:Explore` | API búsqueda PostgreSQL; navegador búsqueda móvil |
| HU02 / RF02 | Como ciudadano quiero retirar un reporte pendiente mío. | Requiere confirmación, estado Reportado y ausencia histórica de intervención; otros ciudadanos y operadores no pueden eliminarlo; una intervención no se borra al volver a Reportado. | `changeLifecycle`, `reportPermissions`, migración 004, `ReportLifecycle.jsx` | API eliminación por roles; navegador eliminar/restaurar |
| HU03 / RF03 | Como operador quiero archivar incidencias resueltas. | Solo operador o administrador; exclusivamente Resuelto; desaparece de la actividad pública sin perder contenido. | `changeLifecycle` | API archivo y permiso denegado |
| HU04 / RF04 | Como administrador quiero restaurar un reporte retirado. | Papelera protegida, responsable y fecha visibles; restauración confirmada; fotos, comentarios e historial conservados; vuelve a búsquedas. | `/api/admin/reports/removed`, `RemovedReports` | API conservación; navegador recarga tras restaurar |
| HU05 / RF05 | Como persona con baja visión quiero reportar y consultar mediante voz. | Menú reconoce Modo Solo Voz; dictado continuo; borrador corregible; confirmación antes de guardar; consultas del asistente excluyen retirados. | `VoiceMode`, `speech-capture`, `conversation`, `/assistant/message` | Pruebas de dictado y conversación; audio físico pendiente |
| HU06 / RF06 | Como usuario quiero elegir compañero IA. | Cambio persistente por usuario; abstracción Groq/OpenAI/Gemini; respaldo explícitamente simulado ante ausencia/error/cuota; mascota permanece visible. | `assistant.js`, `Mascots`, `PetPose` | API selección de proveedor, cuota; navegador cambio de mascota |
| HU07 / RF07 | Como usuario quiero instalar la aplicación y adaptarla a mis necesidades. | Manifest y service worker; diseño móvil; preferencias de tema, contraste, tamaño y movimiento; aprendizaje privado persistente y borrable. | `vite.config`, `context`, `/me/usage`, `Account` | PWA, perfil, adaptación y pruebas de accesibilidad |
| HU08 / RF08 | Como vecino quiero colaborar con mi comunidad. | Amistad aceptada, seguimiento, comentarios, apoyos únicos, notificaciones y permisos por rol; perfil privado no expone datos personales. | `Social`, `Account`, API relaciones/reportes | API multiusuario y navegador con sesiones independientes |
| HU09 / RNF01 | Como usuario quiero una experiencia cálida y coherente. | Paleta compartida en todas las rutas; mascotas del kit con poses contextuales; no hay panel blanco de estado en tema oscuro; microinteracciones desactivables. | `pc04.css`, `PetPose`, `StatusArt` | Navegador oscuro/móvil y capturas PC04; evaluación subjetiva manual |
| RNF02 | Conservar datos y seguridad al actualizar. | Migración incremental e idempotente, sin DELETE/DROP; borrado lógico auditable; consultas activas centralizadas; TLS intacto; sesiones y validación del backend conservadas. | migración 004, vista `active_reports`, `db.js`, `auth.js` | Pruebas API aisladas; revisión de migración |

## Reglas de visibilidad

Los reportes activos continúan siendo públicos, como en la versión anterior. Un perfil privado anonimiza al autor; no convierte sus incidencias públicas en privadas. Los ámbitos «mis reportes» y «en seguimiento» requieren sesión y siempre usan su ID autenticado. No se aceptan IDs de usuario proporcionados por el cliente para estos ámbitos.

`active_reports` excluye tanto eliminados como archivados. Listados, mapa, consultas del asistente, estadísticas, duplicados y perfiles utilizan esa vista. La papelera requiere administrador. Los archivos WebP permanecen en la tabla `media`: la eliminación lógica no revoca URLs de fotografías públicas que alguien ya conserve. No es una función de borrado de datos personales.

La restauración limpia las marcas actuales de retirada; el historial conserva quién realizó cada eliminación, archivo y restauración. `operator_intervened` es permanente. Los registros anteriores se clasifican conservadoramente mediante estado, asignación e historial durante la primera ejecución de la migración.

## Seis capacidades y diseño emocional

- Voz: registro de incidencias, consulta, corrección y confirmación mediante el mismo motor conversacional que el chat. El acceso inicial exige permisos del navegador; no se promete reconocimiento offline.
- LLM: capa de proveedores existente, sin claves en el cliente; demostración local identificada.
- PWA: instalación, assets estáticos, diseño responsive y borradores offline existentes. Las consultas requieren conexión.
- Personalización: preferencias, ritmo, errores de voz y correcciones persistentes; emociones declaradas, no diagnósticos ni inferencias nuevas.
- Multiusuario: colaboración pública, amistades, seguimiento, notificaciones, permisos y sesiones independientes.
- Norman: visceral (paleta, mascotas y tipografía); conductual (búsqueda inmediata, feedback, confirmación, prevención de errores); reflexivo (niveles, contribuciones, comunidad e historial conservado).

## Licencia y datos

`LICENSE` mantiene MIT. Los recursos del ZIP fueron aportados por el usuario: MIT cubre el código; la procedencia/derechos de esas ilustraciones deben verificarse antes de redistribuirlas con una licencia propia. Ver `THIRD_PARTY_NOTICES.md`.

No se ejecutó `server/seed.js` ni una nueva migración de la base SQLite real. Los tests crean datos sintéticos en bases independientes. `tests/serve-browser.mjs` fuerza PostgreSQL WASM en memoria, elimina claves de IA del entorno y nunca lee `.env`; sus cuentas conocidas existen exclusivamente mientras vive el proceso de pruebas.

## Ejecución local de pruebas PC04

```powershell
npm ci
npm test
npm run build
node tests/serve-browser.mjs
```

En otra terminal:

```powershell
$env:TEST_BASE_URL='http://127.0.0.1:3024'
npm run test:e2e
```

No uses el servidor de fixtures en Railway. Las pruebas de migración SQLite existentes usan un archivo sintético temporal; no abren la base anterior ni producción. Para limitar la ejecución a API: `node --test tests/api.test.js`.

## Comprobaciones manuales de sustentación

Micrófono físico, instalación Android/iOS, notificaciones reales del sistema si se habilitan, llamadas con cuotas reales de los tres proveedores, lectura con lector de pantalla y percepción subjetiva de las mascotas. Revisar el video grupal y el aporte personal requeridos por la consigna: no se generó evidencia de participación personal ni un video ficticio.

Antes de autorizar despliegue: respaldo y ensayo de la migración 004 sobre una copia privada independiente. Ningún resultado local demuestra disponibilidad o rendimiento de Supabase/Railway en producción.
