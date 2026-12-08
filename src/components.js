// 공통 헤더·푸터·상품 카드·필터·주문 요약
import { categories, lookup } from "./products.js";
import { readCatalogQuery, priceBands, origins } from "./catalog.js";
import { money, esc, route } from "./utils.js";
import { icon, logo } from "./icons.js";
import {
  cart,
  wishes,
  orders,
  member,
  selected,
  detailQty,
  checkoutDraft,
  count,
  lines,
  totals,
  chosen,
} from "./store.js";
const $ = (selector) => document.querySelector(selector);

function header() {
  const r = route();
  $("#header").innerHTML =
    `<div class="announce">오늘도 신선하게, GROVE TABLE과 함께하세요.</div><div class="wrap"><div class="utility"><span>신선한 식재료를 매일의 식탁으로</span><span><a href="#login">${member ? "회원 정보" : "로그인 · 회원가입"}</a><a href="#about">고객 안내</a></span></div><div class="mast"><button class="icon-btn hamb" data-action="menu" aria-label="메뉴 열기" aria-haspopup="dialog" aria-controls="panel" aria-expanded="false">${icon("menu")}</button>${logo()}<form class="search" id="search-form" role="search" aria-label="상품 검색"><input name="q" aria-label="상품 검색" placeholder="어떤 식재료를 찾으시나요?" value="${esc(r.params.get("q") || "")}"><button class="icon-btn" aria-label="검색">${icon("search")}</button></form><div class="head-actions"><a class="icon-btn account" href="#account" aria-label="마이페이지">${icon("user")}<span class="label">마이페이지</span></a><a class="icon-btn" href="#account?tab=wish" aria-label="찜한 상품">${icon("heart")}</a><a class="icon-btn" href="#cart" aria-label="장바구니 ${count()} 개">${icon("cart")}<span class="count" aria-hidden="true">${count()}</span></a></div></div></div><div class="navline"><nav class="wrap navlinks" aria-label="주요 메뉴"><button class="btn-g category-button" data-action="menu" aria-haspopup="dialog" aria-controls="panel" aria-expanded="false">${icon("menu")} 전체 카테고리</button><a href="#catalog?mode=best">베스트</a><a href="#catalog?mode=new">신상품</a><a href="#catalog?mode=sale">할인특가</a><a href="#catalog?mode=season">기획전</a><a class="seasonal-link" href="#catalog?mode=season">제철 식재료</a><a class="about-link" href="#about">그로브테이블 소개</a></nav></div>`;
}

function footer() {
  $("#footer").innerHTML =
    `<div class="wrap"><div class="foot-grid"><div>${logo()}<p>자연의 신선함을, 매일의 식탁으로.</p><p>그로브테이블은 포트폴리오용 가상 식자재 브랜드입니다.</p></div><div><h2>쇼핑 안내</h2><p><a href="#about">배송 및 교환 안내</a></p><p><a href="#account">주문 내역 확인</a></p></div><div><h2>그로브테이블</h2><p><a href="#about">브랜드 소개 및 이용 안내</a></p><p>실제 판매·결제는 진행되지 않습니다.</p></div></div><div class="footnote">© 2026 GROVE TABLE. Portfolio demo.</div></div>`;
}

const card = (p) =>
  `<article class="product"><div class="photo"><a href="#product/${p.id}" aria-label="${p.name} 상세"><img src="${p.image}" data-product-id="${p.id}" alt="${p.name}" width="${p.imageWidth}" height="${p.imageHeight}" loading="lazy" decoding="async"></a>${p.originalPrice > p.price ? '<span class="sale-badge">특가</span>' : ""}<button class="heart ${wishes.includes(p.id) ? "on" : ""}" data-action="wish" data-id="${p.id}" aria-label="${p.name} ${wishes.includes(p.id) ? "찜 해제" : "찜하기"}" aria-pressed="${wishes.includes(p.id)}">${icon("heart")}</button></div><div class="origin">${p.origin} · ${p.weight}</div><a class="name" href="#product/${p.id}">${p.name}</a><div class="prices"><span class="discount">${p.discount}%</span><span class="price">${money(p.price)}</span><span class="old">${money(p.originalPrice)}</span></div><button class="btn-o" data-action="add" data-id="${p.id}">장바구니 담기</button></article>`;
const grid = (ps) => `<div class="products">${ps.map(card).join("")}</div>`;
const section = (title, desc, ps, link) =>
  `<section class="section"><div class="section-head"><div><h2>${title}</h2><p>${desc}</p></div><a href="${link}">전체보기 →</a></div>${grid(ps)}</section>`;
const empty = (title, desc, level = 2) =>
  `<div class="empty"><h${level}>${title}</h${level}><p>${desc}</p><a class="btn-g" href="#catalog">상품 둘러보기</a></div>`;

const filters = () => {
  const p = readCatalogQuery(route().params);
  return `<form class="filter-form" data-form="filter"><fieldset><legend>카테고리</legend><label><input type="radio" name="cat" value="" ${p.cat === "" ? "checked" : ""}> 전체 상품</label>${categories.map((c) => `<label><input type="radio" name="cat" value="${c.id}" ${p.cat === c.id ? "checked" : ""}> ${c.name}</label>`).join("")}</fieldset><fieldset><legend>가격대</legend>${priceBands
    .map(
      ({ id, label }) =>
        `<label><input type="checkbox" name="price" value="${id}" ${p.price.includes(id) ? "checked" : ""}> ${label}</label>`,
    )
    .join(
      "",
    )}</fieldset><fieldset><legend>원산지</legend>${origins.map((o) => `<label><input type="checkbox" name="origin" value="${o}" ${p.origin.includes(o) ? "checked" : ""}> ${o}</label>`).join("")}</fieldset><div class="actions"><button type="button" class="btn-o" data-action="reset-filter">초기화</button><button class="btn-g">상품 보기</button></div></form>`;
};

const qty = (id, n, scope) =>
  `<div class="qty" role="group" aria-label="수량 선택"><button data-action="qty" data-scope="${scope}" data-id="${id}" data-delta="-1" aria-label="${scope === "cart" ? lookup(id)?.name + " " : ""}수량 감소" ${n <= 1 ? "disabled" : ""}>−</button><span>${n}</span><button data-action="qty" data-scope="${scope}" data-id="${id}" data-delta="1" aria-label="${scope === "cart" ? lookup(id)?.name + " " : ""}수량 증가" ${n >= 99 ? "disabled" : ""}>+</button></div>`;

const summary = (items, label, form = "") => {
  const x = totals(items);
  return `<aside class="surface summary"><h2>주문 금액</h2><div class="between"><span>상품 금액</span><strong>${money(x.sub)}</strong></div><div class="between"><span>배송비</span><strong>${money(x.ship)}</strong></div><hr><div class="between"><strong>총 결제 금액</strong><strong class="total">${money(x.total)}</strong></div><button class="btn-g" ${form ? `form="${form}" type="submit"` : 'data-action="checkout"'} ${!x.sub ? "disabled" : ""}>${label}</button></aside>`;
};

const field = (label, name, placeholder = "", type = "text", required = true) =>
  `<label class="field">${label}<input type="${type}" name="${name}" ${name === "zip" ? 'inputmode="numeric" maxlength="5"' : ""} placeholder="${placeholder}" ${required ? "required" : ""} value="${esc(checkoutDraft[name] || "")}" autocomplete="off"></label>`;
export {
  header,
  footer,
  card,
  grid,
  section,
  empty,
  filters,
  qty,
  summary,
  field,
};
