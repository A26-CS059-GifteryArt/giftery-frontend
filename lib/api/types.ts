export type ErrorDetail = { field: string; message: string };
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
  letters: { character: string; textColorHex: string; bodyColorHex: string; casingStyle: "Smooth" | "Bubbly" }[];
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
