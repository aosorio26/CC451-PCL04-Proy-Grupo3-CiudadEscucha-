# Correcciones móviles

- Dictado: combina hipótesis acumuladas de Android, elimina reproducción de varias palabras entre reinicios e ignora eventos de sesiones antiguas. Una repetición deliberada de una frase completa coincidente puede interpretarse como reproducción; comprobar con dictado real.
- Fotografías y avatares: decodificación en navegador, límite de entrada 25 MB, reducción a 1600 px y transporte JPG; el servidor sigue validando y almacenando WebP. MIME vacío ya no causa rechazo previo. HEIC/HEIF depende del decodificador del navegador; si no existe, se solicita exportación JPG. No se promete soporte universal HEIC.
- Navegación: acceso Asistente en el menú.
- Mapas: búsqueda explícita por dirección (sin autocompletar por cada tecla), resultados restringidos al área de Lima, selección y marcador; en formularios se reutiliza la geocodificación inversa para dirección/distrito. Cola compartida con búsqueda inversa y caché. GEOCODER_SEARCH_URL permite sustituir el endpoint search; GEOCODER_USER_AGENT se conserva.
- Rescue Rabbit: normalización de RABBIT1_PROVIDER, JSON cercado y opcionales null; presupuesto de salida mayor para modelos de razonamiento. No se cambiaron claves ni variables remotas. No se ha diagnosticado ni verificado una cuota, permiso o modelo remoto con credenciales reales.

## Validación
30 pruebas Node aprobadas sobre datos aislados, incluida reproducción de voz, JSON de proveedores y geocodificación simulados. Prueba Playwright en Edge aprobada: foto PNG sin MIME y mayor de 5 MB se convierte a JPEG de 1600×800; archivo HEIC inválido produce mensaje claro. Compilación de producción aprobada. Pendiente: micrófono físico Android/iOS, foto del dispositivo afectado, geocodificador externo y conversación real Rescue Rabbit. No se accedió a producción ni se ejecutaron seeds remotos.
