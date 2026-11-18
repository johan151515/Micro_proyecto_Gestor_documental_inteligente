
# Especificación de Requisitos de Software (SRS)
## Gestor Documental Inteligente

---

## Tabla de Contenido

* **1. Introducción**
  * 1.1 Planteamiento del Problema
  * 1.2 Propósito
  * 1.3 Justificación
  * 1.4 Objetivo General
    * 1.4.1 Objetivos Específicos
  * 1.5 Alcance del Proyecto
  * 1.6 Problemáticas que Soluciona
    * 1.6.1 Invisibilidad del Dato y Pérdida de Tiempo
    * 1.6.2 Silos de Información y Toma de Decisiones
    * 1.6.3 Seguridad, Control de Acceso y Trazabilidad
  * 1.7 Propuesta de Solución
  * 1.8 Pipeline de Ingesta, Extracción (OCR) y Síntesis IA
    * 1.8.1 Funciones del Pipeline
    * Ejemplo de Funcionamiento (Happy Path)
  * 1.9 Tecnologías
    * Para el Backend y Base de Datos
    * Para el Frontend SPA y Procesamiento IA
  * 1.10 Beneficios y Métricas de Éxito (KPIs)
  * 1.11 Personal Involucrado y Perfiles de Usuario
  * 1.12 Definiciones, Acrónimos y Abreviaturas
  * 1.13 Referencias
  * 1.14 Resumen
* **2. Descripción General**
  * 2.1 Perspectiva del Producto y Arquitectura
  * 2.2 Características de los Usuarios (RBAC)
  * 2.3 Restricciones y Exclusiones (El "No")
  * 2.4 Suposiciones, Dependencias y Despliegue
* **3. Requisitos Específicos**
  * 3.1 Requisitos Comunes de las Interfaces
    * 3.1.1 Interfaces de Usuario (UI States & Entry Points)
    * 3.1.2 Interfaces de Hardware e Infraestructura
    * 3.1.3 Interfaces de Software y Modelo de Datos
    * 3.1.4 Interfaces de Comunicación y API REST
  * 3.2 Estructura de Hitos Secuenciales y Puertas de Calidad
  * 3.3 Requerimientos Funcionales (HU y CU)
  * 3.4 Requerimientos No Funcionales

---

## 1. Introducción

### 1.1 Planteamiento del Problema
Las organizaciones acumulan miles de documentos no estructurados (facturas escaneadas, contratos, actas, licitaciones, órdenes de compra y reportes en PDF e imágenes) distribuidos en repositorios locales o carpetas compartidas sin indexación semántica ni léxica. Esta situación genera tres fricciones operativas críticas:

* **Invisibilidad del dato y pérdida de tiempo:** Los colaboradores dedican entre 20 y 40 minutos al día buscando archivos cuyo contenido textual no está indexado, dependiendo de memorizar nombres de archivo genéricos (ej. `scan_001.pdf`).
* **Silos de información e ineficiencia en la toma de decisiones:** Documentos clave no son consultados porque el costo temporal de leerlos o extraer sus puntos centrales es prohibitivo para equipos que gestionan alto volumen operativo.
* **Riesgo de seguridad y trazabilidad nula:** El almacenamiento no controlado carece de control granular de acceso por roles (RBAC), registros de auditoría inmutables y políticas de integridad (hashes SHA-256), exponiendo a la entidad a fugas de información o incumplimientos regulatorios.

### 1.2 Propósito
El propósito de esta Especificación de Requisitos de Software (SRS) es definir de manera formal, determinista y accionable los requisitos funcionales, no funcionales, arquitectura de software, modelo de datos, contratos de API, flujos de usuario, restricciones ("No Tocar"), hitos secuenciales y puertas de calidad para el desarrollo del **Gestor Documental Inteligente**.

Este documento establece el contrato técnico y de negocio entre el validador humano (Product Owner / Arquitecto), los desarrolladores y los agentes de implementación, evitando la sobre-arquitectura, el *vendor lock-in* y las ambigüedades funcionales durante las 5 fases de construcción.

### 1.3 Justificación
La construcción del Gestor Documental Inteligente se justifica en cuatro pilares de valor directo sobre la productividad operativa y la gobernanza documental:

* **Ingesta inteligente y sin fricción:** Convierte automáticamente cualquier archivo escaneado (`PNG`, `JPEG`, `PDF` escaneado) o `PDF` digital nativo en texto indexable en el momento de la carga mediante tareas asíncronas en segundo plano.
* **Comprensión instantánea (*Time-to-Insight*):** Proporciona síntesis ejecutivas estructuradas generadas por IA (modelos de lenguaje) bajo demanda, eliminando la necesidad de leer documentos extensos para evaluar su relevancia.
* **Búsqueda profunda sub-segundo:** Permite localizar cualquier documento en menos de 500 ms buscando fragmentos exactos dentro de su cuerpo de texto mediante búsqueda de texto completo (*Full-Text Search*) nativa en PostgreSQL con índices GIN.
* **Gobernanza y control empresarial:** Garantiza aislamiento de permisos por rol (`Admin`, `Editor`, `Viewer`), sanitización de rutas mediante `UUIDv4`, protección de secretos bajo la regla del "Cliente Limpio" y trazabilidad completa *append-only* de cada acción realizada sobre el patrimonio documental.

