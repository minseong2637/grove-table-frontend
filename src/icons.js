// 공통 SVG 아이콘 및 로고
const paths = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 3h3l3 13h12l2-10H6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  truck:
    '<path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  shield: '<path d="m12 22 7-4V5l-7-3-7 3v13zM9 12l2 2 4-5"/>',
  headset:
    '<path d="M3 13v-1a9 9 0 0 1 18 0v1M3 13h4v6H3zM17 13h4v6h-4zM17 19q0 3-5 3"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
};
const icon = (n) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]}</svg>`;
const logo = () =>
  `<a class="logo" href="#home" aria-label="GROVE TABLE 그로브테이블 홈"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 64 C40 38 43 22 68 9 C71 35 60 50 40 54" fill="#1E503C"/><path d="M40 54 C17 53 10 39 11 20 C32 23 43 34 40 54" fill="#86AB62"/><path d="M40 69 L40 43" stroke="#1E503C" stroke-width="3" stroke-linecap="round"/></svg>GROVE TABLE</a>`;
export { icon, logo };
