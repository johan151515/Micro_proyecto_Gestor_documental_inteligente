"""
Generador del Catálogo Oficial de Endpoints REST API en formato Word (.docx)
Proyecto: GESTOR INTELIGENTE DE DOCUMENTOS (DocuMind Enterprise)
Ubicación de salida: Documentacion/Catalogo_Endpoints_API.docx
"""
import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

DOCX_OUTPUT_PATH = r"C:\Users\USUARIO\Desktop\Micro proyecto noviembre\Micro_proyecto_Gestor_documental_inteligente\Documentacion\Catalogo_Endpoints_API.docx"

# Colores de la paleta corporativa
PRIMARY_HEX = "1E3A8A"     # Azul marino corporativo
SECONDARY_HEX = "0D9488"   # Verde azulado moderno
DARK_TEXT_HEX = "1F2937"   # Gris oscuro profesional
LIGHT_BG_HEX = "F3F4F6"    # Gris claro fondo
BORDER_HEX = "D1D5DB"      # Borde sutil

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def add_styled_heading(doc, text, level):
    h = doc.add_heading(text, level=level)
    h.paragraph_format.space_before = Pt(14)
    h.paragraph_format.space_after = Pt(6)
    run = h.runs[0]
    if level == 1:
        run.font.size = Pt(18)
        run.font.bold = True
        run.font.color.rgb = RGBColor(30, 58, 138)
    elif level == 2:
        run.font.size = Pt(14)
        run.font.bold = True
        run.font.color.rgb = RGBColor(13, 148, 136)
    elif level == 3:
        run.font.size = Pt(11)
        run.font.bold = True
        run.font.color.rgb = RGBColor(31, 41, 55)
    return h

def add_code_block(doc, code_text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(6.5)
    cell = tbl.cell(0, 0)
    set_cell_background(cell, "F8FAFC")
    set_cell_margins(cell, top=120, bottom=120, left=180, right=180)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run(code_text)
    run.font.name = "Consolas"
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(30, 41, 59)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)

def create_styled_table(doc, headers, rows, col_widths=None):
    tbl = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    
    # Header row
    hdr_cells = tbl.rows[0].cells
    for i, h_text in enumerate(headers):
        hdr_cells[i].text = h_text
        set_cell_background(hdr_cells[i], PRIMARY_HEX)
        set_cell_margins(hdr_cells[i], top=120, bottom=120, left=140, right=140)
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for run in p.runs:
            run.font.bold = True
            run.font.size = Pt(9.5)
            run.font.color.rgb = RGBColor(255, 255, 255)
            run.font.name = "Segoe UI"
            
    # Data rows
    for r_idx, row_data in enumerate(rows):
        row_cells = tbl.rows[r_idx + 1].cells
        bg_col = "FFFFFF" if r_idx % 2 == 0 else "F9FAFB"
        for c_idx, val in enumerate(row_data):
            row_cells[c_idx].text = str(val)
            set_cell_background(row_cells[c_idx], bg_col)
            set_cell_margins(row_cells[c_idx], top=80, bottom=80, left=140, right=140)
            p = row_cells[c_idx].paragraphs[0]
            for run in p.runs:
                run.font.size = Pt(8.5)
                run.font.color.rgb = RGBColor(31, 41, 55)
                run.font.name = "Segoe UI"
                
    if col_widths:
        for row in tbl.rows:
            for idx, width in enumerate(col_widths):
                row.cells[idx].width = Inches(width)
                
    doc.add_paragraph().paragraph_format.space_after = Pt(6)
    return tbl

