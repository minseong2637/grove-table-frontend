import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleFields, validateCheckout } from "../src/checkout.js";

let serial = 0;
const storage = (entries) => {
  const values = new Map(Object.entries(entries ?? {}));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
};
function setup(entries = {}) {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage(entries),
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: storage(),
  });
}
const fresh = () => import(`../src/store.js?test=${++serial}`);
const form = (overrides = {}) =>
  new URLSearchParams({
    ...sampleFields,
    method: "신용·체크카드",
    agree: "on",
    ...overrides,
  });

test("수량 한도 및 정확한 추가 수량, 잘못된 ID·수량 차단", async () => {
  setup();
  const s = await fresh();
  assert.deepEqual(s.add("tomato", 98), {
    added: 98,
    quantity: 98,
    limitReached: false,
  });
  assert.deepEqual(s.add("tomato", 5), {
    added: 1,
    quantity: 99,
    limitReached: true,
  });
  assert.deepEqual(s.add("tomato", 1), {
    added: 0,
    quantity: 99,
    limitReached: true,
  });
  assert.equal(s.changeQty("cart", "tomato", 1), false);
  assert.equal(s.changeQty("cart", "tomato", -999), true);
  assert.equal(s.cart.tomato, 1);
  assert.equal(s.add("invalid", 1).added, 0);
  assert.equal(s.add("egg", -1).added, 0);
  assert.equal(s.changeQty("invalid", "tomato", 5), false);
  assert.equal(s.count(), 1);
});

test("부분 선택, 전체 선택, 새로고침 및 선택 삭제", async () => {
  setup();
  let s = await fresh();
  s.add("tomato", 2);
  s.add("onion", 1);
  s.selectItem("onion", false);
  assert.deepEqual(s.totals(s.chosen()), {
    sub: 17800,
    ship: 3000,
    total: 20800,
  });
  s = await fresh();
  assert.deepEqual([...s.selected], ["tomato"]);
  assert.equal(s.removeSelected(), 1);
  assert.deepEqual(s.cart, { onion: 1 });
  assert.equal(s.removeSelected(), 0);
  s.selectAll(true);
  assert.equal(s.removeSelected(), 1);
  assert.equal(s.count(), 0);
  assert.deepEqual(s.totals(s.chosen()), { sub: 0, ship: 0, total: 0 });
});

test("찜 토글과 저장·복원, 체험 회원 및 로그아웃", async () => {
  setup();
  let s = await fresh();
  assert.equal(s.toggleWish("tomato"), true);
  s.setMember({ nickname: "테스트 고객" });
  s = await fresh();
  assert.deepEqual(s.wishes, ["tomato"]);
  assert.equal(s.member.nickname, "테스트 고객");
  assert.equal(s.toggleWish("tomato"), false);
  s.setMember(null);
  assert.equal(s.member, null);
});

test("가상 주문 검증: 빈 값·공백, 연락처/우편번호, 결제 및 동의", () => {
  assert.deepEqual(validateCheckout(form()), {});
  assert.deepEqual(
    Object.keys(
      validateCheckout(
        form({
          name: " ",
          phone: "123",
          zip: "123",
          address: " ",
          method: "invalid",
          agree: "",
        }),
      ),
    ),
    ["name", "phone", "zip", "address", "method", "agree"],
  );
  assert.deepEqual(validateCheckout(form({ phone: "01000000000" })), {});
});

test("선택 주문 스냅샷, 리로드, 승인 전 주문 차단, 중복 주문 방지", async () => {
  setup();
  let s = await fresh();
  s.add("tomato", 2);
  s.add("onion", 1);
  s.selectItem("onion", false);
  assert.equal(s.startCheckout(), true);
  const token = s.checkoutSession.id;
  assert.deepEqual(s.checkoutItems(), { tomato: 2 });
  assert.equal(s.placeOrder(form({ agree: "" }), token), null);
  assert.equal(s.placeOrder(form(), "wrong-token"), null);
  s = await fresh();
  assert.equal(s.checkoutSession.id, token);
  const order = s.placeOrder(form(), token);
  assert.equal(order.total, 20800);
  assert.equal(s.placeOrder(form(), token), null);
  assert.deepEqual(s.cart, { onion: 1 });
  assert.equal(s.orders.length, 1);
  assert.equal(sessionStorage.getItem("grove.v1.checkout"), null);
  assert.ok(
    !JSON.stringify([...localStorage.values.values()]).includes(
      "010-0000-0000",
    ),
  );
  assert.ok(
    !JSON.stringify([...localStorage.values.values()]).includes("예시시"),
  );
});

test("바로 구매 새로고침 복구, 장바구니 보존, 취소된 세션 무효화", async () => {
  setup();
  let s = await fresh();
  s.add("onion", 1);
  s.changeQty("detail", "tomato", 1);
  assert.ok(s.startCheckout("tomato"));
  const token = s.checkoutSession.id;
  s = await fresh();
  assert.deepEqual(s.checkoutItems(), { tomato: 2 });
  const order = s.placeOrder(form(), token);
  assert.equal(order.total, 20800);
  assert.deepEqual(s.cart, { onion: 1 });
  assert.ok(s.startCheckout("egg"));
  const second = s.checkoutSession.id;
  assert.notEqual(second, token);
  s.resetCheckout();
  assert.equal(s.placeOrder(form(), second), null);
  assert.deepEqual(s.checkoutItems(), {});
});

test("빈 주문과 주문 시작 후 변동된 장바구니 거부", async () => {
  setup();
  const s = await fresh();
  assert.equal(s.startCheckout(), false);
  assert.equal(s.startCheckout("bad"), false);
  s.add("tomato", 1);
  assert.ok(s.startCheckout());
  const id = s.checkoutSession.id;
  s.changeQty("cart", "tomato", 1);
  assert.equal(s.placeOrder(form(), id), null);
  assert.deepEqual(s.cart, { tomato: 2 });
});

test("이전 저장 데이터 호환 및 손상된 데이터 검증", async () => {
  setup({
    "grove.v1.cart": JSON.stringify({ tomato: 2, bad: 7, onion: 0, egg: 100 }),
    "grove.v1.wishes": JSON.stringify(["tomato", "tomato", "unknown"]),
    "grove.v1.orders": JSON.stringify([
      null,
      {},
      { id: "GT-OLD", items: { onion: 1 }, total: 6500, date: "2026-12-07" },
    ]),
    "grove.v1.member": JSON.stringify({ nickname: 4 }),
  });
  const s = await fresh();
  assert.deepEqual(s.cart, { tomato: 2 });
  assert.deepEqual([...s.selected], ["tomato"]);
  assert.deepEqual(s.wishes, ["tomato"]);
  assert.equal(s.orders[0].id, "GT-OLD");
  assert.equal(s.member, null);
});
