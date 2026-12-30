// The outline and silhouette identify each tile even without its colour.
export const gems = [
  [
    "红心",
    "#ff5476",
    "#c02558",
    "M24 43C-12 22 9 -2 24 13C39 -2 60 22 24 43Z",
    "M11 20Q11 13 17 14",
  ],
  [
    "晴星",
    "#ffdb48",
    "#e18a15",
    "M24 3L31 16L45 18L35 29L37 44L24 37L11 44L13 29L3 18L17 16Z",
    "M13 21L20 20L24 12",
  ],
  [
    "蓝钻",
    "#4aceff",
    "#2262d6",
    "M3 18L12 6H36L45 18L24 43Z",
    "M11 17L16 11H25",
  ],
  [
    "青叶",
    "#9ee74b",
    "#35a85b",
    "M6 25Q6 4 41 6Q45 43 20 42Q6 42 6 25Z",
    "M12 24Q13 16 24 13",
  ],
  [
    "紫晶",
    "#c49aff",
    "#7e49ce",
    "M15 5H33L43 15V33L33 43H15L5 33V15Z",
    "M11 21V17L18 10H24",
  ],
  [
    "橙珠",
    "#ff984c",
    "#df4c20",
    "M24 4A20 20 0 1 0 24 44A20 20 0 1 0 24 4",
    "M11 22Q12 13 21 11",
  ],
];
export const artwork = gems.map(
  (
    [, color, shade, d, shine],
    i,
  ) => `<svg viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
<path d="${d}" fill="${shade}" stroke="#16132e" stroke-width="3"/>
<path d="${d}" transform="translate(2 0) scale(.92 .86)" fill="${color}"/>
${i === 2 ? '<path d="M5 18H43M18 6L15 18L24 41L33 18L30 6" stroke="#2e6eca" stroke-width="2" fill="none"/>' : i === 3 ? '<path d="M9 40L32 16M21 27L20 20M20 29L30 28" stroke="#28884d" stroke-width="3" fill="none"/>' : ""}
<path d="${shine}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4"/></svg>`,
);
