import type { Raster, Settings } from "./types";

export const letterPalette = ["#2458e9", "#ed91aa", "#8e6fd0", "#39a68e", "#efb847", "#f17d57", "#57a4b4", "#744c91", ...Array.from({length:32},(_,i)=>{
  const hue=(i*137.508)%360, saturation=.65, lightness=.52;
  const f=(n:number)=>{const k=(n+hue/30)%12,a=saturation*Math.min(lightness,1-lightness);return Math.round(255*(lightness-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0");};
  return `#${f(0)}${f(8)}${f(4)}`;
})];
export const fonts = ["Giftery Sans", "Giftery Serif", "Giftery Mono", "Giftery Rounded"];

export async function rasterize(settings: Settings): Promise<Raster> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Browser ini tidak mendukung pengolahan gambar.");
  if (settings.source === "text") {
    if (!settings.text.trim()) throw new Error("Ketik kata atau nama untuk mulai.");
    await document.fonts.load(`900 100px "${settings.font}"`);
    ctx.font = `900 100px "${settings.font}"`;
    const width = settings.split ? Array.from(settings.text).reduce((sum,c)=>sum+ctx.measureText(c).width,0) : ctx.measureText(settings.text).width;
    const scale = Math.min(1, 470 / Math.max(1, width + 20));
    canvas.width = Math.ceil((width + 30) * scale) + 8;
    canvas.height = Math.ceil(145 * scale) + 8;
    ctx.scale(scale, scale);
    ctx.font = `900 100px "${settings.font}"`;
    ctx.textBaseline = "alphabetic";
    if (settings.split) {
      let x = 15;
      Array.from(settings.text).forEach((letter, i) => {
        ctx.fillStyle = letterPalette[i % letterPalette.length];
        ctx.fillText(letter, x, 105);
        x += ctx.measureText(letter).width;
      });
    } else {
      ctx.fillStyle = "#2458e9";
      ctx.fillText(settings.text, 15, 105);
    }
    return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, palette: settings.split ? letterPalette.slice(0,Array.from(settings.text).length) : ["#2458e9"] };
  }
  if (!settings.image) throw new Error("Pilih gambar untuk mulai membuat clicker.");
  const image = new Image();
  image.src = settings.image;
  await image.decode().catch(() => { throw new Error("Gambar tidak bisa dibaca. Gunakan PNG, JPG, WEBP, atau SVG yang valid."); });
  if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("Resolusi terlalu besar. Perkecil gambar hingga di bawah 40 megapiksel.");
  const scale = Math.min(1, 420 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.ceil(image.naturalWidth * scale) + 8;
  canvas.height = Math.ceil(image.naturalHeight * scale) + 8;
  ctx.drawImage(image, 4, 4, canvas.width - 8, canvas.height - 8);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { width: pixels.width, height: pixels.height, data: pixels.data };
}

export const maxArtworkBytes = 5 * 1024 * 1024;
export async function readArtwork(file: File, maxBytes = maxArtworkBytes): Promise<string> {
  const maxMb = (maxBytes / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 2 });
  if (!/\.(png|jpe?g|webp|svg)$/i.test(file.name) || file.size > maxBytes) throw new Error(`Gunakan PNG, JPG, WEBP, atau SVG hingga ${maxMb} MB.`);
  if (/\.svg$/i.test(file.name)) {
    const svg = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
    if (svg.querySelector("parsererror") || svg.documentElement.localName !== "svg") throw new Error("File SVG tidak valid.");
    // SVG is rasterized as an image; reject external resources and active content as well.
    if (svg.querySelector("script, foreignObject, image, use") || /(?:url\s*\(|@import|\bon\w+\s*=|(?:href|src)\s*=)/i.test(new XMLSerializer().serializeToString(svg))) throw new Error("Gunakan SVG mandiri dengan bentuk/path, tanpa gambar atau tautan eksternal.");
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("File gagal dibaca."));
    reader.readAsDataURL(file);
  });
}

export function downloadBlob(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
