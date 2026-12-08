import { test } from "node:test";
import assert from "node:assert/strict";
import { categories, products, lookup, getCategory } from "../src/products.js";
import {
  readCatalogQuery,
  catalogUrl,
  updateCatalogFilters,
  filterProducts,
  catalogLabel,
  productPriceBand,
  productsForMode,
} from "../src/catalog.js";

const query = (value) => readCatalogQuery(new URLSearchParams(value));
const ids = (list) => list.map((p) => p.id);
const search = (q) => filterProducts(query({ q }));

test("상품 8종·카테고리 8종 및 기존 ID/이미지/가격 보존", () => {
  assert.equal(products.length, 8);
  assert.equal(categories.length, 8);
  assert.equal(new Set(ids(products)).size, products.length);
  assert.deepEqual(
    categories.map((c) => c.id),
    ["0", "1", "2", "3", "4", "5", "6", "7"],
  );
  for (const p of products) {
    assert.equal(lookup(p.id), p);
    assert.ok(getCategory(p.categoryId));
    assert.ok(p.originalPrice >= p.price && p.price > 0);
    assert.ok(p.image.startsWith("assets/product_"));
    assert.equal(p.discount, Math.round((1 - p.price / p.originalPrice) * 100));
    assert.ok(Object.isFrozen(p));
  }
});
test("검색: 단일·복수 키워드, 대소문자, 연속 공백, 검색 결과 없음", () => {
  assert.deepEqual(ids(search("토마토")), ["tomato"]);
  assert.deepEqual(ids(search("  국내산   토마토  1kg ")), ["tomato"]);
  assert.deepEqual(ids(search("TOMATO")), ["tomato"]);
  assert.deepEqual(ids(search("ＴＯＭＡＴＯ")), ["tomato"]);
  assert.deepEqual(ids(search("새송이 버섯")), ["mushroom"]);
  assert.equal(search("  ").length, 8);
  assert.equal(search("없는상품123").length, 0);
});
test("카테고리와 원산지", () => {
  assert.deepEqual(ids(filterProducts(query({ cat: "1" }))), [
    "avocado",
    "apple",
  ]);
  assert.deepEqual(ids(filterProducts(query({ cat: "1", origin: "국내산" }))), [
    "apple",
  ]);
  assert.deepEqual(ids(filterProducts(query({ origin: "수입산" }))), [
    "avocado",
  ]);
  assert.equal(filterProducts(query({ cat: "7" })).length, 0);
});
test("가격 구간 경계값 및 복수 선택", () => {
  assert.equal(productPriceBand(4999), "low");
  assert.equal(productPriceBand(5000), "mid");
  assert.equal(productPriceBand(9999), "mid");
  assert.equal(productPriceBand(10000), "high");
  assert.equal(productPriceBand(-1), undefined);
  assert.deepEqual(ids(filterProducts(query({ price: "low" }))), [
    "onion",
    "mushroom",
    "carrot",
    "greens",
  ]);
  assert.equal(filterProducts(query("price=low&price=mid")).length, 8);
  assert.equal(filterProducts(query({ price: "high" })).length, 0);
});
test("베스트·신상품·제철·할인 상태가 배열 순서가 아닌 상품 속성에 의존", () => {
  assert.deepEqual(ids(productsForMode("best")), [
    "tomato",
    "onion",
    "avocado",
    "mushroom",
  ]);
  assert.deepEqual(ids(productsForMode("new")), [
    "apple",
    "carrot",
    "egg",
    "greens",
  ]);
  assert.deepEqual(ids(filterProducts(query({ mode: "season" }))), [
    "mushroom",
    "apple",
    "carrot",
    "greens",
  ]);
  const noDiscount = { ...products[0], originalPrice: products[0].price };
  assert.deepEqual(filterProducts(query({ mode: "sale" }), [noDiscount]), []);
  assert.equal(filterProducts(query({ mode: "sale" })).length, 8);
  assert.deepEqual(
    ids(filterProducts(query({ mode: "best" }), [...products].reverse())),
    ["mushroom", "avocado", "onion", "tomato"],
  );
});
test("추천순과 가격 오름차순·내림차순, 원본 순서 불변", () => {
  const original = ids(products);
  assert.deepEqual(
    ids(filterProducts(query({ sort: "recommended" }))),
    original,
  );
  assert.deepEqual(
    filterProducts(query({ sort: "low" })).map((p) => p.price),
    [2900, 3500, 3900, 4900, 6900, 6900, 8900, 9900],
  );
  assert.deepEqual(
    filterProducts(query({ sort: "high" })).map((p) => p.price),
    [9900, 8900, 6900, 6900, 4900, 3900, 3500, 2900],
  );
  assert.deepEqual(ids(products), original);
});
test("검색·카테고리·가격·원산지·기획전·정렬 조합", () => {
  const p = new URLSearchParams({
    q: "국내산",
    cat: "0",
    origin: "국내산",
    mode: "season",
    sort: "high",
    price: "low",
  });
  assert.deepEqual(ids(filterProducts(readCatalogQuery(p))), [
    "greens",
    "carrot",
    "mushroom",
  ]);
});
test("필터 초기화 시 검색어·기획전·정렬 유지", () => {
  const before = query({
    q: "국내산",
    cat: "0",
    price: "low",
    origin: "국내산",
    mode: "season",
    sort: "high",
  });
  const after = updateCatalogFilters(before);
  assert.deepEqual(after, {
    q: "국내산",
    cat: "",
    price: [],
    origin: [],
    mode: "season",
    sort: "high",
  });
  const next = updateCatalogFilters(
    before,
    new URLSearchParams("cat=1&price=low&price=mid&origin=국내산"),
  );
  assert.equal(next.cat, "1");
  assert.deepEqual(next.price, ["low", "mid"]);
  assert.equal(next.q, before.q);
  assert.equal(next.mode, before.mode);
});
test("URL 공유·새로고침에 필요한 검색 상태 왕복 보존", () => {
  const before = query(
    "q=신선한+채소&cat=0&price=low&price=mid&origin=국내산&sort=low&mode=season",
  );
  assert.deepEqual(query(catalogUrl(before).split("?")[1]), before);
  assert.equal(catalogUrl(query("")), "#catalog");
});
test("비정상 URL, 중복 필터, 잘못된 정렬을 안전한 기본값으로 처리", () => {
  const bad = query(
    "cat=00&mode=constructor&sort=invalid&price=low&price=low&price=bogus&origin=국내산&origin=other",
  );
  assert.deepEqual(bad, {
    q: "",
    cat: "",
    mode: "",
    sort: "recommended",
    price: ["low"],
    origin: ["국내산"],
  });
  assert.equal(catalogLabel(query({ cat: "" })), "전체 상품");
  assert.equal(catalogLabel(query({ cat: "0" })), "채소");
  assert.equal(catalogLabel(query({ mode: "sale" })), "할인특가");
  assert.equal(
    catalogLabel(query({ q: "신선한 토마토" })),
    "“신선한 토마토” 검색 결과",
  );
});
