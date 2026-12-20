// @ts-check

export class ApiError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number} [status]
   * @param {import("./types").ErrorDetail[]} [details]
   */
  constructor(code, message, status, details) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** @param {unknown} code */
export function isDesignCode(code) {
  return typeof code === "string" && /^GFT-[2-9A-HJ-NP-Z]{6}$/.test(code);
}

/** @param {unknown} path @param {string | undefined} [baseUrl] */
export function designPreviewUrl(path, baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL) {
  if (typeof path !== "string" || !path.trim() || !baseUrl?.trim()) return null;
  try {
    const base = new URL(baseUrl.trim());
    const url = new URL(path, base.origin);
    if (!["http:", "https:"].includes(base.protocol) || base.username || base.password ||
        url.origin !== base.origin || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** @param {string | undefined} [baseUrl] */
export function createApiClient(baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL) {
  const base = baseUrl?.trim().replace(/\/+$/, "");
  /**
   * @template T
   * @param {string} path
   * @param {{ body?: object; token?: string; signal?: AbortSignal }} [options]
   * @returns {Promise<T>}
   */
  async function request(path, { body, token, signal } = {}) {
    if (!base) throw new ApiError("API_UNCONFIGURED", "Alamat API belum dikonfigurasi.");
    let url;
    try {
      url = new URL(base);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error();
      url = new URL(path, `${url.href.replace(/\/+$/, "")}/`);
    } catch {
      throw new ApiError("API_INVALID_URL", "Alamat API tidak valid.");
    }
    const headers = new Headers({ Accept: "application/json" });
    const multipart = body instanceof FormData;
    if (body && !multipart) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    let response;
    try {
      response = await fetch(url, {
        method: body ? "POST" : "GET", headers, credentials: "omit", redirect: "error",
        body: multipart ? body : body ? JSON.stringify(body) : undefined, signal,
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ApiError("API_UNREACHABLE", "API tidak dapat diakses.");
    }
    /** @type {import("./types").ApiEnvelope<T> | null} */
    const envelope = await response.json().catch(error => {
      if (signal?.aborted) throw error;
      return null;
    });
    if (envelope?.success === false && typeof envelope.error?.code === "string" && typeof envelope.error.message === "string") {
      throw new ApiError(envelope.error.code, envelope.error.message, response.status, envelope.error.details);
    }
    if (!response.ok || envelope?.success !== true || envelope.data == null) {
      throw new ApiError("API_INVALID_RESPONSE", "Respons API tidak valid.", response.status);
    }
    return envelope.data;
  }
  return {
    configured: Boolean(base),
    /**
     * @param {string} prompt
     * @param {import("./types").KeycapDraft | null} previousDraft
     * @param {AbortSignal} [signal]
     * @param {import("./types").AiTemplateOption[]} [templates]
     * @returns {Promise<import("./types").KeycapDraftResult>}
     */
    keycapDraft(prompt, previousDraft, signal, templates) {
      const sessionContext = templates?.length ? { previousDraft, templates } : { previousDraft };
      return request("ai/keycap-draft", { body: { prompt, sessionContext }, signal });
    },
    /**
     * @param {import("./types").DesignSpec} spec
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").DesignValidation>}
     */
    validateDesign(spec, signal) {
      return request("designs/validate", { body: spec, signal });
    },
    /**
     * @param {import("./types").DesignSpec} spec
     * @param {{ model3mf: Blob; previewPng: Blob; artworkFile?: File }} assets
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").ApprovedDesign>}
     */
    async approveDesign(spec, { model3mf, previewPng, artworkFile }, signal) {
      const body = new FormData();
      body.set("spec", JSON.stringify(spec));
      body.set("model3mf", model3mf, "desain.3mf");
      body.set("previewPng", previewPng, "pratinjau.png");
      if (artworkFile) body.set("artworkFile", artworkFile);
      /** @type {import("./types").ApprovedDesign} */
      const result = await request("designs/approve", { body, signal });
      if (!isDesignCode(result.designCode) || result.status !== "APPROVED_FINAL") {
        throw new ApiError("API_INVALID_RESPONSE", "Respons persetujuan tidak valid.");
      }
      return result;
    },
    /**
     * @param {string} code
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").PublicDesign>}
     */
    async getDesign(code, signal) {
      /** @type {import("./types").PublicDesign} */
      const design = await request(`designs/${encodeURIComponent(code)}`, { signal });
      if (!isDesignCode(design.designCode) || design.designCode !== code) {
        throw new ApiError("API_INVALID_RESPONSE", "Respons detail desain tidak valid.");
      }
      return design;
    },
    /**
     * @param {File} file
     * @param {boolean} removeWhiteBg
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").ArtworkUpload>}
     */
    async uploadArtwork(file, removeWhiteBg, signal) {
      const body = new FormData();
      body.set("file", file);
      body.set("removeWhiteBg", String(removeWhiteBg));
      /** @type {import("./types").ArtworkUpload} */
      const artwork = await request("uploads/artwork", { body, signal });
      if (typeof artwork.uploadToken !== "string" || !artwork.uploadToken ||
          !Number.isInteger(artwork.detectedColorCount) || artwork.detectedColorCount < 1 ||
          !Number.isFinite(artwork.widthPx) || artwork.widthPx <= 0 ||
          !Number.isFinite(artwork.heightPx) || artwork.heightPx <= 0 ||
          !Array.isArray(artwork.dominantColors) || typeof artwork.eligibleFor3D !== "boolean" ||
          !["CLICKER_3D", "CLICKER_2D_UV"].includes(artwork.recommendedCategory)) {
        throw new ApiError("API_INVALID_RESPONSE", "Hasil analisis gambar tidak valid.");
      }
      return artwork;
    },
    /** @param {AbortSignal} [signal] @returns {Promise<import("./types").CatalogOptions>} */
    async catalogOptions(signal) {
      /** @type {import("./types").CatalogOptions} */
      const options = await request("catalog/options", { signal });
      const puzzle = options.keycapRules, clicker = options.clickerRules;
      if (!Array.isArray(options.filamentColors) ||
          !options.filamentColors.every(color => typeof color?.name === "string" && typeof color.hex === "string") ||
          !Number.isInteger(puzzle?.maxLength) || !Array.isArray(puzzle.supportedFonts) ||
          !Array.isArray(puzzle.casingStyles) || !Array.isArray(puzzle.sizes) ||
          !Array.isArray(clicker?.baseShapes) || !Number.isFinite(clicker.maxUploadBytes) ||
          !Number.isFinite(clicker.hangTabDiameterMm?.min) || !Number.isFinite(clicker.hangTabDiameterMm.max) ||
          !Number.isFinite(clicker.hangTabDiameterMm.default)) {
        throw new ApiError("API_INVALID_RESPONSE", "Opsi katalog tidak valid.");
      }
      return options;
    },
    /**
     * @param {import("./types").Category} category
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").ShopeeMapping[]>}
     */
    async shopeeMappings(category, signal) {
      const query = new URLSearchParams({ category });
      /** @type {import("./types").ShopeeMapping[]} */
      const mappings = await request(`catalog/shopee-mappings?${query}`, { signal });
      if (!Array.isArray(mappings) || !mappings.every(mapping =>
        typeof mapping?.id === "string" && typeof mapping.variantKey === "string" &&
        typeof mapping.variantLabel === "string" && Number.isFinite(mapping.priceIdr) &&
        typeof mapping.shopeeUrl === "string" && typeof mapping.isSimulated === "boolean")) {
        throw new ApiError("API_INVALID_RESPONSE", "Pemetaan Shopee tidak valid.");
      }
      return mappings.filter(mapping => mapping.category === category);
    },
    /**
     * @param {import("./types").AdminCredentials} body
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").AdminSession>}
     */
    adminLogin(body, signal) { return request("admin/auth/login", { body, signal }); },
    /**
     * @param {string} token
     * @param {AbortSignal} [signal]
     * @returns {Promise<import("./types").AdminUser>}
     */
    async adminMe(token, signal) {
      if (!token.trim()) throw new ApiError("UNAUTHORIZED", "Token admin diperlukan.");
      return request("admin/auth/me", { token, signal });
    },
  };
}