### 1.4 Objetivo General
Diseñar y desarrollar un repositorio documental centralizado, seguro y escalable bajo una arquitectura de **Monolito Modular Asíncrono** con Python, FastAPI, PostgreSQL 15+ y React, que transforme archivos estáticos y no estructurados (`PDF`, `PNG`, `JPEG`) en información accionable mediante extracción automática de texto (`PyMuPDF` / `Tesseract OCR`), búsqueda léxica indexada y generación de resúmenes ejecutivos estructurados con IA.

#### 1.4.1 Objetivos Específicos
1. Implementar un módulo de autenticación y control de acceso basado en roles (RBAC) con JWT (`HS256`) y contraseñas cifradas con `bcrypt` (coste $\ge 12$) para los perfiles `Admin`, `Editor` y `Viewer`.
2. Desarrollar un pipeline de ingesta segura con validación binaria (*magic bytes*), límite de 25 MB, cálculo de integridad SHA-256 y renombrado estricto en almacenamiento con `UUIDv4` para mitigar *Path Traversal*.
3. Construir un motor de extracción de texto asíncrono en segundo plano (`FastAPI BackgroundTasks`) con concurrencia acotada (máximo 3 workers simultáneos) y tope de memoria (1.5 GB RAM) que combine `PyMuPDF` para PDFs digitales y `Tesseract OCR` + `Pillow` para escaneos e imágenes (tope de 100 páginas).
4. Implementar búsqueda de texto completo (*Full-Text Search*) en español en PostgreSQL utilizando vectores léxicos (`tsvector`), triggers PL/pgSQL nativos, índices GIN y ranking de relevancia (`ts_rank`).
5. Integrar un servicio de síntesis ejecutiva mediante cliente HTTP asíncrono (`httpx`) hacia endpoints compatibles con OpenAI API, forzando respuestas JSON estructuradas validadas con Pydantic v2 (`DocumentSummarySchema`) e idempotencia en base de datos.
6. Establecer un módulo de clasificación por categorías N:M, sondas de observabilidad (`/health/live`, `/health/ready`, logs JSON con `structlog`) y una bitácora de auditoría inmutable (*append-only*) protegida mediante reglas SQL nativas en PostgreSQL.

### 1.5 Alcance del Proyecto
El alcance funcional y técnico del producto se delimita en tres niveles:

* **Núcleo Esencial del MVP (Fase 1):**
  * Módulo de Usuarios y Accesos (Registro, login JWT `HS256`, RBAC con `Admin`, `Editor`, `Viewer`).
  * Módulo de Categorías (Taxonomía plana N:M mediante `document_categories` y validación de integridad al borrar).
  * Módulo de Documentos (Carga multipart $\le 25\text{ MB}$, verificación de *magic bytes*, metadatos, descarga streaming segura, eliminación lógica *soft-delete*).
  * Módulo de Inteligencia Artificial (Extracción OCR/parser en segundo plano y generación bajo demanda de resúmenes estructurados JSON con idempotencia y timeout de 30s).
  * Módulo de Búsqueda Full-Text (Consultas léxicas en español sobre índice GIN, ranking `ts_rank` y paginación).
  * Módulo de Auditoría Inmutable (*Append-only* en `audit_logs` para cargas, descargas, resúmenes y eliminaciones).
* **Capacidades Postergadas (Fases 2 y 3):**
  * Purga física definitiva de archivos (*hard-delete* y *garbage collection* en MinIO).
  * Filtros facetados avanzados con agregaciones dinámicas.
  * Workers distribuidos independientes (Celery / Redis / ARQ) para alto volumen.
  * Autenticación federada corporativa (OAuth2 / OIDC / Google Workspace / Keycloak).
  * Categorías jerárquicas multinivel (árboles recursivos), procesamiento de documentos masivos ($> 100$ páginas), dashboard de métricas de tokens LLM y evaluaciones continuas con *Golden Datasets*.
* **Exclusiones Explícitas (Out of Scope):**
  * Edición, recorte, firma digital o anotación de archivos PDF/imágenes dentro de la plataforma.
  * Control de versiones de archivos (VCS documental).
  * Procesamiento o transcripción de archivos de audio o video.
  * Sincronización bidireccional con nubes externas (Google Drive, Dropbox, OneDrive, FTP).

### 1.6 Problemáticas que Soluciona

