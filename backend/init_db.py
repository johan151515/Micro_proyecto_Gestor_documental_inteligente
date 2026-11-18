"""
Script de inicialización y verificación de base de datos para DocuMind Enterprise.
Crea las tablas, verifica la conectividad y siembra datos iniciales (categorías y usuario admin).
Ejecutar con: python backend/init_db.py
"""

import sys
import os

# Asegurar app en el sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database.base import Base
from app.database.connection import engine, SessionLocal
from app.models.user import User
from app.models.category import Category
from app.core.security import get_password_hash
from app.core.config import settings

def init_database():
    print("=" * 60)
    print("   DocuMind Enterprise — Inicialización de Base de Datos")
    print("=" * 60)
    print(f"URL de conexión: {settings.DATABASE_URL}")

    # 1. Probar conexión y crear tablas
    try:
        print("\n[1/3] Creando tablas en la base de datos...")
        Base.metadata.create_all(bind=engine)
        print("Tablas 'usuarios', 'categorias', 'documentos', 'resumenes' creadas o verificadas.")
    except Exception as e:
        print(f"\n[ERROR] No se pudo conectar a la base de datos: {e}")
        print("Verifique que PostgreSQL esté corriendo en el puerto 5432 y que las credenciales en backend/.env sean correctas.")
        sys.exit(1)

    db = SessionLocal()

    # 2. Sembrar categorías iniciales
    print("\n[2/3] Verificando categorías iniciales...")
    initial_categories = [
        {"nombre": "Legal Contracts", "descripcion": "Contratos maestros (MSA), acuerdos de confidencialidad y licencias."},
        {"nombre": "Financial Statements", "descripcion": "Balances generales, estados de resultados y auditorías fiscales."},
        {"nombre": "Vendor Invoices", "descripcion": "Facturas comerciales, órdenes de compra y recibos de proveedores."},
        {"nombre": "Compliance Filings", "descripcion": "Reportes regulatorios, políticas de seguridad y certificaciones ISO."},
    ]

    for cat_data in initial_categories:
        exist = db.query(Category).filter(Category.nombre == cat_data["nombre"]).first()
        if not exist:
            cat = Category(nombre=cat_data["nombre"], descripcion=cat_data["descripcion"])
            db.add(cat)
            print(f"  + Categoría creada: {cat_data['nombre']}")
        else:
            print(f"  * Categoría existente: {cat_data['nombre']}")

    db.commit()

    # 3. Sembrar usuario administrador y usuario de prueba
    print("\n[3/3] Verificando usuarios iniciales...")
    admin_email = "admin@documind.enterprise"
    admin = db.query(User).filter(User.correo == admin_email).first()
    if not admin:
        admin = User(
            nombre="Elena Rostova (Admin)",
            correo=admin_email,
            password_hash=get_password_hash("Admin12345!"),
            rol="ADMINISTRADOR",
            activo=True
        )
        db.add(admin)
        print(f"  + Usuario ADMINISTRADOR creado: {admin_email} (Contraseña: Admin12345!)")
    else:
        print(f"  * Usuario ADMINISTRADOR ya existe: {admin_email}")

    user_email = "auditor@documind.enterprise"
    user = db.query(User).filter(User.correo == user_email).first()
    if not user:
        user = User(
            nombre="Auditor Operativo",
            correo=user_email,
            password_hash=get_password_hash("Auditor12345!"),
            rol="USUARIO",
            activo=True
        )
        db.add(user)
        print(f"  + Usuario USUARIO creado: {user_email} (Contraseña: Auditor12345!)")
    else:
        print(f"  * Usuario USUARIO ya existe: {user_email}")

    db.commit()
    db.close()

    print("\n" + "=" * 60)
    print("   ¡Inicialización completada con éxito!")
    print("=" * 60)

if __name__ == "__main__":
    init_database()

