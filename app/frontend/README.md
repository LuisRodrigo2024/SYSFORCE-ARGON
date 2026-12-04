# ARGON — Frontend

Base de inteligencia meteorológica para operaciones turísticas. Fuente del producto: [especificación funcional](../../docs/ESPECIFICACION_FUNCIONAL.md).

**Encargo 01 consolidado:** S01 y layout aprobados, seis rutas navegables, vistas provisionales S02–S06 y servicios de demostración. Los resultados técnicos fueron ejecutados y confirmados por el responsable del frontend desde PowerShell local el 4 de diciembre de 2026. El agente de cierre inspeccionó archivos y capturas existentes; no repitió esas ejecuciones. El flujo funcional P0 con backend/modelo corresponde a etapas posteriores.

## Ejecución reproducible

Requisitos: Node.js 22.12+ y npm. Entorno confirmado por el responsable: Node **24.19.0**, npm **11.17.0**. Desde `app/frontend/`:

```powershell
npm ci
npm run dev
```

`package-lock.json` existe (formato v3), coincide con las dependencias y requisitos de `package.json` y debe incluirse en el primer commit. Usar `npm ci` para reproducir sus versiones. Reservar `npm install` para cambios deliberados de dependencias y conservar el lockfile actualizado. Durante el cierre se comprobó la coherencia del lockfile; no se realizó una nueva instalación limpia.

Vite muestra la URL efectiva, normalmente `http://127.0.0.1:5173`. Para fijar el puerto:

```powershell
npm run dev -- --port 5173 --strictPort
```

Verificaciones disponibles:

```powershell
npm run typecheck
npm run lint
npm run build
npm run preview
npx playwright install chromium
npm test
npm run format:check
```

Playwright inicia su servidor de pruebas en `http://127.0.0.1:5173`; detener cualquier servidor que ocupe ese puerto antes de `npm test`. El cierre no inició ni detuvo servidores del responsable. La URL anterior es la configurada; el responsable confirmó `npm run dev` satisfactorio sin indicar aquí una URL específica de su sesión.

## Estado validado

| Verificación ejecutada por el responsable | Resultado confirmado                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| Rama y remoto                             | `feature/frontend` creada; `git fetch origin` satisfactorio                |
| Instalación                               | 205 paquetes añadidos; npm reportó 0 vulnerabilidades en esa ejecución     |
| Desarrollo, tipado y lint                 | `npm run dev`, `npm run typecheck`, `npm run lint`: satisfactorios         |
| Compilación                               | `npm run build`: satisfactorio, 2.67 s                                     |
| Pruebas automatizadas                     | Playwright: 20/20, 36.7 s; 5/5 por configuración                           |
| Revisión visual manual del responsable    | Dirección visual de S01 y layout aprobados mediante capturas de escritorio |

Las pruebas automatizadas cubren escritorio 1440×900, laptop 1280×800, tablet 768×1024 y móvil 390×844. No equivalen a una auditoría visual o de accesibilidad completa. Los bloqueos iniciales de DNS y permisos quedaron superados por la ejecución local reportada; ya no describen el estado del proyecto.

Detalles de procedencia, evidencia y alcance del primer commit en [VALIDACION.md](./VALIDACION.md).

## Stack y decisiones conservadas

Versiones leídas del lockfile y coincidentes con los paquetes locales durante el cierre:

| Tecnología                 | Versión resuelta |
| -------------------------- | ---------------- |
| React / ReactDOM           | 19.3.1 / 19.3.1  |
| TypeScript                 | 5.9.3            |
| Vite                       | 7.3.8            |
| Tailwind CSS / plugin Vite | 4.3.5 / 4.3.5    |
| React Router DOM           | 7.18.7           |
| Lucide React               | 0.468.0          |
| Playwright Test            | 1.65.2           |
| ESLint                     | 9.39.5           |
| Fontsource Inter / Manrope | 5.3.0 / 5.3.0    |

SPA con React y TypeScript estricto. Tailwind v4 mediante plugin Vite; tokens y clases semánticas centralizados. BrowserRouter conserva rutas legibles, retroceso y 404. Una futura publicación necesita fallback de rutas SPA a `index.html`, manteniendo 404 para recursos inexistentes. No hay despliegue en este encargo.

