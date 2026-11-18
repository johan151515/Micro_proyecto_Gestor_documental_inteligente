import { spawn } from "child_process";
import { getPythonPath, backendDir } from "./utils.js";

const python = getPythonPath();
console.log(`[DocuMind] Inicializando base de datos PostgreSQL y sembrando datos maestros...`);

const proc = spawn(python, ["init_db.py"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: false,
});

proc.on("exit", (code) => {
  process.exit(code ?? 0);
});
