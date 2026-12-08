// 쇼핑 상태 관리. 기존 저장 키와 상품 ID를 유지합니다.
import { lookup } from "./products.js";
import { sampleFields, validateCheckout } from "./checkout.js";

const PREFIX = "grove.v1.";
const MAX_QTY = 99;
function load(key, fallback, storage = "localStorage") {
  try {
    return JSON.parse(globalThis[storage].getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value, storage = "localStorage") {
  try {
    globalThis[storage].setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* Prefer a usable in-memory demo if storage is unavailable. */
  }
}
function clear(key, storage = "sessionStorage") {
  try {
    globalThis[storage].removeItem(PREFIX + key);
  } catch {}
}
function validItems(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      ([id, q]) => lookup(id) && Number.isInteger(q) && q >= 1 && q <= MAX_QTY,
    ),
  );
}

let cart = validItems(load("cart", {}));
let wishes = load("wishes", []);
wishes = Array.isArray(wishes)
  ? [...new Set(wishes.filter((id) => lookup(id)))]
  : [];
let orders = load("orders", []);
orders = Array.isArray(orders)
  ? orders
      .filter(
        (o) =>
          o &&
          typeof o.id === "string" &&
          Number.isFinite(o.total) &&
          o.total > 0 &&
          Object.keys(validItems(o.items)).length,
      )
      .map((o) => ({ ...o, items: validItems(o.items) }))
  : [];
let member = load("member", null);
if (!member || typeof member.nickname !== "string") member = null;
const savedSelection = load("selection", null);
let selected = new Set(
  (Array.isArray(savedSelection) ? savedSelection : Object.keys(cart)).filter(
    (id) => Object.hasOwn(cart, id),
  ),
);
let detailQty = 1;
let checkoutDraft = {};
const recovered = load("checkout", null, "sessionStorage");
let checkoutSession =
  recovered &&
  typeof recovered.id === "string" &&
  ["cart", "direct"].includes(recovered.kind) &&
  Object.keys(validItems(recovered.items)).length &&
  !orders.some((order) => order.id === recovered.id)
    ? {
        id: recovered.id,
        kind: recovered.kind,
        items: validItems(recovered.items),
      }
    : null;
let serial = 0;

const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
const saveSelection = () => save("selection", [...selected]);
const saveCart = () => {
  save("cart", cart);
  saveSelection();
};
const clampQty = (n) => Math.max(1, Math.min(MAX_QTY, n));

function add(id, q) {
  if (!lookup(id) || !Number.isInteger(q) || q < 1)
    return { added: 0, quantity: 0, limitReached: false };
  const before = cart[id] || 0;
  const quantity = clampQty(before + q);
  const added = quantity - before;
  if (added > 0) {
    cart[id] = quantity;
    selected.add(id);
    saveCart();
  }
  return { added, quantity, limitReached: added < q };
}

function remove(id) {
  if (!Object.hasOwn(cart, id)) return false;
  delete cart[id];
  selected.delete(id);
  saveCart();
  return true;
}

function removeSelected() {
  const ids = [...selected].filter((id) => Object.hasOwn(cart, id));
  ids.forEach((id) => {
    delete cart[id];
    selected.delete(id);
  });
  saveCart();
  return ids.length;
}

function changeQty(scope, id, delta) {
  if (!lookup(id) || !Number.isInteger(delta)) return false;
  if (scope === "detail") {
    const qty = clampQty(detailQty + delta);
    if (qty === detailQty) return false;
    detailQty = qty;
    return true;
  }
  if (scope !== "cart" || !Object.hasOwn(cart, id)) return false;
  const qty = clampQty(cart[id] + delta);
  if (qty === cart[id]) return false;
  cart[id] = qty;
  saveCart();
  return true;
}

function selectAll(checked) {
  selected = new Set(checked ? Object.keys(cart) : []);
  saveSelection();
}
function selectItem(id, checked) {
  if (!Object.hasOwn(cart, id)) return;
  checked ? selected.add(id) : selected.delete(id);
  saveSelection();
}
function toggleWish(id) {
  if (!lookup(id)) return false;
  wishes = wishes.includes(id)
    ? wishes.filter((x) => x !== id)
    : [...wishes, id];
  save("wishes", wishes);
  return wishes.includes(id);
}
function setMember(value) {
  member = value;
  save("member", member);
}
function resetDetailQty() {
  detailQty = 1;
}
function sampleAddress() {
  checkoutDraft = { ...sampleFields };
}
function resetCheckout() {
  checkoutSession = null;
  checkoutDraft = {};
  clear("checkout");
}
function lines(items) {
  return Object.entries(validItems(items)).map(([id, q]) => ({
    p: lookup(id),
    q,
  }));
}
const totals = (items) => {
  const sub = lines(items).reduce((s, x) => s + x.p.price * x.q, 0);
  const ship = sub ? 3000 : 0;
  return { sub, ship, total: sub + ship };
};
const chosen = () =>
  Object.fromEntries(Object.entries(cart).filter(([id]) => selected.has(id)));
function newOrderId() {
  const unique =
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + "-" + ++serial;
  return "GT-" + unique.toUpperCase();
}
function startCheckout(id = null) {
  if (id !== null && !lookup(id)) {
    resetCheckout();
    return false;
  }
  const items = id === null ? chosen() : { [id]: detailQty };
  if (!lines(items).length) {
    resetCheckout();
    return false;
  }
  checkoutSession = {
    id: newOrderId(),
    kind: id === null ? "cart" : "direct",
    items: { ...items },
  };
  checkoutDraft = {};
  // Only checkout items, kind and token survive reload in the current tab.
  save("checkout", checkoutSession, "sessionStorage");
  return true;
}
const checkoutItems = () => checkoutSession?.items ?? {};
function placeOrder(form, token) {
  if (!checkoutSession || token !== checkoutSession.id) return null;
  if (Object.keys(validateCheckout(form)).length) return null;
  if (orders.some((o) => o.id === token)) {
    resetCheckout();
    return null;
  }
  const { id, kind, items } = checkoutSession;
  if (!lines(items).length) {
    resetCheckout();
    return null;
  }
  if (
    kind === "cart" &&
    Object.entries(items).some(([key, q]) => cart[key] !== q)
  ) {
    resetCheckout();
    return null;
  }
  const order = {
    id,
    items: { ...items },
    total: totals(items).total,
    date: new Date().toISOString(),
  };
  // Consume checkout intent before any future event can submit it again.
  resetCheckout();
  orders = [order, ...orders];
  save("orders", orders);
  if (kind === "cart") {
    for (const key of Object.keys(items)) {
      delete cart[key];
      selected.delete(key);
    }
    saveCart();
  }
  return order;
}

export {
  cart,
  wishes,
  orders,
  member,
  selected,
  detailQty,
  checkoutDraft,
  checkoutSession,
  count,
  add,
  remove,
  removeSelected,
  changeQty,
  selectAll,
  selectItem,
  toggleWish,
  setMember,
  startCheckout,
  resetCheckout,
  checkoutItems,
  sampleAddress,
  resetDetailQty,
  saveCart,
  lines,
  totals,
  chosen,
  placeOrder,
};
