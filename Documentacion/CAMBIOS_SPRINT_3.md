# Registro de Cambios — Sprint 3 y Alineación con el SRS
**Proyecto:** Gestor Inteligente de Documentos (**DocuMind Enterprise**)  
**Fecha:** 30 de noviembre de 2026  
**Referencia base:** `Documentacion/SRS.md` y pautas en `.agents/rules/`  

---

## 1. Integración Completa Frontend–Backend (Sprint 3)

Se completó la integración real de todas las vistas del frontend SPA (`React + TypeScript + Vite`) contra la API REST de FastAPI y PostgreSQL, eliminando datos simulados y conectando los flujos de extremo a extremo:

* **Contexto de Autenticación y Seguridad de Sesión:**
  * [`AuthContext.tsx`](../mockup/src/context/AuthContext.tsx), [`AuthScreen.tsx`](../mockup/src/components/AuthScreen.tsx) y [`ProfileView.tsx`](../mockup/src/components/ProfileView.tsx): inicio de sesión, registro de usuarios con validación de contraseñas, persistencia de sesión JWT y cierre de sesión limpio.
* **Capa de Servicios Modulares:**
  * [`apiClient.ts`](../mockup/src/services/apiClient.ts), [`authService.ts`](../mockup/src/services/authService.ts), [`categoryService.ts`](../mockup/src/services/categoryService.ts), [`documentService.ts`](../mockup/src/services/documentService.ts), [`aiService.ts`](../mockup/src/services/aiService.ts), [`userService.ts`](../mockup/src/services/userService.ts), [`auditService.ts`](../mockup/src/services/auditService.ts) y [`api.ts`](../mockup/src/services/api.ts).
  * Utilidades compartidas en [`formatters.ts`](../mockup/src/utils/formatters.ts) y [`validators.ts`](../mockup/src/utils/validators.ts).
* **Vistas Operativas Conectadas a PostgreSQL:**
  * [`DashboardView.tsx`](../mockup/src/components/DashboardView.tsx): métricas reales (documentos, categorías, resúmenes, almacenamiento físico), documentos recientes, resúmenes recientes y estado vacío guiado.
  * [`RegistryView.tsx`](../mockup/src/components/RegistryView.tsx) y [`InspectorPanel.tsx`](../mockup/src/components/InspectorPanel.tsx): listado, búsqueda, filtros por categoría y estado de extracción, descarga autenticada, edición, eliminación con modal de confirmación ([`ConfirmModal.tsx`](../mockup/src/components/ConfirmModal.tsx)), detalle de texto extraído y acciones de IA (resúmenes y preguntas).
  * [`IngestModal.tsx`](../mockup/src/components/IngestModal.tsx) y [`PipelineQueueView.tsx`](../mockup/src/components/PipelineQueueView.tsx): carga multipart con validación de formato, tamaño máximo (25 MB) y barra de progreso porcentual.
  * [`CategoriesView.tsx`](../mockup/src/components/CategoriesView.tsx): CRUD completo de categorías conectado a PostgreSQL.
  * [`SynthesisView.tsx`](../mockup/src/components/SynthesisView.tsx): generación de resúmenes y síntesis multi-documento con Gemini / respaldo analítico local.
  * [`AdminUsersView.tsx`](../mockup/src/components/AdminUsersView.tsx): administración de usuarios, cambio de rol/estado y consulta de bitácora inmutable.

---

## 2. Optimización Visual, Tipografía y Distribución UI/UX

Se ajustó la escala tipográfica, densidad y aprovechamiento del espacio en [`Sidebar.tsx`](../mockup/src/components/Sidebar.tsx), [`TopBar.tsx`](../mockup/src/components/TopBar.tsx), [`RegistryView.tsx`](../mockup/src/components/RegistryView.tsx), [`InspectorPanel.tsx`](../mockup/src/components/InspectorPanel.tsx), [`CategoriesView.tsx`](../mockup/src/components/CategoriesView.tsx), [`PipelineQueueView.tsx`](../mockup/src/components/PipelineQueueView.tsx), [`AuditExceptionsView.tsx`](../mockup/src/components/AuditExceptionsView.tsx), [`SchemasView.tsx`](../mockup/src/components/SchemasView.tsx) e [`index.css`](../mockup/src/index.css):

