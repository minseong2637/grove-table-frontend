// Entry point: routing, rendering and event handlers.
import { categories } from "./products.js";
import {
  readCatalogQuery,
  catalogUrl,
  updateCatalogFilters,
} from "./catalog.js";
import { route, money } from "./utils.js";
import { captureFocus, restoreFocus } from "./focus.js";
import { validateCheckout } from "./checkout.js";
import {
  cart,
  selected,
  checkoutDraft,
  detailQty,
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
  sampleAddress,
  resetDetailQty,
  placeOrder,
  chosen,
  totals,
} from "./store.js";
import { header, footer, filters, empty } from "./components.js";
import {
  home,
  catalog,
  detail,
  cartPage,
  checkout,
  complete,
  login,
  account,
  about,
} from "./pages.js";

const $ = (selector) => document.querySelector(selector);
const main = $("#main");
const panel = $("#panel");
let toastTimer;
let previousPath = route().path;
let panelOpener = null;
let announceTimer;
if (previousPath !== "checkout") resetCheckout();

function render(scroll = false) {
  const focus = scroll ? null : captureFocus();
  const { path } = route();
  header();
  footer();
  const pages = {
    home,
    catalog,
    cart: cartPage,
    checkout,
    complete,
    login,
    account,
    about,
  };
  main.innerHTML = path.startsWith("product/")
    ? detail(path.split("/")[1])
    : Object.hasOwn(pages, path)
      ? pages[path]()
      : `<div class="wrap page">${empty("페이지를 찾을 수 없습니다.", "홈에서 다시 시작하세요.", 1)}</div>`;
  const heading = main.querySelector("h1");
  document.title =
    path === "home"
      ? "GROVE TABLE | 신선한 식재료 쇼핑몰"
      : `${heading?.textContent || "쇼핑"} | GROVE TABLE`;
  const selectBox = $("#all-select");
  if (selectBox)
    selectBox.indeterminate =
      selected.size > 0 && selected.size < Object.keys(cart).length;
  if (scroll) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } else restoreFocus(focus);
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}
function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 2200);
}
function announce(message) {
  const element = $("#a11y-status");
  clearTimeout(announceTimer);
  element.textContent = "";
  announceTimer = setTimeout(() => (element.textContent = message), 30);
}
function showPanel(kind, opener) {
  panelOpener = opener;
  opener.setAttribute("aria-expanded", "true");
  panel.dataset.kind = kind;
  panel.innerHTML = `<div class="dialog-head"><h2 id="panel-title">${kind === "menu" ? "전체 카테고리" : "상품 필터"}</h2><button class="icon-btn" data-action="close" aria-label="닫기" autofocus>✕</button></div>${kind === "menu" ? `<nav class="drawer-links" aria-label="전체 카테고리"><a href="#catalog">전체 상품 <span>›</span></a>${categories.map((c) => `<a href="#catalog?cat=${c.id}">${c.name}<span>›</span></a>`).join("")}<a href="#login">로그인 / 회원가입 <span>›</span></a><a href="#account">마이페이지 <span>›</span></a></nav>` : filters()}`;
  panel.showModal();
}
function updateFilters(form) {
  const query = readCatalogQuery(route().params);
  const next = updateCatalogFilters(
    query,
    form ? new FormData(form) : undefined,
  );
  if (panel.open) panel.close();
  go(catalogUrl(next));
}

