export const MAX_FILE_SIZE_MB = Number(import.meta.env.VITE_MAX_FILE_SIZE_MB || 25);
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) {
    return { valid: false, error: "El correo electrónico es obligatorio." };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: "Ingresa un correo electrónico con formato válido." };
  }
  return { valid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password) {
    return { valid: false, error: "La contraseña es obligatoria." };
  }
  if (password.length < 8) {
    return { valid: false, error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password.length > 128) {
    return { valid: false, error: "La contraseña no debe exceder 128 caracteres." };
  }
  return { valid: true };
}

export function validateName(name: string, fieldLabel = "El nombre"): ValidationResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: `${fieldLabel} es obligatorio.` };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: `${fieldLabel} debe tener al menos 2 caracteres.` };
  }
  if (trimmed.length > 150) {
    return { valid: false, error: `${fieldLabel} no debe superar 150 caracteres.` };
  }
  return { valid: true };
}

export function validateDocumentFile(file: File | null, requirePdfOnly = false): ValidationResult {
  if (!file) {
    return { valid: false, error: "Debes seleccionar un archivo desde tu computador." };
  }
  if (file.size === 0) {
    return { valid: false, error: "El archivo seleccionado está vacío (0 bytes)." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `El archivo (${(file.size / (1024 * 1024)).toFixed(2)} MB) supera el límite permitido de ${MAX_FILE_SIZE_MB} MB.`,
    };
  }

  const lowerName = file.name.toLowerCase();
  const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf";
  const isImage =
    lowerName.endsWith(".png") ||
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg") ||
    ["image/png", "image/jpeg", "image/jpg"].includes(file.type);

  if (requirePdfOnly && !isPdf) {
    return {
      valid: false,
      error: "Formato no válido. Solo se permiten archivos en formato PDF (.pdf).",
    };
  }

  if (!isPdf && !isImage) {
    return {
      valid: false,
      error: "Extensión no soportada. Selecciona un documento PDF (.pdf) o imagen (.png, .jpg).",
    };
  }

  return { valid: true };
}
