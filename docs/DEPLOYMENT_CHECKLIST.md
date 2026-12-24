# ARGON: ejecución local y checklist de despliegue

## Estado de la consolidación

`main` reúne el frontend, la API FastAPI, la protección ante pronósticos indisponibles y los artefactos del modelo final. La configuración de Render conserva `ARGON_ENGINE=mock` por seguridad. La ejecución real del modelo todavía requiere los datos oficiales de competencia y una prueba de paridad.

**Los archivos de datos de Kaggle son solo para la competencia y no pueden redistribuirse. No subir `static.npz`, `train.npz`, `test.npz`, `sample_submission.csv`, credenciales ni salidas con datos a este repositorio público.** `.gitignore` excluye `data/*`, `*.npz`, `*.csv`, `.env` y `kaggle.json`; `data/README.md` sí se conserva.

## Preparar `static.npz` para uso local

No lo adjuntes al repositorio ni a un Pull Request. Descárgalo desde la competencia de Kaggle con una cuenta autorizada y déjalo en:

```text
data/static.npz
```

En Windows, configura las credenciales de Kaggle fuera del repositorio, por ejemplo en `%USERPROFILE%\.kaggle\kaggle.json`. No copies ese archivo al proyecto. Desde la raíz del repositorio:

```powershell
py -m pip install kaggle
kaggle competitions download -c hackathon-ia-pucp-2026 -p data
Expand-Archive -Path data\hackathon-ia-pucp-2026.zip -DestinationPath data -Force
```

Si ya tienes el ZIP, puedes extraerlo manualmente en `data/`. Comprueba que `data/static.npz` existe y no lo fuerces al staging:

```powershell
Test-Path data\static.npz
git check-ignore -v data/static.npz
git status --short
```

El segundo comando debe indicar que el archivo está ignorado. Si `git status` lo muestra, detén el commit y revisa `.gitignore`; no uses `git add -f`.

## Probar el modelo localmente

Requisitos: Python 3.11+, dependencias de `requirements.txt` en la raíz y acceso autorizado a la data oficial. El modelo de `models/` usa PyTorch, pandas y SciPy. El archivo de pesos está versionado; la data oficial no.

En PowerShell, desde la raíz:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
$env:ARGON_ENGINE = "torch"
$env:ARGON_STATIC_NPZ = (Join-Path $PWD "data\static.npz")
Set-Location backend
python -m uvicorn argon_api.main:app --reload
```

En otra terminal, para conectar el frontend local a esa API:

```powershell
Set-Location frontend
npm ci
$env:VITE_API_BASE_URL = "http://localhost:8000"
npm run dev
```

Verifica `/api/salud` y `/api/modelo`. El motor real debe identificarse como no demo y exponer versión y hash de pesos. Si el archivo oficial no está disponible, el motor debe fallar explícitamente; no presentar el resultado simulado como real.

Antes de considerar la integración funcional:

- [ ] Ejecutar las pruebas del backend: `python -m pytest -q tests` desde `backend/`.
- [ ] Ejecutar `python scripts/verificar_paridad.py --submission <ruta-a-la-submission-final.csv>` desde `backend/`, usando la submission final del equipo; no sustituirla por `sample_submission.csv`.
- [ ] Confirmar `isDemo: false`, versión del modelo y `weightsSha256` en la API.
- [ ] Probar catálogo, disponibilidad, consulta por etapa, evaluación y grillas.
- [ ] Probar también la respuesta cuando no hay pronóstico: el catálogo y las etapas deben seguir visibles, con operaciones meteorológicas deshabilitadas.
- [ ] Confirmar que los `.npz`, `.csv` de competencia y credenciales no aparecen en el diff ni en staging.

## Preparación para desplegar después

Vercel publica el frontend (`Root Directory: frontend`); la inferencia FastAPI requiere un backend accesible por HTTP (el servicio actual de referencia es Render). Para conectar el frontend desplegado, se configurará `VITE_API_BASE_URL` con la URL del backend y se permitirá ese origen exacto en `ARGON_CORS_ORIGINS`.

- [ ] Integrar la data de forma privada y autorizada en el entorno de inferencia, usando `ARGON_STATIC_NPZ`; no incluirla en GitHub.
- [ ] Elegir un entorno con memoria suficiente y medir la carga del ensamble. Los pesos ocupan alrededor de 530 MB antes de contar Python, PyTorch y memoria de trabajo.
- [ ] No cambiar `ARGON_ENGINE=mock` a `torch` hasta que `static.npz`, dependencias y pesos estén disponibles y la paridad local haya pasado.
- [ ] Configurar `ARGON_ENGINE`, `ARGON_MODEL_VERSION`, `ARGON_STATIC_NPZ`, `ARGON_CORS_ORIGINS`, `ARGON_JWT_SECRET` y `ARGON_ADMIN_TOKEN` en el proveedor, sin guardarlos en Git.
- [ ] Verificar salud, disponibilidad, modelo, evaluación y recursos estáticos tras cada despliegue.
- [ ] Confirmar que las respuestas reales tienen `isDemo: false` y que la interfaz conserva el aviso cuando falte cobertura.

Render documenta 512 MB de RAM para su instancia web gratuita; este ensamble tiene aproximadamente 530 MB de pesos, por lo que ese plan no es un objetivo de despliegue fiable. Además, los servicios usan filesystem efímero por defecto; los discos persistentes están disponibles en servicios de pago. Mide el consumo y define un almacenamiento privado antes de migrar: [planes de cómputo](https://render.com/docs/compute-plans) · [discos](https://render.com/docs/disks).

El repositorio también contiene `ml/motor_hf/` como alternativa para separar la inferencia. Esa ruta requiere configurar y probar su propio servicio y secreto `STATIC_NPZ_B64`; no se considera desplegada por el hecho de estar en Git.
