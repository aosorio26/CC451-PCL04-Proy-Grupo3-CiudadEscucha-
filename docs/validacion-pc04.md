# Validación PC04 — 2 de diciembre de 2026

Cambios locales en `mejoras-pc04`. No se ejecutó despliegue ni fusión. No se consultó ni modificó la base de producción, las credenciales o las variables de Railway. TLS y sesiones conservan su implementación.

## Resultados realizados

- `npm test`: **26 aprobadas, 0 fallidas**. API, voz, proveedores, búsqueda, permisos, conservación, restauración y migración idempotente. PostgreSQL WASM/PGlite aislado.
- `npm run build`: compilación de producción correcta; PWA con 26 recursos precargados y caché bajo demanda de las dos hojas de mascotas. JavaScript principal: aproximadamente 481 kB sin comprimir / 147 kB gzip. Sin nuevas dependencias de aplicación.
- Suite completa Playwright/Edge: **16 aprobadas, 0 fallidas, 0 omitidas**. Resultado estructurado en `pruebas-e2e.json`.
- Tras el último ajuste CSS de la mascota flotante, se repitieron **3 pruebas afectadas**, todas aprobadas: móvil, eliminación/restauración y modo oscuro/movimiento reducido. Se volvió a compilar correctamente.
- La migración 004 se ejecutó dos veces en una base aislada y se verificó que no cambiara el número de reportes, medios ni entradas de historial.
- Las capturas de `docs/capturas` se generaron navegando sobre datos ficticios. Se inspeccionaron visualmente el inicio móvil y el chat oscuro; se corrigió el fondo blanco heredado de la mascota.

## Tabla de cumplimiento

| Requisito | Estado implementado | Evidencia automatizada | Comprobación manual pendiente |
|---|---|---|---|
| Identidad visual en rutas, formularios y paneles | Tokens comunes, kit, poses y microinteracciones | Navegación móvil, capturas, pruebas de temas y axe en pantallas representativas | Revisión estética del equipo y todos los tamaños de dispositivo |
| Oscuro, contraste y movimiento reducido | Temas compartidos; sprites transparentes; estado nativo oscuro; animación desactivable | Test PC04 oscuro, movimiento reducido y ausencia de desbordamiento en varias rutas | Lector de pantalla, alto contraste del sistema y móvil físico |
| Búsqueda backend | Seis campos, normalización, debounce, filtros y mapa | Test API y búsqueda móvil | Rendimiento con volumen representativo de producción |
| Ciudadano: eliminar pendientes propios | Confirmación y control servidor; intervención histórica impide retirada | Test API de roles, incluida intervención mediante comentario de operador | Validación de la política por el equipo |
| Operador: archivar resueltos | Control por estado/rol y conservación | Test API de archivo y rechazo de acciones no permitidas | Flujo operativo municipal real |
| Administrador: eliminar/restaurar | Papelera, fecha/responsable, restauración confirmada | API y navegador con recarga posterior | Revisión de usabilidad con administrador real |
| Exclusión de retirados | Vista active_reports en listados, perfiles, mapa, estadísticas y consultas del asistente | Búsqueda y detalles devuelven ausencia después de eliminación; inspección de consultas | Validar una copia de datos migrados antes del despliegue |
| Voz | Motor compartido, dictado continuo, consultas, corrección y confirmación | Tests de eventos de audio y recorrido desde menú | Micrófono físico, permisos y compatibilidad móvil |
| Groq, OpenAI y Gemini | Abstracción preservada, respaldo simulado explícito | Selección de proveedor y transporte/errores simulados | API keys, modelos y cuotas reales |
| PWA | Manifest, instalación, service worker y borradores existentes | Pruebas de manifest, instalación y offline | Instalación Android/iOS y actualización de versión |
| Personalización y multiusuario | Preferencias/aprendizaje, relaciones, comunidad, seguimiento, roles | API y sesiones independientes en navegador | Experiencia real de varios usuarios concurrentes |
| Migración y seguridad | Incremental, idempotente, sin borrar registros; TLS intacto | Repetición de migración y pruebas de autorización | Ensayo sobre copia privada y respaldo/restauración antes de autorizar despliegue |
| Documentación y licencia | README, historias, aceptación, matriz y C4; MIT conservada | Archivos revisados; datos ficticios aislados | Derechos de ilustraciones, video y aporte personal de cada integrante |

Los tests de voz no prueban captación acústica real. Los tests de proveedores no consumen claves reales. Esta validación PC04 no incluye PostgreSQL remoto ni una nueva medición sobre PostgreSQL nativo; la evidencia anterior de Railway corresponde a la entrega previa.

## Reproducibilidad y límites

Ver `pc04-trazabilidad.md` para comandos y criterios. `tests/serve-browser.mjs` crea una base efímera en memoria y no carga `.env`. Las imágenes de ejemplo y las cuentas son exclusivamente de prueba. No se ejecutó el script seed ni se volvió a importar la base SQLite real.

Las fotos eliminadas lógicamente se conservan y sus URLs públicas no se revocan. La restauración mantiene comentarios e historial. La publicación de esta rama requiere revisión y autorización expresas; los commits locales no modifican el despliegue vigente.