def build_docx_catalog():
    print(f"Generando documento Word en: {DOCX_OUTPUT_PATH}...")
    doc = docx.Document()
    
    # Configuración de márgenes estándar de 1 pulgada
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        
    # =========================================================================
    # 1. PORTADA FORMAL DEL PROYECTO
    # =========================================================================
    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_before = Pt(72)
    p_title.paragraph_format.space_after = Pt(12)
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_sys = p_title.add_run("GESTOR INTELIGENTE DE DOCUMENTOS\nDOCUMIND ENTERPRISE v2.0")
    run_sys.font.name = "Segoe UI"
    run_sys.font.size = Pt(26)
    run_sys.font.bold = True
    run_sys.font.color.rgb = RGBColor(30, 58, 138)
    
    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_before = Pt(6)
    p_sub.paragraph_format.space_after = Pt(48)
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_sub = p_sub.add_run("CATÁLOGO OFICIAL Y ESPECIFICACIÓN TÉCNICA DE ENDPOINTS REST API")
    run_sub.font.name = "Segoe UI"
    run_sub.font.size = Pt(14)
    run_sub.font.color.rgb = RGBColor(13, 148, 136)
    run_sub.font.bold = True
    
    # Metadata Box
    p_meta = doc.add_paragraph()
    p_meta.paragraph_format.space_before = Pt(80)
    p_meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta_runs = [
        ("Versión de la API: ", True), ("2.0.0 (FastAPI + PostgreSQL)\n", False),
        ("Arquitectura: ", True), ("Micro-servicios híbridos con Reverse Proxy Apache XAMPP\n", False),
        ("Motor de Persistencia: ", True), ("PostgreSQL 18 (gestor_documentos)\n", False),
        ("Seguridad y Criptografía: ", True), ("JWT (RFC 7519) + Hash Argon2id\n", False),
        ("Inteligencia Artificial: ", True), ("Google Gemini 1.5 Flash + PyMuPDF Extraction\n", False),
        ("Fecha de Publicación: ", True), ("Noviembre 2026\n", False),
        ("Rol del Documento: ", True), ("Especificación Oficial de Integración Frontend - Backend\n", False)
    ]
    for label, is_bold in meta_runs:
        r = p_meta.add_run(label)
        r.font.name = "Segoe UI"
        r.font.size = Pt(10)
        r.font.bold = is_bold
        r.font.color.rgb = RGBColor(75, 85, 99)
        
    doc.add_page_break()
    
    # =========================================================================
    # 2. INTRODUCCIÓN Y ARQUITECTURA GENERAL DE LA API
    # =========================================================================
    add_styled_heading(doc, "1. Introducción y Arquitectura General de la API", level=1)
    
    p_intro = doc.add_paragraph()
    p_intro.add_run(
        "El sistema Gestor Inteligente de Documentos (DocuMind Enterprise) expone una interfaz de programación de "
        "aplicaciones (API RESTful) de alto rendimiento, orientada a la gestión documental inteligente, extracción automatizada "
        "de texto, indexación en bases de datos relacionales y síntesis cognitiva mediante modelos de inteligencia artificial generativa.\n\n"
        "La arquitectura de producción implementa un esquema de separación de responsabilidades en tres capas independientes:"
    )
    
    doc.add_paragraph("• Servidor Web Frontal (Apache HTTP Server en XAMPP): Escucha en el puerto 80, sirve la aplicación cliente compilada (React 19 + Vite + Tailwind CSS) y actúa como Reverse Proxy transparente hacia el backend Python.", style='List Bullet')
    doc.add_paragraph("• Servidor de Aplicación (FastAPI + Uvicorn): Escucha en http://127.0.0.1:8000, gestionando la lógica de negocio, validación Pydantic, extracción con PyMuPDF y orquestación con Google Gemini.", style='List Bullet')
    doc.add_paragraph("• Motor de Base de Datos Relacional (PostgreSQL 18): Ejecuta como servicio persistente en localhost:5432 administrando la base de datos 'gestor_documentos'.", style='List Bullet')
    
    add_styled_heading(doc, "1.1 URLs Base y Acceso a la Red", level=2)
    urls_data = [
        ["Entorno Público / Apache Proxy", "http://localhost/api/", "URL recomendada para el Frontend y clientes externos a través de Apache."],
        ["Entorno Directo Backend (FastAPI)", "http://127.0.0.1:8000/api/", "Puerto interno de microservicio Uvicorn."],
        ["Documentación Interactiva Swagger", "http://127.0.0.1:8000/docs", "Interfaz OpenAPI interactiva con ejecución en tiempo real."],
        ["Especificación OpenAPI JSON", "http://127.0.0.1:8000/openapi.json", "Esquema JSON compatible con herramientas de testing como Postman o Insomnia."]
    ]
    create_styled_table(doc, ["Punto de Acceso", "URL Base", "Descripción Operativa"], urls_data, [2.0, 2.3, 2.2])
    
    add_styled_heading(doc, "1.2 Protocolos y Estándares de Autenticación", level=2)
    doc.add_paragraph(
        "Todas las solicitudes HTTP a rutas privadas deben incluir la cabecera estándar de autorización con un token JWT válido:\n"
        "Authorization: Bearer <access_token>\n"
        "Los tokens se firman mediante el algoritmo HMAC-SHA256 y contienen claims estructurados de identidad (sub), correo y rol RBAC. "
        "Las contraseñas de usuario se encuentran cifradas con el estándar industrial Argon2id, resistente a ataques de diccionario y computación cuántica paralela."
    )
    
    add_styled_heading(doc, "1.3 Códigos de Respuesta HTTP Estándar", level=2)
    http_codes = [
        ["200 OK", "La petición se ejecutó exitosamente y se retorna la información solicitada."],
        ["201 Created", "El recurso (usuario, documento, categoría, resumen) se creó satisfactoriamente en PostgreSQL."],
        ["204 No Content", "La acción se completó con éxito pero no requiere contenido de respuesta (ej: eliminación física/lógica)."],
        ["400 Bad Request", "Datos de entrada inválidos, sintaxis malformada o validación de negocio no superada."],
        ["401 Unauthorized", "Token JWT ausente, expirado, inválido o credenciales erróneas."],
        ["403 Forbidden", "El usuario autenticado no posee los privilegios suficientes para la operación (violación de RBAC)."],
        ["404 Not Found", "El recurso solicitado (ID de documento, usuario o categoría) no existe en la base de datos."],
        ["422 Unprocessable", "Fallo de validación de tipos de datos o campos requeridos en el esquema Pydantic."],
        ["500 Internal Error", "Error no controlado en el servidor backend; se emite registro trazable en logs."]
    ]
    create_styled_table(doc, ["Código HTTP", "Significado y Comportamiento en DocuMind"], http_codes, [1.8, 4.7])
    
    # =========================================================================
    # 3. MATRIZ DE CONTROL DE ACCESO (RBAC)
    # =========================================================================
    doc.add_page_break()
    add_styled_heading(doc, "2. Matriz de Control de Acceso Basado en Roles (RBAC)", level=1)
    doc.add_paragraph(
        "El sistema aplica políticas estrictas de autorización a nivel de endpoint. La siguiente matriz detalla "
        "los permisos de acceso por rol sobre cada grupo funcional:"
    )
    
    rbac_rows = [
        ["Monitoreo (/api/health, /api/ai/status)", "Permitido (Público)", "Permitido (Público)", "Cualquier cliente puede auditar la salud del sistema."],
        ["Autenticación (Login, Registro, Refresh)", "Permitido (Público)", "Permitido (Público)", "Endpoints abiertos para obtención de credenciales."],
        ["Gestión de Usuarios - Listar todos", "PERMITIDO TOTAL", "DENEGADO (403)", "Solo el Administrador puede auditar la nómina de usuarios."],
        ["Gestión de Usuarios - Activar/Desactivar", "PERMITIDO TOTAL", "DENEGADO (403)", "Operación restringida exclusivamente al Administrador."],
        ["Gestión de Usuarios - Cambiar Contraseña", "Cualquier usuario", "Solo su propia cuenta", "Control de acceso horizontal forzado por token."],
        ["Categorías - Crear, Modificar, Eliminar", "PERMITIDO TOTAL", "DENEGADO (403)", "Las categorías taxonómicas son gobernadas por el Admin."],
        ["Categorías - Consultar catálogo", "PERMITIDO", "PERMITIDO", "Disponible para etiquetado documental."],
        ["Documentos - Subir y Extraer Texto", "PERMITIDO", "PERMITIDO", "Cualquier usuario registrado puede procesar sus propios documentos."],
        ["Documentos - Listar y Buscar", "Todos los documentos", "Solo sus propios docs", "Aislamiento estricto de documentos privados en multi-inquilino."],
        ["Documentos - Descargar archivo PDF", "Cualquier documento", "Solo sus propios docs", "Protección contra descargas no autorizadas mediante URL."],
        ["Documentos - Eliminar", "Cualquier documento", "Solo sus propios docs", "Eliminación en cascada segura con verificación de integridad."],
        ["IA - Resúmenes y Preguntas (Gemini)", "PERMITIDO", "PERMITIDO", "Consumo controlado de capacidades de inteligencia artificial."]
    ]
    create_styled_table(doc, ["Módulo / Acción Funcional", "Rol: ADMINISTRADOR", "Rol: USUARIO", "Regla de Seguridad Aplicada"], rbac_rows, [2.0, 1.4, 1.4, 1.7])
    
    # =========================================================================
    # 4. CATÁLOGO DETALLADO POR MÓDULOS
    # =========================================================================
    doc.add_page_break()
    add_styled_heading(doc, "3. Catálogo Detallado de Endpoints por Módulo", level=1)
    
    # --- MÓDULO 1: MONITOREO ---
    add_styled_heading(doc, "3.1 Módulo 1: Monitoreo y Salud del Sistema", level=2)
    
    # Endpoint Health
    doc.add_paragraph("3.1.1 GET /api/health - Verificación de Estado Operativo", style='Heading 3')
    doc.add_paragraph("Propósito: Monitoreo de disponibilidad del microservicio FastAPI, conectividad de red y verificación del almacenamiento físico de subidas.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/health"],
        ["Nivel de Acceso", "Público (Sin autenticación requerida)"],
        ["Cabeceras Requeridas", "Accept: application/json"],
        ["Parámetros", "Ninguno"]
    ], [2.0, 4.5])
    doc.add_paragraph("Ejemplo de Respuesta Exitosa (HTTP 200 OK):")
    add_code_block(doc, '{\n  "ok": true,\n  "service": "documind-enterprise-backend",\n  "version": "2.0.0",\n  "upload_dir_configured": true\n}')

    # Endpoint AI Status
    doc.add_paragraph("3.1.2 GET /api/ai/status - Estado del Motor de Inteligencia Artificial", style='Heading 3')
    doc.add_paragraph("Propósito: Informa si la API Key de Google Gemini está aprovisionada y el modelo de síntesis activo.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/ai/status"],
        ["Nivel de Acceso", "Público"],
        ["Cabeceras Requeridas", "Accept: application/json"]
    ], [2.0, 4.5])
    doc.add_paragraph("Ejemplo de Respuesta Exitosa (HTTP 200 OK):")
    add_code_block(doc, '{\n  "gemini_configured": true,\n  "model": "gemini-1.5-flash",\n  "provider": "google-gemini",\n  "fallback_available": true\n}')

    # --- MÓDULO 2: AUTENTICACIÓN ---
    doc.add_page_break()
    add_styled_heading(doc, "3.2 Módulo 2: Autenticación, Cuentas y JWT", level=2)

    # Register
    doc.add_paragraph("3.2.1 POST /api/auth/register - Registro de Nuevos Usuarios", style='Heading 3')
    doc.add_paragraph("Propósito: Crea una cuenta de usuario en PostgreSQL aplicando cifrado hash Argon2id a la contraseña.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/auth/register"],
        ["Nivel de Acceso", "Público"],
        ["Content-Type", "application/json"]
    ], [2.0, 4.5])
    doc.add_paragraph("Cuerpo de la Petición (Request Body):")
    add_code_block(doc, '{\n  "nombre": "Carlos Mendoza",\n  "correo": "cmendoza@empresa.com",\n  "password": "PasswordSeguro2026!",\n  "rol": "USUARIO"\n}')
    doc.add_paragraph("Respuesta Exitosa (HTTP 201 Created):")
    add_code_block(doc, '{\n  "id": 4,\n  "nombre": "Carlos Mendoza",\n  "correo": "cmendoza@empresa.com",\n  "rol": "USUARIO",\n  "activo": true,\n  "fecha_creacion": "2026-11-23T22:30:00Z"\n}')

    # Login
    doc.add_paragraph("3.2.2 POST /api/auth/login - Inicio de Sesión y Emisión de Token JWT", style='Heading 3')
    doc.add_paragraph("Propósito: Valida las credenciales contra el hash en PostgreSQL y retorna un token JWT Bearer.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/auth/login"],
        ["Nivel de Acceso", "Público"],
        ["Content-Type", "application/json"]
    ], [2.0, 4.5])
    doc.add_paragraph("Cuerpo de la Petición (Request Body):")
    add_code_block(doc, '{\n  "correo": "admin@documind.enterprise",\n  "password": "Admin12345!"\n}')
    doc.add_paragraph("Respuesta Exitosa (HTTP 200 OK):")
    add_code_block(doc, '{\n  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",\n  "token_type": "bearer",\n  "user": {\n    "id": 1,\n    "nombre": "Administrador Principal",\n    "correo": "admin@documind.enterprise",\n    "rol": "ADMINISTRADOR",\n    "activo": true\n  }\n}')

    # Me
    doc.add_paragraph("3.2.3 GET /api/auth/me - Perfil del Usuario en Sesión", style='Heading 3')
    doc.add_paragraph("Propósito: Retorna los datos y rol del usuario correspondiente al token JWT suministrado.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/auth/me"],
        ["Nivel de Acceso", "Autenticado (Cualquier rol)"],
        ["Cabecera Obligatoria", "Authorization: Bearer <token>"]
    ], [2.0, 4.5])
    doc.add_paragraph("Respuesta Exitosa (HTTP 200 OK):")
    add_code_block(doc, '{\n  "id": 1,\n  "nombre": "Administrador Principal",\n  "correo": "admin@documind.enterprise",\n  "rol": "ADMINISTRADOR",\n  "activo": true,\n  "fecha_creacion": "2026-11-23T20:00:00Z"\n}')

    # --- MÓDULO 3: USUARIOS ---
    doc.add_page_break()
    add_styled_heading(doc, "3.3 Módulo 3: Administración y Control de Usuarios", level=2)
    
    # List Users
    doc.add_paragraph("3.3.1 GET /api/users - Listar Usuarios Registrados", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/users"],
        ["Nivel de Acceso", "Solo ADMINISTRADOR (Retorna 403 para USUARIO)"],
        ["Parámetros Opcionales", "skip (int, default 0), limit (int, default 50)"]
    ], [2.0, 4.5])
    add_code_block(doc, '[\n  {\n    "id": 1,\n    "nombre": "Administrador Principal",\n    "correo": "admin@documind.enterprise",\n    "rol": "ADMINISTRADOR",\n    "activo": true\n  },\n  {\n    "id": 2,\n    "nombre": "Operador Documental",\n    "correo": "operador@documind.enterprise",\n    "rol": "USUARIO",\n    "activo": true\n  }\n]')

    # Toggle active
    doc.add_paragraph("3.3.2 PATCH /api/users/{id}/toggle-active - Activar / Suspender Cuenta", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "PATCH"],
        ["Ruta Relativa", "/api/users/{id}/toggle-active"],
        ["Nivel de Acceso", "Solo ADMINISTRADOR"],
        ["Path Param", "id (int): Identificador único del usuario a modificar"]
    ], [2.0, 4.5])
    add_code_block(doc, '{\n  "id": 2,\n  "nombre": "Operador Documental",\n  "correo": "operador@documind.enterprise",\n  "activo": false,\n  "rol": "USUARIO"\n}')

    # --- MÓDULO 4: CATEGORÍAS ---
    doc.add_page_break()
    add_styled_heading(doc, "3.4 Módulo 4: Gestión de Categorías Taxonómicas", level=2)
    
    # List categories
    doc.add_paragraph("3.4.1 GET /api/categories - Listar Categorías", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/categories"],
        ["Nivel de Acceso", "Autenticado (ADMINISTRADOR y USUARIO)"]
    ], [2.0, 4.5])
    add_code_block(doc, '[\n  {\n    "id": 1,\n    "nombre": "Jurídico y Contratos",\n    "descripcion": "Acuerdos comerciales, NDAs y poderes legales",\n    "fecha_creacion": "2026-11-23T20:00:00Z"\n  },\n  {\n    "id": 2,\n    "nombre": "Financiero y Facturación",\n    "descripcion": "Balances contables y comprobantes de pago",\n    "fecha_creacion": "2026-11-23T20:00:00Z"\n  }\n]')

    # Create category
    doc.add_paragraph("3.4.2 POST /api/categories - Crear Nueva Categoría", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/categories"],
        ["Nivel de Acceso", "Solo ADMINISTRADOR"],
        ["Content-Type", "application/json"]
    ], [2.0, 4.5])
    add_code_block(doc, '{\n  "nombre": "Recursos Humanos y Nómina",\n  "descripcion": "Contratos laborales, liquidaciones y certificados"\n}')
    doc.add_paragraph("Respuesta Exitosa (HTTP 201 Created):")
    add_code_block(doc, '{\n  "id": 5,\n  "nombre": "Recursos Humanos y Nómina",\n  "descripcion": "Contratos laborales, liquidaciones y certificados",\n  "fecha_creacion": "2026-11-23T22:35:00Z"\n}')

    # --- MÓDULO 5: DOCUMENTOS ---
    doc.add_page_break()
    add_styled_heading(doc, "3.5 Módulo 5: Gestión y Almacenamiento Permanente de Documentos", level=2)
    
    # Upload
    doc.add_paragraph("3.5.1 POST /api/documents (o /api/documents/upload) - Subida e Indexación de PDF", style='Heading 3')
    doc.add_paragraph(
        "Propósito: Valida tamaño y extensión, almacena físicamente el PDF en la carpeta protegida uploads "
        "con nombre unívoco UUID, extrae el texto completo mediante PyMuPDF e indexa todos los metadatos en PostgreSQL."
    )
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/documents (Alias: /api/documents/upload)"],
        ["Nivel de Acceso", "Autenticado (ADMINISTRADOR y USUARIO)"],
        ["Content-Type", "multipart/form-data"],
        ["Campos Form-Data", "file (Binary PDF, req), titulo (string, opc), descripcion (string, opc), categoria_id (int, opc)"]
    ], [2.0, 4.5])
    doc.add_paragraph("Respuesta Exitosa (HTTP 201 Created):")
    add_code_block(doc, '{\n  "id": 36,\n  "titulo": "Contrato Marco de Servicios 2026",\n  "descripcion": "Contrato celebrado entre partes",\n  "nombre_original": "Contrato_Servicios.pdf",\n  "nombre_interno": "f47ac10b_Contrato_Servicios.pdf",\n  "extension": ".pdf",\n  "tipo_mime": "application/pdf",\n  "tamano": 154820,\n  "texto_extraido": "--- Página 1 ---\\nEn la ciudad de Bogotá D.C., a los 23 días...",\n  "categoria_id": 1,\n  "usuario_id": 1,\n  "fecha_subida": "2026-11-23T22:38:00Z"\n}')

    # List documents
    doc.add_paragraph("3.5.2 GET /api/documents - Listar y Filtrar Documentos", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/documents"],
        ["Nivel de Acceso", "Autenticado (Admin ve todo; Usuario ve solo los suyos)"],
        ["Query Params", "q (string, opc): búsqueda textual en título y texto extraído\n"
                        "categoria_id (int, opc): filtro por categoría\n"
                        "user_id (int, opc): filtro por usuario propietario (solo Admin)"]
    ], [2.0, 4.5])

    # Download
    doc.add_paragraph("3.5.3 GET /api/documents/{id}/download - Descarga Segura de PDF", style='Heading 3')
    doc.add_paragraph("Propósito: Recupera el archivo binario almacenado en la carpeta permanente uploads verificando RBAC.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "GET"],
        ["Ruta Relativa", "/api/documents/{id}/download"],
        ["Nivel de Acceso", "Autenticado (Propietario o Administrador)"],
        ["Content-Disposition", "attachment; filename=\"nombre_original.pdf\""],
        ["Content-Type", "application/pdf"]
    ], [2.0, 4.5])

    # Delete
    doc.add_paragraph("3.5.4 DELETE /api/documents/{id} - Eliminación de Documento", style='Heading 3')
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "DELETE"],
        ["Ruta Relativa", "/api/documents/{id}"],
        ["Nivel de Acceso", "Autenticado (Propietario o Administrador)"],
        ["Efecto en Cascada", "Elimina resúmenes asociados en PostgreSQL y el archivo físico del disco."]
    ], [2.0, 4.5])

    # --- MÓDULO 6: INTELIGENCIA ARTIFICIAL ---
    doc.add_page_break()
    add_styled_heading(doc, "3.6 Módulo 6: Inteligencia Artificial, Síntesis y Q&A (Google Gemini)", level=2)

    # Summarize
    doc.add_paragraph("3.6.1 POST /api/ai/documents/{id}/summarize - Resumen Inteligente", style='Heading 3')
    doc.add_paragraph(
        "Propósito: Envía el texto extraído del documento a la API de Google Gemini (modelo gemini-1.5-flash) "
        "o al motor analítico de respaldo, generando una síntesis estructurada que se persiste en la tabla 'resumenes'."
    )
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/ai/documents/{id}/summarize (Alias: /api/ai/summarize/{id})"],
        ["Nivel de Acceso", "Autenticado"],
        ["Cuerpo Opcional", '{"prompt_personalizado": "Enfatizar cláusulas de penalización económica"}']
    ], [2.0, 4.5])
    doc.add_paragraph("Respuesta Exitosa (HTTP 201 Created):")
    add_code_block(doc, '{\n  "id": 1,\n  "documento_id": 36,\n  "usuario_id": 1,\n  "resumen": "El documento corresponde a un Contrato Marco de Servicios Profesionales...",\n  "modelo_ia": "gemini-1.5-flash",\n  "estado": "completado",\n  "fecha_generacion": "2026-11-23T22:40:00Z"\n}')

    # Ask
    doc.add_paragraph("3.6.2 POST /api/ai/documents/{id}/ask - Preguntas y Respuestas sobre el Documento", style='Heading 3')
    doc.add_paragraph("Propósito: Permite al usuario formular preguntas en lenguaje natural sobre el contenido del documento.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/ai/documents/{id}/ask (Alias: /api/documents/ask)"],
        ["Nivel de Acceso", "Autenticado"],
        ["Cuerpo de Petición", '{"pregunta": "¿Cuál es el plazo máximo de entrega estipulado en la cláusula 4?"}']
    ], [2.0, 4.5])
    add_code_block(doc, '{\n  "documento_id": 36,\n  "pregunta": "¿Cuál es el plazo máximo de entrega estipulado en la cláusula 4?",\n  "respuesta": "De acuerdo con el documento, el plazo de entrega es de 30 días calendario contados a partir del anticipo.",\n  "modelo_ia": "gemini-1.5-flash",\n  "fecha": "2026-11-23T22:41:00Z"\n}')

    # Synthesize
    doc.add_paragraph("3.6.3 POST /api/ai/synthesize - Síntesis Narrativa Cruzada Multi-Documento", style='Heading 3')
    doc.add_paragraph("Propósito: Analiza un conjunto de múltiples documentos seleccionados para generar una visión ejecutiva holística.")
    create_styled_table(doc, ["Propiedad", "Detalle"], [
        ["Método HTTP", "POST"],
        ["Ruta Relativa", "/api/ai/synthesize (Alias: /api/documents/synthesize)"],
        ["Nivel de Acceso", "Autenticado"],
        ["Cuerpo de Petición", '{\n  "document_ids": [1, 2, 3],\n  "mode": "consolidated",\n  "custom_prompt": "Identificar riesgos legales comunes"\n}']
    ], [2.0, 4.5])
    add_code_block(doc, '{\n  "headline": "Síntesis Estratégica Multi-Documento (3 expedientes)",\n  "executiveBrief": "El análisis cruzado revela consistencia en las políticas de contratación...",\n  "keyFindings": [\n    "Cláusula de confidencialidad uniforme en todos los contratos",\n    "Jurisdicción aplicable fijada en tribunales de Bogotá"\n  ],\n  "actionItems": [\n    "Programar auditoría financiera semestral",\n    "Verificar vigencia de pólizas de cumplimiento"\n  ],\n  "generatedAt": "2026-11-23 22:42 UTC",\n  "documentIds": [1, 2, 3]\n}')

    # Guardar documento Word
    os.makedirs(os.path.dirname(DOCX_OUTPUT_PATH), exist_ok=True)
    doc.save(DOCX_OUTPUT_PATH)
    print(f"Documento Word guardado exitosamente en: {DOCX_OUTPUT_PATH} ({os.path.getsize(DOCX_OUTPUT_PATH)} bytes)")

if __name__ == "__main__":
    build_docx_catalog()
