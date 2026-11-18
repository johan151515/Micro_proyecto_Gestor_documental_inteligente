import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const rootDir = path.resolve(__dirname, "..");
export const backendDir = path.join(rootDir, "backend");
export const frontendDir = path.join(rootDir, "mockup");

export function getPythonPath() {
  const isWin = process.platform === "win32";
  const venvPythonWin = path.join(backendDir, ".venv", "Scripts", "python.exe");
  const venvPythonUnix = path.join(backendDir, ".venv", "bin", "python");

  if (isWin && fs.existsSync(venvPythonWin)) {
    return venvPythonWin;
  }
  if (!isWin && fs.existsSync(venvPythonUnix)) {
    return venvPythonUnix;
  }
  return isWin ? "python" : "python3";
}
