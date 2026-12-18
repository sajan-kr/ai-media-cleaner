import type { OutputImageFormat, SampleAsset, ToolId } from "../types/media";

export const SAMPLE_ASSETS: SampleAsset[] = [
  {
    id: "watch",
    title: "Titanium Chronograph",
    subtitle: "Product photo · Ideal for background removal & compression",
    url: "/src/assets/images/sample_product_watch_1797606401165.jpg",
    filename: "titanium-chronograph.jpg",
    aspect: "4:3",
    width: 1200,
    height: 900,
  },
  {
    id: "portrait",
    title: "Studio Editorial Portrait",
    subtitle: "Fine hair detail · Ideal for cutouts & enhancement",
    url: "/src/assets/images/sample_portrait_studio_1797606402691.jpg",
    filename: "studio-portrait.jpg",
    aspect: "3:4",
    width: 900,
    height: 1200,
  },
  {
    id: "villa",
    title: "Coastal Limestone Villa",
    subtitle: "Architectural shot · Ideal for resizing & watermark demo",
    url: "/src/assets/images/sample_villa_architecture_1797606402659.jpg",
    filename: "coastal-villa.jpg",
    aspect: "16:9",
    width: 1408,
    height: 768,
  },
  {
    id: "street",
    title: "Cobblestone Cafe Corner",
    subtitle: "Rich textures · Ideal for WebP/AVIF format comparison",
    url: "/src/assets/images/sample_street_photography_1797606402539.jpg",
    filename: "cobblestone-cafe.jpg",
    aspect: "4:3",
    width: 1200,
    height: 900,
  },
];

export const HERO_STUDIO_IMAGE = "/src/assets/images/hero_studio_display_1797606403684.jpg";

export interface ToolCatalogItem {
  id: ToolId;
  route: string;
  name: string;
  category: "ai" | "image" | "converter" | "video";
  processingMode: "Local Browser" | "Cloud AI" | "Hybrid";
  shortDesc: string;
  formats: string;
}

export const TOOL_CATALOG: ToolCatalogItem[] = [
  {
    id: "watermark-remover",
    route: "/image-watermark-remover",
    name: "AI Watermark Remover",
    category: "ai",
    processingMode: "Cloud AI",
    shortDesc: "Automatic watermark detection and texture-preserving AI reconstruction.",
    formats: "PNG, JPG, WebP",
  },
  {
    id: "background-remover",
    route: "/free-background-remover",
    name: "Background Remover",
    category: "ai",
    processingMode: "Cloud AI",
    shortDesc: "Automatic subject extraction with crisp hair edges and transparent PNG output.",
    formats: "PNG, JPG, WebP",
  },
  {
    id: "image-converter",
    route: "/free-image-converter",
    name: "Image Converter",
    category: "converter",
    processingMode: "Hybrid",
    shortDesc: "Batch convert between PNG, JPG, WebP, AVIF, SVG, BMP, and GIF with ZIP export.",
    formats: "12 conversion pairs",
  },
  {
    id: "image-compressor",
    route: "/free-image-compressor",
    name: "Image Compressor",
    category: "image",
    processingMode: "Hybrid",
    shortDesc: "Shrink JPG, PNG, and WebP file sizes up to 80% while preserving crisp visual detail.",
    formats: "JPG, PNG, WebP",
  },
  {
    id: "image-resizer",
    route: "/image-resizer",
    name: "Image Resizer",
    category: "image",
    processingMode: "Local Browser",
    shortDesc: "Exact pixel dimensions and one-click presets for Instagram, LinkedIn, and YouTube.",
    formats: "PNG, JPG, WebP",
  },
  {
    id: "image-cropper",
    route: "/image-cropper",
    name: "Image Cropper",
    category: "image",
    processingMode: "Local Browser",
    shortDesc: "Interactive crop frame with 1:1, 4:5, 16:9, 9:16 presets, rotate, and flip.",
    formats: "PNG, JPG, WebP",
  },
  {
    id: "image-enhancer",
    route: "/image-enhancer",
    name: "Image Enhancer",
    category: "image",
    processingMode: "Hybrid",
    shortDesc: "Sharpen details, tune brightness/contrast, reduce noise, or upscale 2K/4K with AI.",
    formats: "PNG, JPG, WebP",
  },
  {
    id: "video-tools",
    route: "/video-tools",
    name: "Video Studio",
    category: "video",
    processingMode: "Local Browser",
    shortDesc: "Compress, convert MP4/WebM/MOV, resize, trim, extract frames, and build GIFs.",
    formats: "MP4, WebM, MOV, GIF",
  },
  {
    id: "batch-processor",
    route: "/batch-processor",
    name: "Batch Processor",
    category: "converter",
    processingMode: "Hybrid",
    shortDesc: "Process multi-file queues together with live progress, cancellation, and ZIP export.",
    formats: "Multi-file ZIP",
  },
];

