# ARGON: ejecuci�n local y checklist de despliegue

## Estado de la consolidaci�n

`main` re�ne el frontend, la API FastAPI, la protecci�n ante pron�sticos indisponibles y los artefactos del modelo final. La rama de Render conserva `ARGON_ENGINE=mock` por seguridad. La ejecuci�n real del modelo todav�a requiere los datos oficiales de competencia y una prueba de paridad.

**Los archivos de datos de Kaggle son solo para la competencia y no pueden redistribuirse. No subir `static.npz`, `train.npz`, `test.npz`, `sample_submission.csv`, credenciales ni salidas con datos a este repositorio p�blico.** `.gitignore` excluye `data/*`, `*.npz`, `*.csv`, `.env` y `kaggle.json`; `data/README.md` s� se conserva.

## Preparar `static.npz` para uso local

No lo adjuntes al repositorio ni a un Pull Request. Desc�rgalo desde la competencia de Kaggle con una cuenta autorizada y d�jalo en:

```text
data/static.npz
```

En Windows, configura las credenciales de Kaggle fuera del repositorio, por ejemplo en `%USERPROFILE%\.kaggle\kaggle.json`. No copies ese archivo al proyecto. Desde la ra�z del repositorio:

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

El segundo comando debe indicar que el archivo est� ignorado. Si `git status` lo muestra, det�n el commit y revisa `.gitignore`; no uses `git add -f`.

## Probar el modelo localmente

Requisitos: Python 3.11, dependencias de `requirements.txt` en la ra�z y acceso autorizado a la data oficial. El modelo de `models/` usa PyTorch, pandas y SciPy. El archivo de pesos est� versionado; la data oficial no.

En PowerShell, desde la ra�z:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
$env:ARGON_ENGINE = "torch"
$env:ARGON_STATIC_NPZ = (Join-Path $PWD "data\static.npz")
Set-Location app\backend
python -m uvicorn argon_api.main:app --reload
```

En otra terminal, para conectar el frontend local a esa API:

```powershell
Set-Location app\frontend
npm ci
$env:VITE_ARGON_API_URL = "http://localhost:8000"
npm run dev
```

Verifica `/api/salud` y `/api/modelo`. El motor real debe identificarse como no demo y exponer versi�n y hash de pesos. Si el archivo oficial no est� disponible, el motor debe fallar expl�citamente; no presentar el resultado simulado como real.

Antes de considerar la integraci�n funcional:

- [ ] Ejecutar las pruebas del backend: `python -m pytest -q tests` desde `app/backend`.
- [ ] Ejecutar `python scripts/verificar_paridad.py --submission <ruta-a-la-submission-final.csv>` desde `app/backend`, usando la submission final del equipo; no sustituirla por `sample_submission.csv`.
- [ ] Confirmar `isDemo: false`, versi�n del modelo y `weightsSha256` en la API.
- [ ] Probar cat�logo, disponibilidad, consulta por etapa, evaluaci�n y grillas.
- [ ] Probar tambi�n la respuesta cuando no hay pron�stico: el cat�logo y las etapas deben seguir visibles, con operaciones meteorol�gicas deshabilitadas.
- [ ] Confirmar que los `.npz`, `.csv` de competencia y credenciales no aparecen en el diff ni en staging.

## Preparaci�n para desplegar despu�s

Vercel publica el frontend; la inferencia FastAPI requiere un backend accesible por HTTP (el servicio actual de referencia es Render). Para conectar el frontend desplegado, se configurar� `VITE_ARGON_API_URL` con la URL del backend y se permitir� ese origen exacto en `ARGON_CORS_ORIGINS`.

- [ ] Integrar la data de forma privada y autorizada en el entorno de inferencia, usando `ARGON_STATIC_NPZ`; no incluirla en GitHub.
- [ ] Elegir un entorno con memoria suficiente y medir la carga del ensamble. Los pesos ocupan alrededor de 530 MB antes de contar Python, PyTorch y memoria de trabajo.
- [ ] No cambiar `ARGON_ENGINE=mock` a `torch` hasta que `static.npz`, dependencias y pesos est�n disponibles y la paridad local haya pasado.
- [ ] Configurar `ARGON_ENGINE`, `ARGON_MODEL_VERSION`, `ARGON_STATIC_NPZ`, `ARGON_CORS_ORIGINS` y `ARGON_ADMIN_TOKEN` en el proveedor, sin guardarlos en Git.
- [ ] Verificar salud, disponibilidad, modelo, evaluaci�n y recursos est�ticos tras cada despliegue.
- [ ] Confirmar que las respuestas reales tienen `isDemo: false` y que la interfaz conserva el aviso cuando falte cobertura.

Render documenta 512 MB de RAM para su instancia web gratuita; este ensamble tiene aproximadamente 530 MB de pesos, por lo que ese plan no es un objetivo de despliegue fiable. Adem�s, los servicios usan filesystem ef�mero por defecto; los discos persistentes est�n disponibles en servicios de pago. Mide el consumo y define un almacenamiento privado antes de migrar: [planes de c�mputo](https://render.com/docs/compute-plans) � [discos](https://render.com/docs/disks).

El repositorio tambi�n contiene `app/motor_hf/` como alternativa para separar la inferencia. Esa ruta requiere configurar y probar su propio servicio y secreto `STATIC_NPZ_B64`; no se considera desplegada por el hecho de estar en Git.