#### 1.6.1 Invisibilidad del Dato y Pérdida de Tiempo
Elimina la dependencia de recordar nombres de archivos genéricos (`scan_001.pdf`) o navegar manualmente por carpetas anidadas. Al extraer e indexar automáticamente todo el texto interno de documentos escaneados y digitales en vectores léxicos (`tsvector`) dentro de PostgreSQL, cualquier cláusula, número de factura, fecha o radicado se localiza en milisegundos.

#### 1.6.2 Silos de Información y Toma de Decisiones
Reduce drásticamente el tiempo de revisión preliminar de contratos, actas e informes técnicos extensos. Los líderes de área y tomadores de decisión pueden solicitar bajo demanda una síntesis ejecutiva estructurada (párrafo ejecutivo, lista de puntos críticos e idioma detectado) sin tener que descargar y leer el documento completo.

#### 1.6.3 Seguridad, Control de Acceso y Trazabilidad
Sustituye repositorios compartidos abiertos y descontrolados por una plataforma gobernada con aislamiento RBAC estricto, descarga autenticada vía *streaming* (eliminando por completo las URLs públicas estáticas), inspección binaria de *magic bytes* contra ejecutables maliciosos disfrazados y registro inmutable de auditoría de cada interacción crítica.

### 1.7 Propuesta de Solución
La solución se diseña bajo el patrón arquitectural de **Monolito Modular Asíncrono**. El backend en Python 3.11+ y FastAPI se organiza en dominios desacoplados (`auth`, `documents`, `categories`, `search`, `ai`, `audit`) respaldados por PostgreSQL 15+ con el driver asíncrono `asyncpg` y almacenamiento de objetos compatible con S3/MinIO o volumen local persistente.

El frontend es una Single Page Application (SPA) limpia en React 18+, TypeScript, Vite y Tailwind CSS que aplica estrictamente la regla del **"Cliente Limpio"**: ninguna llave de API de IA (`LLM_API_KEY`) ni credencial de almacenamiento o base de datos se expone jamás en el navegador ni en variables `VITE_*`; el backend actúa como Backend-for-Frontend (BFF) y custodio único de los secretos mediante `Pydantic Settings` y Docker Secrets.

### 1.8 Pipeline de Ingesta, Extracción (OCR) y Síntesis IA
El núcleo operativo del sistema es el pipeline asíncrono de ingesta y procesamiento documental, diseñado para responder de inmediato al usuario sin bloquear el ciclo de vida HTTP ni saturar la memoria del servidor.

#### 1.8.1 Funciones del Pipeline
1. **Validación Binaria y Sanitización:** Inspección de tamaño ($\le 25\text{ MB}$) y lectura de los primeros bytes (*magic numbers*) para aceptar exclusivamente `application/pdf` (`%PDF-`), `image/png` (`\x89PNG`) e `image/jpeg` (`\xFF\xD8\xFF`).
2. **Custodia e Integridad:** Cálculo en *stream* del hash criptográfico SHA-256 y persistencia en almacenamiento físico bajo ruta anonimizada `{storage_root}/{uuid4}.{ext}` para erradicar vulnerabilidades de *Path Traversal*.
3. **Extracción Híbrida Asíncrona:** Ejecución controlada en segundo plano (`FastAPI BackgroundTasks` / pool acotado a máximo 3 procesos simultáneos de CPU y límite de 1.5 GB RAM por tarea) combinando `PyMuPDF` (extracción directa de PDF digital) y `Tesseract OCR` + `Pillow` (procesamiento página por página para imágenes y escaneos hasta un tope de 100 páginas).
4. **Indexación Léxica Automática:** Actualización atómica de la columna `search_vector` (`TSVECTOR`) mediante trigger PL/pgSQL nativo en español ponderando el nombre original del archivo (peso `A`) y el texto extraído (peso `B`), respaldado por un índice GIN.
5. **Síntesis Ejecutiva Estructurada:** Invocación bajo demanda a un endpoint compatible con OpenAI Chat Completions mediante `httpx` con timeout duro de 30 segundos, truncado a 12.000 tokens y validación obligatoria de respuesta JSON contra el esquema Pydantic `DocumentSummarySchema`.

