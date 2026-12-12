// Embervault level table and palette: three vaults, each larger and darker.
export const LEVELS = [
  { name: "The Moss Stair", cols: 19, rows: 13, wraiths: 1, shards: 8, braid: 0.10,
    stone: "#4a4166", stoneTop: "#6a5f92", floor: "#241d38", floorAlt: "#2b2344", moss: "#5a9367" },
  { name: "The Drowned Library", cols: 23, rows: 15, wraiths: 2, shards: 12, braid: 0.08,
    stone: "#3d4a6b", stoneTop: "#5d719e", floor: "#1a2138", floorAlt: "#212b47", moss: "#4cc9f0" },
  { name: "The Sunken Crown", cols: 27, rows: 17, wraiths: 3, shards: 16, braid: 0.07,
    stone: "#5b3a4e", stoneTop: "#85566e", floor: "#2a1a2e", floorAlt: "#35203a", moss: "#ef476f" },
];
export const KEYS_PER_LEVEL = 3;
export const WRAITH_PENALTY_SECONDS = 10;
export const HINT_COST_SECONDS = 5;
export const PLAYER_STEP_MS = 118;
export const WRAITH_STEP_MS = 340;
