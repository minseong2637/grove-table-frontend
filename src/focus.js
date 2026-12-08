// Restore the control after a state-driven rerender; never add positive tabindex.
const controls = "a[href],button,input,select,textarea";
const visible = (element) =>
  element && !element.disabled && element.getClientRects().length > 0;
const signature = (element) =>
  JSON.stringify([
    element.tagName,
    element.id,
    element.getAttribute("href"),
    element.getAttribute("name"),
    element.getAttribute("value"),
    element.dataset.action,
    element.dataset.id,
    element.dataset.scope,
    element.dataset.delta,
    element.dataset.select,
  ]);
export function captureFocus(root = document) {
  const active = root.activeElement;
  if (!active?.matches(controls)) return null;
  const section = active.closest("#header,#main,#footer");
  if (!section) return null;
  const list = [...section.querySelectorAll(controls)];
  const key = signature(active);
  return {
    section: section.id,
    key,
    occurrence: list.filter((el) => signature(el) === key).indexOf(active),
    index: list.indexOf(active),
    action: active.dataset.action,
    id: active.dataset.id,
    scope: active.dataset.scope,
  };
}
export function restoreFocus(state, root = document) {
  if (!state) return;
  const section = root.getElementById(state.section);
  if (!section) return;
  const list = [...section.querySelectorAll(controls)];
  let target = list.filter((el) => signature(el) === state.key)[
    state.occurrence
  ];
  // At quantity bounds, continue from the other enabled quantity button.
  if (!visible(target) && state.action === "qty") {
    target = list.find(
      (el) =>
        visible(el) &&
        el.dataset.action === "qty" &&
        el.dataset.id === state.id &&
        el.dataset.scope === state.scope,
    );
  }
  if (!visible(target)) {
    target =
      list.slice(state.index).find(visible) ??
      list.slice(0, state.index).reverse().find(visible) ??
      root.getElementById("main");
  }
  target?.focus({ preventScroll: true });
}
