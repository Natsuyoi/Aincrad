module.exports = function page({ op, tag, prompt }) {
  if (location.origin !== "https://muse.ai" || location.pathname !== "/")
    return "login";
  const chat = document.querySelector("#hatch-chat-scroll");
  const box = document.querySelector('textarea[aria-label="消息"]');
  if (!chat || !box)
    return document.querySelector("input[type=email],input[type=tel]") ||
      /登录或|Log in|Sign in/.test(document.body?.innerText || "")
      ? "login"
      : "loading";
  if (op === "read") {
    if (document.querySelector('button[aria-label="停止"]')) return "";
    const list = [...chat.querySelectorAll("p")]
      .map((p) =>
        p.innerText
          .trim()
          .replace(/完毕[。.!！]$/, "完毕")
          .replace(/^(AS[a-f0-9]{10})[：:\s]+/, "$1 "),
      )
      .filter(
        (x) =>
          x.startsWith(tag + " ") &&
          x.endsWith("完毕") &&
          x.length < 4500 &&
          !x.includes("Aincrad 独立请求。"),
      );
    return list.length === 1 ? list[0] : "";
  }
  if (box.disabled || document.querySelector('button[aria-label="停止"]'))
    return "对话处理中";
  if (op === "probe") return box.value ? "有未发草稿" : "ready";
  if (!/^AS[a-f0-9]{10}$/.test(tag) || !prompt.includes(tag)) return "invalid";
  const text = prompt.replace(/\s+/g, " ");
  if (op === "stage") {
    if (box.value || chat.innerText.includes(tag)) return "busy";
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    ).set.call(box, text);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    return "staged";
  }
  const buttons = [...document.querySelectorAll("button")].filter(
    (b) =>
      (b.getAttribute("aria-label") || b.title || b.innerText || "").trim() ===
        "发送" &&
      b.getClientRects().length &&
      !b.disabled,
  );
  if (
    box.value !== text ||
    buttons.length !== 1 ||
    chat.innerText.includes(tag)
  )
    return "ambiguous";
  if (op === "check") return "matched";
  if (op === "send") {
    buttons[0].click();
    return "sent";
  }
  return "invalid";
};
