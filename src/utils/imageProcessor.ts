import { bmpFileToPngDataUrl, isBmpBuffer } from "./bmpCodec";
import type { OutputImageFormat, ProcessedImageResult } from "../types/media";

export const MAX_IMAGE_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ACCEPTED_IMAGE_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
  "avif",
  "svg",
  "bmp",
  "gif",
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function calcSavingsPercent(originalBytes: number, newBytes: number): {
  percent: number;
  saved: boolean;
  label: string;
} {
  if (originalBytes <= 0) return { percent: 0, saved: false, label: "0%" };
  const diff = ((originalBytes - newBytes) / originalBytes) * 100;
  if (diff >= 0) {
    return {
      percent: Math.round(diff),
      saved: true,
      label: `-${Math.round(diff)}% smaller`,
    };
  }
  return {
    percent: Math.round(Math.abs(diff)),
    saved: false,
    label: `+${Math.round(Math.abs(diff))}% larger`,
  };
}

export function validateImageFile(file: File): string | null {
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return `${file.name} exceeds the 25 MB image limit (${formatBytes(file.size)}).`;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const isImageMime = file.type.startsWith("image/");
  if (!isImageMime && !ACCEPTED_IMAGE_EXTENSIONS.includes(ext)) {
    return `${file.name} is not a supported image format. Supported: PNG, JPG, WebP, AVIF, SVG, BMP, GIF.`;
  }
  return null;
}

export function replaceFileExtension(filename: string, newExt: OutputImageFormat): string {
  const base = filename.replace(/\.[^.]+$/, "");
  return `${base}.${newExt === "jpg" ? "jpg" : newExt}`;
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file into memory."));
    reader.readAsDataURL(file);
  });
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image in browser."));
    img.src = src;
  });
}

function normalizeSvgMarkup(svgText: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) return svgText;

  const hasWidth = svgEl.getAttribute("width");
  const hasHeight = svgEl.getAttribute("height");
  const viewBox = svgEl.getAttribute("viewBox");

  if (!hasWidth || !hasHeight) {
    let w = 1200;
    let h = 1200;
    if (viewBox) {
      const parts = viewBox.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        const aspect = parts[2] / parts[3];
        if (aspect >= 1) {
          w = 1400;
          h = Math.round(1400 / aspect);
        } else {
          h = 1400;
          w = Math.round(1400 * aspect);
        }
      }
    }
    svgEl.setAttribute("width", String(w));
    svgEl.setAttribute("height", String(h));
  }
  return new XMLSerializer().serializeToString(svgEl);
}

