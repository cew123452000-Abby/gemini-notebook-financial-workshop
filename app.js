const storageKey = "gemini-notebook-financial-workshop-v1";
let state = {};
try {
  state = JSON.parse(localStorage.getItem(storageKey) || "{}");
} catch {
  state = {};
}
if (!state || typeof state !== "object" || Array.isArray(state)) state = {};
state.completed = Array.isArray(state.completed)
  ? [...new Set(state.completed.filter(id => Number.isInteger(id) && id >= 1 && id <= 7))].sort((a, b) => a - b)
  : [];
const rawNotes = state.notes && typeof state.notes === "object" && !Array.isArray(state.notes) ? state.notes : {};
state.notes = Object.fromEntries(Object.entries(rawNotes).filter(([, value]) => typeof value === "string"));
state.level = ["beginner", "advanced"].includes(state.level) ? state.level : "beginner";

const save = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};
const moduleNames = [
  "建立教學 Notebook", "匯入金融教材", "金融概念心智圖", "教材分析與教案",
  "教材與題庫製作", "互動網站與遊戲", "成果分享與反思"
];

const toast = document.querySelector("#toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function updateProgress() {
  const count = state.completed.length;
  const percent = Math.round((count / 7) * 100);
  document.querySelector("#progressText").textContent = `${count}／7`;
  document.querySelector("#progressBar").style.width = `${percent}%`;
  document.querySelector("#topProgress").textContent = `${percent}%`;
}

document.querySelectorAll("[data-complete]").forEach(input => {
  const id = Number(input.dataset.complete);
  input.checked = state.completed.includes(id);
  input.addEventListener("change", () => {
    state.completed = input.checked
      ? [...new Set([...state.completed, id])].sort((a, b) => a - b)
      : state.completed.filter(item => item !== id);
    updateProgress();
    if (!save()) showToast("無法儲存進度；本次操作仍可繼續");
  });
});

function applyLevel(level) {
  state.level = level;
  document.querySelectorAll(".level-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.level === level));
  document.querySelectorAll(".beginner-task").forEach(el => el.hidden = level !== "beginner");
  document.querySelectorAll(".advanced-task").forEach(el => el.hidden = level !== "advanced");
  if (!save()) showToast("無法儲存學習路徑；本次操作仍可繼續");
}
document.querySelectorAll(".level-btn").forEach(btn => btn.addEventListener("click", () => applyLevel(btn.dataset.level)));
applyLevel(state.level);

document.querySelectorAll(".copy-btn").forEach(btn => {
  btn.addEventListener("click", async () => {
    const text = btn.closest(".prompt-card").querySelector("pre").textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      showToast("已複製提示詞");
    } catch {
      const area = document.createElement("textarea");
      area.value = text; document.body.appendChild(area); area.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch { copied = false; }
      area.remove();
      if (copied) {
        showToast("已複製提示詞");
      } else {
        const manual = document.querySelector("#manualCopyText");
        manual.value = text;
        document.querySelector("#copyDialog").showModal();
        manual.focus(); manual.select();
        showToast("無法自動複製，請手動複製");
      }
    }
  });
});

const tabButtons = [...document.querySelectorAll(".resource-tabs button")];
function selectResourceTab(btn, moveFocus = false) {
    const target = btn.dataset.tab;
    tabButtons.forEach(item => {
      const selected = item === btn;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== target);
    if (moveFocus) btn.focus();
}
tabButtons.forEach((btn, index) => {
  btn.addEventListener("click", () => selectResourceTab(btn));
  btn.addEventListener("keydown", event => {
    let next = index;
    if (["ArrowRight", "ArrowDown"].includes(event.key)) next = (index + 1) % tabButtons.length;
    else if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = (index - 1 + tabButtons.length) % tabButtons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabButtons.length - 1;
    else return;
    event.preventDefault();
    selectResourceTab(tabButtons[next], true);
  });
});
selectResourceTab(tabButtons.find(btn => btn.getAttribute("aria-selected") === "true") || tabButtons[0]);

document.querySelectorAll("[data-note]").forEach(area => {
  area.value = state.notes[area.dataset.note] || "";
  area.addEventListener("input", () => {
    state.notes[area.dataset.note] = area.value;
    if (!save()) showToast("無法儲存筆記；本次輸入仍會保留在畫面上");
  });
});

const menuBtn = document.querySelector("#menuBtn");
const sideNav = document.querySelector("#sideNav");
const mobileQuery = window.matchMedia("(max-width: 760px)");
function syncMenuA11y(open = sideNav.classList.contains("open")) {
  if (mobileQuery.matches) {
    sideNav.toggleAttribute("inert", !open);
    sideNav.setAttribute("aria-hidden", String(!open));
  } else {
    sideNav.removeAttribute("inert");
    sideNav.removeAttribute("aria-hidden");
    sideNav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
}
menuBtn.addEventListener("click", () => {
  const open = sideNav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
  syncMenuA11y(open);
});
sideNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  sideNav.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false");
  syncMenuA11y(false);
  const target = document.querySelector(link.getAttribute("href"));
  const heading = target?.querySelector("h1, h2");
  if (heading) {
    heading.tabIndex = -1;
    setTimeout(() => heading.focus({ preventScroll: true }), 350);
  }
}));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && sideNav.classList.contains("open")) {
    sideNav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    syncMenuA11y(false);
    menuBtn.focus();
  }
});
mobileQuery.addEventListener("change", () => syncMenuA11y(false));
syncMenuA11y(false);

const links = [...sideNav.querySelectorAll("nav a")];
const targets = links.map(link => document.querySelector(link.getAttribute("href"))).filter(Boolean);
const observer = new IntersectionObserver(entries => {
  const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (!visible) return;
  links.forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`));
}, { rootMargin: "-25% 0px -60% 0px", threshold: [0, .2, .5] });
targets.forEach(target => observer.observe(target));

const dialog = document.querySelector("#summaryDialog");
function openSummary() {
  document.querySelector("#dialogCount").textContent = state.completed.length;
  document.querySelector("#dialogList").innerHTML = moduleNames.map((name, index) => {
    const done = state.completed.includes(index + 1);
    return `<div class="${done ? "done" : ""}">${String(index + 1).padStart(2, "0")}　${name}　${done ? "已完成" : "尚未完成"}</div>`;
  }).join("");
  dialog.showModal();
}
document.querySelector("#summaryBtn").addEventListener("click", openSummary);
document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
document.querySelectorAll(".copy-dialog-close").forEach(button => {
  button.addEventListener("click", () => document.querySelector("#copyDialog").close());
});
document.querySelector("#dialogPrint").addEventListener("click", () => window.print());
document.querySelector("#printBtn").addEventListener("click", () => window.print());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

updateProgress();
