# ARGON — Publicación definitiva, Encargo 03

4 de diciembre de 2026, America/Lima. **Publicado y aceptado para entrega interna como prototipo funcional simulado.** Sin cambios de diseño, merge a main ni integración real.

## URL y trazabilidad

- **Prototipo navegable:** https://argon-sysforce-demo.vercel.app/
- **Repositorio:** https://github.com/LuisRodrigo2024/SYSFORCE-ARGON
- **Rama publicada y desplegada:** `feature/frontend`.
- **Commit del prototipo verificado:** `365c1b091a42e0c7bbeef892b4f19b015e6d21d4` ([GitHub](https://github.com/LuisRodrigo2024/SYSFORCE-ARGON/commit/365c1b091a42e0c7bbeef892b4f19b015e6d21d4)). Conserva el punto de control `4aa19bf`.
- **Vercel:** proyecto `argon-sysforce-demo`, plan Hobby, repositorio GitHub conectado; Production sigue `feature/frontend`. Aquí Production es el entorno de hosting del prototipo y no significa aceptación del producto real.
- **Despliegue verificado:** `dpl_6yzV3p5Myr45716nxSznDRTdRAZn`, [detalle de Vercel](https://vercel.com/luis-rodrigo-nunezs-projects/argon-sysforce-demo/6yzV3p5Myr45716nxSznDRTdRAZn), estado **Ready**, duración mostrada 16 s; build Vite 2.23 s.
- **main intacta:** `371c857b867ba6ff62a84ca3b477eba6e5d8da3c`. El árbol local estaba limpio al retomar este cierre; los cambios posteriores son la actualización de estos documentos.

Se creó el proyecto vacío antes de conectarlo a GitHub para configurar la rama autorizada sin desplegar main. Raíz **app/frontend**, framework Vite, instalación `npm ci`, build `npm run build`, salida `dist`; fallback SPA en `vercel.json`. Sin variables del backend ni servicios de pago. El ZIP estático preparado previamente no fue la fuente del despliegue definitivo.

## Verificaciones efectivas

| Control                               | Resultado y modalidad                                                                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript / ESLint / build / formato | Aprobados en la verificación local de Encargo 03; sin cambios posteriores de código                                                                                                                     |
| Motor simulado                        | 9/9 aprobadas; 1664.57 ms                                                                                                                                                                               |
| Playwright sobre build interceptado   | 72/72 aprobadas, 70.04 s, cuatro tamaños; resultado previo conservado                                                                                                                                   |
| Playwright CLI contra URL pública     | **No aprobado: 72 fallos por `ERR_NETWORK_ACCESS_DENIED` al navegar**, 47.00 s; el Chromium de terminal no pudo acceder a red. No se atribuyen a una regresión ni se cuentan como aprobados             |
| HTTP real sin cookies                 | **9/9 respuestas 200**: seis rutas, JS, CSS y favicon; MIME correctos                                                                                                                                   |
| Integridad de recursos                | JS, CSS y favicon públicos idénticos byte a byte al build local; SHA-256 registrados                                                                                                                    |
| Navegador real por HTTPS              | **6/6 pantallas con apertura directa y recarga**, en escritorio y móvil 390×844; encabezado correcto, aviso demo visible y sin overflow horizontal                                                      |
| Flujo de negocio real en navegador    | Explorar → consulta puntual → planificar → evaluar dos alternativas → seleccionar B → ficha; laboratorio y evaluación móvil comprobados                                                                 |
| Consola observada                     | Sin errores en la inspección del navegador real; no sustituye toda la suite automatizada                                                                                                                |
| Localización Perú                     | UTC−5/`America/Lima`, fecha nativa observada 05/12/2026 y horas en 24 h; sin inconsistencia que requiera modificar interfaz                                                                             |
| Secretos y exclusiones                | Escaneo previo sin coincidencias de secretos; dependencias, dist, logs y evidencias excluidos. La revisión de origen/staging se conservó; el responsable realizó el commit/push y confirmó árbol limpio |

Rutas comprobadas por HTTP y por navegador con recarga:

| Pantalla | Ruta           | HTTP     | Escritorio y móvil                                           |
| -------- | -------------- | -------- | ------------------------------------------------------------ |
| S01      | `/`            | 200 HTML | Apertura/recarga correctas                                   |
| S02      | `/explorar`    | 200 HTML | Apertura/recarga correctas                                   |
| S03      | `/planificar`  | 200 HTML | Apertura/recarga correctas                                   |
| S04      | `/comparar`    | 200 HTML | Recuperación sin sesión de evaluación; sin error del hosting |
| S05      | `/ficha`       | 200 HTML | Recuperación sin sesión de evaluación; sin error del hosting |
| S06      | `/laboratorio` | 200 HTML | Apertura/recarga y controles correctos                       |

Las seis rutas retornan el mismo index HTML (715 bytes), acreditando el fallback SPA real. Con sesión React activa, S04 y S05 muestran la evaluación y alternativa seleccionadas; una recarga inicia otra sesión y ofrece recuperación desde el planificador, comportamiento documentado.

Demostración observada: Cumbres, 5 dic 2026, 05:00/09:00, mínima deseada 5 °C. A: mínima 1.9 °C, fuera de preferencias; B: 7.4 °C, cumple; ambas con recursos/acceso por confirmar. Seleccionar B conserva 09:00 y 7.4 °C en ficha. Laboratorio: humedad, 10:00, celda ARGON (15,8), 58.8 %. Menú y evaluación funcionan a 390 px. Todos son valores **simulados**.

## Evidencia reproducible

Directorio local excluido de Git: `test-results/encargo-03/hosting-20261204/`.

- `http-evidence.json`: URL, fecha de verificación UTC, nueve estados/MIME/tamaños/hashes, sin cookies ni interceptación.
- `browser-evidence.json`: observaciones del navegador real, seis rutas y recargas en escritorio/móvil, flujo y límites; no es un reporte de la suite CLI.
- `playwright-http.json`, `playwright-http.log`, `verification/`: intento remoto bloqueado y trazas. No confundir con el reporte satisfactorio interceptado de `test-results/encargo-03/playwright.json`.
- `playwright.http.config.ts`: configuración temporal del destino real, sin cambiar la configuración habitual versionada. Desde app/frontend: `npm test -- --config=test-results/encargo-03/hosting-20261204/playwright.http.config.ts` en un entorno con acceso de Chromium a red. Usar otra carpeta de salida para conservar evidencia.

La inspección visual del navegador incluyó S01 de escritorio y S06 móvil. No se repitió la auditoría estética ni se cambió su rúbrica.

## Bloqueos resueltos y limitaciones

El responsable resolvió Git, creó y publicó `365c1b0`; se verificó mediante repositorio local y conector GitHub. Vercel permitió operar con sesión activa y completar el despliegue: **no persiste bloqueo de autenticación**. No se manipuló la configuración 2FA ni se solicitaron credenciales.

El bloqueo de HTTP local de la etapa previa sigue como antecedente; ahora el hosting público sí se comprobó por peticiones reales y navegador. Persiste únicamente la restricción de red del Chromium ejecutado por terminal; por eso no se declara aprobada la suite automatizada remota completa.

Advertencias del build de Vercel: engines Node abierto (`>=22.12.0`, puede variar de major), opción npm `cache-dir` y versión ESLint declarada sin soporte; además npm informó scripts de instalación de esbuild no cubiertos por allowScripts. El build terminó correctamente y npm reportó cero vulnerabilidades en esa instalación. No se actualizaron dependencias ni permisos para silenciar avisos.

H12 sigue pendiente para integración: adaptar los tipos de coordenadas/cobertura/muestreo/celda sintética después del acuerdo con Evelyn y Brian. Horizonte fijo sintético 4–12 dic 2026; sin pronósticos, disponibilidad, acceso o seguridad reales certificados. No se validaron dispositivos físicos, lector de pantalla ni producción con backend/modelo.

**Dictamen definitivo de Encargo 03:** preparado para entrega interna y demostración navegable del prototipo simulado. URL pública y trazabilidad GitHub/hosting verificadas; limitación explícita de automatización remota y H12 reservados para su etapa correspondiente. [Entrega para Evelyn y Brian](ENTREGA_BACKEND.md).