export async function loadImageSourceFromFile(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  mimeType: string;
}> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const headBuf = new Uint8Array(await file.slice(0, 64).arrayBuffer());

  // 1. BMP decoding via pure-TS codec
  if (ext === "bmp" || file.type === "image/bmp" || isBmpBuffer(headBuf)) {
    const decoded = await bmpFileToPngDataUrl(file);
    return {
      dataUrl: decoded.dataUrl,
      width: decoded.width,
      height: decoded.height,
      mimeType: "image/png",
    };
  }

  // 2. SVG normalization for sharp rasterization
  if (ext === "svg" || file.type === "image/svg+xml") {
    const svgText = await file.text();
    const normalized = normalizeSvgMarkup(svgText);
    const svgBlob = new Blob([normalized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    try {
      const img = await loadHtmlImage(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 1200;
      canvas.height = img.naturalHeight || 1200;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable.");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return {
        dataUrl: canvas.toDataURL("image/png"),
        width: canvas.width,
        height: canvas.height,
        mimeType: "image/png",
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // 3. Standard browser formats (PNG, JPG, WebP, GIF, AVIF)
  const rawDataUrl = await fileToDataUrl(file);
  try {
    const img = await loadHtmlImage(rawDataUrl);
    return {
      dataUrl: rawDataUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      mimeType: file.type || `image/${ext === "jpg" ? "jpeg" : ext}`,
    };
  } catch {
    // Fallback for AVIF in browsers without native AVIF decode
    if (ext === "avif" || file.type === "image/avif") {
      const resp = await fetch("/api/image/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: rawDataUrl,
          targetFormat: "png",
          quality: 95,
        }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || "Failed to decode AVIF image.");
      }
      const data = await resp.json();
      return {
        dataUrl: data.dataUrl,
        width: data.width,
        height: data.height,
        mimeType: "image/png",
      };
    }
    throw new Error(`Could not decode ${file.name}. Ensure it is a valid image.`);
  }
}

export async function loadImageSourceFromUrl(url: string, filename: string): Promise<{
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load sample asset.");
  const blob = await res.blob();
  const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
  const loaded = await loadImageSourceFromFile(file);
  return {
    file,
    dataUrl: loaded.dataUrl,
    width: loaded.width,
    height: loaded.height,
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

export async function processImageOutput(options: {
  sourceDataUrl: string;
  filename: string;
  targetFormat: OutputImageFormat;
  quality: number; // 10..100
  width?: number;
  height?: number;
  background?: string; // used for opaque JPG
  preferServerForPngCompression?: boolean;
}): Promise<ProcessedImageResult> {
  const {
    sourceDataUrl,
    filename,
    targetFormat,
    quality,
    width,
    height,
    background = "#ffffff",
    preferServerForPngCompression = false,
  } = options;

  const q = Math.max(10, Math.min(100, quality));
  const outName = replaceFileExtension(filename, targetFormat);

  // AVIF encoding and lossy PNG palette quantization are handled reliably via Sharp on /api/image/process
  const needsSharp =
    targetFormat === "avif" || (targetFormat === "png" && preferServerForPngCompression && q < 98);

  if (needsSharp) {
    const resp = await fetch("/api/image/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageData: sourceDataUrl,
        targetFormat,
        quality: q,
        width,
        height,
        background,
      }),
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error || "Image processing failed.");
    }
    const json = await resp.json();
    const byteResp = await fetch(json.dataUrl);
    const blob = await byteResp.blob();
    return {
      dataUrl: json.dataUrl,
      blob,
      width: json.width,
      height: json.height,
      sizeBytes: blob.size,
      mimeType: json.mimeType,
      filename: outName,
    };
  }

  // Local browser Canvas processing
  const img = await loadHtmlImage(sourceDataUrl);
  const targetW = width ? Math.max(1, Math.round(width)) : img.naturalWidth;
  const targetH = height ? Math.max(1, Math.round(height)) : img.naturalHeight;

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (targetFormat === "jpg") {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, targetW, targetH);
  } else {
    ctx.clearRect(0, 0, targetW, targetH);
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);

  const mime =
    targetFormat === "jpg"
      ? "image/jpeg"
      : targetFormat === "webp"
      ? "image/webp"
      : "image/png";

  const blob = await canvasToBlob(canvas, mime, q / 100);
  // If browser failed to honor requested MIME (e.g. WebP fallback to PNG), route to Sharp
  if (!blob || (mime !== "image/png" && blob.type !== mime)) {
    const fallbackResp = await fetch("/api/image/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageData: canvas.toDataURL("image/png"),
        targetFormat: targetFormat === "jpg" ? "jpeg" : targetFormat,
        quality: q,
        width: targetW,
        height: targetH,
        background,
      }),
    });
    if (!fallbackResp.ok) {
      throw new Error(`Could not encode image as ${targetFormat.toUpperCase()}.`);
    }
    const json = await fallbackResp.json();
    const b = await (await fetch(json.dataUrl)).blob();
    return {
      dataUrl: json.dataUrl,
      blob: b,
      width: json.width,
      height: json.height,
      sizeBytes: b.size,
      mimeType: json.mimeType,
      filename: outName,
    };
  }

  const dataUrl = await fileToDataUrl(blob);
  return {
    dataUrl,
    blob,
    width: targetW,
    height: targetH,
    sizeBytes: blob.size,
    mimeType: mime,
    filename: outName,
  };
}

