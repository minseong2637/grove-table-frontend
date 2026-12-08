// 라우트에 대응하는 화면 템플릿
import { A, categories, getCategory, products, lookup } from "./products.js";
import {
  readCatalogQuery,
  filterProducts,
  catalogLabel,
  sortOptions,
  productsForMode,
} from "./catalog.js";
import { money, esc, route } from "./utils.js";
import { icon, logo } from "./icons.js";
import { paymentMethods } from "./checkout.js";
import {
  cart,
  wishes,
  orders,
  member,
  selected,
  detailQty,
  checkoutSession,
  checkoutItems,
  checkoutDraft,
  count,
  lines,
  totals,
  chosen,
} from "./store.js";
const $ = (selector) => document.querySelector(selector);
import {
  grid,
  section,
  empty,
  filters,
  qty,
  summary,
  field,
} from "./components.js";

function home() {
  return `<div class="wrap"><section class="hero"><div class="hero-copy"><div class="eyebrow">● FRESH FROM NATURE</div><h1>매일 만나는<br>신선한 식재료</h1><p>자연의 신선함을, 매일의 식탁으로.<br>좋은 식재료를 한곳에서 편리하게 만나보세요.</p><div class="actions"><a class="btn-g" href="#catalog">쇼핑하기 →</a><a class="btn-o" href="#catalog?mode=best">베스트 상품</a></div></div><img src="${A}01_hero.jpg" width="332" height="207" fetchpriority="high" decoding="async" alt="신선한 채소가 담긴 바구니"></section><section class="section"><div class="section-head"><div><h2>카테고리별 쇼핑</h2><p>오늘 필요한 식재료를 한눈에 찾아보세요.</p></div><a href="#catalog">전체 카테고리 →</a></div><div class="cats">${categories.map((c) => `<a class="cat" href="#catalog?cat=${c.id}"><img src="${c.icon}" width="104" height="104" alt="" decoding="async">${c.name}</a>`).join("")}</div></section>${section("지금 가장 인기 있는 상품", "고객들이 많이 찾는 신선한 식재료를 만나보세요.", productsForMode("best"), "#catalog?mode=best")}<section class="section campaign"><div><div class="eyebrow">SEASONAL MARKET</div><h2>제철 식재료 특별 기획전</h2><p>지금 가장 맛있는 계절의 신선함을 식탁으로.</p><a class="btn-g" href="#catalog?mode=season">기획전 보기 →</a></div><img src="${A}02_seasonal.webp" width="294" height="111" loading="lazy" decoding="async" alt="제철 채소 모음"></section>${section("새롭게 입고된 식재료", "오늘의 신선한 소식을 놓치지 마세요.", productsForMode("new"), "#catalog?mode=new")}<section class="section benefits">${[
    ["truck", "신선 배송", "식재료에 맞춘 신선한 배송"],
    ["shield", "품질 정보", "원산지와 상품 정보를 확인"],
    ["headset", "편리한 쇼핑", "상품 탐색부터 주문까지"],
  ]
    .map(
      ([i, t, d]) =>
        `<div class="benefit">${icon(i)}<div><strong>${t}</strong><small>${d}</small></div></div>`,
    )
    .join("")}</section></div>`;
}

function catalog() {
  const query = readCatalogQuery(route().params);
  const list = filterProducts(query);
  const label = esc(catalogLabel(query));
  const { sort } = query;
  return `<div class="wrap page"><div class="crumb"><a href="#home">홈</a> / 상품 목록</div><h1 class="page-title">${label}</h1><div class="layout"><aside class="surface desktop-filter">${filters()}</aside><div class="catalog"><div class="catalog-toolbar"><span>총 <strong>${list.length}</strong>개 상품</span><button class="btn-o mobile-filter" data-action="filter" aria-haspopup="dialog" aria-controls="panel" aria-expanded="false">${icon("filter")} 필터</button><select id="sort" aria-label="상품 정렬">${sortOptions
    .map(
      ({ id, label }) =>
        `<option value="${id}" ${id === sort ? "selected" : ""}>${label}</option>`,
    )
    .join(
      "",
    )}</select></div>${list.length ? grid(list) : empty("조건에 맞는 상품이 없습니다.", "검색어나 필터를 변경해 보세요.")}<div class="text-center mt-4"><span class="btn-g" aria-current="page">1</span></div></div></div></div>`;
}

