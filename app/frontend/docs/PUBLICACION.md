# ARGON — Publicación, Encargo 03

4 de diciembre de 2026, America/Lima. Publicación autorizada por el responsable; conservar rama `feature/frontend` y ascendencia `4aa19bf`. Sin merge, backend real, cambios de diseño ni servicios de pago.

## Verificaciones ejecutadas

| Control             | Resultado efectivo                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------- |
| TypeScript          | Aprobado                                                                                      |
| ESLint              | Aprobado                                                                                      |
| Motor               | 9/9, 1664.57 ms                                                                               |
| Build               | Aprobado, Vite 7.3.8, 5.72 s                                                                  |
| Playwright          | 72/72, 70.04 s, cuatro tamaños; 0 omitidas/fallidas/flaky                                     |
| Formato global      | Aprobado también después de consolidar documentación                                          |
| Secretos/artefactos | 76 candidatos revisados, nueve JSON; 0 coincidencias en el escaneo; staging bloqueado y vacío |

La suite usó el build recién compilado por interceptación, **no HTTP real**. Registros en `test-results/encargo-03/`, excluidos de Git. Se conserva intacta la evidencia de 02.1.

## HTTP, Git y hosting

Vite inició en `http://127.0.0.1:5183`, pero Invoke-WebRequest y el navegador real agotaron la conexión. La política automática rechazó la solicitud de permisos adicionales para comprobar HTTP local. No se ha acreditado su funcionamiento por red.

Git remoto por terminal devolvió conexión restablecida y `gh auth status` agotó el handshake TLS. El conector de GitHub sí lee el repositorio; al inspeccionarlo no existían la rama remota ni el commit local `4aa19bf`. Publicar una instantánea con otra historia perdería la continuidad solicitada, por lo que se conserva la ascendencia local.

Vercel es accesible con sesión iniciada. Se prepara `app/frontend/vercel.json`: Vite, build, salida dist y fallback SPA, conforme a https://vercel.com/docs/frameworks/frontend/vite. El resultado del despliegue y su URL deben comprobarse antes de declarar publicación completa.

También se creó un Site alternativo, todavía **sin versión publicada**; su preparación de repositorio falló por conexión restablecida. No se presenta su URL prevista como entrega navegable.

## Localización y límites

La conversión de fecha/hora usa UTC−5 y la presentación `es-PE`/`America/Lima`. No se detectó un error real de conversión; no se cambió la interfaz. El formato del selector nativo depende del navegador/sistema. La marca de datos simulados se conserva en el layout común de las seis pantallas.

H12 y acuerdos de datos reales continúan en [ENTREGA_BACKEND.md](ENTREGA_BACKEND.md). No se repite la auditoría estética ni se altera su rúbrica.

## Bloqueos concretos y continuación mínima

**Staging/commit/push pendientes:** `git add --all -- app/frontend` devolvió `Unable to create .git/index.lock: Permission denied`. El índice sigue vacío y HEAD permanece en `4aa19bf0695d7c7e24a06fab945c2b69bf0474cc`. No se ejecutó commit ni push de una versión incompleta. El frontend tiene permisos de escritura, pero los metadatos Git están protegidos. No se modificaron permisos ni se trasladó el índice para eludir la restricción.

En una terminal propia con permisos normales, desde la raíz del repositorio, comprobar la rama y ejecutar secuencialmente, deteniéndose ante cualquier error:

```powershell
git branch --show-current
# Debe ser feature/frontend
git add --all -- app/frontend
git diff --cached --check
git diff --cached --name-status
# Revisar: solo frontend, sin node_modules, dist, capturas, logs ni credenciales.
git commit -F app/frontend/test-results/encargo-03/COMMIT_MESSAGE.txt
git push -u origin feature/frontend
git rev-parse HEAD
```

**Vercel preparado, sin desplegar:** se cargó el ZIP estático de 77 archivos (aproximadamente 1.4 MB descomprimidos), con CSS/JS/fuentes locales, favicon, index y fallback SPA. El equipo seleccionado muestra plan Hobby. El flujo presentó el aviso «Secure Your Account with 2FA». La revisión automática rechazó pulsar «Skip Setup» por considerarlo una decisión de seguridad de la cuenta que necesita intervención humana. El responsable debe resolver personalmente ese aviso; después se puede nombrar el proyecto `argon-sysforce-demo` y desplegar sin contratar servicios de pago.

Paquete preparado: `test-results/encargo-03/ARGON_PUBLICACION_STATIC.zip`. Esta publicación manual usa el build validado; no acredita que la rama esté publicada en GitHub ni crea integración continua. Para despliegues desde Git, conservar raíz `app/frontend` y publicar la rama después de resolver el bloqueo Git.

**URL pública verificada: ninguna todavía.** Están pendientes inicio, seis rutas, recarga directa, recursos estáticos, móvil y flujo de evaluación por HTTP en el destino real. No se sustituyen esas comprobaciones por las 72 pruebas interceptadas.

**Dictamen provisional:** listo para coordinación funcional interna con Evelyn/Brian como simulación; entrega pública y trazabilidad remota bloqueadas hasta completar los pasos anteriores y verificar el hosting. No equivale a aceptación de producción o integración real.
