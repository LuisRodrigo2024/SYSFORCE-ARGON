# Audio del aviso simulado

En Vercel, abre el proyecto `argon-sysforce-demo` y entra a **Settings → Environment Variables**.

- Guarda `SOL_API_KEY` como variable sensible del entorno **Production**. Usa la clave de BuildSol.
- Opcionalmente agrega `SOL_VOICE_ID` con el identificador de una voz de tu catálogo. Si no lo configuras, BuildSol usa la voz predeterminada.
- Vuelve a desplegar el proyecto para aplicar la configuración.

En el celular, abre `/acompanante-demo`, espera el aviso de prueba y pulsa **Escuchar aviso**.
El frontend pide un MP3 a la función de Vercel del mismo dominio. La función sintetiza un único
texto de demostración y reutiliza el audio. La clave se lee en el servidor y queda fuera del
código y del paquete Vite. El aviso visual está disponible aunque el audio falle.

Para probar la función localmente, usa `vercel dev` desde `app/frontend` con las variables del
proyecto. El servidor de desarrollo de Vite por sí solo no ejecuta funciones de Vercel.
