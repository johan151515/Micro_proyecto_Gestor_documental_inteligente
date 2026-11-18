import os
from typing import Dict, Any
from fastapi import HTTPException, status

def extract_text_from_pdf(file_path: str) -> Dict[str, Any]:
    """
    Extrae texto real de un archivo PDF utilizando PyMuPDF (fitz).
    Maneja páginas, texto extraído y detecta si es un PDF escaneado que requiere OCR.
    """
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"El archivo físico no existe en la ruta: {file_path}"
        )

    try:
        import fitz  # PyMuPDF
    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="La librería PyMuPDF (fitz) no está disponible en el entorno."
        )

    try:
        doc = fitz.open(file_path)
        total_pages = len(doc)

        if total_pages == 0:
            doc.close()
            return {
                "paginas_procesadas": 0,
                "texto_extraido": "",
                "caracteres": 0,
                "requiere_ocr": False,
                "mensaje": "El documento PDF está vacío (0 páginas)."
            }

        extracted_text_pages = []
        for page_idx in range(total_pages):
            page = doc[page_idx]
            page_text = page.get_text("text").strip()
            if page_text:
                extracted_text_pages.append(f"--- Página {page_idx + 1} ---\n{page_text}")

        doc.close()

        full_text = "\n\n".join(extracted_text_pages).strip()
        total_chars = len(full_text)

        # Si el PDF tiene páginas pero no se pudo extraer texto seleccionable, es un escaneo
        requiere_ocr = (total_pages > 0 and total_chars < 30)

        if requiere_ocr:
            mensaje = (
                f"Se procesaron {total_pages} página(s), pero el documento contiene imágenes escaneadas "
                f"o no tiene texto digital seleccionable. Requiere procesamiento OCR óptico."
            )
        else:
            mensaje = f"Extracción exitosa. {total_pages} página(s) procesadas ({total_chars} caracteres)."

        return {
            "paginas_procesadas": total_pages,
            "texto_extraido": full_text,
            "caracteres": total_chars,
            "requiere_ocr": requiere_ocr,
            "mensaje": mensaje
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error durante la extracción con PyMuPDF: {str(e)}"
        )

