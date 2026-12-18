/**
 * Pure TypeScript BMP (24-bit / 32-bit uncompressed) decoder so BMP files
 * load reliably across all browsers and Canvas pipelines without native codec gaps.
 */
export function isBmpBuffer(bytes: Uint8Array): boolean {
  return bytes.length > 54 && bytes[0] === 0x42 && bytes[1] === 0x4d; // "BM"
}

export function decodeBmpToImageData(buffer: ArrayBuffer): ImageData {
  const view = new DataView(buffer);
  if (view.getUint16(0, false) !== 0x424d) {
    throw new Error("Invalid BMP signature.");
  }

  const pixelOffset = view.getUint32(10, true);
  const dibSize = view.getUint32(14, true);
  if (dibSize < 40) {
    throw new Error("Unsupported legacy BMP header.");
  }

  const width = view.getInt32(18, true);
  const rawHeight = view.getInt32(22, true);
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  const bpp = view.getUint16(28, true);
  const compression = view.getUint32(30, true);

  if (compression !== 0 && compression !== 3) {
    throw new Error("Only uncompressed BMP files (24-bit or 32-bit) are supported.");
  }
  if (bpp !== 24 && bpp !== 32) {
    throw new Error(`Unsupported BMP bit depth (${bpp}-bit). Please use 24-bit or 32-bit BMP.`);
  }

  const bytes = new Uint8Array(buffer);
  const out = new Uint8ClampedArray(width * height * 4);
  const rowStride = Math.floor((bpp * width + 31) / 32) * 4;

  for (let y = 0; y < height; y++) {
    const srcY = topDown ? y : height - 1 - y;
    const rowStart = pixelOffset + srcY * rowStride;
    for (let x = 0; x < width; x++) {
      const srcIdx = rowStart + x * (bpp / 8);
      const dstIdx = (y * width + x) * 4;
      const b = bytes[srcIdx] ?? 0;
      const g = bytes[srcIdx + 1] ?? 0;
      const r = bytes[srcIdx + 2] ?? 0;
      const a = bpp === 32 ? (bytes[srcIdx + 3] ?? 255) : 255;
      out[dstIdx] = r;
      out[dstIdx + 1] = g;
      out[dstIdx + 2] = b;
      out[dstIdx + 3] = a;
    }
  }

  return new ImageData(out, width, height);
}

export async function bmpFileToPngDataUrl(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const buf = await file.arrayBuffer();
  const imgData = decodeBmpToImageData(buf);
  const canvas = document.createElement("canvas");
  canvas.width = imgData.width;
  canvas.height = imgData.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.putImageData(imgData, 0, 0);
  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: imgData.width,
    height: imgData.height,
  };
}
