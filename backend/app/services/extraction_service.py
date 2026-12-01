import os
import shutil
from typing import Any, Dict, Optional, Tuple

from fastapi import HTTPException, status

MAX_PDF_PAGES = 100
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg"}


def _resolve_tesseract_cmd() -> Optional[str]:
    """Localiza el binario de Tesseract OCR en PATH o rutas estándar de Windows."""
    found = shutil.which("tesseract")
    if found:
        return found
    for candidate in (
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ):
        if os.path.exists(candidate):
            return candidate
    return None


def _ocr_pil_image(image: Any) -> Tuple[str, Optional[str]]:
    """Aplica Tesseract OCR sobre una imagen Pillow liberando errores si no hay binario."""
    tesseract_cmd = _resolve_tesseract_cmd()
    if not tesseract_cmd:
        return "", "OCR pendiente: binario Tesseract OCR no instalado en el sistema."

    try:
        import pytesseract
    except ImportError:
        return "", "OCR no disponible: librería pytesseract no instalada."

    pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
    for lang in ("spa+eng", "eng"):
        try:
            text = pytesseract.image_to_string(image, lang=lang).strip()
            return text, None
        except pytesseract.TesseractNotFoundError:
            return "", "OCR pendiente: binario Tesseract OCR no encontrado."
        except Exception:
            continue
    return "", "OCR no pudo extraer texto legible de la imagen."


def extract_text_from_image(file_path: str) -> Dict[str, Any]:
    """Extrae texto de una imagen (PNG/JPEG) usando Pillow y Tesseract OCR."""
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"El archivo físico no existe en la ruta: {file_path}",
        )

    try:
        from PIL import Image
    except ImportError:
        return {
            "paginas_procesadas": 1,
            "texto_extraido": "",
            "caracteres": 0,
            "requiere_ocr": True,
            "mensaje": "Pillow no está disponible para procesar imágenes.",
        }

    try:
        with Image.open(file_path) as raw_img:
            rgb_img = raw_img.convert("RGB")
            try:
                text, warning = _ocr_pil_image(rgb_img)
            finally:
                rgb_img.close()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Imagen corrupta o ilegible: {str(exc)}",
        ) from exc

    char_count = len(text)
    if char_count > 0:
        return {
            "paginas_procesadas": 1,
            "texto_extraido": text,
            "caracteres": char_count,
            "requiere_ocr": False,
            "mensaje": f"Extracción OCR de imagen exitosa ({char_count} caracteres).",
        }

    return {
        "paginas_procesadas": 1,
        "texto_extraido": "",
        "caracteres": 0,
        "requiere_ocr": True,
        "mensaje": warning or "Imagen sin texto detectable mediante OCR.",
    }


def extract_text_from_pdf(file_path: str) -> Dict[str, Any]:
    """
    Extrae texto real de un PDF con PyMuPDF (tope 100 páginas) y aplica respaldo
    con Tesseract OCR + Pillow página por página si el PDF es escaneado.
    """
    if not os.path.exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"El archivo físico no existe en la ruta: {file_path}",
        )

    try:
        import pymupdf
    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="La librería PyMuPDF no está disponible en el entorno.",
        )

    try:
        doc = pymupdf.open(file_path)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Archivo PDF corrupto o ilegible: {str(exc)}",
        ) from exc

    try:
        if doc.is_encrypted:
            return {
                "paginas_procesadas": 0,
                "texto_extraido": "",
                "caracteres": 0,
                "requiere_ocr": False,
                "mensaje": "ENCRYPTED_PDF_NO_PASSWORD: El documento PDF está protegido por contraseña.",
            }

        total_pages = len(doc)
        if total_pages == 0:
            return {
                "paginas_procesadas": 0,
                "texto_extraido": "",
                "caracteres": 0,
                "requiere_ocr": False,
                "mensaje": "El documento PDF está vacío (0 páginas).",
            }

        pages_to_read = min(total_pages, MAX_PDF_PAGES)
        extracted_text_pages = []
        for page_idx in range(pages_to_read):
            page = doc[page_idx]
            page_text = page.get_text("text").strip()
            if page_text:
                extracted_text_pages.append(f"--- Página {page_idx + 1} ---\n{page_text}")

        full_text = "\n\n".join(extracted_text_pages).strip()
        ocr_warning: Optional[str] = None
        used_ocr = False

        # Fallback OCR página por página para PDFs escaneados sin capa de texto
        if pages_to_read > 0 and len(full_text) < 30:
            try:
                from PIL import Image
            except ImportError:
                Image = None  # type: ignore[assignment]

            if Image is not None:
                ocr_pages = []
                for page_idx in range(pages_to_read):
                    pix = doc[page_idx].get_pixmap(dpi=200)
                    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                    try:
                        ocr_text, warn = _ocr_pil_image(img)
                    finally:
                        img.close()
                        del pix
                    if warn and not ocr_warning:
                        ocr_warning = warn
                    if ocr_text:
                        ocr_pages.append(f"--- Página {page_idx + 1} (OCR) ---\n{ocr_text}")
                if ocr_pages:
                    full_text = "\n\n".join(ocr_pages).strip()
                    used_ocr = True

        if total_pages > MAX_PDF_PAGES and full_text:
            full_text += (
                f"\n\n[Nota: Extracción acotada a las primeras {MAX_PDF_PAGES} "
                f"páginas de {total_pages} totales.]"
            )

        total_chars = len(full_text)
        requiere_ocr = pages_to_read > 0 and total_chars < 30

        if requiere_ocr:
            mensaje = ocr_warning or (
                f"Se procesaron {pages_to_read} página(s), pero el documento contiene imágenes escaneadas "
                f"o no tiene texto digital seleccionable. Requiere procesamiento OCR óptico."
            )
        elif used_ocr:
            mensaje = f"Extracción OCR exitosa. {pages_to_read} página(s) procesadas ({total_chars} caracteres)."
        else:
            mensaje = f"Extracción exitosa. {pages_to_read} página(s) procesadas ({total_chars} caracteres)."

        return {
            "paginas_procesadas": pages_to_read,
            "texto_extraido": full_text,
            "caracteres": total_chars,
            "requiere_ocr": requiere_ocr,
            "mensaje": mensaje,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error durante la extracción con PyMuPDF/OCR: {str(exc)}",
        ) from exc
    finally:
        doc.close()


def extract_text_from_file(file_path: str, ext: Optional[str] = None) -> Dict[str, Any]:
    """Despachador unificado de extracción de texto para PDFs e imágenes."""
    resolved_ext = (ext or os.path.splitext(file_path)[1]).lower()
    if resolved_ext in IMAGE_EXTENSIONS:
        return extract_text_from_image(file_path)
    if resolved_ext == ".pdf":
        return extract_text_from_pdf(file_path)
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Extensión no soportada para extracción: '{resolved_ext}'.",
    )
