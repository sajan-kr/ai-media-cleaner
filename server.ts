import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/bmp",
  "image/svg+xml",
]);

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 120_000,
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

function getBetaAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      timeout: 300_000,
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

function parseBase64DataUrl(dataUrlOrBase64: string, fallbackMime = "image/png"): {
  base64: string;
  mimeType: string;
  buffer: Buffer;
} {
  const match = dataUrlOrBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
    const base64 = match[2];
    return { base64, mimeType, buffer: Buffer.from(base64, "base64") };
  }
  const normalizedMime = fallbackMime === "image/jpg" ? "image/jpeg" : fallbackMime;
  return {
    base64: dataUrlOrBase64,
    mimeType: normalizedMime,
    buffer: Buffer.from(dataUrlOrBase64, "base64"),
  };
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || status === 401 || status === 403) {
    return {
      status: 403,
      code: "API_KEY_INVALID",
      message:
        "Gemini API key is missing or unauthorized. Please check or select your API key in Settings > Secrets.",
    };
  }

  if (raw.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      message:
        "AI processing quota exceeded or a billing-enabled API key is required for this image model. Please select a billing-enabled API key in Settings > Secrets.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: "AI_PROCESSING_ERROR",
    message: raw || "AI processing failed. Please try again with a smaller or clearer image.",
  };
}

interface WatermarkRegion {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label?: string;
  type?: string;
  confidence?: number;
  detectedText?: string;
}

function pickClosestAspectRatio(width: number, height: number): string {
  const ratio = width / height;
  const candidates: Array<{ label: string; value: number }> = [
    { label: "1:1", value: 1 },
    { label: "4:3", value: 4 / 3 },
    { label: "3:4", value: 3 / 4 },
    { label: "16:9", value: 16 / 9 },
    { label: "9:16", value: 9 / 16 },
    { label: "3:2", value: 3 / 2 },
    { label: "2:3", value: 2 / 3 },
    { label: "5:4", value: 5 / 4 },
    { label: "4:5", value: 4 / 5 },
    { label: "21:9", value: 21 / 9 },
  ];
  let best = candidates[0];
  let minDiff = Math.abs(ratio - best.value);
  for (const c of candidates) {
    const diff = Math.abs(ratio - c.value);
    if (diff < minDiff) {
      minDiff = diff;
      best = c;
    }
  }
  return best.label;
}

async function createMaskBuffer(
  width: number,
  height: number,
  regions: WatermarkRegion[],
  featherPx = 0
): Promise<Buffer> {
  const rectsSvg = regions
    .map((r) => {
      const pad = 8;
      const x = Math.max(0, Math.floor((r.xmin / 1000) * width) - pad);
      const y = Math.max(0, Math.floor((r.ymin / 1000) * height) - pad);
      const x2 = Math.min(width, Math.ceil((r.xmax / 1000) * width) + pad);
      const y2 = Math.min(height, Math.ceil((r.ymax / 1000) * height) + pad);
      const w = Math.max(4, x2 - x);
      const h = Math.max(4, y2 - y);
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ry="4" fill="#ffffff" />`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#000000" />
    ${rectsSvg}
  </svg>`;

  let pipeline = sharp(Buffer.from(svg)).resize(width, height);
  if (featherPx > 0) {
    pipeline = pipeline.blur(featherPx);
  }
  return pipeline.png().toBuffer();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "35mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY");
    res.json({ ok: true, aiConfigured: hasKey });
  });

  // Dynamic sitemap with APP_URL if present
  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const origin =
      process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
        ? process.env.APP_URL.replace(/\/$/, "")
        : `${req.protocol}://${req.get("host")}`;

    const routes = [
      { path: "/", priority: "1.0", freq: "weekly" },
      { path: "/free-image-converter", priority: "0.9", freq: "weekly" },
      { path: "/png-to-webp", priority: "0.9", freq: "weekly" },
      { path: "/jpg-to-webp", priority: "0.9", freq: "weekly" },
      { path: "/png-to-jpg", priority: "0.9", freq: "weekly" },
      { path: "/free-image-compressor", priority: "0.9", freq: "weekly" },
      { path: "/free-background-remover", priority: "0.9", freq: "weekly" },
      { path: "/image-watermark-remover", priority: "0.9", freq: "weekly" },
      { path: "/free-video-compressor", priority: "0.9", freq: "weekly" },
      { path: "/video-converter", priority: "0.9", freq: "weekly" },
      { path: "/image-resizer", priority: "0.9", freq: "weekly" },
      { path: "/video-tools", priority: "0.8", freq: "weekly" },
      { path: "/pricing", priority: "0.7", freq: "monthly" },
      { path: "/about", priority: "0.6", freq: "monthly" },
      { path: "/privacy-policy", priority: "0.4", freq: "yearly" },
      { path: "/terms-of-service", priority: "0.4", freq: "yearly" },
      { path: "/copyright-policy", priority: "0.4", freq: "yearly" },
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) =>
      `  <url><loc>${origin}${r.path}</loc><changefreq>${r.freq}</changefreq><priority>${r.priority}</priority></url>`
  )
  .join("\n")}