#### Ejemplo de Funcionamiento (Happy Path)
1. **Paso 1 (Acceso):** Un usuario con rol `Editor` inicia sesión en `/login` con sus credenciales; el sistema valida su sesión y lo redirige automáticamente a su bandeja de trabajo en `/documents`.
2. **Paso 2 (Ingesta):** El usuario arrastra el archivo `contrato_arrendamiento.pdf` (8 MB) a la zona *Drag & Drop*. El frontend valida extensión y peso localmente y envía la petición `POST /api/v1/documents/upload`. El backend verifica los *magic bytes*, calcula el hash SHA-256, guarda el archivo como `{uuid4}.pdf` y responde inmediatamente `HTTP 202 Accepted` en $< 150\text{ ms}$ con estado inicial `pending`.
3. **Paso 3 (Monitoreo Asíncrono):** La interfaz inserta la fila en la tabla con un badge ámbar `pending` e inicia sondeo ligero cada 2 segundos. El worker en segundo plano toma el trabajo (badge azul pulsante `processing`), detecta páginas escaneadas con `PyMuPDF`, aplica `Tesseract OCR` página por página y finaliza en estado verde esmeralda `completed` en 6.4 segundos.
4. **Paso 4 (Inspección y Búsqueda Léxica):** El usuario hace clic en la fila para abrir el visor lateral (*Drawer*), revisa el texto extraído y realiza una búsqueda en `/search` con el término `"cláusula penal"`, obteniendo el documento en el primer lugar de relevancia (`ts_rank`) con el fragmento resaltado en $< 500\text{ ms}$.
5. **Paso 5 (Síntesis Ejecutiva IA):** Desde el visor lateral, el usuario pulsa *"Generar Resumen IA"*. El frontend muestra un esqueleto de carga (*skeleton card*) mientras el backend invoca el modelo de lenguaje vía `httpx`, valida la estructura JSON con `DocumentSummarySchema` y renderiza en pantalla el resumen ejecutivo, los 5 puntos clave y el idioma detectado (`'es'`).

### 1.9 Tecnologías

#### Para el Backend y Base de Datos
* **Lenguaje y Runtime:** Python 3.11+ con soporte nativo de tipado estático y programación asíncrona (`asyncio`).
* **Framework Web:** `FastAPI` (0.110+) ejecutado sobre servidor ASGI `Uvicorn`.
* **Validación y Configuración:** `Pydantic` v2 (`ConfigDict(extra='forbid', str_strip_whitespace=True)`, validadores `@field_validator` y `pydantic-settings`).
* **Base de Datos y Búsqueda:** `PostgreSQL` 15+ con índices invertidos `GIN`, vectores léxicos `tsvector` (diccionario `'spanish'`), funciones `plainto_tsquery` / `ts_rank` y triggers/reglas PL/pgSQL.
* **ORM y Migraciones:** `SQLAlchemy` 2.0 en modo asíncrono con driver `asyncpg` y control de versiones de esquema mediante `Alembic`.
* **Seguridad y Criptografía:** `passlib` con `bcrypt` (factor de coste $\ge 12$) para hashing de contraseñas y `python-jose` / `pyjwt` para generación y validación de tokens JWT (`HS256`).

#### Para el Frontend SPA y Procesamiento IA
* **Frontend Web:** `React` 18+, `TypeScript`, `Vite`, `Tailwind CSS`, `Lucide React` y generación automática de contratos tipados mediante `openapi-typescript`.
* **Extracción y OCR Local:** `PyMuPDF` (`fitz`) para extracción rápida de PDFs digitales nativos; `pytesseract` conectado a `Tesseract OCR` v5 + `Pillow` (`PIL`) para preprocesamiento de imágenes y OCR de escaneos.
* **Cliente HTTP para LLM:** `httpx` (`AsyncClient` con timeout estricto de 30s) hacia endpoints estándar OpenAI Chat Completions (OpenAI, Groq o servidores locales Ollama/vLLM).
* **Despliegue, Pruebas y Observabilidad:** Docker Compose con `Caddy` / `Nginx` (SSL/TLS automático), `MinIO` (almacenamiento compatible S3), `structlog` (logs JSON con `X-Request-ID`), `Sentry` (captura de excepciones con sanitización *before_send*), `pytest` + `pytest-asyncio`, `ruff`, `mypy --strict` y `Vitest`.

### 1.10 Beneficios y Métricas de Éxito (KPIs)
El impacto operativo y el éxito técnico del sistema se miden mediante cuatro indicadores clave de rendimiento (KPIs):

>**![alt text](/Documentacion/img/KPiS.png)**

### 1.11 Personal Involucrado y Perfiles de Usuario
El ecosistema involucra tanto a los roles técnicos responsables de su gobernanza como a los perfiles operativos finales que obtienen valor directo de la plataforma:

>**![alt text](personal_involucrado.png)**

