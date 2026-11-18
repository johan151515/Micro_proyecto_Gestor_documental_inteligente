import { spawn } from "child_process";
import { getPythonPath, backendDir, frontendDir } from "./utils.js";

const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";
const python = getPythonPath();

console.log(`================================================================`);
console.log(`    DOCUMIND ENTERPRISE — ENTORNO DE DESARROLLO (DEV MODE)      `);
console.log(`================================================================`);
console.log(`* Frontend (Vite HMR):   http://localhost:3000/`);
console.log(`* Backend (FastAPI):     http://127.0.0.1:8000/`);
console.log(`* Swagger Docs:          http://127.0.0.1:8000/docs`);
console.log(`================================================================\n`);

// 1. Iniciar Backend FastAPI
const backendProc = spawn(
  python,
  ["-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"],
  {
    cwd: backendDir,
    stdio: "inherit",
    shell: false,
  }
);

// 2. Iniciar Frontend Vite
const frontendProc = spawn(npmCmd, ["run", "dev"], {
  cwd: frontendDir,
  stdio: "inherit",
  shell: isWin,
});

function cleanup() {
  console.log("\n[DocuMind] Deteniendo servidores de desarrollo...");
  if (backendProc && !backendProc.killed) {
    if (isWin) {
      spawn("taskkill", ["/pid", backendProc.pid.toString(), "/f", "/t"]);
    } else {
      backendProc.kill("SIGINT");
    }
  }
  if (frontendProc && !frontendProc.killed) {
    if (isWin) {
      spawn("taskkill", ["/pid", frontendProc.pid.toString(), "/f", "/t"]);
    } else {
      frontendProc.kill("SIGINT");
    }
  }
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

backendProc.on("exit", (code) => {
  if (code !== null && code !== 0) {
    console.error(`[DocuMind] Backend terminó con código: ${code}`);
  }
});

frontendProc.on("exit", (code) => {
  if (code !== null && code !== 0) {
    console.error(`[DocuMind] Frontend terminó con código: ${code}`);
  }
});
