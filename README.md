# Gestor Inteligente de Documentos — DocuMind Enterprise v2.0
## Manual Técnico, Operativo y Guía de Despliegue en Producción

---

### Descripción General del Sistema
**DocuMind Enterprise** es una plataforma integral de gestión documental inteligente, extracción automatizada de texto e indexación relacional persistente con capacidades cognitivas avanzadas impulsadas por **Google Gemini AI**. El sistema ha sido diseñado bajo los más rigurosos estándares de ingeniería de software, seguridad de la información y arquitectura modular desacoplada.

El sistema garantiza:
1. **Persistencia Relacional Estricta:** Motor de base de datos **PostgreSQL 18** (`gestor_documentos`), eliminando cualquier persistencia volátil en memoria o archivos JSON temporales.
2. **Protección Física de Almacenamiento:** Carpeta permanente `backend/uploads/` donde residen los documentos PDF físicos, protegida contra sobrescrituras de compilación y desacoplada del directorio público web.
3. **Seguridad y Criptografía:** Autenticación mediante tokens **JWT (RFC 7519)**, contraseñas cifradas con algoritmo hash **Argon2id** y control de acceso basado en roles (**RBAC** con roles `ADMINISTRADOR` y `USUARIO`).
4. **Procesamiento de Documentos e Inteligencia Artificial:** Extracción de texto de alta precisión con **PyMuPDF**, síntesis narrativa con **Google Gemini 1.5 Flash**, preguntas y respuestas contextuales (Q&A) y síntesis cruzada multi-documento.
5. **Despliegue Empresarial en XAMPP:** Frontend en **React 19 + TypeScript + Vite + Tailwind CSS** compilado para producción y servido desde **Apache XAMPP**, con **Proxy Inverso** configurado hacia el backend **FastAPI**.

---

## 1. Arquitectura General del Sistema

```
                          [ NAVEGADOR WEB CLIENTE ]
                                      │
                         http://localhost/gestor-documentos/
                                      ▼
             ┌──────────────────────────────────────────────────┐
             │            APACHE HTTP SERVER (XAMPP)           │
             │                   Puerto 80                      │
             │  • Sirve Frontend SPA compilado en htdocs        │
             │  • ModRewrite (.htaccess) para rutas React       │
             │  • ProxyPass /api -> http://127.0.0.1:8000/api   │
             └─────────────┬──────────────────────┬─────────────┘
                           │                      │
        Peticiones Estáticas                      Peticiones REST API
        (/gestor-documentos/*)                    (/api/*)
                           │                      │
                           ▼                      ▼
             ┌─────────────────────┐   ┌────────────────────────────────┐
             │   React 19 + Vite   │   │     PYTHON FASTAPI BACKEND     │
             │    Tailwind CSS     │   │          Puerto 8000           │
             │ C:\xampp\htdocs\... │   │  • Validación Pydantic v2      │
             └─────────────────────┘   │  • Autenticación JWT / Argon2  │
                                       │  • PyMuPDF Text Extraction     │
                                       │  • Orquestación Google Gemini  │
                                       └──────────┬──────────────┬──────┘
                                                  │              │
                                       Almacenamiento Físico  SQLAlchemy 2
                                       (Rutas Registradas)    (Pooling async)
                                                  │              │
                                                  ▼              ▼
                                     ┌─────────────────┐  ┌─────────────┐
                                     │ backend/uploads │  │ POSTGRESQL  │
                                     │  (PDFs Reales)  │  │ Puerto 5432 │
                                     │  35+ Documentos │  │  Base de DB │
                                     │   Permanentes   │  │  'gestor_   │
                                     │   Protegidos    │  │ documentos' │
                                     └─────────────────┘  └─────────────┘
```

---

## 2. Requisitos Previos del Sistema

- **Sistema Operativo:** Windows 10 / 11 (x64) o Windows Server.
- **Node.js:** Versión 18+, 20+ o 22+ LTS con `npm`.
- **Python:** Versión 3.11+ o 3.12+ (incluye `pip` y `venv`).
- **PostgreSQL:** Versión 15, 16, 17 o 18 x64 (instalado en `C:\Program Files\PostgreSQL\18` o accesible en `localhost:5432`).
- **XAMPP para Windows:** Incluyendo Apache 2.4 con módulos `mod_proxy` y `mod_proxy_http` habilitados.
- **pgAdmin 4:** Herramienta administrativa para inspección visual de PostgreSQL.

