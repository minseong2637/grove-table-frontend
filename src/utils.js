// 공통 포맷과 URL 라우팅
const money = (n) => n.toLocaleString("ko-KR") + "원";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const route = () => {
  const h = location.hash.slice(1) || "home";
  const [path, query = ""] = h.split("?");
  return { path, params: new URLSearchParams(query) };
};
const url = (path, params = {}) =>
  "#" +
  path +
  (Object.keys(params).length ? "?" + new URLSearchParams(params) : "");
export { money, esc, route, url };
