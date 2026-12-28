# Contexto móvil

Cliente ligero en Flutter: ingresar, ver y registrar trabajos, resolver alertas y preguntarle al equipo. No tiene lógica propia; usa la API de la web.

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