function detail(id) {
  const p = lookup(id);
  if (!p)
    return `<div class="wrap page">${empty("상품을 찾을 수 없습니다.", "상품 목록을 확인해 주세요.", 1)}</div>`;
  return `<div class="wrap page"><div class="crumb"><a href="#home">홈</a> / <a href="#catalog?cat=${p.categoryId}">${getCategory(p.categoryId).name}</a> / ${p.name}</div><div class="detail-grid"><div><img class="detail-image" src="${p.image}" width="${p.imageWidth}" height="${p.imageHeight}" fetchpriority="high" decoding="async" alt="${p.name}"><p class="small-note mt-2">상품 사진은 디자인용 예시 이미지입니다.</p></div><div class="detail-info"><div class="eyebrow">${p.origin} · 신선식품</div><h1>${p.name} ${p.weight}</h1><div class="prices"><span class="discount">${p.discount}%</span><span class="price">${money(p.price)}</span><span class="old">${money(p.originalPrice)}</span></div><dl class="facts"><dt>원산지</dt><dd>${p.origin}</dd><dt>상품 구성</dt><dd>${p.weight}</dd><dt>보관 방법</dt><dd>${p.storage}</dd><dt>배송비</dt><dd>3,000원 (가상 주문)</dd></dl><div class="between"><strong>수량</strong>${qty(p.id, detailQty, "detail")}</div><div class="between"><strong>총 상품 금액</strong><span class="price" style="color:var(--green)">${money(p.price * detailQty)}</span></div><div class="actions"><button class="btn-o" data-action="add-detail" data-id="${p.id}">장바구니 담기</button><button class="btn-g" data-action="buy" data-id="${p.id}">바로 구매</button></div><button class="btn-o mt-3" data-action="wish" data-id="${p.id}" aria-pressed="${wishes.includes(p.id)}">${wishes.includes(p.id) ? "찜 해제" : "찜하기"}</button></div></div><section class="section surface"><h2>상품 상세</h2><p>${p.description}</p><p>원산지: ${p.origin} · 구성: ${p.weight}</p><p class="small-note">가상의 상품 정보이며 실제 판매 상품이 아닙니다.</p></section>${section("함께 구매하기 좋은 상품", "추천 식재료", products.filter((x) => x.id !== p.id).slice(0, 4), "#catalog")}</div>`;
}

function cartPage() {
  const ids = Object.keys(cart);
  return `<div class="wrap page"><div class="crumb"><a href="#home">홈</a> / 장바구니</div><h1 class="page-title">장바구니</h1><p class="small-note">장바구니 → 주문/결제 → 주문완료</p>${
    ids.length
      ? `<div class="summary-layout"><div class="surface"><div class="between"><label><input type="checkbox" id="all-select" ${ids.every((id) => selected.has(id)) ? "checked" : ""}> 전체 선택 (${ids.filter((id) => selected.has(id)).length}/${ids.length})</label><button class="remove" data-action="delete-selected" ${selected.size ? "" : "disabled"}>선택 삭제</button></div>${lines(
          cart,
        )
          .map(
            ({ p, q }) =>
              `<article class="cart-line"><input type="checkbox" data-select="${p.id}" aria-label="${p.name} 선택" ${selected.has(p.id) ? "checked" : ""}><a href="#product/${p.id}"><img src="${p.image}" width="${p.imageWidth}" height="${p.imageHeight}" decoding="async" alt="${p.name}"></a><div class="item-copy"><a href="#product/${p.id}"><strong>${p.name}</strong></a><small>${p.origin} · ${p.weight}</small><div><strong>${money(p.price * q)}</strong></div></div>${qty(p.id, q, "cart")}<button class="remove" data-action="delete" data-id="${p.id}">삭제</button></article>`,
          )
          .join(
            "",
          )}<a class="btn-o mt-3" href="#catalog">쇼핑 계속하기</a></div>${summary(chosen(), "주문하기")}</div>`
      : empty("장바구니가 비어 있습니다.", "원하는 식재료를 담아보세요.")
  }</div>`;
}

function checkout() {
  const items = checkoutItems();
  if (!lines(items).length)
    return `<div class="wrap page">${empty("주문할 상품이 없습니다.", "장바구니에서 상품을 선택해 주세요.", 1)}</div>`;
  return `<div class="wrap page"><div class="crumb">홈 / 주문 및 결제</div><h1 class="page-title">주문 / 결제</h1><p class="notice">포트폴리오용 가상 주문입니다. 실제 이름, 연락처, 주소, 카드 정보는 입력하지 마세요. 예시 정보를 사용하세요.</p><div class="summary-layout"><form id="checkout-form" data-token="${esc(checkoutSession.id)}"><p id="checkout-error" class="checkout-error" role="alert" hidden></p><section class="surface mb-4"><h2>배송 정보</h2><button type="button" class="btn-o mb-3" data-action="sample">예시 배송 정보 채우기</button>${field("받는 분", "name", "예시 고객")}${field("연락처", "phone", "010-0000-0000", "tel")}${field("우편번호", "zip", "00000")}${field("기본 주소", "address", "예시시 예시로 1")}${field("상세 주소", "detail", "예시동 101호", "text", false)}${field("배송 요청사항", "memo", "문 앞에 놓아주세요", "text", false)}</section><section class="surface mb-4"><h2>주문 상품</h2>${lines(
    items,
  )
    .map(
      ({ p, q }) =>
        `<div class="between"><span>${p.name} × ${q}</span><strong>${money(p.price * q)}</strong></div>`,
    )
    .join(
      "",
    )}</section><section class="surface"><h2>결제 수단 (시뮬레이션)</h2>${paymentMethods.map((m, i) => `<label class="radio-choice"><input type="radio" name="method" value="${m}" ${i === 0 ? "checked" : ""}>${m}</label>`).join("")}<label class="mt-3"><input type="checkbox" name="agree" required> 가상 주문임을 확인하고 주문에 동의합니다.</label></section></form>${summary(items, "가상 주문 완료", "checkout-form")}</div></div>`;
}