---

## 3. Guía de Instalación Paso a Paso

### 3.1 Creación de la Base de Datos en PostgreSQL

1. Abra **pgAdmin 4** o una terminal de comandos con acceso a `psql`:
```sql
-- Conectarse como superusuario postgres
CREATE DATABASE gestor_documentos
    WITH 
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'Spanish_Spain.1252'
    LC_CTYPE = 'Spanish_Spain.1252'
    TEMPLATE = template0;
```
2. Verifique que el usuario `postgres` cuente con privilegios completos sobre la base `gestor_documentos`.

### 3.2 Configuración de Variables de Entorno (`.env`)

En la carpeta `backend/`, copie o verifique el archivo `.env` a partir de `.env.example`:

```env
# Configuración del Sistema
PROJECT_NAME="DocuMind Enterprise"
API_V1_STR="/api"
SECRET_KEY="documind_enterprise_secret_key_development_2026_argon2_jwt"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=480

# Conexión persistente PostgreSQL 18
DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/gestor_documentos"

# Almacenamiento físico protegido
UPLOAD_DIR="uploads"
MAX_FILE_SIZE_MB=50

# Google Gemini AI
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-1.5-flash"

# Orígenes CORS permitidos
CORS_ORIGINS=["http://localhost","http://localhost:80","http://localhost:3000","http://127.0.0.1:8000"]
```

### 3.3 Instalación de Dependencias del Backend y Migraciones

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
pip install psycopg[binary] python-docx

# Inicialización de tablas y usuarios por defecto
python init_db.py

# Indexación y sincronización de los 35 PDFs existentes en uploads/
python sync_existing_uploads.py
```

### 3.4 Compilación del Frontend y Despliegue en Apache XAMPP

1. En la carpeta `mockup/`, configure `base: '/gestor-documentos/'` en `vite.config.ts`.
2. Compile el frontend para producción:
```powershell
cd mockup
npm install
npm run build
```
3. Copie los archivos compilados en `dist/` hacia el directorio de Apache:
```powershell
Copy-Item -Recurse -Force dist\* C:\xampp\htdocs\gestor-documentos\
```
4. Asegúrese de que exista el archivo `C:\xampp\htdocs\gestor-documentos\.htaccess` con las reglas de reescritura SPA:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /gestor-documentos/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /gestor-documentos/index.html [L]
</IfModule>
```

### 3.5 Configuración del Proxy Inverso en Apache (`httpd.conf`)

1. En `C:\xampp\apache\conf\httpd.conf`, descomente los siguientes módulos:
```apache
LoadModule proxy_module modules/mod_proxy.so
LoadModule proxy_http_module modules/mod_proxy_http.so
```
2. Al final del archivo `httpd.conf`, incluya la configuración de proxy:
```apache
Include conf/extra/httpd-proxy.conf
```
3. En `C:\xampp\apache\conf\extra\httpd-proxy.conf`, configure el redireccionamiento transparente:
```apache
<IfModule proxy_module>
    <IfModule proxy_http_module>
        ProxyPreserveHost On
        ProxyRequests Off
        ProxyPass /api http://127.0.0.1:8000/api
        ProxyPassReverse /api http://127.0.0.1:8000/api
        <Location /api>
            Require all granted
        </Location>
    </IfModule>
</IfModule>
```

---

## 4. Instrucciones de Ejecución

### 4.1 Inicio Automatizado Mediante Scripts `.bat` (Recomendado)

En la raíz del proyecto, ejecute:
```powershell
iniciar_sistema.bat
```
El script realiza automáticamente:
1. Comprueba si **PostgreSQL 18** está en ejecución en el puerto 5432; si no, lo inicia.
2. Comprueba si **Apache XAMPP** está corriendo en el puerto 80; si no, lo inicia.
3. Activa el entorno virtual de Python e inicia **FastAPI (Uvicorn)** en el puerto 8000.
4. Valida el endpoint de salud `http://localhost/api/health`.
5. Abre automáticamente el navegador en: **`http://localhost/gestor-documentos/`**.

