"""
Lanzador del Mockup DocuMind Enterprise en Python
Ejecuta: python iniciar_mockup.py
"""

import os
import sys
import subprocess

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
MOCKUP_DIR = os.path.join(ROOT_DIR, "mockup")
SERVER_SCRIPT = os.path.join(MOCKUP_DIR, "server.py")

if __name__ == "__main__":
    if not os.path.isfile(SERVER_SCRIPT):
        print(f"Error: no se encontró {SERVER_SCRIPT}")
        sys.exit(1)

    print("Iniciando mockup con Python...")
    # Ejecuta server.py usando el mismo interprete de Python activo
    subprocess.run([sys.executable, SERVER_SCRIPT])

