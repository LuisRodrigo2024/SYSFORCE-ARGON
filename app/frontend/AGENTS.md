# ARGON frontend — continuidad

## Etapa vigente: Encargo 03

El responsable aprobó Encargos 01, 02 y 02.1 como prototipo simulado y autorizó staging, commit, push de `feature/frontend` y publicación sin pago. Conservar ascendencia `4aa19bf`, cambios aprobados y avisos de demo. No merge, rediseño ni integración real. Las prohibiciones históricas de la auditoría describen esa etapa y no bloquean esta autorización.

Leer `docs/ENTREGA_BACKEND.md` y `docs/PUBLICACION.md` para el estado efectivo. Las 72 pruebas interceptadas no acreditan HTTP; no declarar URL pública hasta comprobarla en navegador. Vercel utiliza raíz app/frontend y vercel.json con fallback SPA. No versionar artefactos ni credenciales de hosting.

## Continuidad tras Encargo 02.1

Leer `docs/AUDITORIA_INTEGRAL_ARGON.md` antes de otra iteración. No confundir el estado inicial de Encargo 02 con las correcciones actuales. Mantener avisos de consulta anterior en S02 y en texto copiable S05; asociaciones aria-invalid/aria-describedby y foco de validación; resumen S03 con restricciones y acceso directo en pantallas estrechas; etiquetas estables de alternativas en gráficos; leyenda común previa a las matrices y conteos de celdas ausentes.

72/72 Playwright y 9/9 motor ejecutados en 02.1. Navegador del entorno localizado mediante PLAYWRIGHT_BROWSERS_PATH; validación funcional por interceptación del build real. HTTP local bloqueado por socket; no darlo por aprobado. Formato global aprobado tras corregir los siete archivos heredados, con autorización expresa del cierre. Evidencia en test-results/argon-audit, excluida de Git. Nunca reutilizar una carpeta de salida si contiene evidencia que deba conservarse; el script audit-probe rechaza sobrescrituras.

La frontera ProductService es sustituible, pero los tipos actuales contienen convenciones de demo (coordinates null, geographicCoverage unverified y samplingPolicy acotada). Adaptarlos después del acuerdo con Evelyn/Brian, sin presentar esos literales como contrato definitivo. No iniciar integración, commit, staging, push o despliegue en nombre de esta auditoría.

Leer `../../docs/ESPECIFICACION_FUNCIONAL.md`, `../../docs/CONTRIBUTING.md`, README, VALIDACION y `docs/MAPEO_FUNCIONAL_BACKEND.md`. La especificación rige el producto; el encargo del usuario delimita la etapa.

## Estado y colaboración

Base Encargo 01 aprobada en `4aa19bf`. Encargo 02 construye S01–S06 funcionales con datos simulados, conservando identidad y arquitectura. Rama `feature/frontend`. Los 20 tests del Encargo 01 fueron confirmados por el responsable; las nuevas verificaciones se registran separadamente en VALIDACION.

- Cambiar solo `app/frontend/` salvo autorización; conservar backend, modelo, datos, notebooks, scripts oficiales y especificación.
- No commits, merges, push o despliegue sin aprobación expresa. No reset/clean/force ni sobrescribir trabajo ajeno. Revisar Git y comunicar límites sin eludir protecciones.
- No reconstruir el proyecto ni sustituir el stack. No delegar automáticamente. Reutilizar dependencias existentes.
- Sin P2, cuentas, pagos, reservas, mensajes automáticos o backend paralelo.

## Arquitectura y estado

React + TypeScript estricto + Vite + Tailwind v4 + Router + Lucide. Versiones resueltas en lockfile. Pantalla → hook/contexto → ProductService → proveedor intercambiable. No importar fixtures desde pantallas ni imponer endpoints o JSON definitivos a backend.

`PlanningProvider` conserva catálogo, disponibilidad, borrador, evaluación y alternativa seleccionada. Recarga sin resultados recupera desde planificador; no persistencia empresarial. `useQuery` descarta respuestas de consultas anteriores; `useEvaluationAction` cancela evaluaciones abandonadas y conserva la solicitud evaluada. No presentar resultados anteriores como aplicados a un borrador modificado.

