export const MAX_ANEXO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (5242880 bytes)

export const ALLOWED_ANEXO_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf', 'txt'] as const;

export const ALLOWED_ANEXO_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
] as const;

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function extractFileExtension(fileName: string): string {
  const trimmed = fileName.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  if (dotIndex < 0 || dotIndex === trimmed.length - 1) {
    return '';
  }
  return trimmed.slice(dotIndex + 1).toLowerCase();
}

export function validateAttachmentFile(file: File | null | undefined): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Selecione um arquivo válido.' };
  }

  if (file.size <= 0) {
    return { valid: false, error: `O arquivo "${file.name}" está vazio.` };
  }

  if (file.size > MAX_ANEXO_SIZE_BYTES) {
    return {
      valid: false,
      error: `O arquivo "${file.name}" excede o limite máximo permitido de 5 MB.`,
    };
  }

  const ext = extractFileExtension(file.name);
  if (!(ALLOWED_ANEXO_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      valid: false,
      error: `Formato não permitido para "${file.name}". Use PNG, JPG, JPEG, PDF ou TXT.`,
    };
  }

  const normalizedMime = (file.type || '').toLowerCase().split(';')[0].trim();
  if (
    normalizedMime.length > 0 &&
    !(ALLOWED_ANEXO_MIME_TYPES as readonly string[]).includes(normalizedMime)
  ) {
    return {
      valid: false,
      error: `Tipo de conteúdo não suportado para "${file.name}" (${normalizedMime}).`,
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