### 1.12 Definiciones, Acrónimos y Abreviaturas
* **Append-Only:** Política de persistencia en base de datos que permite únicamente operaciones de inserción (`INSERT`), bloqueando actualizaciones (`UPDATE`) y borrados (`DELETE`).
* **Bcrypt:** Función criptográfica de derivación de claves con salting adaptativo utilizada para almacenar contraseñas de forma segura.
* **BFF (Backend-for-Frontend):** Patrón donde la API de FastAPI actúa como intermediario exclusivo entre la interfaz web y los servicios internos o externos, protegiendo las llaves de API.
* **FastAPI:** Framework web moderno y asíncrono de alto rendimiento para Python basado en estándares OpenAPI y Pydantic.
* **Freeze List (Lista de Congelación):** Conjunto de archivos y esquemas críticos (`security.py`, `audit_log.py`, `storage.py`, triggers GIN) cuya modificación está prohibida sin autorización explícita.
* **Full-Text Search (FTS):** Técnica de búsqueda léxica profunda sobre el contenido textual completo de los documentos indexados.
* **GIN (Generalized Inverted Index):** Índice invertido generalizado de PostgreSQL optimizado para acelerar consultas sobre vectores léxicos (`tsvector`).
* **JWT (JSON Web Token):** Estándar abierto (RFC 7519) para la transmisión segura de identidad y claims de rol entre cliente y servidor.
* **LLM (Large Language Model):** Modelo de lenguaje de gran escala empleado para generar resúmenes ejecutivos estructurados a partir del texto extraído.
* **Magic Bytes / Magic Numbers:** Secuencia de bytes iniciales de un archivo que identifica su formato binario real independientemente de su extensión.
* **MVP (Minimum Viable Product):** Producto Mínimo Viable que contiene el núcleo esencial de capacidades funcionales para aportar valor inmediato.
* **OCR (Optical Character Recognition):** Reconocimiento Óptico de Caracteres aplicado mediante Tesseract para extraer texto de imágenes y PDFs escaneados.
* **Path Traversal:** Vulnerabilidad de seguridad que permite acceder a directorios restringidos manipulando rutas de nombres de archivo.
* **RBAC (Role-Based Access Control):** Control de acceso basado en roles (`Admin`, `Editor`, `Viewer`).
* **Soft-Delete:** Eliminación lógica de registros mediante una bandera booleana (`is_deleted = true`) sin destruir el registro físico.
* **SRS (Software Requirements Specification):** Documento formal de Especificación de Requisitos de Software.
* **TSVECTOR / TSQUERY:** Tipos de datos nativos de PostgreSQL para representar documentos normalizados en lexemas y ejecutar consultas de texto completo.

### 1.13 Referencias
1. Especificación de Requisitos, Arquitectura, Estrategia de Pruebas y Plan de Hitos del Gestor Documental Inteligente.
2. ISO/IEC/IEEE 29148:2018 - *Systems and software engineering — Life cycle processes — Requirements engineering*.
3. RFC 7519 - *JSON Web Token (JWT)*, Internet Engineering Task Force (IETF).
4. Documentación Oficial de FastAPI: https://fastapi.tiangolo.com/
5. Documentación Oficial de PostgreSQL 15 (Full-Text Search & GIN Indexes): https://www.postgresql.org/docs/15/textsearch.html
6. Documentación Oficial de Pydantic v2: https://docs.pydantic.dev/latest/
7. Documentación Oficial de PyMuPDF (`fitz`) y Tesseract OCR.

### 1.14 Resumen
Este documento especifica integralmente el **Gestor Documental Inteligente**. La Sección 2 detalla la arquitectura de Monolito Modular Asíncrono, la matriz de permisos RBAC (`Admin`, `Editor`, `Viewer`), las restricciones técnicas, la lista de componentes congelados (*Freeze List*) y el entorno de despliegue en Docker Compose. La Sección 3 establece las interfaces de usuario (incluyendo estados de carga, vacío, error y cierre), las interfaces de software y modelo de datos relacional en PostgreSQL, los contratos de la API REST, la estructura de hitos secuenciales con puertas de calidad, las Historias de Usuario (`HU01` a `HU12`) con sus respectivos Casos de Uso (`CU01` a `CU06`), y los Requerimientos No Funcionales de seguridad, rendimiento, observabilidad y calidad.

---

## 2. Descripción General

### 2.1 Perspectiva del Producto y Arquitectura
El Gestor Documental Inteligente es una plataforma web autocontenida que opera bajo una arquitectura de **Monolito Modular Asíncrono**. El frontend SPA (React + Vite + TypeScript) se comunica exclusivamente vía HTTPS/JSON y Multipart con la API REST de FastAPI, la cual actúa como Backend-for-Frontend (BFF) y custodio único de credenciales.

> **![alt text](/Documentacion/img/FE.png)**
### 2.2 Características de los Usuarios (RBAC)
El sistema implementa un modelo jerárquico de control de acceso basado en tres roles estrictos con matriz de permisos determinista:

>**![alt text](/Documentacion/img/Usuarios.png)**

