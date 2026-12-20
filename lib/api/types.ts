export type ErrorDetail = { field: string; message?: string; recommendedCategory?: Category; detectedColorCount?: number };
export type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; details?: ErrorDetail[] } };

export type Category = "PUZZLE_KEYCAP" | "CLICKER_3D" | "CLICKER_2D_UV" | "KEYCHAIN_UV";
export type PuzzleSpec = {
  category: "PUZZLE_KEYCAP";
  text: string;
  fontName: string;
  size: string;
  baseColorHex: string;
  letters: { character: string; fontName?: string; textColorHex: string; bodyColorHex: string; casingStyle: "Smooth" | "Bubbly" }[];
};
export type KeycapDraft = Partial<Omit<PuzzleSpec, "category" | "letters">> & {
  letters?: Partial<PuzzleSpec["letters"][number]>[];
};
export type AiTemplateOption = {
  id: string;
  title: string;
  tone?: string;
  tags: string[];
  baseColorHex?: string;
  capColors: string[];
  casingStyle?: "Smooth" | "Bubbly";
  size?: "Kecil" | "Sedang" | "Besar";
};
export type KeycapDraftResult = {
  aiDraftLogId: string;
  fallbackManual: boolean;
  intent?: "CREATE_KEYCAP_DESIGN" | "UPDATE_KEYCAP_DRAFT" | "ASK_RECOMMENDATION" | "OUT_OF_SCOPE" | (string & {});
  draft: KeycapDraft | null;
  clarifications: { field: string; question: string }[];
  summary: string | null;
  confidence?: number;
  message?: string;
};
export type UvRegistration = ReturnType<typeof import("../fidget/uv-registration.mjs").uvRegistration>;
type ArtworkDesignBase = { baseShape: string; baseColorHex: string; removeWhiteBg: boolean };
export type DesignSpec =
  | (PuzzleSpec & { aiDraftLogId?: string })
  | (ArtworkDesignBase & { category: "CLICKER_3D"; hangTab: boolean; holeDiameterMm?: number; switchCount: number;
      artworkColors: string[]; text?: string; uploadToken?: string;
      configuration: { source: "text" | "image"; sizeMm: number; hangAngleDeg: number; fontName?: string; split?: boolean; partColors: Record<string, string> } })
  | (ArtworkDesignBase & { category: "CLICKER_2D_UV" | "KEYCHAIN_UV"; uvRegistration: UvRegistration; uploadToken: string });
export type DesignValidation = {
  valid: boolean;
  resolvedCategory: Category;
  matchedVariant: Omit<ShopeeMapping, "id" | "category">;
  filamentSummary: { extruderSlot: number | null; hex: string; name: string }[];
};
export type ApprovedDesign = {
  designCode: string;
  category: Category;
  status: "APPROVED_FINAL";
  approvedAt: string;
  shopee: { variantKey: string; variantLabel: string; priceIdr: number; url: string; isSimulated: boolean; checkoutInstruction: string };
  summary: { title: string; componentCount: number; switchCount: number; filamentCount: number };
};
export type PublicDesign = {
  designCode: string;
  spec?: PuzzleSpec | null;
  modelPreviewPath?: string | null;
  previewPath?: string | null;
  category?: Category;
  status?: string;
  approvedAt?: string;
  shopee?: Partial<ApprovedDesign["shopee"]> | null;
  summary?: Partial<ApprovedDesign["summary"]> | null;
};
export type ArtworkUpload = {
  uploadToken: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  widthPx: number;
  heightPx: number;
  detectedColorCount: number;
  dominantColors: string[];
  eligibleFor3D: boolean;
  recommendedCategory: "CLICKER_3D" | "CLICKER_2D_UV";
  warningMessage?: string;
};
export type FilamentColor = { code: string; name: string; hex: string };
export type CatalogOptions = {
  filamentColors: FilamentColor[];
  keycapRules: { maxLength: number; supportedFonts: string[]; casingStyles: string[]; sizes: string[] };
  clickerRules: {
    maxFilamentColors3D: number;
    baseShapes: string[];
    hangTabDiameterMm: { min: number; max: number; default: number };
    maxUploadBytes: number;
  };
  uvRules: { minDpi: number; maxUploadBytes: number };
};
export type ShopeeMapping = {
  id: string;
  category: Category;
  variantKey: string;
  variantLabel: string;
  priceIdr: number;
  shopeeUrl: string;
  isSimulated: boolean;
};
export type AdminCredentials = { email: string; password: string };
export type AdminUser = { id: string; name: string; email: string; role: "ADMIN" | "OPERATOR" };
export type AdminSession = { token: string; user: AdminUser };
