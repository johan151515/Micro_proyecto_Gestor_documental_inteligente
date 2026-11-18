# DocuMind Enterprise — Gestor Documental Inteligente
## Plataforma Full-Stack Empresarial (FastAPI + PostgreSQL + React)

**DocuMind Enterprise** es una solución integral de gestión documental inteligente con arquitectura **Monolito Modular Asíncrono** en **Python + FastAPI**, base de datos relacional **PostgreSQL**, extracción de texto de PDF con **PyMuPDF**, síntesis cognitiva mediante **Google Gemini AI**, y una interfaz moderna en **React 19**, **TypeScript** y **Tailwind CSS v4**.

---

## 1. Requisitos Previos

- **Node.js** (v18+ / v20+ / v22+) y **npm**
- **Python** (3.11+ o 3.12+)
- **PostgreSQL** (15+) local o vía Docker

---

## 2. Métodos de Inicio Estándar

DocuMind Enterprise sigue las convenciones estándares de la industria del desarrollo web moderno. Puedes iniciarlo de tres maneras estándar según tu flujo de trabajo:

### Método A: Entorno de Desarrollo (Recomendado para programar)
Ejecuta concurrentemente el backend de FastAPI con recarga en caliente y el frontend de React con Vite HMR (Hot Module Replacement):

```bash
npm run dev
```

- **Frontend (Vite HMR):** [http://localhost:3000](http://localhost:3000)
- **Backend (FastAPI):** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Documentación Swagger:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

### Método B: Servidor Unificado Full-Stack (Un solo puerto y un solo comando)
En este modo, FastAPI sirve directamente la aplicación web compilada de React en la raíz `/`, mientras expone los endpoints en `/api` y Swagger en `/docs`. No necesitas dos servidores ni proxies:

```bash
npm start
```
*(O directamente con Python: `python -m uvicorn backend.app.main:app --port 8000`)*

- **Aplicación Web Completa:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Documentación Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **API Health Check:** [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

---

### Método C: Despliegue con Docker (Infraestructura 100% Contenerizada)
Si tienes Docker Desktop instalado, no necesitas configurar Python ni PostgreSQL manualmente:

```bash
docker compose up --build
```

Esto levanta:
1. Contenedor de **PostgreSQL 16** con volumen persistente en el puerto `5432`.
2. Contenedor de **DocuMind Enterprise** en el puerto `8000` con frontend y backend integrados.

---

## 3. Comandos Estándares del Proyecto

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia backend (FastAPI) y frontend (Vite) en modo desarrollo con auto-reload. |
| `npm start` | Inicia el servidor unificado fullstack en el puerto 8000. |
| `npm run build` | Compila la interfaz de usuario en React con Vite para producción. |
| `npm test` | Ejecuta la suite de 22 pruebas automatizadas con Pytest. |
| `npm run db:init` | Inicializa la base de datos PostgreSQL y crea los usuarios por defecto. |
| `npm run dev:backend` | Inicia únicamente el servidor FastAPI en el puerto 8000. |
| `npm run dev:frontend` | Inicia únicamente el servidor Vite en el puerto 3000. |

---

## 4. Configuración de Base de Datos y Variables de Entorno

El backend lee la configuración desde `backend/.env`. Se incluye una plantilla en `backend/.env.example`:

```env
# Configuración del Sistema
PROJECT_NAME="DocuMind Enterprise"
API_V1_STR="/api"
SECRET_KEY="documind_enterprise_secret_key_development_2026_argon2_jwt"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=480

# Base de datos PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/documind_enterprise"

# Almacenamiento local de archivos físicos
UPLOAD_DIR="uploads"
MAX_FILE_SIZE_MB=25

# Inteligencia Artificial (Google Gemini)
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"

# Orígenes CORS permitidos
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000","http://localhost:8000","http://127.0.0.1:8000"]
```

### Inicialización de Tablas y Siembra de Datos:
Una vez que tu servidor PostgreSQL esté corriendo en el puerto 5432:
```bash
npm run db:init
```

---

## 5. Credenciales Iniciales de Prueba

El comando `db:init` genera los siguientes usuarios iniciales con contraseñas protegidas mediante **Argon2id**:

| Rol | Correo Electrónico | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **ADMINISTRADOR** | `admin@documind.enterprise` | `Admin12345!` | Gestión global de usuarios, categorías y todos los documentos. |
| **USUARIO** | `auditor@documind.enterprise` | `Auditor12345!` | Carga, consulta, extracción y resúmenes de sus documentos autorizados. |

---

## 6. Pruebas Automatizadas

La suite cuenta con 22 pruebas automatizadas que verifican:
- Hashing de contraseñas con Argon2id y tokens JWT.
- Registro, login y control de acceso RBAC.
- CRUD de categorías con permisos de administrador.
- Carga de archivos físicos (PDF), extensiones permitidas y hash SHA-256.
- Aislamiento estricto de documentos entre usuarios ordinarios.
- Extracción de texto con PyMuPDF y resúmenes con IA.

Para ejecutarlas:
```bash
npm test
```
*(Resultado: `22 passed in ~3.5s`)*

---

## 7. Arquitectura del Repositorio

```text
Micro_proyecto_Gestor_documental_inteligente/
├── package.json               # Scripts estándares de automatización y orquestación
├── docker-compose.yml         # Despliegue de PostgreSQL + App en contenedores
├── Dockerfile                 # Construcción multi-stage (Node builder + Python runner)
├── scripts/                   # Automatizadores multiplataforma (dev, start, test, db)
│
├── backend/                   # Backend FastAPI
│   ├── app/
│   │   ├── main.py            # Servidor FastAPI, routers y servidor de archivos SPA
│   │   ├── core/              # Configuración y seguridad (Argon2, JWT)
│   │   ├── database/          # SQLAlchemy Base, pooling y conexión
│   │   ├── dependencies/      # Inyección de dependencias y RBAC
│   │   ├── models/            # Modelos: User, Category, Document, Summary
│   │   ├── schemas/           # Validación de datos con Pydantic v2
│   │   ├── services/          # Storage físico, PyMuPDF y cliente Gemini
│   │   └── routers/           # Endpoints: auth, users, categories, documents, ai
│   ├── alembic/               # Migraciones de esquema
│   ├── tests/                 # Suite de pruebas automatizadas
│   ├── requirements.txt       # Dependencias Python
│   └── init_db.py             # Script de inicialización de BD
│
├── mockup/                    # Frontend React 19 + TypeScript + Tailwind CSS v4
│   ├── src/                   # Componentes, vistas, API client
│   └── vite.config.ts         # Proxy de desarrollo hacia FastAPI
│
└── Documentacion/             # Especificación de requisitos (SRS.md, diagramas)
```
