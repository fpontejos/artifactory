export type Adjust = {
  brightness: number; // -1..1
  contrast: number; // -1..1
  saturation: number; // -1..1
  temperature: number; // -1..1
  sharpen: number; // 0..1
  filter: string;
};

/** A photo placed in a frame. Every field is a parameter; the pixels are never changed. */
export type ImgRef = {
  asset: string;
  px: number; // offset of the photo's centre from the frame's, as a fraction of the frame's width
  py: number; // the same, of the frame's height
  zoom: number; // 1 = the smallest size that covers the frame; below 1 the background shows around the photo
  rot: number; // degrees, -180..180
  flipH: boolean;
  flipV: boolean;
  adj: Adjust;
};

export type Track = { size: number; cells: number[] };
export type Grid = {
  dir: "rows" | "cols";
  tracks: Track[];
  outer: number; // thousandths of the short edge
  gap: number;
  radius: number;
  slots: (ImgRef | null)[];
};

export type Bg = {
  type: "color" | "gradient" | "blur" | "image";
  color: string;
  from: string;
  to: string;
  angle: number;
  asset: string | null;
  blur: number; // 0..1
};

type Base = { id: string; x: number; y: number; rot: number };
export type ImageItem = Base & {
  kind: "image";
  w: number;
  h: number;
  radius: number;
  border: number;
  borderColor: string;
  shadow: number;
  fixed: boolean;
  img: ImgRef | null;
};
export type TextItem = Base & {
  kind: "text";
  text: string;
  font: string;
  size: number;
  color: string;
  align: "left" | "center" | "right";
  lineHeight: number;
  spacing: number; // em
  outline: number; // 0..1
  outlineColor: string;
  shadow: number; // 0..1
  shadowColor: string;
  highlight: string; // "" = none
};
export type StickerItem = Base & { kind: "sticker"; sticker: string; size: number; color: string };
export type Item = ImageItem | TextItem | StickerItem;
export type Stroke = { color: string; width: number; opacity: number; pts: number[] };

export type Doc = {
  v: 2;
  w: number;
  h: number;
  ratio: string;
  bg: Bg;
  mode: "grid" | "free";
  grid: Grid;
  items: Item[];
  strokes: Stroke[];
};

export type Rect = { x: number; y: number; w: number; h: number };
export type Sel = { type: "cell"; i: number } | { type: "item"; id: string } | null;

export const neutralAdjust = (): Adjust => ({
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  sharpen: 0,
  filter: "none",
});

export const newRef = (asset: string): ImgRef => ({
  asset,
  px: 0,
  py: 0,
  zoom: 1,
  rot: 0,
  flipH: false,
  flipV: false,
  adj: neutralAdjust(),
});

export const uid = () => Math.random().toString(36).slice(2, 10);