</urlset>`;

    res.type("application/xml").send(xml);
  });

  // 1. Automatic Watermark Detection via Gemini 4 Hydrogen
  app.post("/api/ai/detect-watermarks", async (req: Request, res: Response) => {
    try {
      const { imageData, mimeType, targetText } = req.body as {
        imageData?: string;
        mimeType?: string;
        targetText?: string;
      };

      if (!imageData) {
        res.status(400).json({ error: "Missing image data." });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(403).json({
          code: "API_KEY_INVALID",
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI watermark detection.",
        });
        return;
      }

      const parsed = parseBase64DataUrl(imageData, mimeType || "image/png");
      if (!ALLOWED_IMAGE_MIMES.has(parsed.mimeType)) {
        res.status(400).json({ error: `Unsupported image MIME type: ${parsed.mimeType}` });
        return;
      }

      // Normalize input image to PNG/JPEG for Gemini vision inspection
      const normalizedBuf = await sharp(parsed.buffer).rotate().jpeg({ quality: 92 }).toBuffer();
      const meta = await sharp(parsed.buffer).metadata();

      const textHint = targetText?.trim()
        ? ` Pay special attention to any watermark, overlay, or text matching: "${targetText.trim()}".`
        : "";

      const prompt =
        "Inspect this image carefully and detect all removable watermarks, camera date/time stamps, stock text overlays, corner logos, or semi-transparent watermark patterns." +
        textHint +
        " Return exact bounding boxes normalized on a 0 to 1000 scale (ymin, xmin, ymax, xmax) tightly wrapping each removable watermark or overlay. Do not include natural scene text like street signs, store awnings, book covers, or watch dial markings unless they are clearly an added overlay watermark or requested target text.";

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: [
          {
            type: "image",
            mime_type: "image/jpeg",
            data: normalizedBuf.toString("base64"),
          },
          {
            type: "text",
            text: prompt,
          },
        ],
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              hasWatermarks: { type: "boolean" },
              summary: { type: "string" },
              regions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    ymin: { type: "number" },
                    xmin: { type: "number" },
                    ymax: { type: "number" },
                    xmax: { type: "number" },
                    label: { type: "string" },
                    type: { type: "string" },
                    confidence: { type: "number" },
                    detectedText: { type: "string" },
                  },
                  required: ["ymin", "xmin", "ymax", "xmax", "label", "type", "confidence"],
                },
              },
            },
            required: ["hasWatermarks", "summary", "regions"],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{"hasWatermarks":false,"summary":"No response","regions":[]}';
      const result = JSON.parse(rawJson) as {
        hasWatermarks: boolean;
        summary: string;
        regions: WatermarkRegion[];
      };

      const sanitizedRegions = (result.regions || [])
        .map((r) => ({
          ymin: Math.max(0, Math.min(990, Number(r.ymin) || 0)),
          xmin: Math.max(0, Math.min(990, Number(r.xmin) || 0)),
          ymax: Math.max(10, Math.min(1000, Number(r.ymax) || 0)),
          xmax: Math.max(10, Math.min(1000, Number(r.xmax) || 0)),
          label: r.label || "Detected overlay",
          type: r.type || "overlay",
          confidence: Math.max(0, Math.min(1, Number(r.confidence) || 0.8)),
          detectedText: r.detectedText || "",
        }))
        .filter((r) => r.xmax > r.xmin && r.ymax > r.ymin);

      res.json({
        hasWatermarks: sanitizedRegions.length > 0,
        summary: result.summary || (sanitizedRegions.length > 0 ? "Detected removable overlay regions." : "No removable watermark detected."),
        regions: sanitizedRegions,
        width: meta.width || 0,
        height: meta.height || 0,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 2. AI Watermark Removal with Hard-Mask Inpainting + Exact Original Pixel Compositing
  app.post("/api/ai/remove-watermark", async (req: Request, res: Response) => {
    try {
      const { imageData, mimeType, regions, targetText, permissionConfirmed } = req.body as {
        imageData?: string;
        mimeType?: string;
        regions?: WatermarkRegion[];
        targetText?: string;
        permissionConfirmed?: boolean;
      };

      if (!permissionConfirmed) {
        res.status(400).json({
          error: "Permission confirmation is required. Only process images you own or have permission to edit.",
        });
        return;
      }

      if (!imageData) {
        res.status(400).json({ error: "Missing image data." });
        return;
      }

      const betaAi = getBetaAiClient();
      if (!betaAi) {
        res.status(403).json({
          code: "API_KEY_INVALID",
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const parsed = parseBase64DataUrl(imageData, mimeType || "image/png");
      const origSharp = sharp(parsed.buffer).rotate();
      const origMeta = await origSharp.metadata();
      const width = origMeta.width || 1024;
      const height = origMeta.height || 1024;
      const hasRegions = Array.isArray(regions) && regions.length > 0;

      // Normalize base image to PNG bytes for lossless mask alignment
      const basePngBuffer = await origSharp.ensureAlpha().png().toBuffer();

      let inpaintedBuffer: Buffer | null = null;

      if (hasRegions) {
        const maskPngBuffer = await createMaskBuffer(width, height, regions, 0);
        const editInstruction = targetText?.trim()
          ? `Remove the watermark/text "${targetText.trim()}" and any overlay inside the white masked areas. Seamlessly reconstruct the natural underlying background texture, lighting, grain, and structural continuity while keeping everything outside the mask completely unchanged.`
          : "Remove all watermarks, timestamps, logos, and text overlays inside the white masked areas. Seamlessly reconstruct the natural underlying background texture, lighting, grain, and detail so no smudge, blur, or ghosting remains.";

        const interaction = await betaAi.interactions.create({
          model: "gemini-nano-banana-3",
          input: [
            {
              type: "image",
              data: basePngBuffer.toString("base64"),
              mime_type: "image/png",
              annotations: [{ type: "image_metadata", reference_type: "base_image" }],
            },
            {
              type: "image",
              data: maskPngBuffer.toString("base64"),
              mime_type: "image/png",
              annotations: [{ type: "image_metadata", reference_type: "mask" }],
            },
            {
              type: "text",
              text: editInstruction,
            },
          ],
          response_format: {
            type: "image",
            aspect_ratio: pickClosestAspectRatio(width, height),
            image_size: width > 1600 || height > 1600 ? "2K" : "1K",
          },
          store: false,
        });

        const outputImg = interaction.output_image;
        if (!outputImg?.data) {
          throw new Error("The AI inpainting model did not return a reconstructed image.");
        }

        const aiRawBuf = Buffer.from(outputImg.data, "base64");
        // Resize AI output to exact original dimensions and composite ONLY the feathered mask region
        // back onto the original image so untouched regions retain 100% original pixel fidelity.
        const aiResizedPng = await sharp(aiRawBuf)
          .resize(width, height, { fit: "fill", kernel: sharp.kernel.lanczos3 })
          .ensureAlpha()
          .toBuffer();

        const softAlphaMask = await createMaskBuffer(width, height, regions, 4);
        // Extract grayscale luminance of softAlphaMask as alpha channel for aiResizedPng
        const alphaChannel = await sharp(softAlphaMask).extractChannel(0).toBuffer();
        const patchedRegion = await sharp(aiResizedPng)
          .removeAlpha()
          .joinChannel(alphaChannel)
          .png()
          .toBuffer();

        inpaintedBuffer = await sharp(basePngBuffer)
          .composite([{ input: patchedRegion, blend: "over" }])
          .png()
          .toBuffer();
      } else {
        // Text-targeted or automatic full-frame prompt edit when no manual box was supplied
        const prompt = targetText?.trim()
          ? `Detect and cleanly remove the watermark or text overlay matching "${targetText.trim()}" from this image. Reconstruct the exact original background textures, edges, and colors seamlessly without blurring or altering the rest of the photograph.`
          : "Detect and cleanly remove any semi-transparent watermarks, stock logos, or date stamps from this image while reconstructing the exact underlying photographic textures, sharpness, and surrounding details.";

        const interaction = await betaAi.interactions.create({
          model: "gemini-nano-banana-3",
          input: [
            {
              type: "image",
              data: basePngBuffer.toString("base64"),
              mime_type: "image/png",
            },
            {
              type: "text",
              text: prompt,
            },
          ],
          response_format: {
            type: "image",
            aspect_ratio: pickClosestAspectRatio(width, height),
            image_size: width > 1600 || height > 1600 ? "2K" : "1K",
          },
          store: false,
        });

        const outputImg = interaction.output_image;
        if (!outputImg?.data) {
          throw new Error("The AI inpainting model did not return a reconstructed image.");
        }
        inpaintedBuffer = await sharp(Buffer.from(outputImg.data, "base64"))
          .resize(width, height, { fit: "fill", kernel: sharp.kernel.lanczos3 })
          .png()
          .toBuffer();
      }

      // Preserve original format if JPEG/WebP/PNG
      let outMime = "image/png";
      let finalBuffer = inpaintedBuffer;
      if (parsed.mimeType === "image/jpeg") {
        outMime = "image/jpeg";
        finalBuffer = await sharp(inpaintedBuffer).jpeg({ quality: 95, mozjpeg: true }).toBuffer();
      } else if (parsed.mimeType === "image/webp") {
        outMime = "image/webp";
        finalBuffer = await sharp(inpaintedBuffer).webp({ quality: 95 }).toBuffer();
      }

      res.json({
        dataUrl: `data:${outMime};base64,${finalBuffer.toString("base64")}`,
        mimeType: outMime,
        width,
        height,
        sizeBytes: finalBuffer.byteLength,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 3. AI Background Removal (Transparent RGBA PNG via Nano Banana 3)
  app.post("/api/ai/remove-background", async (req: Request, res: Response) => {
    try {
      const { imageData, mimeType } = req.body as {
        imageData?: string;
        mimeType?: string;
      };

      if (!imageData) {
        res.status(400).json({ error: "Missing image data." });
        return;
      }

      const betaAi = getBetaAiClient();
      if (!betaAi) {
        res.status(403).json({
          code: "API_KEY_INVALID",
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const parsed = parseBase64DataUrl(imageData, mimeType || "image/png");
      const origSharp = sharp(parsed.buffer).rotate();
      const meta = await origSharp.metadata();
      const width = meta.width || 1024;
      const height = meta.height || 1024;
      const pngInput = await origSharp.png().toBuffer();

      const interaction = await betaAi.interactions.create({
        model: "gemini-nano-banana-3",
        input: [
          {
            type: "image",
            data: pngInput.toString("base64"),
            mime_type: "image/png",
          },
          {
            type: "text",
            text: "Isolate the primary foreground subject cleanly and remove the entire background to pure alpha transparency. Preserve fine hair strands, soft fur, semi-transparent edges, and crisp product silhouettes with zero halo artifacts.",
          },
        ],
        response_format: {
          type: "image",
          background: "transparent",
          mime_type: "image/png",
          aspect_ratio: pickClosestAspectRatio(width, height),
          image_size: width > 1600 || height > 1600 ? "2K" : "1K",
        },
        store: false,
      });

      const outputImg = interaction.output_image;
      if (!outputImg?.data) {
        throw new Error("Background removal model did not return a transparent cutout.");
      }

      const finalBuffer = await sharp(Buffer.from(outputImg.data, "base64"))
        .resize(width, height, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 9 })
        .toBuffer();

      res.json({
        dataUrl: `data:image/png;base64,${finalBuffer.toString("base64")}`,
        mimeType: "image/png",
        width,
        height,
        sizeBytes: finalBuffer.byteLength,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 4. AI Upscaling via Nano Banana 3
  app.post("/api/ai/upscale", async (req: Request, res: Response) => {
    try {
      const { imageData, mimeType, targetSize } = req.body as {
        imageData?: string;
        mimeType?: string;
        targetSize?: "2K" | "4K";
      };

      if (!imageData) {
        res.status(400).json({ error: "Missing image data." });
        return;
      }

      const betaAi = getBetaAiClient();
      if (!betaAi) {
        res.status(403).json({
          code: "API_KEY_INVALID",
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }

      const parsed = parseBase64DataUrl(imageData, mimeType || "image/png");
      const pngInput = await sharp(parsed.buffer).rotate().png().toBuffer();

      const interaction = await betaAi.interactions.create({
        model: "gemini-nano-banana-3",
        input: [
          {
            type: "image",
            data: pngInput.toString("base64"),
            mime_type: "image/png",
          },
        ],
        generation_config: {
          image_config: {
            task: "upscale",
          },
        },
        response_format: {
          type: "image",
          image_size: targetSize === "4K" ? "4K" : "2K",
        },
        store: false,
      });

      const outputImg = interaction.output_image;
      if (!outputImg?.data) {
        throw new Error("AI upscaling did not return an image.");
      }

      const outBuf = Buffer.from(outputImg.data, "base64");
      const outMeta = await sharp(outBuf).metadata();

      res.json({
        dataUrl: `data:${outputImg.mime_type || "image/png"};base64,${outputImg.data}`,
        mimeType: outputImg.mime_type || "image/png",
        width: outMeta.width || 0,
        height: outMeta.height || 0,
        sizeBytes: outBuf.byteLength,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 5. Server-side Sharp Conversion & Compression (AVIF encode/decode, PNG quantization, GIF->PNG, SVG->PNG)
  app.post("/api/image/process", async (req: Request, res: Response) => {
    try {
      const { imageData, targetFormat, quality, width, height, background } = req.body as {
        imageData?: string;
        targetFormat?: "png" | "jpeg" | "webp" | "avif";
        quality?: number;
        width?: number;
        height?: number;
        background?: string;
      };

      if (!imageData || !targetFormat) {
        res.status(400).json({ error: "Missing imageData or targetFormat." });
        return;
      }

      const parsed = parseBase64DataUrl(imageData);
      const q = Math.max(10, Math.min(100, Number(quality) || 85));

      let pipeline = sharp(parsed.buffer, { density: 200 }).rotate();

      if (width && height) {
        pipeline = pipeline.resize(Math.round(width), Math.round(height), {
          fit: "fill",
          kernel: sharp.kernel.lanczos3,
        });
      }

      if (targetFormat === "jpeg") {
        pipeline = pipeline
          .flatten({ background: background || "#ffffff" })
          .jpeg({ quality: q, mozjpeg: true });
      } else if (targetFormat === "png") {
        pipeline = pipeline.png({
          compressionLevel: 9,
          palette: q < 98,
          quality: q,
        });
      } else if (targetFormat === "webp") {
        pipeline = pipeline.webp({ quality: q });
      } else if (targetFormat === "avif") {
        pipeline = pipeline.avif({ quality: Math.min(95, q) });
      } else {
        res.status(400).json({ error: `Unsupported target format: ${targetFormat}` });
        return;
      }

      const outBuffer = await pipeline.toBuffer();
      const outMeta = await sharp(outBuffer).metadata();
      const outMime =
        targetFormat === "jpeg"
          ? "image/jpeg"
          : targetFormat === "png"
          ? "image/png"
          : targetFormat === "webp"
          ? "image/webp"
          : "image/avif";

      res.json({
        dataUrl: `data:${outMime};base64,${outBuffer.toString("base64")}`,
        mimeType: outMime,
        width: outMeta.width || 0,
        height: outMeta.height || 0,
        sizeBytes: outBuffer.byteLength,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Image processing failed.";
      res.status(500).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Media Cleaner running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
