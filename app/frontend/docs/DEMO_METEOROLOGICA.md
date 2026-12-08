# Conectar la demo de ARGON a FastAPI

1. En Render, selecciona la rama `integration/argon-demo` y despliega el backend
   con `ARGON_ENGINE=mock` usando el Blueprint `render.yaml`. Configura
   `ARGON_CORS_ORIGINS=https://argon-sysforce-demo.vercel.app` en el backend.
2. Comprueba que `GET /api/salud` responde y que `GET /api/disponibilidad` entrega
   `state: available` e `isDemo: true`. La demo necesita una corrida vigente.
3. En Vercel, proyecto `argon-sysforce-demo`, agrega `VITE_ARGON_DEMO_API_URL`
   en **Settings → Environment Variables**, entorno **Production**. El valor es el
   origen HTTPS del backend, sin `/api` al final. Vuelve a desplegar.
4. Abre Explorar, elige una ruta, pasa a Planificar y evalúa. También puedes probar
   el acompañante desde el inicio. Ambos recorridos consultan el backend.

Si la variable está ausente, funciona la demostración autónoma. Con la variable
configurada, un error HTTP se muestra en pantalla y las predicciones solo se
aceptan si el servicio las marca como demo. El aviso de cambio fuerte del
acompañante sigue siendo un escenario simulado.

El token administrativo del backend queda en el servidor. La URL pública para
consultar el pronóstico es el único valor que se pasa al frontend.
