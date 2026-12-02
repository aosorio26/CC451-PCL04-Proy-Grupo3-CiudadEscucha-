# Arquitectura C4 · PC04

## Contexto
```mermaid
C4Context
  title Ciudad Escucha: contexto
  Person(vecino, "Ciudadano", "Reporta, consulta, colabora y usa voz")
  Person(equipo, "Operador / administrador", "Gestiona, archiva y restaura según permisos")
  System(app, "Ciudad Escucha", "PWA con identidad y asistente personalizables")
  System_Ext(llm, "Groq / OpenAI / Gemini", "Sugerencias de borrador, nunca escrituras directas")
  System_Ext(mapa, "OpenStreetMap", "Teselas y geocodificación")
  Rel(vecino, app, "Utiliza", "HTTPS")
  Rel(equipo, app, "Gestiona", "HTTPS")
  Rel(app, llm, "Solicita propuestas con consentimiento", "HTTPS")
  Rel(app, mapa, "Consulta ubicación", "HTTPS")
```

## Contenedores
```mermaid
C4Container
  title Ciudad Escucha: contenedores
  Person(user, "Usuario", "Rol autenticado")
  Container(pwa, "PWA", "React / Vite / Leaflet / Web Speech", "Interfaz, voz, debounce, accesibilidad, borradores offline")
  Container(api, "API Railway", "Node.js / Express", "Sesiones, permisos, búsqueda, ciclo de vida, proveedores y demo")
  ContainerDb(db, "Supabase PostgreSQL", "Esquema ciudad_escucha", "Cuentas, reportes, medios, historial y preferencias")
  System_Ext(llm, "Proveedores IA", "Groq, OpenAI, Gemini")
  Rel(user,pwa,"Interactúa")
  Rel(pwa,api,"Consulta y confirma", "HTTPS / cookie HttpOnly")
  Rel(api,db,"SQL parametrizado y transacciones", "PostgreSQL / TLS verificado")
  Rel(api,llm,"Solicita propuestas", "HTTPS")
```

## Componentes y límites

`server/db.js` conserva el pool, CA de Supabase y transacciones con AsyncLocalStorage. Inicializa el esquema existente y aplica `migrations/004-report-lifecycle.sql` idempotentemente bajo bloqueo asesor. No reinicializa registros.

`reports.js` reúne búsqueda SQL, privacidad de autores y permisos de ciclo de vida. `changeLifecycle` bloquea la fila del reporte y registra la acción en historial. `active_reports` centraliza exclusión de eliminados/archivados. La papelera accede a la tabla completa solo después de validar el rol administrador.

`assistant.js` abstrae los tres proveedores; `demo-assistant.js` conserva el respaldo identificado. `conversation.js` comparte borrador y confirmación entre texto y voz. Ningún proveedor tiene acceso a credenciales PostgreSQL o herramientas de publicación.

`PetPose.jsx` utiliza las hojas de poses transparentes como sprites CSS sin nuevos frameworks. `pc04.css` aplica tokens visuales compartidos; respeta temas, contraste y movimiento reducido. `ReportLifecycle.jsx` reutiliza la API y el feedback existente.

Los tests de API usan PGlite aislado; `serve-browser.mjs` ofrece fixtures efímeros para navegador en 127.0.0.1:3024. Este contenedor de prueba no existe en producción.
