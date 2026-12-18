export type ImageFormat = "png" | "jpg" | "webp" | "avif" | "svg" | "bmp" | "gif";
export type OutputImageFormat = "png" | "jpg" | "webp" | "avif";

export type ToolId =
  | "watermark-remover"
  | "background-remover"
  | "image-compressor"
  | "image-resizer"
  | "image-cropper"
  | "image-enhancer"
  | "image-converter"
  | "batch-processor"
  | "video-tools";

export interface WatermarkRegion {
  id: string;
  ymin: number; // 0..1000
  xmin: number; // 0..1000
  ymax: number; // 0..1000
  xmax: number; // 0..1000
  label: string;
  type: string;
  confidence: number;
  detectedText?: string;
  enabled: boolean;
}

export interface ProcessedImageResult {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  filename: string;
}

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalMime: string;
  previewUrl: string;
  width: number;
  height: number;
  targetFormat: OutputImageFormat;
  status: "queued" | "processing" | "done" | "error" | "cancelled";
  progress: number;
  result?: ProcessedImageResult;
  error?: string;
}

export interface SampleAsset {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  filename: string;
  aspect: string;
  width: number;
  height: number;
}
