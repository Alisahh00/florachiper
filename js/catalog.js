export const SLOT_COUNT = 5;

export const FLOWERS = [
  { id: "rose", name: "Mawar", color: "#c94a5a", angle: -34, asset: "assets/stems/rose.png" },
  { id: "lily", name: "Lily", color: "#e07a5f", angle: -17, asset: "assets/stems/lily.png" },
  { id: "daisy", name: "Daisy", color: "#e9b44c", angle: 0, asset: "assets/stems/daisy.png" },
  { id: "lavender", name: "Lavender", color: "#7b68a6", angle: 17, asset: "assets/stems/lavender.png" },
  { id: "krisan", name: "Krisan", color: "#5d8a72", angle: 34, asset: "assets/stems/krisan.png" },
  { id: "camellia", name: "Camellia", color: "#d68ca0", angle: -8, asset: "assets/stems/camellia.png" },
];

export const RIBBONS = [
  { id: "white", name: "White Linen", color: "#d8c3a5", asset: "assets/ribbons/white.png" },
  { id: "sage", name: "Sage Silk", color: "#6b8f71", asset: "assets/ribbons/sage.png" },
  { id: "red", name: "Crimsson", color: "#b56576", asset: "assets/ribbons/red.png" },
  { id: "navy", name: "Midnight Ink", color: "#2b3a4a", asset: "assets/ribbons/navy.png" },
];

export function getFlowerById(id) {
  return FLOWERS.find((f) => f.id === id) || null;
}

export function getRibbonById(id) {
  return RIBBONS.find((r) => r.id === id) || RIBBONS[0];
}