* Escala de texto legible (`13px–14px`) en tablas, badges, inputs y metadatos, junto con jerarquía reforzada en KPIs y encabezados.
* Sidebar ampliado para evitar truncamiento en etiquetas largas (*Registro de Documentos*, *Auditoría y Excepciones*).
* Tabla con mejor padding (`py-3.5 px-4`), distribución balanceada de columnas y paginación (`15` registros por página).
* Panel lateral derecho ampliado con mayor altura para el bloque de texto extraído y controles de altura estándar (`h-10`).

---

## 3. Auditoría de Seguridad, Reglas y Cumplimiento del SRS

### 3.1 Seguridad y Control de Acceso
* **Bloqueo de escalamiento de privilegios** ([`auth.py`](../backend/app/routers/auth.py)): el registro público `/api/auth/register` fuerza el rol `USUARIO` y normaliza correos a minúsculas.
* **Alta administrativa de usuarios** ([`users.py`](../backend/app/routers/users.py)): nuevo endpoint `POST /api/users` restringido a `ADMINISTRADOR`.
* **JWT con Emisor y Audiencia** ([`security.py`](../backend/app/core/security.py)): validación de `iss = "documind-enterprise"` y `aud = "documind-api"` con tokens `HS256`.
* **Protección de rutas heredadas y Rate Limiting** ([`main.py`](../backend/app/main.py), [`rate_limit.py`](../backend/app/core/rate_limit.py)):
  * Endpoints `/api/documents/extract`, `/api/documents/synthesize` y `/api/documents/ask` protegidos con `Depends(get_current_user)` y `Depends(rate_limit_ai)`.
  * Limitador de tasa deslizante (`rate_limit_auth`: 20 req/60s, `rate_limit_ai`: 30 req/60s), omitido automáticamente en entorno de pruebas (`PYTEST_CURRENT_TEST`).
* **Validación binaria por Magic Bytes y límites** ([`document_service.py`](../backend/app/services/document_service.py)):
  * Verificación binaria de firmas (`%PDF-`, PNG, JPEG) con rechazo `HTTP 415`, archivos vacíos (`HTTP 400`), tope de 25 MB (`HTTP 413`), sanitización con `os.path.basename`, cálculo de hash SHA-256 y almacenamiento con prefijo `UUIDv4`.

### 3.2 Bitácora Inmutable y Full-Text Search (Migración `003`)
* **Migración [`003_audit_logs_and_fts.py`](../backend/alembic/versions/003_audit_logs_and_fts.py):**
  * Tabla `audit_logs` ([`audit_log.py`](../backend/app/models/audit_log.py), [`audit_service.py`](../backend/app/services/audit_service.py), [`audit.py`](../backend/app/routers/audit.py)) protegida con reglas PostgreSQL `ON UPDATE` / `ON DELETE DO INSTEAD NOTHING` (*append-only*).
  * Columna `documentos.search_vector` (`TSVECTOR` en `'spanish'`), trigger `trg_documentos_search_vector_update` e índice GIN `idx_documentos_search_vector`.
* **Búsqueda léxica y paginación** ([`documents.py`](../backend/app/routers/documents.py)): consultas `plainto_tsquery('spanish', ...)` ordenadas por `ts_rank`, límites `skip`/`limit` (máx. 100) y cabecera `X-Total-Count`.
* **Sondas de observabilidad:** `/api/health/live` y `/api/health/ready` (`SELECT 1` contra PostgreSQL y verificación de almacenamiento).

### 3.3 Hardening Frontend y Apache
* **ErrorBoundary global** ([`ErrorBoundary.tsx`](../mockup/src/components/ErrorBoundary.tsx), [`main.tsx`](../mockup/src/main.tsx)).
* **Desactivación de sourcemaps en producción** ([`vite.config.ts`](../mockup/vite.config.ts): `sourcemap: false`).
* **Cabeceras de seguridad HTTP** ([`.htaccess`](../mockup/public/.htaccess)): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y `Content-Security-Policy`.

---