function complete() {
  const id = route().params.get("id");
  const o = orders.find((x) => x.id === id);
  if (!o)
    return `<div class="wrap page">${empty("주문 내역이 없습니다.", "상품을 선택하고 주문을 진행해 주세요.", 1)}</div>`;
  return `<div class="wrap page"><div class="success">${icon("check")}<h1>주문이 완료되었습니다.</h1><p>GROVE TABLE을 이용해 주셔서 감사합니다.</p><p>주문번호 ${esc(o.id)}</p><div class="surface"><h2>주문 내역</h2>${lines(
    o.items,
  )
    .map(({ p, q }) => `<p>${p.name} × ${q}</p>`)
    .join(
      "",
    )}<h3>총 결제금액 ${money(o.total)}</h3><p>가상 주문 · 배송 및 결제는 실제로 진행되지 않습니다.</p></div><div class="actions justify-content-center"><a class="btn-o" href="#account">주문 내역 보기</a><a class="btn-g" href="#home">쇼핑 계속하기</a></div></div></div>`;
}

function login() {
  return `<div class="wrap page"><h1 class="page-title text-center">로그인 / 회원가입</h1><p class="notice">실제 회원 인증 없이 체험용 닉네임만 저장합니다. 개인정보 또는 실제 비밀번호를 입력하지 마세요.</p><div class="auth">${["로그인", "회원가입"].map((label) => `<form class="surface" data-form="login"><h2>${label}</h2><label class="field">체험용 닉네임<input name="nickname" required maxlength="24" placeholder="예시 고객" autocomplete="off"></label><button class="btn-g w100">${label === "로그인" ? "체험 로그인" : "체험 회원가입"}</button></form>`).join("")}</div></div>`;
}

function account() {
  const tab = route().params.get("tab");
  const ws = products.filter((x) => wishes.includes(x.id));
  return `<div class="wrap page"><div class="crumb">홈 / 마이페이지</div><h1 class="page-title">마이페이지</h1><div class="account-grid"><aside class="surface account-nav"><h2>나의 쇼핑</h2><a href="#account">주문 내역</a><a href="#account?tab=wish">찜한 상품</a><a href="#login">회원 정보</a>${member ? '<button class="btn-o" data-action="logout">로그아웃</button>' : ""}</aside><div class="account-body"><div class="surface mb-4"><h2>안녕하세요, ${esc(member?.nickname || "고객")}님</h2><p>주문 내역과 관심 상품을 확인하세요.</p></div>${
    tab === "wish"
      ? ""
      : `<section class="surface mb-4"><h2>최근 주문 내역</h2>${
          orders.length
            ? orders
                .map(
                  (o) =>
                    `<div class="order-card"><strong>${esc(o.id)}</strong><p>${lines(
                      o.items,
                    )
                      .map(({ p, q }) => `${p.name} × ${q}`)
                      .join(
                        " / ",
                      )}</p><p>${money(o.total)} · 가상 주문</p><a class="btn-o" href="#complete?id=${encodeURIComponent(o.id)}">주문 상세 보기</a></div>`,
                )
                .join("")
            : "<p>아직 주문 내역이 없습니다.</p>"
        }</section>`
  }<section><div class="section-head"><h2>찜한 상품</h2></div>${ws.length ? grid(ws) : empty("찜한 상품이 없습니다.", "마음에 드는 상품의 하트를 선택해 주세요.")}</section></div></div></div>`;
}

function about() {
  return `<div class="wrap page"><div class="surface"><div class="eyebrow">FRESH FROM NATURE</div><h1 class="page-title">자연의 신선함을, 매일의 식탁으로.</h1><p>GROVE TABLE은 종합 식자재 쇼핑몰을 주제로 제작한 이커머스 포트폴리오입니다.</p><h2>이용 안내</h2><p>상품 가격, 원산지, 배송 정보는 기획용 예시입니다. 실제 판매, 배송, 결제, 회원 인증은 제공하지 않습니다. 장바구니와 찜한 상품, 주문 기록은 현재 브라우저에만 저장됩니다.</p><a class="btn-g" href="#catalog">상품 둘러보기</a></div></div>`;
}
export {
  home,
  catalog,
  detail,
  cartPage,
  checkout,
  complete,
  login,
  account,
  about,
};
