// IslandTodo HTML 原型 - 通用交互脚本（纯前端演示，不涉及真实数据持久化）

// 检测是否在 iframe 中（画廊预览模式），隐藏返回链接并修正布局
if (window.self !== window.top) {
  document.body.classList.add("embedded");
}

document.addEventListener("click", (event) => {
  const checkbox = event.target.closest(".checkbox");
  if (checkbox) {
    checkbox.classList.toggle("checked");
    checkbox.textContent = checkbox.classList.contains("checked") ? "✓" : "";
    const card = checkbox.closest(".task-card");
    if (card) card.classList.toggle("done", checkbox.classList.contains("checked"));
    return;
  }

  const seg = event.target.closest(".segmented button");
  if (seg) {
    const group = seg.closest(".segmented");
    group.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
    seg.classList.add("active");
    const target = seg.dataset.target;
    if (target) {
      document.querySelectorAll("[data-section]").forEach((sectionEl) => {
        const show = target === "all" || sectionEl.dataset.section === target;
        sectionEl.style.display = show ? "" : "none";
      });
    }
    return;
  }

  const header = event.target.closest(".section-header");
  if (header) {
    header.classList.toggle("collapsed");
    const list = header.nextElementSibling;
    if (list) list.style.display = header.classList.contains("collapsed") ? "none" : "";
    return;
  }

  const pill = event.target.closest(".priority-pill");
  if (pill) {
    pill.parentElement.querySelectorAll(".priority-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    return;
  }

  const swatch = event.target.closest(".color-swatch");
  if (swatch) {
    swatch.parentElement.querySelectorAll(".color-swatch").forEach((s) => s.classList.remove("active"));
    swatch.classList.add("active");
    return;
  }

  const toggle = event.target.closest(".switch");
  if (toggle) {
    toggle.classList.toggle("on");
    return;
  }

  const pin = event.target.closest(".pin-icon");
  if (pin) {
    pin.style.color = pin.style.color === "var(--accent)" ? "" : "var(--accent)";
    return;
  }

  // 点击任务卡片（非 checkbox / pin 区域）跳转到任务详情
  const taskCard = event.target.closest(".task-card");
  if (taskCard) {
    location.href = "task-detail.html";
    return;
  }
});
