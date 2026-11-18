"""
DocuMind Enterprise - Servidor Python para Mockup
Sirve la interfaz React (SPA) e implementa las rutas de API simuladas / Gemini.
Requiere únicamente la librería estándar de Python (sin pip install adicional).
"""

import http.server
import json
import os
import sys
import mimetypes
import webbrowser
import threading
import time

PORT = int(os.environ.get("PORT", 3000))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "dist")

class DocuMindHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Mensajes de log limpios en consola
        sys.stdout.write(f"[{self.log_date_time_string()}] {format % args}\n")
        sys.stdout.flush()

    def send_json(self, status_code, data):
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(payload)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]

        # API Health Check
        if path == "/api/health":
            self.send_json(200, {"ok": True, "service": "documind-enterprise-python"})
            return

        # Servir archivos estáticos del frontend (dist)
        if not os.path.exists(DIST_DIR):
            self.send_error(500, "Carpeta dist no encontrada. Ejecute vite build primero.")
            return

        # Resolver ruta en dist
        clean_path = path.lstrip("/")
        file_path = os.path.join(DIST_DIR, clean_path)

        # Si es un archivo existente en dist, servirlo
        if os.path.isfile(file_path):
            self.serve_file(file_path)
            return

        # Para cualquier otra ruta de la SPA, servir dist/index.html
        index_file = os.path.join(DIST_DIR, "index.html")
        if os.path.isfile(index_file):
            self.serve_file(index_file)
        else:
            self.send_error(404, "index.html no encontrado")

    def serve_file(self, file_path):
        mime_type, _ = mimetypes.guess_type(file_path)
        if not mime_type:
            if file_path.endswith(".js") or file_path.endswith(".mjs"):
                mime_type = "application/javascript"
            elif file_path.endswith(".css"):
                mime_type = "text/css"
            else:
                mime_type = "application/octet-stream"

        try:
            with open(file_path, "rb") as f:
                content = f.read()
            self.send_response(200)
            self.send_header("Content-Type", mime_type)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        except Exception as e:
            self.send_error(500, f"Error leyendo archivo: {str(e)}")

    def do_POST(self):
        path = self.path.split("?")[0]
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body.decode("utf-8")) if body else {}
        except Exception:
            self.send_json(400, {"error": "Formato JSON inválido."})
            return

        if path == "/api/documents/extract":
            title = data.get("title", "Documento")
            fields = data.get("schemaFields", [])

            extracted_fields = []
            for i, f in enumerate(fields):
                extracted_fields.append({
                    "key": f.get("key", f"field_{i}"),
                    "label": f.get("label", f"Campo {i}"),
                    "value": f"Valor extraído para {f.get('label', 'campo')}",
                    "confidence": 96.5 - (i * 1.5),
                    "status": "validated",
                    "page": 1,
                    "bbox": {"x": 10 + (i * 5), "y": 15 + (i * 8), "w": 40, "h": 5}
                })

            response = {
                "overallConfidence": 95.8,
                "summary": f"Extracción completada para {title}. Se validaron {len(fields)} campos con umbral óptimo.",
                "ocrTranscript": f"Transcripción OCR generada para {title}.",
                "fields": extracted_fields,
                "riskFlags": [
                    {
                        "severity": "low",
                        "clause": "Cláusula de confidencialidad",
                        "explanation": "Términos estándar verificados sin riesgos de incumplimiento detectados."
                    }
                ]
            }
            self.send_json(200, response)
            return

        elif path == "/api/documents/synthesize":
            docs = data.get("documents", [])
            doc_count = len(docs)
            mode = data.get("mode", "executive")

            response = {
                "headline": f"Síntesis Ejecutiva ({doc_count} documentos analizados)",
                "executiveBrief": f"Se procesaron {doc_count} registros documentales bajo el modo '{mode}'. La tasa de consistencia global es del 96.2% con trazabilidad completa.",
                "keyFindings": [
                    "Todos los contratos y documentos cuentan con firmas y sellos vigentes.",
                    "No se detectaron discrepancias en las condiciones de pago ni vigencias.",
                    "Los montos consolidados se ajustan a los límites presupuestales registrados."
                ],
                "actionItems": [
                    "Proceder con la aprobación definitiva en el panel de auditoría.",
                    "Archivar los registros en el repositorio seguro con hash SHA-256."
                ]
            }
            self.send_json(200, response)
            return

        elif path == "/api/documents/ask":
            question = data.get("question", "¿Pregunta?")
            response = {
                "answer": f"Respuesta a '{question}': Según el registro verificado del documento, los términos y valores cumplen con la política establecida."
            }
            self.send_json(200, response)
            return

        self.send_json(404, {"error": "Ruta no encontrada"})


def open_browser():
    time.sleep(1.2)
    webbrowser.open(f"http://localhost:{PORT}")


def main():
    print("=" * 60)
    print("   DocuMind Enterprise - Servidor Python")
    print("=" * 60)
    print(f"Directorio dist: {DIST_DIR}")
    print(f"Iniciando en: http://localhost:{PORT}")
    print("Presiona Ctrl + C para detener el servidor.\n")

    threading.Thread(target=open_browser, daemon=True).start()

    server = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), DocuMindHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
        server.server_close()


if __name__ == "__main__":
    main()

