// 상품 탐색 로직. DOM이나 브라우저 저장소와 독립적으로 테스트할 수 있습니다.
import { products, getCategory } from "./products.js";

export const priceBands = Object.freeze([
  Object.freeze({ id: "low", label: "5천원 미만", min: 0, max: 5000 }),
  Object.freeze({
    id: "mid",
    label: "5천원~1만원 미만",
    min: 5000,
    max: 10000,
  }),
  Object.freeze({ id: "high", label: "1만원 이상", min: 10000, max: Infinity }),
]);
export const origins = Object.freeze(["국내산", "수입산"]);
export const sortOptions = Object.freeze([
  Object.freeze({ id: "recommended", label: "추천순" }),
  Object.freeze({ id: "low", label: "낮은 가격순" }),
  Object.freeze({ id: "high", label: "높은 가격순" }),
]);
const modes = Object.freeze({
  best: { label: "베스트 상품", includes: (p) => p.isBest },
  new: { label: "신상품", includes: (p) => p.isNew },
  sale: { label: "할인특가", includes: (p) => p.originalPrice > p.price },
  season: { label: "제철 식재료", includes: (p) => p.isSeasonal },
});

const cleanText = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/gu, " ");
const normalizeText = (value) => cleanText(value).toLocaleLowerCase("ko-KR");
const valid = (values, choices) => [
  ...new Set(values.filter((value) => choices.includes(value))),
];

// URLSearchParams, FormData 등 get/getAll을 갖춘 입력을 같은 기준으로 해석합니다.
export function readCatalogQuery(params = new URLSearchParams()) {
  const cat = params.get("cat") ?? "";
  const mode = params.get("mode") ?? "";
  const sort = params.get("sort") ?? "";
  return {
    q: cleanText(params.get("q")),
    cat: getCategory(cat) ? cat : "",
    mode: Object.hasOwn(modes, mode) ? mode : "",
    price: valid(
      params.getAll("price"),
      priceBands.map((band) => band.id),
    ),
    origin: valid(params.getAll("origin"), origins),
    sort: sortOptions.some((option) => option.id === sort)
      ? sort
      : "recommended",
  };
}

// 검색·필터·정렬 조건을 공유 가능한 URL로 직렬화합니다.
export function catalogUrl(query) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.cat) params.set("cat", query.cat);
  if (query.mode) params.set("mode", query.mode);
  for (const value of query.price ?? []) params.append("price", value);
  for (const value of query.origin ?? []) params.append("origin", value);
  if (query.sort && query.sort !== "recommended")
    params.set("sort", query.sort);
  return "#catalog" + (params.size ? "?" + params : "");
}

// 필터만 교체하거나 초기화하며, 검색어·기획전·정렬 조건은 유지합니다.
export function updateCatalogFilters(query, form = new URLSearchParams()) {
  const { cat, price, origin } = readCatalogQuery(form);
  return { ...query, cat, price, origin };
}

export function productPriceBand(price) {
  return priceBands.find((band) => price >= band.min && price < band.max)?.id;
}

export function filterProducts(query = readCatalogQuery(), source = products) {
  const terms = normalizeText(query.q).split(" ").filter(Boolean);
  const result = source.filter((product) => {
    const searchable = normalizeText(
      [
        product.name,
        getCategory(product.categoryId)?.name,
        product.origin,
        product.description,
        product.weight,
        product.id,
      ].join(" "),
    );
    return (
      terms.every((term) => searchable.includes(term)) &&
      (!query.cat || product.categoryId === query.cat) &&
      (!query.price?.length ||
        query.price.includes(productPriceBand(product.price))) &&
      (!query.origin?.length || query.origin.includes(product.origin)) &&
      (!query.mode ||
        (Object.hasOwn(modes, query.mode) &&
          modes[query.mode].includes(product)))
    );
  });
  // filter() returns a new array; sorting never changes the source dataset.
  if (query.sort === "low") result.sort((a, b) => a.price - b.price);
  if (query.sort === "high") result.sort((a, b) => b.price - a.price);
  return result;
}

export function catalogLabel(query) {
  if (query.q) return `“${query.q}” 검색 결과`;
  return (
    getCategory(query.cat)?.name ??
    (Object.hasOwn(modes, query.mode) ? modes[query.mode].label : "전체 상품")
  );
}

export function productsForMode(mode, limit = 4) {
  return filterProducts({ ...readCatalogQuery(), mode }).slice(0, limit);
}
