"use strict";

const PATH_STOP = { before: "s-home", after: "s-out", edu: "s-edu", work: "s-work", money: "s-money", home: "s-flat",
  people: "s-people", health: "s-crisis", crisis: "s-crisis", groups: "groups", fund: "ratings", gifts: "s-out", about: "path" };

const main = $("#dmain"), nav = $("#dnav");
let defaultView = "table";
const state = new Map();

$("#dlead").textContent = `${TABLES.length} таблиц и рисунков по ${SECTIONS.length} темам. У каждой — переключение «таблица / график», выгрузка в CSV и ссылка на страницу исходного PDF, которая открывается рядом.`;

function chartFor(t, cols) {
  if (t.stacked) return stackedHTML(t);
  if (cols.length === 1) return barsHTML(t, cols[0], { hi: t.sort === false ? 0 : 1 });
  return groupedHTML(t, cols);
}

function cardHTML(t) {
  const st = state.get(t.id);
  const cols = st.cols.size ? [...st.cols].sort() : [];
  const multi = t.cols.length > 1 && !t.stacked;
  return `<div class="tcard-h">
      <div><small>${esc(t.num)}${t.page ? ` · ${esc(t.pageLabel || "стр. " + t.page)}` : ""}</small>
        <h3>${esc(t.title)}</h3>${t.base ? `<p class="base">${esc(t.base)}</p>` : ""}</div>
      <div class="tcard-tools">
        <div class="seg small" role="tablist" aria-label="Вид">
          <button type="button" role="tab" data-view="table" aria-selected="${st.view === "table"}">Таблица</button>
          <button type="button" role="tab" data-view="chart" aria-selected="${st.view === "chart"}">График</button>
        </div>
        <button type="button" class="iconbtn" data-csv title="Скачать CSV">CSV ↓</button>
      </div>
    </div>
    ${multi ? `<div class="chips" role="group" aria-label="Столбцы">${t.cols.map((c, i) =>
      `<button type="button" class="chip" aria-pressed="${st.cols.has(i)}" data-col="${i}"><i style="background:${SERIES[i]}"></i>${esc(c)}</button>`).join("")}</div>` : ""}
    <div class="tbody">${!cols.length ? `<p class="empty">Выберите хотя бы один столбец.</p>` : st.view === "table" ? tableHTML(t, cols) : chartFor(t, cols)}</div>
    ${t.note ? `<p class="note">${esc(t.note)}</p>` : ""}
    <div class="tcard-f">${tableSrc(t)}<a class="to-data" href="index.html#${PATH_STOP[t.sec]}">Где это на пути →</a></div>`;
}

function drawCard(t) {
  const el = document.getElementById("t-" + t.id);
  el.innerHTML = cardHTML(t);
  lightUp(el);
}

SECTIONS.forEach(s => {
  const list = TABLES.filter(t => t.sec === s.id);
  const sec = document.createElement("section");
  sec.className = "dsec"; sec.id = s.id;
  sec.innerHTML = `<h2>${esc(s.title)}</h2><a class="back" href="index.html#${PATH_STOP[s.id]}">← К этой теме на пути выпускника</a>` +
    (s.id === "gifts" ? `<p class="gifts-note">Это отдельный опрос — не часть исследования 2025 года. Выпускники Смоленской и Ярославской областей рассказали, какие вещи из сумки «Нужные подарки» им пригодились в самостоятельной жизни. <a href="${GIFTS_URL}" target="_blank" rel="noopener">Все ответы анкеты ↗</a></p>` : "") +
    list.map(t => `<article class="tcard" id="t-${t.id}" data-sec="${s.id}"></article>`).join("");
  if (s.id === "groups") main.append(sec, $("#compare")); else main.append(sec);
  list.forEach(t => {
    state.set(t.id, { view: defaultView, cols: new Set(t.cols.map((_, i) => i)) });
    drawCard(t);
  });
});
mountGroupExplorer($("#explorer"));

nav.innerHTML = SECTIONS.map(s => `<a href="#${s.id}">${esc(s.title)}<small>${TABLES.filter(t => t.sec === s.id).length}</small></a>`).join("") +
  `<a href="#compare">Сравнение групп<small>★</small></a>`;

main.addEventListener("click", e => {
  const card = e.target.closest(".tcard");
  if (!card) return;
  const t = tableById(card.id.slice(2)), st = state.get(t.id);
  const v = e.target.closest("[data-view]"), c = e.target.closest("[data-col]");
  if (v) { st.view = v.dataset.view; drawCard(t); }
  else if (c) { const i = +c.dataset.col; st.cols.has(i) ? st.cols.delete(i) : st.cols.add(i); drawCard(t); }
  else if (e.target.closest("[data-csv]")) downloadCsv(t);
});

$$("#viewAll button").forEach(b => b.onclick = () => {
  defaultView = b.dataset.v;
  $$("#viewAll button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
  TABLES.forEach(t => { state.get(t.id).view = defaultView; drawCard(t); });
});

function downloadCsv(t) {
  const q = s => `"${String(s).replace(/"/g, '""')}"`;
  const lines = [[t.num + " — " + t.title, ...t.cols].map(q).join(";"),
    ...t.rows.map(r => [q(r[0]), ...r.slice(1).map(v => v == null ? "" : String(v).replace(".", ","))].join(";"))];
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `detinashi-2025-${t.id}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* поиск */
const q = $("#q");
let nores;
q.addEventListener("input", () => {
  const s = q.value.trim().toLowerCase();
  let shown = 0;
  TABLES.forEach(t => {
    const hay = (t.title + " " + t.num + " " + (t.base || "") + " " + t.rows.map(r => r[0]).join(" ") + " " + t.cols.join(" ")).toLowerCase();
    const ok = !s || hay.includes(s);
    document.getElementById("t-" + t.id).hidden = !ok;
    if (ok) shown++;
  });
  $$(".dsec").forEach(sec => {
    if (sec.id === "compare") { sec.hidden = !!s; return; }
    sec.hidden = !$$(".tcard", sec).some(c => !c.hidden);
  });
  if (!nores) { nores = document.createElement("p"); nores.className = "nores"; main.append(nores); }
  nores.textContent = shown ? "" : `Ничего не найдено по запросу «${q.value}».`;
});

/* подсветка темы в навигации и переход к таблице по #t-id */
const navLinks = $$("a", nav);
addEventListener("scroll", () => {
  let cur = null;
  $$(".dsec").forEach(s => { if (!s.hidden && s.getBoundingClientRect().top < 140) cur = s.id; });
  navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
}, { passive: true });
function flashHash() {
  const el = location.hash && document.getElementById(location.hash.slice(1));
  if (el?.classList.contains("tcard")) { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); }
}
addEventListener("hashchange", flashHash);
(document.fonts?.ready || Promise.resolve()).then(flashHash);
