import os
import time
import uuid
from contextlib import asynccontextmanager

import structlog
from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.core.rate_limit import rate_limit_ai
from app.database.connection import get_db
from app.dependencies.authentication import get_current_user
from app.models.user import User
from app.routers import ai, audit, auth, categories, documents, users
from app.services.ai_service import (
    answer_document_question,
    cross_document_synthesis,
    extract_structured_fields,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.upload_path, exist_ok=True)
    yield

def create_app() -> FastAPI:
    """Fábrica de aplicación FastAPI con middlewares de seguridad, structlog X-Request-ID y routers."""
    configure_logging()
    req_logger = get_logger("documind.http")
    application = FastAPI(
        title=settings.PROJECT_NAME,
        description="Backend oficial y seguro para DocuMind Enterprise: Gestor Documental Inteligente con IA.",
        version="2.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        lifespan=lifespan
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Total-Count", "X-Request-ID"],
    )

    @application.middleware("http")
    async def add_security_and_request_id(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(
            request_id=request_id,
            method=request.method,
            path=request.url.path,
        )
        started = time.perf_counter()
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - started) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        req_logger.info("http_request", status_code=response.status_code, duration_ms=duration_ms)
        return response

    # Routers de dominio con prefijo /api
    application.include_router(auth.router, prefix=settings.API_V1_STR)
    application.include_router(users.router, prefix=settings.API_V1_STR)
    application.include_router(categories.router, prefix=settings.API_V1_STR)
    application.include_router(documents.router, prefix=settings.API_V1_STR)
    application.include_router(ai.router, prefix=settings.API_V1_STR)
    application.include_router(audit.router, prefix=settings.API_V1_STR)

    # Sondas de observabilidad y salud (SRS Sec. 3.1.4)
    @application.get("/api/health", tags=["Salud del Servicio"])
    @application.get("/api/health/live", tags=["Salud del Servicio"])
    def health_check():
        return {
            "ok": True,
            "service": "documind-enterprise-backend",
            "version": "2.0.0",
            "upload_dir_configured": os.path.exists(settings.upload_path),
        }

    @application.get("/api/health/ready", tags=["Salud del Servicio"])
    def health_ready(db: Session = Depends(get_db)):
        try:
            db.execute(text("SELECT 1"))
            db_ok = True
        except Exception:
            db_ok = False
        storage_ok = os.path.exists(settings.upload_path)
        if not db_ok or not storage_ok:
            return JSONResponse(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                content={"ok": False, "database": db_ok, "storage": storage_ok},
            )
        return {"ok": True, "database": True, "storage": True}

    # Endpoints de compatibilidad protegidos con JWT y rate limiting
    @application.post(
        "/api/documents/extract",
        tags=["Compatibilidad Frontend / IA"],
        dependencies=[Depends(rate_limit_ai)],
    )
    async def legacy_extract_compat(
        request: Request,
        current_user: User = Depends(get_current_user),
    ):
        """Extrae campos estructurados mediante Gemini AI / heurística (requiere JWT)."""
        try:
            data = await request.json()
        except Exception:
            data = {}
        return await extract_structured_fields(
            title=data.get("title", "Documento"),
            schema_name=data.get("schemaName", "General"),
            schema_fields=data.get("schemaFields", []),
            text_content=data.get("textContent")
        )

    @application.post(
        "/api/documents/synthesize",
        tags=["Compatibilidad Frontend / IA"],
        dependencies=[Depends(rate_limit_ai)],
    )
    async def legacy_synthesize_compat(
        request: Request,
        current_user: User = Depends(get_current_user),
    ):
        """Síntesis cognitiva multi-documento con Gemini AI (requiere JWT)."""
        try:
            data = await request.json()
        except Exception:
            data = {}
        return await cross_document_synthesis(
            documents=data.get("documents", []),
            mode=data.get("mode", "executive"),
            custom_prompt=data.get("customPrompt")
        )

    @application.post(
        "/api/documents/ask",
        tags=["Compatibilidad Frontend / IA"],
        dependencies=[Depends(rate_limit_ai)],
    )
    async def legacy_ask_compat(
        request: Request,
        current_user: User = Depends(get_current_user),
    ):
        """Preguntas contextualizadas con Gemini AI (requiere JWT)."""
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

    # Servir Frontend Compilado (Modo Unificado)
    dist_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "mockup", "dist"))
    assets_path = os.path.join(dist_path, "assets")

    if os.path.isdir(assets_path):
        application.mount("/assets", StaticFiles(directory=assets_path), name="static_assets")

    @application.get("/", include_in_schema=False)
    async def serve_index():
        index_file = os.path.join(dist_path, "index.html")
        if os.path.isfile(index_file):
            return FileResponse(index_file)
        return JSONResponse(
            status_code=200,
            content={"message": "DocuMind Enterprise API activa. Accede a /docs o http://localhost/gestor-documentos/"}
        )

    @application.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa_fallback(full_path: str):
        if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("redoc") or full_path.startswith("openapi.json"):
            return JSONResponse(status_code=404, content={"detail": "Not Found"})
        candidate = os.path.join(dist_path, full_path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
        index_file = os.path.join(dist_path, "index.html")
        if os.path.isfile(index_file):
            return FileResponse(index_file)
        return JSONResponse(status_code=404, content={"detail": "Not Found"})

    return application

app = create_app()
