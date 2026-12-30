// Original 48-unit drawings; distinct silhouettes keep the pairs legible at 320px.
export const icons = [
  [
    "贝壳",
    '<path fill="#ff9789" d="M14 39 5 24Q1 16 9 14Q9 7 17 9Q24 1 31 9Q39 7 39 14Q47 16 43 24L34 39Q24 44 14 39Z"/><path d="m11 17 8 17m5-22v22m13-17-8 17" fill="none"/>',
  ],
  [
    "青柠",
    '<circle cx="24" cy="24" r="19" fill="#70ce54"/><circle cx="24" cy="24" r="14" fill="#c6f766"/><path d="M24 11v26m-11-7 22-12m-22 0 22 12" stroke="#fff9ca" stroke-width="3"/>',
  ],
  [
    "风筝",
    '<path d="m25 34 8 2q12 1 7 8" fill="none"/><path d="M6 16 21 4l18 8-13 26Z" fill="#8dbbff"/><path d="m21 4 5 34-20-22 33-4Z" fill="#ffcf4c"/><path fill="#fa8182" d="m20 44 5-6 7 4Z"/>',
  ],
  [
    "小鱼",
    '<path fill="#46cce8" d="M5 12 15 20Q29 2 44 24 30 45 15 28L5 36Z"/><path d="M29 13q-8 11 0 22" fill="#fff"/><circle cx="35" cy="22" r="2"/>',
  ],
  [
    "海星",
    '<path d="m24 4 6 13 14 1-11 10 4 15-13-8-13 8 4-15L4 18l14-1Z" fill="#ffa332"/><path d="M20 24v2m8-2v2"/>',
  ],
  [
    "西瓜",
    '<path fill="#51cf89" d="M5 12h38a19 23 0 0 1-38 0Z"/><path fill="#ff5976" d="M9 12h30a15 17 0 0 1-30 0Z"/><path d="m17 18 1 2m12 0 1-2m-7 4v2"/>',
  ],
  [
    "帆船",
    '<path d="M23 4v28M5 32h38l-7 9H12Z" fill="#f19441"/><path fill="#ff6774" d="M23 5 7 27h16Z"/><path fill="#90cfff" d="M28 12v15h12Z"/>',
  ],
  [
    "花朵",
    '<path fill="#ee93ed" d="M16 14C16 0 32 0 32 14 46 8 49 26 36 28 46 40 30 47 24 35 18 47 2 40 12 28-1 26 2 8 16 14Z"/><circle cx="24" cy="23" r="6" fill="#ffd753"/>',
  ],
  [
    "菠萝",
    '<path fill="#4cc977" d="M19 19 11 7l10 4 3-9 4 9 9-4-8 12Z"/><rect x="11" y="15" width="26" height="29" rx="12" fill="#ffce43"/><path d="m15 23 15 16m-8-20 12 13m-1-9L18 39m8-20L14 32" stroke-width="1.8"/>',
  ],
  [
    "螃蟹",
    '<path d="M13 32 5 37m30-5 8 5M12 27H5m31 0h7"/><path fill="#ff604e" d="M12 24Q0 19 6 8l5 6 5-6q5 7-1 13h18q-6-6-1-13l5 6 5-6q6 11-6 16Q44 40 24 40T12 24Z"/><path d="M19 28v2m10-2v2"/>',
  ],
  [
    "浮圈",
    '<circle cx="24" cy="24" r="19" fill="#fff"/><path fill="#fc5970" d="M17 6q7-3 14 0L27 17h-6Zm0 36 4-11h6l4 11q-7 3-14 0ZM6 17l11 4v6L6 31q-3-7 0-14Zm36 0q3 7 0 14l-11-4v-6Z"/><circle cx="24" cy="24" r="8" fill="#79cbfc"/>',
  ],
  [
    "棕榈",
    '<path d="M16 42q8-12 6-25h5q4 13-2 25Z" fill="#cb8849"/><path d="M24 15Q10 1 5 18l13-1Q4 20 10 31l14-12 14 12q5-10-8-14l13 1Q39 4 29 11l-5 4Z" fill="#37bd76"/>',
  ],
  [
    "冰棒",
    '<path fill="#ffbd71" d="M21 30h6v11q-3 6-6 0Z"/><rect x="11" y="4" width="26" height="31" rx="9" fill="#ac88f7"/><path d="M19 14v11m10-11v11" stroke="#fff5ee"/>',
  ],
  [
    "船锚",
    '<circle cx="24" cy="9" r="5" fill="#87a7ff"/><path d="M24 15v25M14 20h20M7 27q2 11 17 14 15-3 17-14m-34 0 6 3m28-3-6 3" fill="none" stroke-width="5"/>',
  ],
  [
    "太阳",
    '<path d="M24 3v5m0 32v5M3 24h5m32 0h5M9 9l4 4m22 22 4 4m0-30-4 4M13 35l-4 4" stroke-width="4"/><circle cx="24" cy="24" r="12" fill="#ffdc38"/>',
  ],
  [
    "珍珠",
    '<circle cx="24" cy="24" r="17" fill="#a7b1ff"/><path d="M14 21q1-7 8-8" stroke="#fff" stroke-width="5" fill="none"/><path d="M33 8v10m-5-5h10" stroke="#fff"/>',
  ],
];
export function icon(kind: number) {
  return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#252139" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${icons[kind - 1][1]}</svg>`;
}