Lucide y fuentes empaquetadas localmente. Controles nativos suficientes para esta etapa; shadcn/ui, Recharts o MapLibre solo se incorporarán ante un uso concreto. Estado React local, sin gestor global, cuentas, persistencia empresarial o endpoints anticipados.

## Arquitectura

| Directorio        | Responsabilidad                                            |
| ----------------- | ---------------------------------------------------------- |
| `src/app/`        | Inicio, router y efectos de navegación                     |
| `src/components/` | Layout, UI, turismo, meteorología y feedback reutilizables |
| `src/config/`     | Navegación y trazabilidad S02–S06                          |
| `src/hooks/`      | Consulta con cancelación y reintento                       |
| `src/lib/`        | Duraciones y fechas en America/Lima                        |
| `src/mocks/`      | Catálogo y disponibilidad deterministas                    |
| `src/pages/`      | S01, vistas provisionales y 404                            |
| `src/services/`   | ProductService y proveedor sustituible                     |
| `src/styles/`     | Tokens y adaptación visual                                 |
| `src/types/`      | Modelos internos provisionales                             |
| `tests/`          | Navegación y generación de capturas Playwright             |

`useOperationCenter` consulta `ProductService`, actualmente implementado con `mockProvider`. Solo se implementan OP01 (catálogo) y un estado mínimo OP05 (sin consulta real). El proveedor devuelve copias de fixtures deterministas y acepta AbortSignal. El hook descarta respuestas tras abandonar la vista; las pantallas no importan mocks.

Para integrar, implementar otro proveedor y adaptar respuestas en `services/`. Acordar endpoints, errores, unidades, muestreo, cobertura y ejes con Evelyn/Brian. Los tipos internos no constituyen un contrato HTTP. OP02/03/04/06 se ampliarán con las pantallas funcionales.

## Diseño y datos

Se conservan identidad ARGON, paleta, tipografías, layout, navegación lateral y componentes reutilizables. Azul profundo #102C3C, verde andino #087F75, glaciar #65BFD1, nieve #F4F7F8, ámbar #D9A24A y blanco. Manrope en títulos e Inter en interfaz; tokens en `src/styles/global.css`.

SVG originales de montañas, recorrido, grillas conceptuales y favicon. No documentan geografía real ni resultados del modelo. La representación de aproximadamente 27 km frente a 3 km explica resolución espacial y no promete precisión.

La marca de demostración permanece visible. Itinerarios ficticios, cobertura pendiente y coordenadas desconocidas; sin meteorología, emisión, horizonte o versión del modelo inventados. Seleccionar una referencia transmite su ID a S02 provisional mediante el mismo servicio.

## Evidencia disponible y Git

Existen ocho capturas completas en `test-results/navigation-visual-review-artifacts-{desktop,laptop,tablet,mobile}/`: `S01.png` y `S03-provisional.png` por configuración. El agente de cierre inspeccionó las ocho; no las regeneró. También existen el informe HTML en `playwright-report/index.html` y `.last-run.json` con estado `passed` sin pruebas fallidas. Los artefactos son locales y se regeneran con `npm test`; no forman parte del commit.

`.gitignore` excluye `node_modules/`, `dist/`, `test-results/`, `playwright-report/`, `*.tsbuildinfo` y `*.local`. El lockfile sí se versiona. Cambios circunscritos al frontend; la especificación funcional sin rastrear preexistente queda fuera del commit propuesto. No se realizaron commits, push ni staging durante el cierre.

## Continuidad pendiente

No iniciar Encargo 02 sin un nuevo encargo. Secuencia prevista: S03 → S04 → S06 → S02; S05 P1 después, si corresponde. Primero acordar catálogo verificado, dominio y contrato mínimo; después integrar GFS actual y el mismo modelo de Kaggle para la aceptación P0.

Mejoras reservadas al siguiente encargo: aumentar ligeramente textos secundarios, reducir espacios innecesarios en vistas operativas, breadcrumbs según pantalla, integrar las vistas provisionales al volverlas funcionales y priorizar productividad/densidad en S03/S04/S06. Conservar la identidad aprobada.
