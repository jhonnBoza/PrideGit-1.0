// Compila la app móvil para el navegador y la deja en public/movil, para abrirla
// en un iPhone sin instalarla. Vercel no trae Flutter: por eso se sube compilada.
//   npm run build:movil
import { execSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

execSync("flutter build web --release --base-href /movil/ --dart-define-from-file=env.json", {
  cwd: at("mobile"),
  stdio: "inherit",
});
rmSync(at("web/public/movil"), { recursive: true, force: true });
// El motor gráfico (canvaskit) lo baja del CDN de Flutter; la copia pesa y no se usa.
cpSync(at("mobile/build/web"), at("web/public/movil"), {
  recursive: true,
  filter: (path) => !/[\\/]canvaskit([\\/]|$)/.test(path),
});