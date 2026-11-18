# DocuMind Enterprise — Gestor Documental Inteligente
## Backend Real y Plataforma Empresarial (Semana 2)

Bienvenido al repositorio oficial de **DocuMind Enterprise**, una solución integral de gestión documental inteligente que combina un **Monolito Modular Asíncrono** en **Python + FastAPI**, base de datos relacional **PostgreSQL**, extracción de texto de documentos con **PyMuPDF**, síntesis cognitiva mediante **Google Gemini AI**, y una interfaz de usuario empresarial desarrollada en **React 19**, **TypeScript** y **Tailwind CSS v4**.

---

## 1. Requisitos Previos

- **Python 3.11+ / 3.12+** (Verificado en el sistema).
- **Node.js v18+ / v20+** y **npm** (Verificado en el sistema).
- **PostgreSQL 15+ / 18+** instalado localmente o mediante Docker.

---

## 2. Arquitectura del Proyecto

```text
Micro_proyecto_Gestor_documental_inteligente/
├── backend/
│   ├── app/
│   │   ├── main.py                  # Aplicación FastAPI, CORS y endpoints
│   │   ├── core/
│   │   │   ├── config.py            # Pydantic Settings y variables de entorno
│   │   │   └── security.py          # Hashing Argon2 y generación de tokens JWT
│   │   ├── database/
│   │   │   ├── base.py              # Base declarativa SQLAlchemy
│   │   │   └── connection.py        # Pool de conexiones y SessionLocal
│   │   ├── models/                  # Modelos SQLAlchemy (usuarios, categorias, documentos, resumenes)
│   │   ├── schemas/                 # Esquemas Pydantic v2 para validación
│   │   ├── routers/                 # Controladores REST (/auth, /users, /categories, /documents, /ai)
│   │   ├── services/                # Lógica de negocio (guardado físico, PyMuPDF, IA Gemini)
│   │   └── dependencies/            # Inyección de dependencias y RBAC (Admin/Usuario)
│   ├── alembic/                     # Control de versiones de esquema de base de datos
│   ├── alembic.ini                  # Configuración de migraciones Alembic
│   ├── uploads/                     # Almacenamiento seguro de archivos físicos
│   ├── tests/                       # Suite automatizada de pruebas unitarias y funcionales
│   ├── requirements.txt             # Dependencias del backend
│   ├── .env.example                 # Plantilla de variables de entorno
│   ├── .env                         # Variables de entorno activas
│   └── init_db.py                   # Script de inicialización y sembrado de datos
│
├── mockup/                          # Frontend SPA en React 19 + TypeScript + Tailwind v4
│   ├── src/
│   │   ├── components/              # Vistas, modales, inspector y navegación
│   │   ├── services/                # api.ts (cliente HTTP centralizado con token JWT)
│   │   ├── types/                   # Tipos e interfaces TypeScript
│   │   └── App.tsx                  # Orquestador del espacio de trabajo
│   ├── package.json
│   └── vite.config.ts               # Proxy de desarrollo configurado hacia el backend
│
├── Documentacion/                   # SRS.md, HU_CU_MER.md y diagramas
├── iniciar_sistema_completo.bat     # Lanzador 1-clic de todo el ecosistema
├── iniciar_backend.bat              # Lanzador exclusivo del servidor FastAPI
├── iniciar_frontend.bat             # Lanzador exclusivo de la SPA React
└── README.md                        # Documentación general
```

---

## 3. Configuración de Variables de Entorno

El backend utiliza un archivo `backend/.env`. Se proporciona una plantilla completa en `backend/.env.example`:

```env
# Configuración general
PROJECT_NAME="DocuMind Enterprise"
API_V1_STR="/api"
SECRET_KEY="documind_enterprise_secret_key_development_2026_argon2_jwt"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=480

# Base de datos PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/documind_db"

# Almacenamiento de archivos
UPLOAD_DIR="uploads"
MAX_FILE_SIZE_MB=25

# Inteligencia Artificial (Opcional - Síntesis y Q&A)
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-1.5-flash"

# Orígenes CORS permitidos
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000","http://localhost:5173","http://127.0.0.1:5173"]
```

---

## 4. Instalación de Dependencias

### Backend (Python):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend (React):
```powershell
cd mockup
npm install
```

---

## 5. Base de Datos y Migraciones

### Inicialización Automática y Sembrado:
Ejecuta el script de inicialización para crear las tablas en PostgreSQL y sembrar las categorías y usuarios iniciales:
```powershell
cd backend
.\.venv\Scripts\python.exe init_db.py
```

### Migraciones con Alembic:
Para aplicar la versión inicial de la base de datos mediante Alembic:
```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
```

---

## 6. Ejecución del Sistema

### Opción Rápida (1 Solo Clic en Windows):
Haz doble clic sobre:
👉 **`iniciar_sistema_completo.bat`**
Iniciará automáticamente el servidor FastAPI en el puerto 8000, abrirá tu navegador en `http://localhost:3000` y arrancará la aplicación cliente.

### Ejecución Manual:

#### 1. Iniciar el Backend (FastAPI):
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Documentación Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Documentación ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
- **Health Check:** [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

#### 2. Iniciar el Frontend (React + Vite):
```powershell
cd mockup
npm run dev
```
- **Aplicación Web:** [http://localhost:3000](http://localhost:3000)

---

## 7. Credenciales Iniciales de Prueba

El sistema cuenta con dos perfiles de usuario pre-configurados:

| Rol | Correo Electrónico | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **ADMINISTRADOR** | `admin@documind.enterprise` | `Admin12345!` | Gestión total de usuarios, categorías y documentos. |
| **USUARIO** | `auditor@documind.enterprise` | `Auditor12345!` | Carga, descarga, extracción y resúmenes de sus documentos. |

*Nota: Todas las contraseñas son cifradas de forma irreversible utilizando el algoritmo de última generación **Argon2id**.*

---

## 8. Ejecución de la Suite de Pruebas Automatizadas

Se dispone de 22 pruebas automatizadas que validan la seguridad, autenticación JWT, hashing Argon2, aislamiento de documentos por usuario, endpoints CRUD de categorías y documentos, y extracción de texto con PyMuPDF.

Para ejecutar todas las pruebas:
```powershell
cd backend
.\.venv\Scripts\pytest.exe tests -v
```

Resultado verificado:
```text
======================== 22 passed in 3.49s ========================
```
