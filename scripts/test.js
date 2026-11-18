import { spawn } from "child_process";
import { getPythonPath, backendDir } from "./utils.js";

const python = getPythonPath();
console.log(`[DocuMind] Ejecutando suite de pruebas unitarias y de integración...`);

const proc = spawn(python, ["-m", "pytest", "tests", "-v"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: false,
  env: { ...process.env, TESTING: "True" },
});

proc.on("exit", (code) => {
  process.exit(code ?? 0);
});
