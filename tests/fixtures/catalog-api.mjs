import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export const options = {
  filamentColors: [{ code: "BIRU", name: "Biru Royal", hex: "#2458E9" }],
  keycapRules: { maxLength: 6, supportedFonts: ["Mono", "Sans"], casingStyles: ["Smooth"], sizes: ["Kecil", "Sedang"] },
  clickerRules: { maxFilamentColors3D: 4, baseShapes: ["Outline", "Disk"], hangTabDiameterMm: { min: 4, max: 7, default: 5 }, maxUploadBytes: 5242880 },
  uvRules: { minDpi: 300, maxUploadBytes: 5242880 },
};
export const mappings = [
  { id: "keycap-4", category: "PUZZLE_KEYCAP", variantKey: "KEYCAP_4", variantLabel: "Puzzle Keycap Custom - 4 Huruf", priceIdr: 52000, shopeeUrl: "https://shopee.co.id/gifteryart", isSimulated: true },
  { id: "clicker", category: "CLICKER_3D", variantKey: "CLICKER_STANDARD", variantLabel: "Fidget Clicker 3D Custom", priceIdr: 39000, shopeeUrl: "https://shopee.co.id/gifteryart", isSimulated: true },
];
export const admin = { id: "usr_1", name: "Operator Produksi", email: "operator@example.test", role: "OPERATOR" };
export const unauthorized = { code: "UNAUTHORIZED", message: "Token tidak valid.", details: [{ field: "token", message: "Masuk kembali." }] };
export const artwork = {
  uploadToken: "tmp_art_fixture", fileName: "motif.png", mimeType: "image/png", sizeBytes: 3,
  widthPx: 600, heightPx: 400, detectedColorCount: 5,
  dominantColors: ["#112233", "#445566", "#778899", "#aabbcc", "#ddeeff"],
  eligibleFor3D: false, recommendedCategory: "CLICKER_2D_UV",
};

export const draft = {
  text: "ADAM", fontName: "Mono", size: "Sedang", baseColorHex: "#FFFFFF",
  letters: Array.from("ADAM", character => ({ character, textColorHex: "#FFFFFF", bodyColorHex: "#2458E9", casingStyle: "Smooth" })),
};
export const draftResult = {
  aiDraftLogId: "fixture-ai-1", fallbackManual: false, draft,
  clarifications: [{ field: "letters.textColorHex", question: "Apakah semua huruf ingin tetap putih atau dibuat selang-seling?" }],
  summary: "ADAM · 4 tombol biru royal dengan huruf putih, font Mono, dan dasar putih.", confidence: 0.86,
};
const fixtureCode = "GFT-A8K92M";
const otherCategories = {
  CLICKER_2D_UV: ["CLICKER_2D_UV_STD", "Clicker 2D (UV) Custom", 39000],
  KEYCHAIN_UV: ["KEYCHAIN_UV_STD", "Gantungan Kunci UV Custom", 29000],
};
function variant(spec) {
  const match = mappings.find(mapping => mapping.category === spec.category);
  if (match && spec.category === "PUZZLE_KEYCAP") return {
    ...match, variantKey: `KEYCAP_${spec.text.length}`, variantLabel: `Puzzle Keycap Custom - ${spec.text.length} Huruf`, priceIdr: 13000*spec.text.length,
  };
  if (match) return match;
  const [variantKey, variantLabel, priceIdr] = otherCategories[spec.category];
  return { variantKey, variantLabel, priceIdr, shopeeUrl: "https://shopee.co.id/gifteryart", isSimulated: true };
}