export interface ConversionPair {
  id: string;
  fromLabel: string;
  toLabel: string;
  fromExt: string;
  toFormat: OutputImageFormat;
  route?: string;
}

export const SUPPORTED_CONVERSIONS: ConversionPair[] = [
  { id: "png-webp", fromLabel: "PNG", toLabel: "WebP", fromExt: "png", toFormat: "webp", route: "/png-to-webp" },
  { id: "jpg-webp", fromLabel: "JPG", toLabel: "WebP", fromExt: "jpg", toFormat: "webp", route: "/jpg-to-webp" },
  { id: "jpeg-png", fromLabel: "JPEG", toLabel: "PNG", fromExt: "jpeg", toFormat: "png" },
  { id: "png-jpg", fromLabel: "PNG", toLabel: "JPG", fromExt: "png", toFormat: "jpg", route: "/png-to-jpg" },
  { id: "webp-png", fromLabel: "WebP", toLabel: "PNG", fromExt: "webp", toFormat: "png" },
  { id: "webp-jpg", fromLabel: "WebP", toLabel: "JPG", fromExt: "webp", toFormat: "jpg" },
  { id: "jpg-avif", fromLabel: "JPG", toLabel: "AVIF", fromExt: "jpg", toFormat: "avif" },
  { id: "png-avif", fromLabel: "PNG", toLabel: "AVIF", fromExt: "png", toFormat: "avif" },
  { id: "avif-png", fromLabel: "AVIF", toLabel: "PNG", fromExt: "avif", toFormat: "png" },
  { id: "svg-png", fromLabel: "SVG", toLabel: "PNG", fromExt: "svg", toFormat: "png" },
  { id: "bmp-jpg", fromLabel: "BMP", toLabel: "JPG", fromExt: "bmp", toFormat: "jpg" },
  { id: "gif-png", fromLabel: "GIF", toLabel: "PNG", fromExt: "gif", toFormat: "png" },
];

export interface SeoLandingConfig {
  slug: string;
  title: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  toolId: ToolId;
  defaultTargetFormat?: OutputImageFormat;
  defaultSourceHint?: string;
  steps: string[];
  faqs: Array<{ q: string; a: string }>;
}

