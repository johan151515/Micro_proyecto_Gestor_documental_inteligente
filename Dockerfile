# ==========================================
# STAGE 1: Compilación del Frontend (React + Vite)
# ==========================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app/mockup

COPY mockup/package*.json ./
RUN npm install --legacy-peer-deps

COPY mockup/ ./
RUN npm run build

# ==========================================
# STAGE 2: Backend Real (Python 3.12 + FastAPI)
# ==========================================
FROM python:3.12-slim AS runner
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/backend

# Dependencias del sistema necesarias para PyMuPDF y compilación
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    libmupdf-dev \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias de Python
COPY backend/requirements.txt /app/backend/
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copiar código del backend
COPY backend/ /app/backend/

# Copiar el frontend compilado en Stage 1 para el modo unificado
COPY --from=frontend-builder /app/mockup/dist /app/mockup/dist

# Directorio para almacenamiento físico de documentos
RUN mkdir -p /app/backend/uploads

EXPOSE 8000

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
