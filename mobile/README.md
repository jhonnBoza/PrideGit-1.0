# PrideGit móvil

Cliente ligero en Flutter: tareas, Mi día, alertas, chat del equipo, preguntas a la IA y perfiles. La lógica de IA vive en la API de la web.

- **Sin instalar nada:** https://pridegit.vercel.app/movil. En iPhone, Safari → Compartir → Agregar a pantalla de inicio.
- **Capturas:** [docs/capturas/movil](../docs/capturas/movil).

## Ejecutar

1. Copia `env.example.json` como `env.json` y completa la URL y la *publishable key* de Supabase.
2. Levanta la web (`npm run dev` en `web/`).
3. Con el emulador encendido o el teléfono por USB:

```powershell
adb reverse tcp:3000 tcp:3000
```

```powershell
flutter run --dart-define-from-file=env.json
```

`adb reverse` hace que `localhost:3000` del dispositivo apunte a tu PC. Con la app desplegada, pon esa URL en `API_URL`.

## Generar el APK

Con `API_URL` apuntando a la web publicada en `env.json`:

```powershell
flutter build apk --release --dart-define-from-file=env.json
```

Tras cambiar el código, `npm run build:movil` (desde `web/`) actualiza la versión del navegador.
