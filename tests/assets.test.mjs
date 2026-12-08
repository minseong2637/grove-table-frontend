import { test } from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { categories, products } from "../src/products.js";

test("상품 이미지 경로와 원본 크기 속성, 카테고리 아이콘의 실파일 확인", () => {
  for (const p of products) {
    assert.match(p.image, /^assets\/product_.*\.webp$/);
    assert.ok(Number.isInteger(p.imageWidth) && p.imageWidth > 0);
    assert.ok(Number.isInteger(p.imageHeight) && p.imageHeight > 0);
    assert.ok(statSync(new URL("../" + p.image, import.meta.url)).size > 0);
  }
  for (const c of categories)
    assert.ok(statSync(new URL("../" + c.icon, import.meta.url)).size > 0);
});
