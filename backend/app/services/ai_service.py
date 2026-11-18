import json
from typing import Dict, Any, List, Optional
import httpx
from app.core.config import settings

def is_ai_configured() -> bool:
    """Verifica si la clave de API de Gemini está presente."""
    return bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip() and settings.GEMINI_API_KEY != "MY_GEMINI_API_KEY")

async def generate_document_summary(title: str, text_content: str, custom_prompt: Optional[str] = None) -> Dict[str, Any]:
    """
    Genera un resumen estructurado mediante la API de Gemini.
    Si no hay GEMINI_API_KEY configurada, genera un resumen extractivo base sin fallar.
    """
    if not text_content or not text_content.strip():
        return {
            "resumen": "El documento no contiene texto suficiente para generar una síntesis ejecutiva.",
            "modelo_ia": "sin-modelo",
            "estado": "fallido",
            "advertencia": "Texto vacío o escaneado sin OCR."
        }

    # Si no hay clave de API configurada, generar resumen extractivo seguro
    if not is_ai_configured():
        lineas = [l.strip() for l in text_content.splitlines() if l.strip() and not l.startswith("---")]
        primeras = " ".join(lineas[:6]) if lineas else text_content[:400]
        resumen_base = (
            f"[MODO OFFLINE / SIN GEMINI_API_KEY]\n"
            f"Síntesis preliminar de '{title}':\n"
            f"{primeras[:450]}...\n\n"
            f"Nota: Configure GEMINI_API_KEY en el archivo backend/.env para habilitar síntesis cognitiva avanzada."
        )
        return {
            "resumen": resumen_base,
            "modelo_ia": "extractor-heuristico-local",
            "estado": "completado",
            "advertencia": "GEMINI_API_KEY no configurada. Se generó resumen extractivo local."
        }

    # Si hay clave configurada, llamar a la API de Gemini vía REST con httpx
    prompt = custom_prompt or (
        f"Eres el motor de análisis y síntesis ejecutiva de DocuMind Enterprise.\n"
        f"Analiza el siguiente documento titulado '{title}'.\n"
        f"Genera un resumen ejecutivo formal de 2 a 3 párrafos destacando: "
        f"partes involucradas, fechas clave, compromisos u obligaciones, montos o condiciones financieras, "
        f"y posibles observaciones regulatorias o riesgos.\n\n"
        f"Texto del documento:\n{text_content[:15000]}"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    payload = {
        "contents": [
            {
                "parts": [{"text": prompt}]
            }
        ],
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": 1024,
        }
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                cands = data.get("candidates", [])
                if cands and "content" in cands[0]:
                    parts = cands[0]["content"].get("parts", [])
                    resumen_texto = "".join(p.get("text", "") for p in parts)
                    return {
                        "resumen": resumen_texto.strip(),
                        "modelo_ia": settings.GEMINI_MODEL,
                        "estado": "completado",
                        "advertencia": None
                    }
            return {
                "resumen": f"No se pudo generar el resumen. Respuesta de Gemini: {resp.status_code} - {resp.text[:200]}",
                "modelo_ia": settings.GEMINI_MODEL,
                "estado": "fallido",
                "advertencia": f"Error HTTP {resp.status_code} desde la API de Gemini."
            }
    except Exception as e:
        return {
            "resumen": f"Error de comunicación con el servicio de IA: {str(e)}",
            "modelo_ia": settings.GEMINI_MODEL,
            "estado": "fallido",
            "advertencia": str(e)
        }

async def answer_document_question(title: str, text_content: str, question: str) -> str:
    """Responde preguntas basadas estrictamente en el texto del documento."""
    if not is_ai_configured():
        return (
            f"El documento '{title}' contiene {len(text_content)} caracteres. "
            f"Para realizar preguntas y respuestas con IA en lenguaje natural sobre su contenido, "
            f"configure GEMINI_API_KEY en backend/.env."
        )

    prompt = (
        f"Responde la siguiente pregunta de auditoría con base estricta y concisa únicamente "
        f"en el texto del documento '{title}'. Si la información no se encuentra en el texto, indícalo claramente.\n\n"
        f"Documento:\n{text_content[:12000]}\n\n"
        f"Pregunta: {question}"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "maxOutputTokens": 512}
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                return "".join(p.get("text", "") for p in parts).strip()
            return f"Error consultando Gemini ({resp.status_code}): {resp.text[:200]}"
    except Exception as e:
        return f"Error de conexión con la IA: {str(e)}"

