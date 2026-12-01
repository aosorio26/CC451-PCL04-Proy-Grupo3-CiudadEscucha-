# Validación local · 1 de diciembre de 2026

## Resultado

- Compilación de producción correcta: Vite 6.4.6, PWA con 26 recursos precargados.
- `npm test`: **23 aprobadas, 0 fallidas**, con PostgreSQL WASM aislado (PGlite). Incluye API, roles, sesiones, privacidad, imágenes, transacciones, migración, voz, selección Groq/OpenAI/Gemini y respaldo por cuota agotada.
- También se ejecutaron **22 pruebas** de esa suite sobre **PostgreSQL 17.12 nativo**, incluyendo la migración con una segunda base vacía. La prueba adicional posterior verifica únicamente selección de proveedores, sin base de datos.
- `npm run test:e2e`: **14 aprobadas, 0 fallidas, 0 omitidas**, Edge headless y PostgreSQL 17.12 local. Evidencia estructurada: `pruebas-e2e.json`.
- Se probaron dos puertos distintos, 3011 y 3012, mediante `PORT`. No se requirió modificar código para cambiar de puerto.
- `npm audit`: **0 vulnerabilidades** en dependencias de producción y desarrollo en la consulta del día. Se actualizó Vite y se fijaron overrides para dependencias de compilación afectadas.
- Seed ejecutado dos veces sobre otra base PostgreSQL nueva sin error ni duplicación por sus guardas de migración.

## Migración de la base existente

Se importó una copia lógica de la base local anterior hacia un PostgreSQL local exclusivo de prueba. No se cambió SQLite ni se enviaron esos datos a servicios remotos.

| Tabla | Registros |
|---|---:|
| users | 27 |
| sessions | 127 |
| reports | 83 |
| history | 100 |
| supports | 20 |
| follows | 37 |
| comments | 18 |
| flags | 0 |
| neighbors | 32 |
| notifications | 82 |
| conversations | 0 |
| drafts | 18 |
| migrations | 4 |
| media (archivos referenciados) | 3 |

La comparación de filas y columnas de las 13 tablas originales dio igualdad exacta, normalizando los enteros BIGINT del driver. La segunda importación devolvió `already-imported`. Una prueba adicional con una fuente modificada confirmó el rechazo del destino ocupado sin sobrescribir datos. La secuencia de historial se probó insertando un evento después de migrar. Los hashes de contraseñas y los bytes de imágenes se conservan.

## Interfaz y voz

Pruebas de navegación: colaboración entre sesiones, publicación confirmada, comentarios y gestión del operador, cambio de mascota, avatares, persistencia, mapa, ubicación autocompletada, creación rápida, perfil, amistades y texto grande. La búsqueda móvil prueba accesos por estado y el recurso visual correspondiente. Se corrigieron el nombre accesible del marcador y el subrayado de enlaces del detalle después de detectar problemas con axe.

La demostración sin claves prepara un borrador real, muestra su aviso, exige revisar y confirmar y verifica la persistencia tras recargar. Las pruebas de micrófono inyectan eventos de reconocimiento; comprueban los flujos, pero no sustituyen una prueba con micrófono físico.

Capturas nuevas: `capturas/18-busqueda-railway.png`, `capturas/19-demo-explicita.png`. Las demás capturas documentan las funciones conservadas.

## Pendiente antes de abrir el servicio público

- Conectar usando las credenciales reales de Supabase y verificar TLS, permisos y límites del pooler.
- Probar llamadas reales a Groq, Gemini y OpenAI con claves, cuotas y modelos disponibles en tu cuenta. Los tests de API remota usan transporte simulado.
- Probar el micrófono en un teléfono sobre HTTPS y revisar los permisos del navegador.
- Construir/ejecutar el contenedor en Docker o Railway: Docker no está instalado en este entorno. La aplicación compilada sí se ejecutó localmente.
- Validar un respaldo/restauración con pg_dump/pg_restore: esas utilidades no están instaladas aquí.

No se ha desplegado en Railway, contratado servicios, publicado en GitHub ni incluido credenciales o registros privados en el ZIP final.