### 2.3 Restricciones y Exclusiones (El "No")
* **Restricciones de Ingesta y Formatos:** Se rechazan archivos ejecutables, comprimidos o editables (`.exe`, `.sh`, `.zip`, `.tar`, `.docx`, `.xlsx`, `.pptx`, `.csv`, `.txt`). Solo se admiten `application/pdf`, `image/png` e `image/jpeg` con tamaño máximo de **25 MB** ($26,214,400$ bytes) y tope de **100 páginas** por PDF.
* **Límites de Memoria y Concurrencia:** Cada tarea de extracción OCR está limitada a **1.5 GB de RAM** mediante procesamiento página por página liberando buffers tras cada hoja. La concurrencia máxima del pool local de CPU para OCR es de **3 procesos simultáneos**.
* **Restricciones de IA y Privacidad:** Máximo **12.000 tokens** (~45.000 caracteres) por petición al LLM y timeout duro de **30 segundos**. Prohibido enviar datos a endpoints públicos que usen el contenido para reentrenamiento.
* **Restricción de Búsqueda SQL:** Prohibido realizar consultas con escaneo secuencial (`Seq Scan`) o comodines a la izquierda (`LIKE '%termino%'`). Toda búsqueda léxica debe usar el índice GIN y `tsvector`.
* **Componentes Protegidos (Freeze List):** Política de congelación estricta (no modificar ni refactorizar sin aprobación explícita) sobre:
  1. `app/core/security.py` y `app/api/deps.py` (esquema JWT `HS256`, `bcrypt` $\ge 12$ y dependencia `get_current_user`).
  2. `app/models/audit_log.py` y tabla `audit_logs` (inmutabilidad y campos obligatorios).
  3. `app/services/storage.py` (estrategia de renombrado con `UUIDv4`).
  4. `alembic/versions/*_fulltext_search.py` (configuración `'spanish'` en `to_tsvector`, índice GIN y triggers automáticos).

### 2.4 Suposiciones, Dependencias y Despliegue
* **Infraestructura de Despliegue:** El entorno de staging y producción se despliega mediante Docker Compose en servidor VPS dedicado o infraestructura On-Premise, orquestando contenedores aislados para FastAPI, PostgreSQL 15+, MinIO y Caddy/Nginx como Reverse Proxy con SSL/TLS automático.
* **Aislamiento de Red:** Ningún puerto interno de PostgreSQL (`5432`) o MinIO (`9000`) se expone a redes públicas; la comunicación ocurre exclusivamente a través de la red puente interna de Docker.
* **Gestión de Secretos:** Los secretos (`JWT_SECRET_KEY`, `DATABASE_URL`, `LLM_API_KEY`, `S3_SECRET_KEY`) se gestionan mediante `Pydantic Settings` (`.env` en desarrollo/staging) y Docker Secrets (`/run/secrets/` en producción), prohibiendo su exposición en variables `VITE_*` del frontend.
* **Datos Sintéticos en Staging:** El entorno de pruebas se inicializa mediante `scripts/seed_staging.py` con usuarios de prueba por rol y 20 documentos sintéticos, prohibiendo el uso de volcados de datos reales de producción.

---

## 3. Requisitos Específicos

### 3.1 Requisitos Comunes de las Interfaces

#### 3.1.1 Interfaces de Usuario (UI States & Entry Points)
* **Punto de Entrada y Redirección:** La puerta de entrada única es `/login`. Al ingresar a la raíz (`/`), el sistema evalúa el token JWT y redirige según el rol: `Admin` a `/dashboard`, `Editor` a `/documents` y `Viewer` a `/search`. Usuarios anónimos o con token expirado son redirigidos a `/login` preservando la ruta solicitada (`redirect_to`).
* **Estados de Carga (Loading States):**
  * *Bandeja de Documentos:* *Skeleton screen* con 6 filas animadas (`animate-pulse`) y barra de progreso porcentual (`0%`–`100%`) sobre la zona *Drag & Drop* durante subidas multipart.
  * *Badges de Estado Asíncrono:* `pending` (ámbar con icono de reloj), `processing` (azul con engranaje giratorio pulsante), `completed` (verde esmeralda con check) y `failed` (rojo carmesí con alerta), sincronizados por sondeo corto cada 2s (con suspensión automática tras 60s).
  * *Resumen IA:* Esqueleto estructurado (*skeleton card* con bloque de párrafo y 4 viñetas) mientras responde el modelo.
* **Estados Vacíos (Empty States):** Ilustraciones guiadas con llamadas a la acción claras: carpeta abierta con botón *"Subir primer documento"* en bandeja vacía; lupa con etiquetas sugeridas en búsqueda inicial; y pantalla sin coincidencias con botón *"Restablecer búsqueda"*.
* **Estados de Error y Recuperación:** Validaciones *inline* en inputs (ej. mínimo 3 caracteres en búsqueda), banners superiores para caídas de red con botón *"Reintentar"*, *toasts* descartables (5s) para errores de carga (`413`/`415`) y tarjeta de error en IA con temporizador regresivo de 10s para reintentos controlados.
* **Cierre y Continuidad (Loopback):** Acciones rápidas de un solo clic tras completar tareas (copiar resumen al portapapeles con confirmación visual, descargar original, categorizar *inline* o subir otro archivo) y atajos de teclado (`Ctrl/Cmd + K` para buscar, `Esc` para cerrar visor lateral).

