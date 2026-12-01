import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database.base import Base
from app.database.connection import engine
from app.routers import ai, auth, categories, documents, users

# Eventos de ciclo de vida
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Asegurar directorio de subida de archivos
    os.makedirs(settings.upload_path, exist_ok=True)
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend oficial y seguro para DocuMind Enterprise: Gestor Documental Inteligente con IA.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

# Configurar middleware de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir Routers de la API con prefijo /api
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(categories.router, prefix=settings.API_V1_STR)
app.include_router(documents.router, prefix=settings.API_V1_STR)
app.include_router(ai.router, prefix=settings.API_V1_STR)

# Healthcheck oficial
@app.get("/api/health", tags=["Salud del Servicio"])
def health_check():
    return {
        "ok": True,
        "service": "documind-enterprise-backend",
        "version": "2.0.0",
        "upload_dir_configured": os.path.exists(settings.upload_path),
    }

from app.services.ai_service import (
    extract_structured_fields,
    cross_document_synthesis,
    answer_document_question
)

# -------------------------------------------------------------
# Endpoints de compatibilidad transparente con el frontend actual
# Conectados a la inteligencia artificial real de Gemini / PyMuPDF
# -------------------------------------------------------------
@app.post("/api/documents/extract", tags=["Compatibilidad Frontend / IA"])
async def legacy_extract_compat(request: Request):
    """Extrae campos del esquema estructurados mediante Gemini AI y PyMuPDF."""
    try:
        data = await request.json()
    except Exception:
        data = {}

    title = data.get("title", "Documento")
    schema_name = data.get("schemaName", "General")
    schema_fields = data.get("schemaFields", [])
    text_content = data.get("textContent")

    return await extract_structured_fields(
        title=title,
        schema_name=schema_name,
        schema_fields=schema_fields,
        text_content=text_content
    )

@app.post("/api/documents/synthesize", tags=["Compatibilidad Frontend / IA"])
async def legacy_synthesize_compat(request: Request):
    """Síntesis cognitiva cross-documental multi-expediente con Gemini AI."""
    try:
        data = await request.json()
    except Exception:
        data = {}

    docs = data.get("documents", [])
    mode = data.get("mode", "executive")
    custom_prompt = data.get("customPrompt")

    return await cross_document_synthesis(
        documents=docs,
        mode=mode,
        custom_prompt=custom_prompt
    )

@app.post("/api/documents/ask", tags=["Compatibilidad Frontend / IA"])
async def legacy_ask_compat(request: Request):
    """Preguntas y respuestas contextualizadas con Gemini AI sobre el texto del documento."""
    try:
        data = await request.json()
    except Exception:
        data = {}

    question = data.get("question", "¿Cuál es el resumen?")
    doc_meta = data.get("document", {})
    title = doc_meta.get("title", "el documento")
    raw_text = doc_meta.get("rawText") or doc_meta.get("summary") or title

    answer = await answer_document_question(
        title=title,
        text_content=raw_text,
        question=question
    )

    return {"answer": answer}


# -------------------------------------------------------------
# Servir Frontend Compilado (Modo Fullstack Unificado / SPA)
# -------------------------------------------------------------
dist_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "mockup", "dist"))
assets_path = os.path.join(dist_path, "assets")

if os.path.isdir(assets_path):
    app.mount("/assets", StaticFiles(directory=assets_path), name="static_assets")


@app.get("/", include_in_schema=False)
async def serve_index():
    index_file = os.path.join(dist_path, "index.html")
    if os.path.isfile(index_file):
        return FileResponse(index_file)
    return JSONResponse(
        status_code=200,
        content={"message": "DocuMind Enterprise API activa. Para ver la interfaz web completa, compila el frontend con 'npm run build'."}
    )


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa_fallback(full_path: str):
    # Proteger rutas internas de API y documentación Swagger/Redoc
    if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("redoc") or full_path.startswith("openapi.json"):
        return JSONResponse(status_code=404, content={"detail": "Not Found"})

    # Si se solicita un archivo específico en dist (favicon, manifest, etc.)
    candidate = os.path.join(dist_path, full_path)
    if os.path.isfile(candidate):
        return FileResponse(candidate)

    # Fallback para rutas del frontend React (SPA)
    index_file = os.path.join(dist_path, "index.html")
    if os.path.isfile(index_file):
        return FileResponse(index_file)

    return JSONResponse(status_code=404, content={"detail": "Not Found"})