export const SEO_LANDING_PAGES: Record<string, SeoLandingConfig> = {
  "/free-image-converter": {
    slug: "/free-image-converter",
    title: "Free Image Converter Online – PNG, JPG, WebP, AVIF, SVG, BMP",
    metaDescription:
      "Convert images online between PNG, JPG, WebP, AVIF, SVG, BMP, and GIF in batches. Preserve transparency and download individually or as a ZIP.",
    h1: "Free Online Image Converter",
    subtitle:
      "Batch convert PNG, JPG, WebP, AVIF, SVG, BMP, and GIF files in seconds with quality controls and ZIP export.",
    toolId: "image-converter",
    defaultTargetFormat: "webp",
    steps: [
      "Drop one or multiple image files into the converter workspace.",
      "Select your target format (WebP, PNG, JPG, or AVIF) and compression quality.",
      "Download converted files individually or save the full batch as a ZIP archive.",
    ],
    faqs: [
      {
        q: "Does the converter preserve PNG and WebP transparency?",
        a: "Yes. Converting to PNG, WebP, or AVIF preserves full alpha transparency. When converting to JPG, transparent areas are cleanly matted onto white or your chosen background.",
      },
      {
        q: "Can I convert multiple files at once?",
        a: "Yes. Upload any batch of files, track live per-file progress, cancel if needed, and download everything in one ZIP file.",
      },
    ],
  },
  "/png-to-webp": {
    slug: "/png-to-webp",
    title: "PNG to WebP Converter – Free Transparent Lossless & Lossy Compression",
    metaDescription:
      "Convert PNG to WebP online for free while preserving alpha transparency. Reduce image weight for faster websites with batch ZIP download.",
    h1: "PNG to WebP Converter",
    subtitle:
      "Shrink heavy PNG graphics into lightweight WebP files while keeping crisp edges and full alpha transparency.",
    toolId: "image-converter",
    defaultTargetFormat: "webp",
    defaultSourceHint: "PNG",
    steps: [
      "Upload one or more PNG images with or without transparent backgrounds.",
      "Adjust the WebP quality slider to balance file savings and crispness.",
      "Click Convert All and download your WebP files or export a ZIP.",
    ],
    faqs: [
      {
        q: "Will my transparent PNG background stay transparent in WebP?",
        a: "Yes. WebP supports full 8-bit alpha transparency, so logos, icons, and cutouts remain transparent.",
      },
      {
        q: "How much smaller is WebP compared to PNG?",
        a: "WebP typically reduces transparent PNG file sizes by 26% to 75% without noticeable visual degradation.",
      },
    ],
  },
  "/jpg-to-webp": {
    slug: "/jpg-to-webp",
    title: "JPG to WebP Converter – Faster Web Images in Seconds",
    metaDescription:
      "Convert JPG and JPEG photos to modern WebP format online for free. Cut page load sizes by 25–45% with batch processing and instant ZIP download.",
    h1: "JPG to WebP Converter",
    subtitle:
      "Convert JPEG photography to modern WebP for faster web delivery and smaller payloads without visible artifacts.",
    toolId: "image-converter",
    defaultTargetFormat: "webp",
    defaultSourceHint: "JPG",
    steps: [
      "Select or drag your JPG / JPEG photos into the batch dropzone.",
      "Confirm WebP as your output format and tune the quality slider.",
      "Process the batch and download optimized WebP assets.",
    ],
    faqs: [
      {
        q: "Are my JPG files uploaded to a third-party server?",
        a: "JPG to WebP conversion runs directly inside your browser via the Canvas engine, keeping your photos on your device.",
      },
    ],
  },
  "/png-to-jpg": {
    slug: "/png-to-jpg",
    title: "PNG to JPG Converter – Fast Online Image Conversion",
    metaDescription:
      "Convert PNG images to lightweight JPG files online for free. Automatically flatten transparency cleanly and download individually or as ZIP.",
    h1: "PNG to JPG Converter",
    subtitle:
      "Turn large PNG screenshots and graphics into universal, compact JPG files with customizable compression quality.",
    toolId: "image-converter",
    defaultTargetFormat: "jpg",
    defaultSourceHint: "PNG",
    steps: [
      "Upload PNG screenshots, exports, or transparent graphics.",
      "Choose your JPG quality level and background matte color.",
      "Download compact JPG files immediately.",
    ],
    faqs: [
      {
        q: "What happens to transparent areas when converting PNG to JPG?",
        a: "Because the JPEG specification does not support alpha transparency, transparent pixels are flattened cleanly onto a crisp white background.",
      },
    ],
  },
  "/free-image-compressor": {
    slug: "/free-image-compressor",
    title: "Free Image Compressor – Optimize JPG, PNG & WebP Size",
    metaDescription:
      "Compress JPG, PNG, and WebP images online for free. Adjust quality, inspect byte savings and before/after clarity, and download instantly.",
    h1: "Free Online Image Compressor",
    subtitle:
      "Reduce JPG, PNG, and WebP file sizes dramatically with real-time byte metrics and zero unnecessary bloat.",
    toolId: "image-compressor",
    steps: [
      "Drop a JPG, PNG, or WebP image into the compressor.",
      "Dial in the target quality slider and compare original vs optimized size.",
      "Download your compressed image immediately.",
    ],
    faqs: [
      {
        q: "How does PNG compression shrink files without converting to JPG?",
        a: "Our PNG optimizer applies lossless zlib compression combined with smart palette quantization when requested, significantly reducing byte weight while retaining transparency.",
      },
    ],
  },
  "/free-background-remover": {
    slug: "/free-background-remover",
    title: "Free Background Remover – Automatic AI Transparent Cutouts",
    metaDescription:
      "Remove image backgrounds automatically with AI without manual brushing. Export transparent PNGs or swap white, black, or custom backdrops.",
    h1: "AI Background Remover",
    subtitle:
      "Automatic subject detection isolates people, products, and fine hair edges onto pure alpha transparency with zero manual brushing.",
    toolId: "background-remover",
    steps: [
      "Upload a portrait, product photograph, or object image.",
      "AI automatically detects the subject and separates the background.",
      "Preview on transparent, white, black, or custom colors and download PNG.",
    ],
    faqs: [
      {
        q: "Does Background Remover require cloud AI processing?",
        a: "Yes. Automatic subject segmentation and hair-strand alpha extraction run securely via our Cloud AI vision pipeline and discard buffers immediately after processing.",
      },
    ],
  },
  "/image-watermark-remover": {
    slug: "/image-watermark-remover",
    title: "AI Image Watermark Remover – Automatic Detection & Inpainting",
    metaDescription:
      "Automatically detect and reconstruct watermarked regions with AI inpainting while preserving original resolution, texture, and surrounding details.",
    h1: "AI Image Watermark Remover",
    subtitle:
      "Automatic watermark detection paired with texture-aware AI inpainting. Preserves original image resolution and untouched pixels.",
    toolId: "watermark-remover",
    steps: [
      "Upload an image you own or have permission to edit and confirm authorization.",
      "Run Auto-Detect Watermarks (or specify text/region boxes as an alternative).",
      "Inspect the before/after comparison slider and download at full resolution.",
    ],
    faqs: [
      {
        q: "How does this differ from basic brush or blur tools?",
        a: "Instead of smudging or erasing pixels, our pipeline detects removable overlays automatically and uses AI inpainting inside the masked region while compositing untouched pixels bit-exact from your original file.",
      },
    ],
  },
  "/free-video-compressor": {
    slug: "/free-video-compressor",
    title: "Free Video Compressor Online – Local Browser FFmpeg Compression",
    metaDescription:
      "Compress MP4, WebM, and MOV videos directly in your browser using FFmpeg.wasm without uploading large video files to external servers.",
    h1: "Free Browser Video Compressor",
    subtitle:
      "Shrink MP4, WebM, and MOV video files locally on your device using WebAssembly FFmpeg with zero cloud video upload wait.",
    toolId: "video-tools",
    steps: [
      "Load your MP4, WebM, or MOV clip into the Video Studio.",
      "Select Video Compressor and choose CRF compression strength or resolution.",
      "Export and download your smaller video directly from browser memory.",
    ],
    faqs: [
      {
        q: "Are large videos uploaded to a server?",
        a: "No. Video compression, trimming, resizing, thumbnail extraction, and GIF conversion execute locally inside your browser via FFmpeg.wasm.",
      },
    ],
  },
  "/video-converter": {
    slug: "/video-converter",
    title: "Video Converter Online – Convert MP4, WebM, MOV & GIF Free",
    metaDescription:
      "Convert videos between MP4, WebM, MOV, and animated GIF directly in your browser with FFmpeg.wasm. Fast, private, and free.",
    h1: "Online Video Format Converter",
    subtitle:
      "Transcode MP4, WebM, and MOV clips or turn highlights into crisp palette-optimized GIFs right in your browser.",
    toolId: "video-tools",
    steps: [
      "Upload a video clip up to 150 MB for smooth browser memory handling.",
      "Choose MP4, WebM, MOV, or GIF as your target container.",
      "Track real FFmpeg transcoding progress and download the converted file.",
    ],
    faqs: [
      {
        q: "Which video formats are supported?",
        a: "MP4 (H.264/AAC), WebM (VP8/VP9), MOV (QuickTime), plus animated GIF and PNG/JPG frame extraction.",
      },
    ],
  },
  "/image-resizer": {
    slug: "/image-resizer",
    title: "Free Image Resizer – Custom Pixels & Social Media Presets",
    metaDescription:
      "Resize images to exact pixel dimensions or one-click presets for Instagram, Facebook, LinkedIn, and YouTube. High-quality browser processing.",
    h1: "Online Image Resizer",
    subtitle:
      "Resize images to custom dimensions or exact social media specs for Instagram, Facebook, LinkedIn, and YouTube with aspect-ratio lock.",
    toolId: "image-resizer",
    steps: [
      "Drop your image into the resizer workspace.",
      "Enter custom width and height or pick a social media dimension preset.",
      "Download your resized high-resolution PNG, JPG, or WebP.",
    ],
    faqs: [
      {
        q: "Does resizing lock aspect ratio automatically?",
        a: "Yes. Aspect ratio lock is enabled by default to prevent stretching, and can be toggled off whenever you need exact custom proportions.",
      },
    ],
  },
};
