export const MAX_TAMANO_BYTES = 4 * 1024 * 1024; // 4 MB
export const TIPOS_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export type TipoPermitido = (typeof TIPOS_PERMITIDOS)[number];

export interface ArchivoPreparado {
  base64: string;
  mimeType: TipoPermitido;
  tamanoFinalBytes: number;
  fueComprimido: boolean;
}

export function validarArchivoEntrada(file: File): string | null {
  if (!TIPOS_PERMITIDOS.includes(file.type as TipoPermitido)) {
    return `Tipo no soportado (${file.type || 'desconocido'}). Usa JPG, PNG, WebP o PDF.`;
  }
  if (file.size > MAX_TAMANO_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `El archivo pesa ${mb} MB y excede el máximo de 4 MB.`;
  }
  return null;
}

function leerComoBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo en el navegador.'));
    reader.readAsDataURL(blob);
  });
}

function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
    img.src = url;
  });
}

/**
 * Comprime fotos grandes de celular usando canvas (máx. 1800px de lado, JPEG 0.82)
 * manteniendo legibilidad de números pequeños. Los PDFs se envían intactos.
 */
export async function prepararArchivoParaApi(file: File): Promise<ArchivoPreparado> {
  const error = validarArchivoEntrada(file);
  if (error) {
    throw new Error(error);
  }

  if (file.type === 'application/pdf') {
    const base64 = await leerComoBase64(file);
    return {
      base64,
      mimeType: 'application/pdf',
      tamanoFinalBytes: file.size,
      fueComprimido: false,
    };
  }

  // Para imágenes menores a 600 KB, evitar recompresión innecesaria
  if (file.size <= 600 * 1024) {
    const base64 = await leerComoBase64(file);
    return {
      base64,
      mimeType: file.type as TipoPermitido,
      tamanoFinalBytes: file.size,
      fueComprimido: false,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await cargarImagen(objectUrl);
    const MAX_DIM = 1800;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_DIM || height > MAX_DIM) {
      if (width >= height) {
        height = Math.round((height * MAX_DIM) / width);
        width = MAX_DIM;
      } else {
        width = Math.round((width * MAX_DIM) / height);
        height = MAX_DIM;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const base64 = await leerComoBase64(file);
      return {
        base64,
        mimeType: file.type as TipoPermitido,
        tamanoFinalBytes: file.size,
        fueComprimido: false,
      };
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
    );

    if (!blob || blob.size >= file.size) {
      const base64 = await leerComoBase64(file);
      return {
        base64,
        mimeType: file.type as TipoPermitido,
        tamanoFinalBytes: file.size,
        fueComprimido: false,
      };
    }

    const base64 = await leerComoBase64(blob);
    return {
      base64,
      mimeType: 'image/jpeg',
      tamanoFinalBytes: blob.size,
      fueComprimido: true,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