## 4. Cierre de Brechas Finales del SRS (4 Mejoras Adicionales)

1. **OCR real con `Pillow` + `pytesseract` y soporte de imágenes:**
   * [`extraction_service.py`](../backend/app/services/extraction_service.py): extracción unificada (`extract_text_from_file`) para PDFs digitales (`PyMuPDF`, tope `100` páginas, detección de PDFs cifrados), respaldo OCR página por página para PDFs escaneados e ingesta OCR directa de imágenes `.png`/`.jpg`/`.jpeg` con degradación controlada si el binario OS `tesseract` no está instalado.
   * [`IngestModal.tsx`](../mockup/src/components/IngestModal.tsx) y [`PipelineQueueView.tsx`](../mockup/src/components/PipelineQueueView.tsx): habilitada la selección y validación de archivos `.pdf`, `.png`, `.jpg` y `.jpeg`.
2. **Ingesta Asíncrona (`HTTP 202` + `BackgroundTasks`) y Soft-Delete (Migración `004`):**
   * [`004_async_status_and_soft_delete.py`](../backend/alembic/versions/004_async_status_and_soft_delete.py) y [`document.py`](../backend/app/models/document.py): columnas `status` (`pending` / `processing` / `completed` / `failed`), `processing_error` e `is_deleted` (`false` por defecto).
   * [`documents.py`](../backend/app/routers/documents.py): `POST /api/documents` y `/upload` responden `HTTP 202 Accepted` y delegan la extracción a `BackgroundTasks` acotado por semáforo (`threading.Semaphore(3)`). `DELETE /api/documents/{id}` ejecuta *soft-delete* (`is_deleted = True`), reservando `?purge=true` para purga física por `ADMINISTRADOR`.
3. **Estandarización de IA con `DocumentSummarySchema` y `HTTP 502`:**
   * [`summary.py`](../backend/app/schemas/summary.py), [`ai_service.py`](../backend/app/services/ai_service.py) y [`ai.py`](../backend/app/routers/ai.py): contrato JSON estructurado `DocumentSummarySchema` (`executive_summary`, `key_points`, `language`), timeout de `30.0s` con `httpx.AsyncClient` y propagación de `HTTP 502 Bad Gateway` (`ExternalAIProviderError`) ante fallos del proveedor LLM externo.
4. **Logs JSON (`structlog`) con `X-Request-ID` y Calidad Estática (`ruff` + `mypy`):**
   * [`logging.py`](../backend/app/core/logging.py) y [`main.py`](../backend/app/main.py): trazabilidad de peticiones HTTP en formato JSON con `X-Request-ID`, método, ruta, código de estado y duración en milisegundos.
   * [`pyproject.toml`](../backend/pyproject.toml) y modelos SQLAlchemy 2.0 migrados a `Mapped[...]` / `mapped_column(...)` ([`user.py`](../backend/app/models/user.py), [`category.py`](../backend/app/models/category.py), [`summary.py`](../backend/app/models/summary.py), [`audit_log.py`](../backend/app/models/audit_log.py), [`document.py`](../backend/app/models/document.py), [`connection.py`](../backend/app/database/connection.py)).

---

## 5. Pruebas y Verificaciones Ejecutadas

* **Aislamiento de tests** ([`conftest.py`](../backend/tests/conftest.py)): las pruebas `pytest` utilizan un directorio temporal `tempfile.mkdtemp()` sin contaminar `backend/uploads/`.
* **Migraciones PostgreSQL (`alembic upgrade head`):** `003_audit_logs_and_fts` y `004_async_status_and_soft_delete` aplicadas sin errores.
* **Análisis estático Backend:** `ruff check app` (`All checks passed!`) y `mypy app` (`Success: no issues found in 36 source files`).
* **Pruebas automatizadas Backend (`pytest -v`):** `26 passed` (incluyendo OCR en imagen PNG con `Pillow`, `HTTP 202`, *soft-delete*, purga admin, bloqueo de escalamiento de rol, magic bytes y `HTTP 502` en proveedor IA).
* **Frontend (`tsc --noEmit` y `vite build`):** compilación limpia desplegada en XAMPP (`C:\xampp\htdocs\gestor-documentos\`).