export interface EnhancementSettings {
  brightness: number; // -50..50
  contrast: number; // -50..50
  saturation: number; // -50..50
  sharpness: number; // 0..100
  denoise: number; // 0..100
}

export async function enhanceImageInBrowser(
  sourceDataUrl: string,
  settings: EnhancementSettings,
  outputFormat: OutputImageFormat = "png"
): Promise<ProcessedImageResult> {
  const img = await loadHtmlImage(sourceDataUrl);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.drawImage(img, 0, 0, w, h);
  let imageData = ctx.getImageData(0, 0, w, h);
  let data = imageData.data;

  // 1. Tone & color adjustments (Brightness, Contrast, Saturation)
  const bOffset = (settings.brightness / 100) * 255;
  const cFactor = Math.pow((100 + settings.contrast) / 100, 2);
  const sFactor = 1 + settings.saturation / 100;

  if (settings.brightness !== 0 || settings.contrast !== 0 || settings.saturation !== 0) {
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // Brightness
      r += bOffset;
      g += bOffset;
      b += bOffset;

      // Contrast
      r = (r - 128) * cFactor + 128;
      g = (g - 128) * cFactor + 128;
      b = (b - 128) * cFactor + 128;

      // Saturation (Rec.709 luminance)
      if (settings.saturation !== 0) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = lum + (r - lum) * sFactor;
        g = lum + (g - lum) * sFactor;
        b = lum + (b - lum) * sFactor;
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }
  }

  // 2. Edge-preserving noise reduction (bilateral-inspired 3x3 thresholded smooth)
  if (settings.denoise > 0) {
    const strength = settings.denoise / 100;
    const threshold = 18 + strength * 42;
    const copy = new Uint8ClampedArray(data);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const r0 = copy[idx];
        const g0 = copy[idx + 1];
        const b0 = copy[idx + 2];

        let sumR = r0;
        let sumG = g0;
        let sumB = b0;
        let count = 1;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nIdx = ((y + dy) * w + (x + dx)) * 4;
            const nr = copy[nIdx];
            const ng = copy[nIdx + 1];
            const nb = copy[nIdx + 2];
            const dist = Math.abs(nr - r0) + Math.abs(ng - g0) + Math.abs(nb - b0);
            if (dist < threshold * 3) {
              sumR += nr;
              sumG += ng;
              sumB += nb;
              count++;
            }
          }
        }
        const avgR = sumR / count;
        const avgG = sumG / count;
        const avgB = sumB / count;
        data[idx] = r0 + (avgR - r0) * strength;
        data[idx + 1] = g0 + (avgG - g0) * strength;
        data[idx + 2] = b0 + (avgB - b0) * strength;
      }
    }
  }

  // 3. Unsharp-mask 3x3 sharpening convolution
  if (settings.sharpness > 0) {
    const amount = (settings.sharpness / 100) * 1.1;
    const copy = new Uint8ClampedArray(data);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const neighbors =
            (copy[((y - 1) * w + x) * 4 + c] +
              copy[((y + 1) * w + x) * 4 + c] +
              copy[(y * w + (x - 1)) * 4 + c] +
              copy[(y * w + (x + 1)) * 4 + c]) /
            4;
          const sharpened = center + amount * (center - neighbors);
          data[idx + c] = Math.max(0, Math.min(255, sharpened));
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const mime = outputFormat === "jpg" ? "image/jpeg" : outputFormat === "webp" ? "image/webp" : "image/png";
  const blob = await canvasToBlob(canvas, mime, 0.94);
  if (!blob) throw new Error("Failed to export enhanced image.");
  const dataUrl = await fileToDataUrl(blob);

  return {
    dataUrl,
    blob,
    width: w,
    height: h,
    sizeBytes: blob.size,
    mimeType: mime,
    filename: `enhanced.${outputFormat}`,
  };
}

export function triggerDownload(urlOrBlob: string | Blob, filename: string) {
  const url = typeof urlOrBlob === "string" ? urlOrBlob : URL.createObjectURL(urlOrBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (typeof urlOrBlob !== "string") {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
