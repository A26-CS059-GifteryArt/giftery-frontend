export type ShapeKind = "border" | "disk" | "square" | "hexagon" | "heart" | "pill";
export type CapProfile = { topHeight: number; sideTaper: number; topEdgeRadius: number; bottomEdgeRadius: number };
export type Settings = {
  capProfile?: CapProfile;
  source: "text" | "image";
  text: string;
  font: string;
  split: boolean;
  image: string | null;
  imageName: string;
  strip: boolean;
  colorCount: number;
  shape: ShapeKind;
  size: number;
  border: number;
  relief: number;
  fitClearance: number;
  shellBorder: number;
  wallThickness: number;
  plateThickness: number;
  skirtThickness: number;
  skirtDepth: number;
  floorThickness: number;
  switchTolerance: number;
  stemTolerance: number;
  switchStructuralMargin: number;
  minimumSwitchFootprint: number;
  hang: boolean;
  hangAngle: number;
  hole: number;
};
export const initialSettings: Settings = {
  source: "text", text: "PRINT", font: "Giftery Sans", split: false,
  image: null, imageName: "", strip: true, colorCount: 2, shape: "border",
  size: 64, border: 5, relief: 0.8, hang: false, hangAngle: 90, hole: 4,
  fitClearance: 0.25, shellBorder: 5, wallThickness: 1.8,
  plateThickness: 2.6, skirtThickness: 1.2, skirtDepth: 4.2,
  floorThickness: 1.8, switchTolerance: 0, stemTolerance: 0.08,
  switchStructuralMargin: 2, minimumSwitchFootprint: 24,
};
export type MeshData = { positions: Float32Array; indices: Uint32Array };
export type Part = MeshData & { id: string; color: string; group: "cap" | "housing" };
export type Model = {
  switches?: { x: number; y: number; z: number }[];
  modules?: { cap: MeshData; partIds: string[] }[];
  parts: Part[];
  cap: MeshData;
  housing: MeshData;
  width: number;
  depth: number;
  bodyLongest: number;
  switchX: number;
  switchY: number;
  switchZ: number;
  fit: {
    capProfile?: CapProfile;
    clearance: number;
    shellBorder: number;
    wallThickness: number;
    floorThickness: number;
    plateThickness: number;
    skirtThickness: number;
    skirtDepth: number;
    switchOpening: number;
    stemSocket: [number, number];
    nestingDepth: number;
    pressTravel: number;
    housingHeight: number;
    capBottom: number;
    switchPlateHeight: number;
    minimumBezel: number;
    switchStructuralMargin: number;
    minimumSwitchFootprint: number;
  };
  warnings: string[];
};
export type ViewSettings = { mode: "together" | "apart" | "slice"; angle: "perspective" | "top" | "bottom"; separation: number; slice: number; switch: boolean; grid: boolean };
export type Raster = { width: number; height: number; data: Uint8ClampedArray; palette?: string[] };
