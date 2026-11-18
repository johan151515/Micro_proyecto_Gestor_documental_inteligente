import fs from "fs";
import path from "path";
import { spawn, spawnSync, exec } from "child_process";
import { getPythonPath, backendDir, frontendDir } from "./utils.js";

const distIndex = path.join(frontendDir, "dist", "index.html");

if (!fs.existsSync(distIndex)) {
  console.log("[DocuMind] Compilando frontend React para modo unificado...");
  const isWin = process.platform === "win32";
  const npmCmd = isWin ? "npm.cmd" : "npm";
  spawnSync(npmCmd, ["run", "build"], { cwd: frontendDir, stdio: "inherit", shell: isWin });
}

const python = getPythonPath();
console.log(`================================================================`);
console.log(`  DOCUMIND ENTERPRISE — SERVIDOR UNIFICADO (PRODUCCIÓN/FULLSTACK) `);
console.log(`================================================================`);
console.log(`* Web App React:        http://127.0.0.1:8000/`);
console.log(`* API REST & Health:    http://127.0.0.1:8000/api/health`);
console.log(`* Swagger Docs:         http://127.0.0.1:8000/docs`);
console.log(`================================================================\n`);
console.log(`[DocuMind] Abriendo el navegador automáticamente en http://localhost:8000 ...\n`);

setTimeout(() => {
  const url = "http://localhost:8000";
  const cmd = process.platform === "win32" ? `start ${url}` : process.platform === "darwin" ? `open ${url}` : `xdg-open ${url}`;
  exec(cmd, () => {});
}, 1500);

const proc = spawn(python, ["-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: false,
});

proc.on("exit", (code) => {
  process.exit(code ?? 0);
});