#### 3.1.2 Interfaces de Hardware e Infraestructura
* **Asignación de Cómputo:** Contenedor de aplicación acotado a límites explícitos de recursos (`2.0 CPUs` y `4 GB` de RAM en Docker Compose) para garantizar estabilidad durante tareas intensivas de Tesseract OCR.
* **Almacenamiento Persistente:** Volúmenes persistentes mapeados en disco del host para la base de datos PostgreSQL (`./data/postgres:/var/lib/postgresql/data`) y el almacenamiento de objetos MinIO (`./data/minio:/data`).

#### 3.1.3 Interfaces de Software y Modelo de Datos
* **Persistencia Relacional:** Motor PostgreSQL 15+ con conexión asíncrona vía `asyncpg` y migraciones declarativas con Alembic. Incluye cinco tablas principales con claves primarias `UUIDv4`:
  * `users` (`id`, `email`, `hashed_password`, `full_name`, `role`, `is_active`, `created_at`).
  * `categories` (`id`, `name`, `description`, `created_at` con índice único `LOWER(name)`).
  * `documents` (`id`, `user_id`, `original_filename`, `storage_path`, `mime_type`, `file_size_bytes`, `file_hash_sha256`, `status`, `processing_error`, `extracted_text`, `summary`, `search_vector`, `is_deleted`, `created_at`, `updated_at`).
  * `document_categories` (`document_id`, `category_id` como clave primaria compuesta N:M).
  * `audit_logs` (`id`, `user_id`, `action`, `entity_id`, `ip_address`, `created_at`).
* **Sincronización Léxica Automática:** Trigger PL/pgSQL nativo (`trg_documents_search_vector_update`) que actualiza automáticamente la columna `search_vector` (`TSVECTOR`) en español ponderando `original_filename` (peso `A`) y `extracted_text` (peso `B`), indexado con GIN (`idx_documents_search_vector`).
* **Contratos OpenAPI:** Contratos tipados sincronizados de extremo a extremo mediante generación automática desde `/api/v1/openapi.json` hacia TypeScript (`openapi-typescript`) en el cliente React.

