# ARGON · Dirección visual Expedition

Fecha: 7 de diciembre de 2026. Iteración local sobre `feature/frontend`, base `365c1b0`.

## Idea

ARGON ayuda a comparar condiciones meteorológicas durante un recorrido. Su identidad parte del territorio: fotografía de montaña, tipografía de gran presencia y una interfaz operativa tranquila. La referencia monocromática entregada por Luis guía los colores; el símbolo de ARGON es una composición geométrica original, sin reproducir la marca de la imagen.

La portada presenta el producto y dirige a explorar o planificar. Las demás pantallas dan prioridad a formularios, etapas y valores. Se conserva la identificación de demostración y datos simulados.

## Referencias investigadas

| Referencia                                                                                                    | Aporte a esta propuesta                                                                                                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [White Desert](https://white-desert.com/)                                                                     | Presentación editorial de expediciones y protagonismo del paisaje.                                                        |
| [Linear · Design refresh](https://linear.app/now/behind-the-latest-design-refresh)                            | Navegación estable, jerarquía y superficies de trabajo sobrias.                                                           |
| [Frontend design · Anthropic](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) | Recurso de instrucciones consultado para definir una identidad coherente con el producto. No se instaló como dependencia. |
| [React Bits](https://www.reactbits.dev/get-started/introduction)                                              | Catálogo de movimiento evaluado. Las animaciones finales se implementaron con CSS y las APIs del navegador.               |
| [shadcn/ui Blocks](https://ui.shadcn.com/blocks)                                                              | Plantillas evaluadas como referencia de composición. Se mantuvieron los componentes existentes de ARGON.                  |

Se adaptaron criterios de composición; no se copiaron páginas completas ni se incorporó una plantilla o biblioteca de animación.

## Sistema visual

| Elemento              | Definición                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Navegación            | Grafito `#171717`, selección `#323232`, texto claro.                                                                   |
| Fondo de trabajo      | `#F5F5F5`, paneles blancos y bordes suaves.                                                                            |
| Texto                 | Principal `#1A1A1A`; texto secundario mayoritariamente `#686868`.                                                      |
| Acciones              | Negro o blanco según la superficie, con etiquetas explícitas.                                                          |
| Tipografía de portada | Barlow Condensed 600, alojada localmente.                                                                              |
| Interfaz              | Manrope 400–700, alojada mediante los recursos existentes del proyecto.                                                |
| Datos meteorológicos  | Se conserva la escala cromática de las matrices y su leyenda. La paleta de marca no sustituye el significado del dato. |
| Señales de atención   | Color reservado para advertencias y errores; también se expresa su significado mediante texto.                         |

## Aplicación por pantalla

| Pantalla           | Tratamiento                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------- |
| S01 · Inicio       | Portada fotográfica, mensaje principal, dos acciones, secuencia de uso y catálogo editorial. |
| S02 · Explorador   | Selección de recorrido con acento lateral, detalle fotográfico y etapas claras.              |
| S03 · Planificador | Formularios agrupados y resumen oscuro que destaca la evaluación.                            |
| S04 · Comparador   | Alternativa seleccionada oscura; valores, unidades y detalle de etapas con jerarquía.        |
| S05 · Ficha        | Documento de lectura y copia con superficies claras y estilos de impresión.                  |
| S06 · Laboratorio  | Controles neutros; protagonismo de las matrices y escala compartida.                         |

## Movimiento y adaptación

- Entrada de portada: fotografía con acercamiento leve y aparición escalonada del contenido.
- Secciones de inicio: revelado al entrar en pantalla, sin bloquear contenido cuando no hay soporte del navegador.
- Acciones: respuesta breve de color, borde e icono al interactuar.
- `prefers-reduced-motion`: desactiva las animaciones y mantiene el contenido visible.
- Móvil: navegación desplegable, acciones apiladas, columnas adaptadas y campos de al menos 48 px de altura con texto de 16 px.
- Se conservan etiquetas, foco visible, estados de consulta y alternativas textuales a las visualizaciones.

## Recursos y licencias

- Fotografía: [Unsplash · N97jniAtnpk](https://unsplash.com/photos/N97jniAtnpk), bajo la [licencia de Unsplash](https://unsplash.com/license). Archivo local: `public/images/cordillera-editorial.jpg`. Se utiliza como paisaje de referencia; no representa los itinerarios ficticios ni una condición meteorológica actual. El crédito también aparece en el inicio.
- Fuente Barlow Condensed: [Google Fonts](https://github.com/google/fonts/tree/main/ofl/barlowcondensed), licencia OFL incluida en `public/fonts/OFL-Barlow.txt`.
- Marca vectorial: `src/components/ui/ArgonMark.tsx`; favicon correspondiente en `public/favicon.svg`.
- Estilos de dirección visual: `src/styles/expedition.css`; componentes, formularios y dominio existentes conservados.

## Revisión y límites de esta entrega

Se compiló el frontend y se generaron capturas del build para revisar composición a 1440 px y 390 px. La primera revisión permitió corregir espacio del buscador, contraste secundario y correspondencia de la leyenda con las matrices. Las evidencias locales están en `test-results/design-v2/`, excluidas de Git.

Las capturas usan un origen interceptado que sirve los archivos del build: acreditan el aspecto renderizado, no un despliegue HTTP. No se ejecutó la batería funcional, por indicación del responsable, quien realizará la validación de interacción. Las animaciones se desactivan en las capturas estáticas para evitar imágenes a mitad de transición.

Esta versión permanece local para revisión. La URL pública anterior no representa todavía este rediseño. No se modificaron el proveedor simulado, el motor, los tipos de negocio, los JSON, el backend ni el modelo; no se publicó, no se hizo commit y no se fusionó hacia `main`.

## Revisión Ridge — proporciones, navegación y tipografía

Referencia inspeccionada en MotionSites: [Lauberhorn Ridge](https://motionsites.ai/design/lauberhorn-ridge), categoría Hiking App. Se tomó como referencia el equilibrio entre paisaje, información del recorrido y datos meteorológicos. No se descargó su código ni se reutilizó el prompt de la plantilla.

La revisión incorpora una navegación horizontal con selección por subrayado, portada contenida y títulos de 64 px como máximo. Los títulos de trabajo utilizan 36 px y los de panel 20 px; la información de apoyo pasa a 12–14 px. Se sustituyen los títulos condensados por Space Grotesk, conservando Manrope para lectura y controles. Space Grotesk se distribuye localmente con su licencia OFL en `public/fonts/OFL-SpaceGrotesk.txt`, procedente de Google Fonts.

Los cambios de esta revisión están en `src/styles/ridge.css`. La captura de la propuesta se encuentra en `test-results/design-v2/ridge-01/`. La versión continúa local, pendiente de revisión visual del responsable.