panel.addEventListener("close", () => {
  panelOpener?.setAttribute("aria-expanded", "false");
  if (panelOpener?.isConnected && route().path === previousPath)
    panelOpener.focus({ preventScroll: true });
  panelOpener = null;
});
$("#skip-main").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) {
    if (panel.open && event.target.closest("a")) panel.close();
    return;
  }
  const { action, id, scope, delta } = button.dataset;
  switch (action) {
    case "menu":
    case "filter":
      showPanel(action, button);
      break;
    case "close":
      panel.close();
      break;
    case "reset-filter":
      updateFilters();
      break;
    case "wish": {
      const active = toggleWish(id);
      render();
      toast(active ? "찜한 상품에 추가했습니다." : "찜을 해제했습니다.");
      break;
    }
    case "add":
    case "add-detail": {
      const result = add(id, action === "add" ? 1 : detailQty);
      render();
      toast(
        result.limitReached
          ? result.added
            ? `${result.added}개를 담았습니다. 상품별 최대 99개까지 가능합니다.`
            : "이미 최대 수량(99개)을 담았습니다."
          : result.added
            ? "장바구니에 담았습니다."
            : "상품을 담을 수 없습니다.",
      );
      break;
    }
    case "buy":
      if (startCheckout(id)) go("#checkout");
      else toast("주문할 상품을 확인해 주세요.");
      break;
    case "qty":
      if (changeQty(scope, id, Number(delta))) {
        render();
        announce(`현재 수량 ${scope === "detail" ? detailQty : cart[id]}개`);
      }
      break;
    case "delete":
      if (remove(id)) {
        render();
        toast("상품을 삭제했습니다.");
      }
      break;
    case "delete-selected": {
      const deleted = removeSelected();
      if (deleted) {
        render();
        toast(`선택한 상품 ${deleted}종을 삭제했습니다.`);
      } else toast("삭제할 상품을 선택해 주세요.");
      break;
    }
    case "checkout":
      if (startCheckout()) go("#checkout");
      else toast("주문할 상품을 선택해 주세요.");
      break;
    case "sample":
      sampleAddress();
      for (const [name, value] of Object.entries(checkoutDraft)) {
        const field = $("#checkout-form")?.elements.namedItem(name);
        if (field) field.value = value;
      }
      const error = $("#checkout-error");
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
      for (const field of $("#checkout-form").querySelectorAll(
        "[aria-invalid]",
      )) {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
      }
      toast("예시 배송 정보를 입력했습니다.");
      break;
    case "logout":
      setMember(null);
      render();
      toast("로그아웃했습니다.");
      break;
  }
});

document.addEventListener("input", (event) => {
  if (
    event.target.closest("#checkout-form") &&
    event.target.hasAttribute("aria-invalid")
  ) {
    event.target.removeAttribute("aria-invalid");
    event.target.removeAttribute("aria-describedby");
    const error = $("#checkout-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
  }
});
document.addEventListener("change", (event) => {
  const element = event.target;
  if (element.id === "sort") {
    const query = readCatalogQuery(route().params);
    go(catalogUrl({ ...query, sort: element.value }));
  } else if (element.id === "all-select") {
    selectAll(element.checked);
    render();
    announce(
      `선택 상품 ${selected.size}종. 총 결제 금액 ${money(totals(chosen()).total)}`,
    );
  } else if (element.dataset.select) {
    selectItem(element.dataset.select, element.checked);
    render();
    announce(
      `선택 상품 ${selected.size}종. 총 결제 금액 ${money(totals(chosen()).total)}`,
    );
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  event.preventDefault();
  if (form.id === "search-form") {
    go(catalogUrl(readCatalogQuery(new FormData(form))));
  } else if (form.dataset.form === "filter") {
    updateFilters(form);
  } else if (form.dataset.form === "login") {
    setMember({
      nickname: new FormData(form).get("nickname").trim() || "고객",
    });
    go("#account");
  } else if (form.id === "checkout-form") {
    if (route().path !== "checkout" || !form.isConnected) return;
    const data = new FormData(form);
    const errors = validateCheckout(data);
    for (const field of form.querySelectorAll("[aria-invalid]")) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
    const first = Object.keys(errors)[0];
    const errorBox = $("#checkout-error");
    if (first) {
      errorBox.textContent = errors[first];
      errorBox.hidden = false;
      const field = form.elements.namedItem(first);
      const target = field?.focus ? field : field?.[0];
      target?.setAttribute("aria-invalid", "true");
      target?.setAttribute("aria-describedby", "checkout-error");
      target?.focus();
      return;
    }
    const button = document.querySelector('button[form="checkout-form"]');
    if (button) button.disabled = true;
    const order = placeOrder(data, form.dataset.token);
    if (order) go("#complete?id=" + encodeURIComponent(order.id));
    else {
      render();
      toast("주문 정보를 확인하고 다시 진행해 주세요.");
    }
  }
});

window.addEventListener("hashchange", () => {
  if (panel.open) panel.close();
  const nextPath = route().path;
  if (previousPath === "checkout" && nextPath !== "checkout") resetCheckout();
  previousPath = nextPath;
  resetDetailQty();
  render(true);
});
render();