OP01–OP06 en services/product-service.ts; OP06 mantiene métricas/versiones reales desconocidas. Tipos en types/domain.ts, validación compartida en features/planning/validation.ts, motor en mocks/. Mantener carga/error/reintento/vacío, unknown/null y no aplicable diferenciados, tipado sin any y reglas de demo fuera de componentes.

## Datos y dominio

Fixtures deterministas con marca de demostración visible. Itinerarios ficticios, cobertura pendiente, coordenadas/elevaciones null y celdas sintéticas. OP02/03 usan el mismo campo que la grilla fina OP04; GFS simulado promedia muestras de ese campo. El error recuperable del 7 dic se aísla por solicitud/instancia; no aleatoriedad meteorológica.

Paso = salida + minutos acumulados; muestreo provisional en hora completa anterior, sin interpolación. Horizonte sintético fijo 4–12 dic 2026; validar todo el recorrido. No convertir estas convenciones en decisiones definitivas del backend.

UI °C, %, km/h, America/Lima; U/V m/s y dirección meteorológica en grados. Fechas UTC ISO; emisión y hora válida separadas. GFS 17×13, fila 0 norte; salida 70×35, fila 0 sur; columna 0 oeste. Canvas invierte solo la presentación para norte arriba. Las grillas JSON de ejemplo contienen celdas de muestra identificadas, no matrices completas.

`npm run examples` regenera nueve ejemplos desde el proveedor, manteniendo isDemo/provisional. Acordar con Evelyn/Brian: transporte, catálogo, dominio, ejes, muestreo, conversiones, indicadores, caché, disponibilidad, errores y versión del modelo. No escribir ejemplos incoherentes a mano.

No afirmar seguridad, precisión, acceso, disponibilidad, cierres o ahorros sin evidencia. No inferir precipitación/tormentas/avalanchas desde RH/T/U/V. No llamar ráfagas al máximo muestreado ni interpretar preferencias como estándares oficiales o probabilidades de seguridad. No sustituir el modelo de Kaggle por otra API.

## Diseño

Conservar paleta andina, sidebar azul profundo, Manrope/Inter locales, Lucide, SVG originales y layout adaptable. S01 editorial; pantallas operativas con productividad, densidad y legibilidad. Base en global.css y operaciones en operations.css.

Reutilizar UI/layout/feedback, Panel/Field/Notice/Value/DataProvenance, StageTable, EvolutionChart y GridPanel. Etiquetas, foco, teclado y controles de 44 px. Gráficos con unidades, tiempo transcurrido, escala comparable y huecos sin conectar; tabla/tarjetas complementarias. Canvas consultable por puntero, flechas e índices. Ficha reutiliza OP03 y permite copia manual si el portapapeles no está disponible. No crear controles sin comportamiento.

## Ejecución y validación

Desde aquí: `npm ci`, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run build`, `npx playwright install chromium`, `npm test`. Conservar lockfile; npm install solo para cambios deliberados. No desactivar reglas TS/ESLint para pasar controles. Formatear archivos modificados sin alterar otros por conveniencia.

Playwright usa cuatro tamaños y salidas test-results/encargo-02 y playwright-report/encargo-02, separadas de la evidencia anterior. Normalmente inicia servidor 5173; ARGON_TEST_PORT permite otro puerto propio. Si el navegador no accede a red: build y ARGON_OFFLINE_TESTS=1 sirven los bytes reales de dist mediante interceptación en argon.test. Es un origen virtual de pruebas, sin servidor de red ni interfaz sustituta; no acredita TCP/hosting. No usar dist viejo después de cambiar fuente.

Mantener regresión de seis rutas, selección, teclado, recarga/404 y casos de configuración, duplicados, horizonte, preferencias, restricciones, muestras ausentes, reintento, variables/horas/celdas, ficha y cancelación. Pruebas del motor comprueban coherencia OP02/03/04 y determinismo. Inspeccionar capturas reales de seis pantallas, escritorio y móviles; volver a scroll 0 antes de capturar elementos fijos.

Distinguir resultados ejecutados, reportados e inspección visual. Registrar fallos corregidos y limitaciones. Captura generada no equivale a aprobación automática. Excluir node_modules/dist/reportes/capturas/logs/archivos locales/tsbuildinfo; versionar lockfile, código, tests, documentación y ejemplos. Conservar evidencia del responsable. La aceptación final con datos reales sigue pendiente; no publicar sin aprobación.