### 4.2 Detención Controlada del Sistema

Para cerrar todos los servicios de forma limpia y segura sin riesgo de corrupción de datos:
```powershell
detener_sistema.bat
```

### 4.3 URLs Principales del Sistema

| Servicio / Punto de Acceso | URL | Descripción |
| :--- | :--- | :--- |
| **Aplicación Web (Producción)** | `http://localhost/gestor-documentos/` | Interfaz gráfica completa servida por Apache XAMPP. |
| **API REST (Reverse Proxy)** | `http://localhost/api/` | URL pública de la API a través de Apache. |
| **API REST (Directa)** | `http://127.0.0.1:8000/api/` | Puerto interno del microservicio FastAPI. |
| **Documentación Swagger UI** | `http://127.0.0.1:8000/docs` | Consola interactiva OpenAPI de pruebas en tiempo real. |
| **Catálogo Formal en Word** | `Documentacion/Catalogo_Endpoints_API.docx` | Especificación técnica exhaustiva de todos los endpoints. |

---

## 5. Credenciales de Acceso al Sistema

El sistema cuenta con dos cuentas preconfiguradas con contraseñas seguras bajo algoritmo **Argon2id**:

| Rol | Correo Electrónico | Contraseña | Capacidades y Privilegios |
| :--- | :--- | :--- | :--- |
| **ADMINISTRADOR** | `admin@documind.enterprise` | `Admin12345!` | Gestión global de usuarios (activar, suspender), creación de categorías taxonómicas, consulta y eliminación de cualquier documento del sistema. |
| **USUARIO** | `auditor@documind.enterprise` | `Auditor12345!` | Gestión de documentos propios, visualización de categorías, ejecución de extracciones PyMuPDF, resúmenes con IA y Q&A. |

---

## 6. Resumen del Catálogo de Endpoints REST API