export function catalogServer() {
  const approved = new Map();
  const validated = new Set();
  return createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    const send = (status, envelope) => {
      response.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      response.end(JSON.stringify(envelope));
    };
    const success = data => send(200, { success: true, data });
    const fail = (status, code, message, details) => send(status, { success: false, error: { code, message, details } });
    const body = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return Buffer.concat(chunks);
    };
    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      });
      return response.end();
    }
    if (request.method === "POST" && url.pathname === "/api/v1/ai/keycap-draft") {
      const input = JSON.parse((await body()).toString());
      if (!input.prompt || !Object.hasOwn(input.sessionContext ?? {}, "previousDraft")) return fail(422, "VALIDATION_ERROR", "Prompt wajib diisi.");
      if (/503/.test(input.prompt)) return fail(503, "AI_SERVICE_UNAVAILABLE", "Layanan AI tidak tersedia.");
      if (/fallback/i.test(input.prompt)) return success({
        aiDraftLogId: "fixture-ai-2", fallbackManual: true, draft: null, clarifications: [], summary: null,
        message: "Asisten AI sedang tidak tersedia. Silakan lengkapi konfigurasi keycap secara manual.",
      });
      return success(draftResult);
    }
    if (request.method === "POST" && url.pathname === "/api/v1/designs/validate") {
      const spec = JSON.parse((await body()).toString());
      if (spec.category === "PUZZLE_KEYCAP" && (!/^[A-Z0-9]{1,8}$/.test(spec.text ?? "") || spec.text === "TOLAK")) {
        return fail(422, "VALIDATION_ERROR", "Periksa kembali konfigurasi desain.", [
          { field: "text", message: "Nama ini tidak dapat disetujui oleh layanan uji." },
          { field: "letters.0.bodyColorHex", message: "Periksa warna latar tombol pertama." },
        ]);
      }
      if (spec.category === "CLICKER_3D") {
        if (!spec.baseShape || !spec.baseColorHex || (!spec.uploadToken && (!spec.text || !spec.artworkColors?.length))) {
          return fail(422, "VALIDATION_ERROR", "Data Clicker 3D belum lengkap.");
        }
        const detectedColorCount = new Set([spec.baseColorHex, ...(spec.artworkColors ?? [])].map(hex => hex.toUpperCase())).size;
        if (detectedColorCount > 4) return fail(422, "COLOR_LIMIT_EXCEEDED_USE_2D", "Gunakan Clicker 2D (UV).", [
          { field: "category", recommendedCategory: "CLICKER_2D_UV", detectedColorCount },
        ]);
      }
      if (!mappings.some(entry => entry.category === spec.category) && !Object.hasOwn(otherCategories, spec.category)) {
        return fail(422, "VALIDATION_ERROR", "Kategori tidak dikenali.", [{ field: "category", message: "Kategori wajib diisi." }]);
      }
      if (Object.hasOwn(otherCategories, spec.category) && (!spec.baseShape || !spec.uvRegistration || !spec.uploadToken)) {
        return fail(422, "VALIDATION_ERROR", "Data UV belum lengkap.", [{ field: "uvRegistration", message: "Sertakan gambar dan koordinat UV." }]);
      }
      const {variantKey,variantLabel,priceIdr,shopeeUrl,isSimulated}=variant(spec);
      validated.add(JSON.stringify(spec));
      return success({
        valid: true, resolvedCategory: spec.category, matchedVariant: {variantKey,variantLabel,priceIdr,shopeeUrl,isSimulated},
        filamentSummary: [{extruderSlot: 1, hex: "#FFFFFF", name: "Putih"}],
      });
    }
    if (request.method === "POST" && url.pathname === "/api/v1/designs/approve") {
      const form = await new Response(await body(), {headers: {"Content-Type": request.headers["content-type"]}}).formData();
      const spec = JSON.parse(form.get("spec"));
      if (!validated.delete(JSON.stringify(spec))) return fail(422, "VALIDATION_ERROR", "Validasi desain terlebih dahulu.");
      const model = form.get("model3mf"), preview = form.get("previewPng");
      const signature = async (file, length) => Buffer.from(await file.slice(0, length).arrayBuffer()).toString("hex");
      if (!model?.name?.endsWith(".3mf") || await signature(model,4)!=="504b0304" ||
          !preview?.name?.endsWith(".png") || await signature(preview,8)!=="89504e470d0a1a0a") {
        return fail(400, "INVALID_FILE", "Model 3MF dan pratinjau PNG wajib diunggah.");
      }
      const designCode = approved.size===0 ? fixtureCode : `GFT-${approved.size.toString(8).replace(/[0-7]/g,d=>String(Number(d)+2)).padStart(6,"A")}`;
      const {variantKey,variantLabel,priceIdr,shopeeUrl,isSimulated}=variant(spec);
      const data = {
        designCode, category: spec.category, status: "APPROVED_FINAL", approvedAt: new Date().toISOString(),
        shopee: {variantKey,variantLabel,priceIdr,url:shopeeUrl,isSimulated,checkoutInstruction:
          `Salin kode desain ${designCode} dan tempelkan pada kolom Catatan Pesanan di Shopee.`},
        summary: {title: spec.text ?? variantLabel, componentCount: spec.letters?.length+1 || 1, switchCount: spec.letters?.length ?? 0, filamentCount: 2},
      };
      approved.set(designCode,data);
      return send(201, {success: true, data});
    }
    if (request.method === "GET" && url.pathname.startsWith("/api/v1/designs/")) {
      const design = approved.get(url.pathname.split("/").at(-1));
      return design?success(design):fail(404, "DESIGN_NOT_FOUND", "Kode desain tidak ditemukan.");
    }
    if (request.method === "GET" && url.pathname === "/api/v1/catalog/options" && !request.headers.authorization) return success(options);
    if (request.method === "POST" && url.pathname === "/api/v1/uploads/artwork" && request.headers["content-type"]?.startsWith("multipart/form-data;") && !request.headers.authorization) {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers["content-type"] } }).formData();
      const file = form.get("file");
      if (file?.name === "motif.png" && file.type === "image/png" && await file.text() === "png" && form.get("removeWhiteBg") === "false") return success(artwork);
      return send(400, { success: false, error: { code: "INVALID_FILE", message: "Gambar tidak valid." } });
    }
    if (request.method === "GET" && url.pathname === "/api/v1/catalog/shopee-mappings" && !request.headers.authorization) {
      return success(mappings.filter(mapping => mapping.category === url.searchParams.get("category")));
    }
    if (request.method === "POST" && url.pathname === "/api/v1/admin/auth/login" && request.headers["content-type"] === "application/json" && !request.headers.authorization) {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      if (Buffer.concat(chunks).toString() === JSON.stringify({ email: admin.email, password: "fixture-password" })) {
        return success({ token: "fixture-token", user: admin });
      }
    }
    if (request.method === "GET" && url.pathname === "/api/v1/admin/auth/me" && request.headers.authorization === "Bearer fixture-token") return success(admin);
    send(401, { success: false, error: unauthorized });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  catalogServer().listen(4000, "127.0.0.1", () => console.log("Catalog fixture: http://127.0.0.1:4000/api/v1"));
}
