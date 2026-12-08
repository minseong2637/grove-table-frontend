// Demo checkout validation. No actual payment or personal data is persisted.
export const paymentMethods = ["신용·체크카드", "간편결제", "무통장입금"];
export const sampleFields = Object.freeze({
  name: "예시 고객",
  phone: "010-0000-0000",
  zip: "00000",
  address: "예시시 예시로 1",
  detail: "예시동 101호",
  memo: "문 앞에 놓아주세요",
});

export function validateCheckout(form) {
  const read = (key) => String(form?.get(key) ?? "").trim();
  const errors = {};
  if (!read("name")) errors.name = "받는 분을 입력해 주세요.";
  if (!/^(?:\d{10,11}|\d{2,3}-\d{3,4}-\d{4})$/.test(read("phone")))
    errors.phone =
      "연락처는 숫자 10~11자리 또는 010-0000-0000 형식으로 입력해 주세요.";
  if (!/^\d{5}$/.test(read("zip")))
    errors.zip = "우편번호는 숫자 5자리로 입력해 주세요.";
  if (!read("address")) errors.address = "기본 주소를 입력해 주세요.";
  if (!paymentMethods.includes(read("method")))
    errors.method = "결제 수단을 선택해 주세요.";
  if (read("agree") !== "on") errors.agree = "가상 주문 동의를 확인해 주세요.";
  return errors;
}
