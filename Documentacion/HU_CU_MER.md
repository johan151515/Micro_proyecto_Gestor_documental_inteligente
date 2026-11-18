# Historias de Usuario, Casos de Uso y Modelo Entidad-Relación (MER)
## Gestor Documental Inteligente
---
## 1. Historias de Usuario (HU)
### Módulo 1: Gestión de Usuarios, Autenticación y Accesos (RBAC)
> **![alt text](/Documentacion/img/image-1.png)**
---

### Módulo 2: Gestión de Categorías
> **![alt text](/Documentacion/img/image-2.png)**
---

### Módulo 3: Documentos, Custodia y Descarga Segura
> **![alt text](/Documentacion/img/image-3.png)**
---

### Módulo 4: Inteligencia Artificial (Extracción OCR y Resúmenes)
> **![alt text](/Documentacion/img/image-4.png)**
---

### Módulo 5: Motor de Búsqueda Full-Text y Auditoría Inmutable
> **![alt text](/Documentacion/img/image-5.png)**
---

## 2. Casos de Uso (CU)

A continuación se describen los seis Casos de Uso principales que materializan los flujos críticos del sistema:

### Caso de Uso CU01: Autenticar Usuario y Redirigir por Rol
* **Actor Principal:** Usuario del sistema (`Admin`, `Editor` o `Viewer`).
* **Descripción Breve:** El usuario envía sus credenciales para obtener un token JWT y ser dirigido a su vista inicial autorizada.
* **Flujo Principal:**
  1. El usuario ingresa email y contraseña en `/login`.
  2. El frontend envía `POST /api/v1/auth/login`.
  3. El backend verifica el hash `bcrypt` y comprueba que `is_active` sea `TRUE`.
  4. Genera y retorna el token JWT (`HS256`) con claims de identidad y rol.
  5. El frontend consulta `GET /api/v1/auth/me` y redirige según el rol: `Admin` $\rightarrow$ `/dashboard`, `Editor` $\rightarrow$ `/documents`, `Viewer` $\rightarrow$ `/search`.
* **Flujos Alternativos:**
  * *3a. Contraseña incorrecta o usuario inexistente:* Retorna `HTTP 401 Unauthorized` sin revelar cuál campo falló.
  * *3b. Usuario inactivo:* Retorna `HTTP 403 Forbidden`.

### Caso de Uso CU02: Crear y Asociar Categoría Documental
* **Actor Principal:** Usuario `Editor` o `Admin`.
* **Descripción Breve:** Un usuario `Editor` crea una categoría nueva y la asigna a un documento existente.
* **Flujo Principal:**
  1. El `Editor` envía `POST /api/v1/categories` con nombre normalizado y descripción.
  2. El sistema verifica el índice único `uq_categories_name_lower` en PostgreSQL.
  3. Persiste la categoría y retorna `HTTP 201 Created` con su UUID.
  4. El `Editor` selecciona un documento y vincula el `category_id` en `document_categories` dentro de una transacción atómica.
* **Flujos Alternativos:**
  * *2a. Nombre duplicado:* PostgreSQL/aplicación detecta colisión y retorna `HTTP 409 Conflict` (*"La categoría ya se encuentra registrada"*).

### Caso de Uso CU03: Cargar Documento y Verificar Integridad
* **Actor Principal:** Usuario `Editor` o `Admin`.
* **Descripción Breve:** Un usuario `Editor` carga un archivo válido y el sistema lo almacena de forma segura encolando su procesamiento.
* **Flujo Principal:**
  1. El `Editor` selecciona un archivo en la UI y envía `POST /api/v1/documents/upload`.
  2. El middleware verifica que el tamaño no supere 25 MB.
  3. El servicio lee los primeros bytes (*magic numbers*) confirmando firma PDF/PNG/JPEG.
  4. Calcula el hash SHA-256 y almacena el binario bajo ruta `{storage_root}/{uuid4}.{ext}`.
  5. Inserta el registro en PostgreSQL con `status = 'pending'`, encola el `BackgroundTask` de extracción y retorna `HTTP 202 Accepted`.
* **Flujos Alternativos:**
  * *2a. Archivo > 25 MB:* Rechazo inmediato con `HTTP 413 Payload Too Large`.
  * *3a. Archivo renombrado maliciosamente (ej. `script.exe` a `doc.pdf`):* *Magic bytes* no coinciden; rechazo con `HTTP 415 Unsupported Media Type` sin persistir nada.

### Caso de Uso CU04: Procesar Extracción Híbrida en Segundo Plano
* **Actor Principal:** Sistema / Worker Asíncrono (`BackgroundTasks`).
* **Descripción Breve:** El worker asíncrono extrae el texto de un archivo cargado y dispara la actualización del índice de búsqueda.
* **Flujo Principal:**
  1. `BackgroundTasks` toma el `document_id` y actualiza `status = 'processing'` en PostgreSQL.
  2. Abre el binario desde `StorageService` respetando el límite de 1.5 GB RAM.
  3. Si es PDF digital, extrae texto con `PyMuPDF`; si es imagen o PDF escaneado sin texto, renderiza página a página (hasta 100) y ejecuta `pytesseract`.
  4. Persiste `extracted_text` y actualiza `status = 'completed'`.
  5. El trigger PL/pgSQL actualiza automáticamente `search_vector`.