#### 3.1.4 Interfaces de Comunicación y API REST
* **Protocolos y Formatos:** Todas las comunicaciones externas transitan sobre HTTPS/TLS. Los endpoints REST responden bajo el prefijo `/api/v1` en formato JSON UTF-8, empleando `multipart/form-data` para ingesta y `StreamingResponse` para descarga binaria.
* **Endpoints Principales de la API:**
  * Autenticación: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`.
  * Categorías: `POST /api/v1/categories`, `GET /api/v1/categories`, `DELETE /api/v1/categories/{id}`.
  * Documentos e IA: `POST /api/v1/documents/upload`, `GET /api/v1/documents`, `GET /api/v1/documents/{id}`, `GET /api/v1/documents/{id}/download`, `POST /api/v1/documents/{id}/summarize`, `DELETE /api/v1/documents/{id}`.
  * Búsqueda y Auditoría: `GET /api/v1/search`, `GET /api/v1/audit/logs`.
* **Sondas de Salud y Trazabilidad:** Endpoints operativos `/health/live` (estado del proceso FastAPI) y `/health/ready` (verificación activa de conexión a PostgreSQL y bucket MinIO) más trazabilidad con cabecera `X-Request-ID` en logs JSON (`structlog`).

---

### 3.2 Estructura de Hitos Secuenciales y Puertas de Calidad

El desarrollo se ejecuta en 5 hitos secuenciales bajo ramas aisladas (`feature/*`), exigiendo el paso de los sensores automáticos (`ruff`, `mypy --strict`, `pytest` $\ge 85\%$, `tsc --noEmit`, `vite build`) y la aprobación explícita del validador humano antes de fusionar cada rama:

>**![alt text](/Documentacion/img/Hitos.png)**

### 3.4 Requerimientos No Funcionales

#### 3.4.1 Seguridad Criptográfica y Protección de Datos (`RNF-SEG`)
* **RNF-SEG-01 (Hashing de Credenciales):** Las credenciales de acceso deben almacenarse exclusivamente mediante hashing `bcrypt` con factor de coste mínimo de 12 y salting automático.
* **RNF-SEG-02 (Autenticación y Transporte):** Autenticación mediante tokens Bearer JWT firmados con `HS256` y expiración controlada. Todo tráfico externo debe cifrarse bajo HTTPS/TLS.
* **RNF-SEG-03 (Sanitización e Inspección Binaria):** Todo archivo cargado debe ser validado por firma binaria (*magic numbers*) y renombrado en almacenamiento mediante `UUIDv4` para neutralizar ataques de *Path Traversal*. Prohibido servir archivos por URLs estáticas públicas.
* **RNF-SEG-04 (Regla del Cliente Limpio):** Las credenciales de infraestructura (`LLM_API_KEY`, `DATABASE_URL`, `JWT_SECRET_KEY`) residen únicamente en el backend (`Pydantic Settings` / Docker Secrets); cero exposición al cliente frontend.
* **RNF-SEG-05 (Inmutabilidad de Auditoría):** La tabla `audit_logs` debe estar protegida a nivel de motor PostgreSQL mediante reglas SQL (`ON UPDATE / ON DELETE DO INSTEAD NOTHING`) garantizando su carácter *append-only*.

#### 3.4.2 Rendimiento, Concurrencia y Recursos (`RNF-PER`)
* **RNF-PER-01 (Latencia de Búsqueda Léxica):** Las consultas Full-Text Search sobre `/api/v1/search` deben responder con latencia p95 $< 500\text{ ms}$ sobre datasets de hasta $100.000$ documentos, utilizando obligatoriamente el índice GIN (`Bitmap Index Scan` sin `Seq Scan`).
* **RNF-PER-02 (Respuesta Inmediata en Ingesta):** El endpoint de carga multipart (`/api/v1/documents/upload`) debe responder `HTTP 202 Accepted` en menos de $200\text{ ms}$ delegando la extracción al worker en segundo plano.
* **RNF-PER-03 (Acotamiento de Memoria y CPU en OCR):** Cada tarea de extracción OCR debe operar bajo un límite estricto de 1.5 GB de RAM procesando página por página, y la concurrencia local de procesos intensivos de CPU no debe superar 3 workers simultáneos.
* **RNF-PER-04 (Paginación y Connection Pooling):** Todos los endpoints de listado y búsqueda deben implementar paginación obligatoria (`page` / `page_size`, máximo 100 registros por página) y pooling de conexiones con `asyncpg`.

#### 3.4.3 Confiabilidad, Resiliencia y Tolerancia a Fallos (`RNF-DIS`)
* **RNF-DIS-01 (Aislamiento de Fallos en Worker):** Ante archivos corruptos o PDFs cifrados con contraseña, el worker OCR debe capturar la excepción, registrar el motivo en `processing_error` y marcar el registro como `'failed'` sin detener el proceso ni afectar otros trabajos en cola.
* **RNF-DIS-02 (Resiliencia ante Fallos de IA):** Las llamadas HTTP al proveedor de LLM deben contar con un timeout duro de 30 segundos y validación estricta con Pydantic (`DocumentSummarySchema`). Ante fallos externos (`429`/`5xx`) o JSON malformado, el sistema debe retornar `HTTP 502` sin alterar el texto extraído previamente.
* **RNF-DIS-03 (Persistencia y Healthchecks):** Persistencia garantizada mediante volúmenes montados en host para PostgreSQL 15+ y MinIO, con sondas activas `/health/live` y `/health/ready` para monitoreo continuo.

#### 3.4.4 Usabilidad y Experiencia de Usuario (`RNF-USA`)
* **RNF-USA-01 (Estados Intermedios y Retroalimentación):** La interfaz SPA debe proporcionar retroalimentación inmediata mediante *skeleton screens*, barras de progreso porcentual en subidas, badges de estado en tiempo real mediante polling controlado (con suspensión automática a los 60s) y mensajes de error accionables.
* **RNF-USA-02 (Continuidad Operativa y Atajos):** Soporte de atajos de teclado productivos (`Ctrl/Cmd + K` para enfocar búsqueda global, `Esc` para cerrar el visor lateral) y preservación del contexto de paginación y filtros al inspeccionar documentos.

#### 3.4.5 Mantenibilidad, Tipado y Puertas de Calidad (`RNF-MAN`)
* **RNF-MAN-01 (Arquitectura Modular):** El código fuente del backend debe estructurarse en un Monolito Modular Asíncrono por dominios (`auth`, `documents`, `categories`, `search`, `ai`, `audit`) con separación estricta entre routers, servicios, repositorios y esquemas Pydantic.
* **RNF-MAN-02 (Análisis Estático y Tipado Estricto):** El código Python debe aprobar cero errores en el linter `ruff` y en el verificador de tipos estáticos `mypy --strict`. El frontend TypeScript debe compilar limpiamente con `tsc --noEmit` y `vite build`.
* **RNF-MAN-03 (Cobertura de Pruebas Automatizadas):** La suite automatizada en `pytest` + `pytest-asyncio` (con base de datos PostgreSQL efímera y mocks obligatorios para OCR y LLM) debe mantener una cobertura de código $\ge 85\%$ sobre servicios, seguridad y endpoints.