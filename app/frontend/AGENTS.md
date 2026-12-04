# ARGON frontend — continuidad

ARGON apoya planificación turística con meteorología por etapa y hora; no certifica seguridad. Leer `../../docs/ESPECIFICACION_FUNCIONAL.md`, `../../docs/CONTRIBUTING.md`, README y VALIDACION. La especificación rige el producto; el encargo del usuario delimita la etapa.

## Estado aprobado y límites

Encargo 01 consolidado: S01 y layout aprobados, seis rutas y S02–S06 provisionales. Rama `feature/frontend`, lockfile presente. El responsable confirmó desde PowerShell local: instalación (205 paquetes, 0 vulnerabilidades reportadas por npm en esa ejecución), Node 24.19.0, npm 11.17.0, Vite 7.3.8, dev/tipado/lint/build satisfactorios (build 2.67 s) y Playwright 20/20 en 36.7 s. Aprobación visual manual de escritorio; el agente de cierre inspeccionó ocho capturas existentes sin repetir esas ejecuciones. Ver procedencia en VALIDACION.

- No reconstruir el frontend aprobado ni iniciar Encargo 02 sin nuevo encargo.
- Cambiar solo `app/frontend/` salvo autorización; conservar documentación compartida, backend, modelo, datos, entrenamiento y scripts oficiales.
- Revisar Git local/remoto. Sin commits ni push sin aprobación expresa; no reset/clean/force ni sobrescribir cambios ajenos. No eludir protecciones del entorno.
- La especificación funcional sin rastrear preexistente queda fuera del commit frontend propuesto, salvo autorización específica posterior.
- No delegar automáticamente. Evitar dependencias y carpetas sin uso real.

## Arquitectura y código

React + TypeScript estricto + Vite + Tailwind v4 + React Router + Lucide; versiones resueltas en package-lock.json y README. `app/`: inicio/router; `config/`: navegación y trazabilidad; `pages/`: pantallas; `components/`: UI/layout/tourism/weather/feedback; `hooks/`: estado de consulta; `types/`: modelos internos; `mocks/`: fixtures; `services/`: proveedor; `lib/`: formato; `styles/`: tokens/reglas.

Pantalla consulta hook, hook consulta ProductService y servicio usa proveedor intercambiable. No importar fixtures desde pantallas. Implementadas OP01 y estado mínimo OP05; ampliar otras operaciones cuando corresponda. No imponer JSON/endpoints a backend. Mantener cancelación, carga/error/vacío/reintento, tipado sin any y estado React sencillo. Añadir contexto de sesión cuando S03/S04 lo requieran, sin persistencia empresarial.

## Diseño y dominio

Conservar identidad gráfica, paleta, Manrope/Inter locales, layout, navegación lateral, arquitectura modular, servicios/mocks separados, componentes reutilizables y stack actual. Reutilizar ActionLink, Button, Badge, SectionHeading, Feedback, ItineraryCard, ForecastProvenance y ResolutionStory. Tokens en global.css; controles de 44 px, foco visible, teclado, adaptación y movimiento reducido. No simular controles operativos para funciones pendientes.

Mocks deterministas con marca visible. Itinerarios ficticios, cobertura pendiente y coordenadas null. No inventar meteorología, emisión, precisión, acceso, disponibilidad, cierres, ahorros o estadísticas empresariales. No inferir precipitación/tormentas/avalanchas desde RH/T/U/V. Sin autenticación, pagos, reservas o P2. No sustituir el modelo obligatorio de Kaggle con otra API.

Presentación: °C, %, km/h, America/Lima; separar emisión y hora válida. Acordar conversiones/muestreo con backend. GFS 17×13, fila 0 norte; modelo 70×35, fila 0 sur; columna 0 oeste. No extrapolar cobertura. Mayor resolución no garantiza precisión.

Mejoras aprobadas para un encargo posterior: textos secundarios algo mayores, menor espacio innecesario en vistas operativas, breadcrumbs contextuales, integrar las vistas provisionales al hacerlas funcionales y priorizar productividad/densidad en S03/S04/S06. No aplicarlas durante este cierre.

## Reproducibilidad y validación

Desde este directorio: `npm ci`; `npm run dev`; `npm run typecheck`; `npm run lint`; `npm run build`; `npx playwright install chromium`; `npm test`; `npm run format:check`. Usar npm install solo al cambiar deliberadamente dependencias; conservar y versionar lockfile.

Excluir node_modules, dist, reportes, test-results, archivos locales y *.tsbuildinfo; no excluir package-lock.json de Git. Las capturas y reportes son evidencia local regenerable. No modificar ni borrar evidencia ajena para documentar una revisión.

Revisar seis rutas, selección, retroceso, recarga/directas/404, consola/recursos, estados, foco, contraste y desbordamiento. Tamaños: 1440×900, 1280×800, 768×1024 y 390×844. Distinguir siempre ejecución automatizada, revisión visual manual e inspección de artefactos; atribuir resultados reportados al responsable y no presentarlos como una nueva corrida del agente. Registrar solo verificaciones realmente realizadas o confirmadas, con su fuente. Una captura generada no equivale a aprobación visual automática.

Publicación futura requiere fallback SPA a index.html; no publicar fuera del alcance autorizado. La aceptación P0 con backend/modelo real sigue pendiente.
