const paths = {
  book: '<path d="M12 7c-3-2-6-3-10-2v14c4-1 7 0 10 2 3-2 6-3 10-2V5c-4-1-7 0-10 2Zm0 0v14"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  pen: '<path d="m14 6 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 5Zm9 0h8"/>',
  similar: '<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
  shuffle: '<path d="M3 6h3c5 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 6-12 12-12h3m-4-4 4 4-4 4"/>',
  note: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 0v18m3-13h5m-5 4h5M2 7h4m-4 5h4m-4 5h4"/>',
  chart: '<path d="M4 3v17h17M9 15v-3m5 3V8m5 7V5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sparkle: '<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
}
export const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