* **Flujos Alternativos:**
  * *3a. PDF protegido por contraseña:* Se captura `FileDataError`, se registra `'ENCRYPTED_PDF_NO_PASSWORD'` en `processing_error` y se marca `status = 'failed'` sin detener el worker.
  * *3b. Documento con >100 páginas:* Trunca extracción en la página 100 añadiendo nota informativa y finaliza en `'completed'`.

### Caso de Uso CU05: Generar Resumen Ejecutivo Estructurado con IA
* **Actor Principal:** Usuario `Editor` o `Admin`.
* **Descripción Breve:** Un `Editor` solicita sintetizar el contenido extraído de un documento completado.
* **Flujo Principal:**
  1. El `Editor` pulsa *"Generar Resumen IA"* (`POST /api/v1/documents/{id}/summarize`).
  2. El backend verifica que `status == 'completed'` y `extracted_text` tenga contenido.
  3. Verifica si `summary` ya existe; si no existe, trunca/segmenta a máximo 12.000 tokens y envía petición asíncrona vía `httpx` (timeout 30s) al endpoint LLM.
  4. Parsea la respuesta con `DocumentSummarySchema.model_validate_json()`.
  5. Guarda el resultado en la columna `summary`, registra evento en `audit_logs` y retorna `HTTP 200 OK`.
* **Flujos Alternativos:**
  * *2a. Documento aún en `'pending'` o `'failed'`:* Retorna `HTTP 409 Conflict`.
  * *3a. Resumen ya existente:* Devuelve el resumen guardado de inmediato (idempotencia).
  * *4a. Timeout >30s, error 429 o JSON inválido del LLM:* Retorna `HTTP 502 Bad Gateway` sin guardar datos corruptos.

### Caso de Uso CU06: Ejecutar Búsqueda Léxica con Filtros y Descargar Documento
* **Actor Principal:** Usuario `Viewer`, `Editor` o `Admin`.
* **Descripción Breve:** Un usuario `Viewer` localiza un documento por una frase interna y descarga el archivo binario original.
* **Flujo Principal:**
  1. El `Viewer` escribe un término de $\ge 3$ caracteres en `/search` y selecciona una categoría.
  2. El frontend envía `GET /api/v1/search?q=...&category_id=...&page=1`.
  3. PostgreSQL utiliza el índice GIN (`idx_documents_search_vector`) y ordena por `ts_rank` en $< 500\text{ ms}$.
  4. El `Viewer` selecciona el documento en los resultados y pulsa *"Descargar"*.
  5. El backend valida permisos RBAC, inserta evento `'DOWNLOAD_DOC'` en `audit_logs` y transmite el archivo vía `StreamingResponse`.
* **Flujos Alternativos:**
  * *1a. Consulta < 3 caracteres:* La UI muestra validación *inline* y el backend rechaza con `HTTP 422`.
  * *5a. Documento eliminado concurrentemente por un Editor:* Retorna `HTTP 404 Not Found` y la UI remueve el elemento.

---

## 3. Modelo Entidad-Relación (MER) y Diccionario de Datos

El modelo de datos se implementa sobre **PostgreSQL 15+** utilizando claves primarias `UUIDv4` generadas a nivel de motor (`gen_random_uuid()`) para evitar enumeración secuencial de recursos.

### 3.1 Modelo Entidad-Relación

> **![alt text](/Documentacion/img/image-6.png)**

### 3.2 Cardinalidad y Relaciones Clave
* **Usuarios -> Documentos (1:N):** Un usuario (users.id) puede cargar múltiples documentos (documents.user_id). Relación 1:N con restricción ON DELETE RESTRICT para impedir borrar usuarios con patrimonio documental activo.
* **Documentos <-> Categorías (N:M):** Un documento puede pertenecer a múltiples categorías y una categoría puede agrupar múltiples documentos. Relación N:M resuelta mediante la entidad asociativa document_categories con clave primaria compuesta (document_id, category_id).
* **Usuarios -> Bitácora de Auditoría (1:N):** Un usuario genera múltiples registros inmutables de auditoría (audit_logs.user_id). Relación 1:N con ON DELETE SET NULL para preservar la trazabilidad histórica incluso si se da de baja la cuenta.
* **Sincronización Automática de Vector Léxico:** Cada inserción o actualización sobre original_filename o extracted_text en documents dispara automáticamente la función PL/pgSQL documents_search_vector_update(), poblando el vector léxico en español con ponderación A (título) y B (contenido).

### 3.3 Diccionario de Entidades, Atributos, Restricciones e Índices
---
### Entidad 1: users
>**![alt text](/Documentacion/img/Entidad-1.png)**
---
### Entidad 2: categories
>**![alt text](/Documentacion/img/Entidad-2.png)**
---
### Entidad 3: documents
>**![alt text](/Documentacion/img/Entidad-3.png)**
---
### Entidad 4: document_categories (Tabla Intermedia N:M)
>**![alt text](/Documentacion/img/Entidad-4.png)**
---
### Entidad 5: audit_logs (Append-Only)
>**![alt text](/Documentacion/img/Entidad-5.png)**