*(Para la especificación completa con ejemplos de payloads, esquemas Pydantic y respuestas JSON, consulte el documento formal [Catalogo_Endpoints_API.docx](file:///c:/Users/USUARIO/Desktop/Micro%20proyecto%20noviembre/Micro_proyecto_Gestor_documental_inteligente/Documentacion/Catalogo_Endpoints_API.docx)).*

### Módulo 1: Monitoreo
- `GET /api/health` — Verificación de salud y conectividad de almacenamiento.
- `GET /api/ai/status` — Estado del motor de inteligencia artificial (Google Gemini).

### Módulo 2: Autenticación y Cuentas
- `POST /api/auth/register` — Registro de usuarios con contraseña cifrada en Argon2id.
- `POST /api/auth/login` — Emisión de token Bearer JWT.
- `GET /api/auth/me` — Consulta de la identidad del usuario en sesión.

### Módulo 3: Administración de Usuarios (RBAC)
- `GET /api/users` — Listado completo de usuarios (Solo Administrador).
- `GET /api/users/{id}` — Detalle de cuenta de usuario.
- `PATCH /api/users/{id}/toggle-active` — Activación o suspensión de cuenta.
- `PUT /api/users/{id}/password` — Actualización segura de contraseña.

### Módulo 4: Categorías Taxonómicas
- `GET /api/categories` — Listar categorías taxonómicas.
- `POST /api/categories` — Crear nueva categoría (Solo Administrador).
- `PUT /api/categories/{id}` — Actualizar nombre o descripción.
- `DELETE /api/categories/{id}` — Eliminación de categoría.

### Módulo 5: Gestión Documental Permanente
- `POST /api/documents` (o `/upload`) — Carga de PDF, extracción con PyMuPDF y almacenamiento en `uploads/`.
- `GET /api/documents` — Listar documentos con filtros por texto (`q`), categoría y usuario.
- `GET /api/documents/{id}` — Metadatos y texto completo extraído.
- `GET /api/documents/{id}/download` — Descarga binaria del archivo PDF físico original.
- `DELETE /api/documents/{id}` — Eliminación física del archivo y sus registros relacionales.

### Módulo 6: Inteligencia Artificial (Google Gemini)
- `POST /api/ai/documents/{id}/summarize` — Generación de resumen estructurado mediante IA y guardado en PostgreSQL.
- `GET /api/ai/documents/{id}/summaries` — Historial de resúmenes de un documento.
- `POST /api/ai/documents/{id}/ask` — Preguntas y respuestas (Q&A) contextuales sobre el documento.
- `POST /api/ai/synthesize` — Síntesis narrativa cruzada analizando múltiples documentos en conjunto.

---

## 7. Políticas de Seguridad Implementadas

1. **Cifrado de Contraseñas:** Se utiliza la librería `argon2-cffi` con perfil de alta seguridad (Argon2id, resistente a ataques por fuerza bruta basados en GPU).
2. **Tokens JWT Criptográficos:** Firma HMAC-SHA256 con tiempo de expiración configurable (`ACCESS_TOKEN_EXPIRE_MINUTES`) y verificación estricta de claims de rol.
3. **Control de Acceso Horizontal y Vertical (RBAC):**
   - *Vertical:* Los endpoints de auditoría y gestión de nómina (`/api/users`) responden `403 Forbidden` a usuarios con rol `USUARIO`.
   - *Horizontal:* Un usuario ordinario no puede consultar, descargar ni eliminar documentos pertenecientes a otro usuario mediante la alteración manual del ID.
4. **Protección de Almacenamiento Físico:** La carpeta `backend/uploads/` reside fuera del árbol de directorios de Apache (`C:\xampp\htdocs\`). Ningún documento puede ser accedido directamente por URL pública sin pasar por la validación de token del backend.
5. **Sanitización de Archivos y UUIDs:** Los archivos se renombran internamente usando UUIDv4 para prevenir colisiones de nombres, ataques de Directory Traversal (`../../`) y sobreescrituras accidentales.

---

## 8. Guía de Respaldo y Restauración

### 8.1 Respaldo de la Base de Datos PostgreSQL
Para crear un volcado completo de la base de datos `gestor_documentos`:
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U postgres -h localhost -p 5432 -F c -b -v -f "C:\respaldo_gestor_documentos_$(Get-Date -Format 'yyyyMMdd').dump" gestor_documentos
```

### 8.2 Respaldo de la Carpeta de Documentos Físicos
Dado que los metadatos residen en PostgreSQL y los binarios en `uploads/`, el respaldo debe ser integral:
```powershell
robocopy "backend\uploads" "C:\respaldo_uploads_$(Get-Date -Format 'yyyyMMdd')" /E /COPY:DAT
```

### 8.3 Restauración
1. Restaurar la base de datos:
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" -U postgres -h localhost -p 5432 -d gestor_documentos -v "C:\respaldo_gestor_documentos.dump"
```
2. Restaurar la carpeta `uploads/`:
```powershell
robocopy "C:\respaldo_uploads" "backend\uploads" /E
```

---

## 9. Solución de Problemas Frecuentes (FAQ)

### P: Al abrir http://localhost/gestor-documentos/ el navegador muestra pantalla en blanco o error 404.
- **R:** Verifique que Apache esté iniciado en el puerto 80 y que el archivo `.htaccess` exista dentro de `C:\xampp\htdocs\gestor-documentos\`. Compruebe también que `LoadModule rewrite_module modules/mod_rewrite.so` esté descomentado en `httpd.conf`.

### P: Las peticiones a la API retornan Error 502 Bad Gateway o Error 503.
- **R:** Apache no puede comunicarse con el backend FastAPI. Verifique que FastAPI esté en ejecución en `http://127.0.0.1:8000` ejecutando `iniciar_sistema.bat` o probando `curl http://127.0.0.1:8000/api/health`.

### P: PostgreSQL reporta error "password authentication failed for user postgres".
- **R:** Verifique la contraseña definida en `backend/.env`. Por defecto en este despliegue se ha configurado `postgres:postgres`. Si ha cambiado la clave en pgAdmin 4, actualice la variable `DATABASE_URL` consecuentemente.

### P: ¿Dónde se encuentran los 35 documentos originales del proyecto?
- **R:** Todos los 35 documentos PDF físicos originales se encuentran preservados al 100% en `backend/uploads/` y además cuentan con un respaldo íntegro en `backup_pre_migracion_20261123/`.
