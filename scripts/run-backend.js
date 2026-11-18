import { spawn } from "child_process";
import { getPythonPath, backendDir } from "./utils.js";

const python = getPythonPath();
console.log(`[DocuMind] Iniciando FastAPI Backend en http://127.0.0.1:8000 ...`);
console.log(`[DocuMind] Intérprete: ${python}`);

const proc = spawn(python, ["-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: false,
});

proc.on("exit", (code) => {
  process.exit(code ?? 0);
});
