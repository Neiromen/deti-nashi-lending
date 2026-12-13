"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = v => v == null ? "—" : v.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
const suffix = unit => unit === "score" || unit === "people" ? "" : "%";
const val = (v, unit) => v == null ? "—" : num(v) + suffix(unit);
const scaleMax = (t, rows) => t.max || (t.unit === "score" ? 10 : t.stacked ? 100 : Math.max(...rows.flatMap(r => r.slice(1).filter(x => x != null))));
const SERIES = ["var(--teal)", "var(--yellow)", "var(--clay)", "var(--grey)", "var(--ink)"];

function sortedRows(t) {
  return t.sort === false ? t.rows : [...t.rows].sort((a, b) => (b[1] ?? -1) - (a[1] ?? -1));
}

/* ── tooltips ── */
const tip = document.createElement("div");
tip.className = "tip"; tip.setAttribute("role", "tooltip");
document.addEventListener("DOMContentLoaded", () => document.body.append(tip));
document.addEventListener("pointermove", e => {
  const t = e.target.closest?.("[data-tip]");
  if (!t) { tip.style.opacity = 0; return; }
  tip.textContent = t.dataset.tip;
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10) + "px";
  tip.style.top = e.clientY + 18 + "px";
  tip.style.opacity = 1;
});
addEventListener("scroll", () => { tip.style.opacity = 0; }, { passive: true });

/* ── bars ── */
function barsHTML(t, col = 0, { rows, limit, hi = 1 } = {}) {
  let data = rows ?? sortedRows(t);
  if (limit) data = data.slice(0, limit);
  const max = scaleMax(t, data.map(r => [r[0], r[col + 1]]));
  return `<div class="bars">${data.map((r, i) => {
    const v = r[col + 1];
    const w = v == null ? 0 : Math.max(v / max * 100, 0.6);
    return `<div class="bar${i < hi && t.sort !== false ? " hi" : ""}${v == null ? " na" : ""}" style="--w:${w}%">
      <div class="bar-l"><span>${esc(r[0])}</span><b>${val(v, t.unit)}</b></div>
      <i data-tip="${esc(r[0])}: ${val(v, t.unit)}${t.unit === "score" ? " из 10" : ""}"><s></s></i></div>`;
  }).join("")}</div>`;
}

function groupedHTML(t, cols, { rows, limit } = {}) {
  let data = rows ?? sortedRows(t);
  if (limit) data = data.slice(0, limit);
  const max = scaleMax(t, data);
  return `<div class="legend">${cols.map(c => `<span><i style="background:${SERIES[c]}"></i>${esc(t.cols[c])}</span>`).join("")}</div>
  <div class="gbars">${data.map(r => `<div class="gbar"><p>${esc(r[0])}</p>${cols.map(c => {
    const v = r[c + 1];
    return `<div class="gtrack" data-tip="${esc(r[0])} — ${esc(t.cols[c])}: ${val(v, t.unit)}"><s style="--w:${v == null ? 0 : v / max * 100}%;background:${SERIES[c]}"></s><b>${val(v, t.unit)}</b></div>`;
  }).join("")}</div>`).join("")}</div>`;
}

function stackedHTML(t) {
  return `<div class="legend">${t.cols.map((c, i) => `<span><i style="background:${SERIES[i]}"></i>${esc(c)}</span>`).join("")}</div>
  ${t.rows.map(r => {
    const sum = r.slice(1).reduce((a, b) => a + b, 0);
    return `<div class="stk"><p>${esc(r[0])}</p><div class="stk-bar">${r.slice(1).map((v, i) => v ? `<span style="flex:${v};background:${SERIES[i]}" class="${i === 1 || i === 3 ? "lt" : ""}" data-tip="${esc(r[0])} — ${esc(t.cols[i])}: ${Math.round(v / sum * 100)}%">${v / sum >= .07 ? Math.round(v / sum * 100) : ""}</span>` : "").join("")}</div></div>`;
  }).join("")}`;
}

function tableHTML(t, cols = t.cols.map((_, i) => i)) {
  const rows = sortedRows(t);
  const max = scaleMax(t, rows);
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Показатель</th>${cols.map(c => `<th>${esc(t.cols[c])}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td>${cols.map(c => {
    const v = r[c + 1];
    return `<td><span class="cell"><b>${val(v, t.unit)}</b>${v == null || t.stacked ? "" : `<i><s style="width:${v / max * 100}%;background:${SERIES[t.cols.length > 1 ? c : 0]}"></s></i>`}</span></td>`;
  }).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function lightUp(root) {
  requestAnimationFrame(() => $$(".bar,.gtrack,.score", root).forEach((el, i) => setTimeout(() => el.classList.add("on"), Math.min(i, 14) * 45)));
}

/* data-chart="id" [data-mode="switch|compare|bars"] [data-col] [data-limit] [data-rows="0,2"] */
function mountChart(el) {
  const t = tableById(el.dataset.chart);
  if (!t) return;
  const limit = +el.dataset.limit || 0;
  const rows = el.dataset.rows ? el.dataset.rows.split(",").map(i => t.rows[+i]) : undefined;
  const mode = el.dataset.mode || (t.stacked ? "stacked" : t.cols.length > 1 ? "compare" : "bars");
  const opts = { rows, limit };

  if (mode === "stacked") { el.innerHTML = stackedHTML(t); return; }
  if (mode === "bars") { el.innerHTML = barsHTML(t, +el.dataset.col || 0, opts); lightUp(el); return; }

  if (mode === "switch") {
    let cur = +(el.dataset.col || 0);
    const draw = () => {
      el.innerHTML = `<div class="seg" role="tablist">${t.cols.map((c, i) =>
        `<button type="button" role="tab" aria-selected="${i === cur}" data-i="${i}">${esc(c)}</button>`).join("")}</div>
        <div class="chart-body">${barsHTML(t, cur, { ...opts, hi: 0 })}</div>`;
      $$(".seg button", el).forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); });
      lightUp(el);
    };
    draw(); return;
  }

  const picked = new Set((el.dataset.cols || t.cols.map((_, i) => i).join(",")).split(",").map(Number));
  const draw = () => {
    el.innerHTML = `<div class="chips" role="group" aria-label="Что сравнить">${t.cols.map((c, i) =>
      `<button type="button" class="chip" aria-pressed="${picked.has(i)}" data-i="${i}"><i style="background:${SERIES[i]}"></i>${esc(c)}</button>`).join("")}</div>
      <div class="chart-body">${picked.size ? groupedHTML(t, [...picked].sort(), opts) : `<p class="empty">Выберите хотя бы один вариант выше.</p>`}</div>`;
    $$(".chip", el).forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      picked.has(i) ? picked.delete(i) : picked.add(i);
      draw();
    });
    lightUp(el);
  };
  draw();
}

function mountCharts(root = document) { $$("[data-chart]", root).forEach(mountChart); }

/* ── оценки 0–10 ── */
function scoresHTML(rows) {
  return `<div class="scores">${rows.map(([l, v]) => `<div class="score${v < 6 ? " weak" : v >= 8 ? " top" : ""}" style="--w:${v * 10}%">
    <p>${esc(l)}</p><b>${num(v)}</b><i data-tip="${esc(l)}: ${num(v)} из 10"><s></s></i></div>`).join("")}</div>`;
}

/* ── источник: ссылка на страницу PDF ── */
function srcLink(page, label, extra = "") {
  return `<button type="button" class="src" data-page="${page}" data-label="${esc(label)}">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5.5L13 5v9.5H4z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 1.5V5h4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>
    <span>${esc(label)}${extra ? ` · ${esc(extra)}` : ""}</span></button>`;
}
function tableSrc(t) {
  if (t.src === "gifts") return `<a class="src" href="${GIFTS_URL}" target="_blank" rel="noopener"><span>Ответы анкеты «Нужные подарки» ↗</span></a>`;
  return srcLink(t.page, `${t.num}, ${t.pageLabel || "стр. " + t.page}`);
}

/* ── боковая панель с PDF ── */
let pdfPanel;
function openPdf(page, label, anchor) {
  const before = anchor?.getBoundingClientRect().top;
  if (!pdfPanel) {
    pdfPanel = document.createElement("aside");
    pdfPanel.className = "pdf";
    pdfPanel.setAttribute("aria-label", "Исходный отчёт");
    pdfPanel.innerHTML = `<header><div><small>Исходный документ</small><b class="pdf-t"></b></div>
      <a class="pdf-new" target="_blank" rel="noopener">В новой вкладке ↗</a>
      <button type="button" class="pdf-x" aria-label="Закрыть">✕</button></header><div class="pdf-body"></div>`;
    document.body.append(pdfPanel);
    $(".pdf-x", pdfPanel).onclick = closePdf;
    addEventListener("keydown", e => { if (e.key === "Escape") closePdf(); });
  }
  const url = `${PDF_URL}#page=${page}&view=FitH`;
  $(".pdf-t", pdfPanel).textContent = label || `Страница ${page}`;
  $("header small", pdfPanel).textContent = `Исходный отчёт · страница ${page} из 30`;
  $(".pdf-new", pdfPanel).href = url;
  const body = $(".pdf-body", pdfPanel);
  body.innerHTML = "";
  const f = document.createElement("iframe");
  f.title = "Отчёт об исследовании, PDF";
  f.src = url;
  body.append(f);
  keepInPlace(anchor, before, () => document.body.classList.add("pdf-open"));
  pdfPanel.classList.add("open");
}
function closePdf() {
  if (!pdfPanel?.classList.contains("open")) return;
  pdfPanel.classList.remove("open");
  const a = lastAnchor?.isConnected ? lastAnchor : null;
  keepInPlace(a, a?.getBoundingClientRect().top, () => document.body.classList.remove("pdf-open"));
}
let lastAnchor = null;
function keepInPlace(anchor, before, change) {
  change();
  if (!anchor || before == null) return;
  lastAnchor = anchor;
  const fix = () => { const d = anchor.getBoundingClientRect().top - before; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: "instant" }); };
  requestAnimationFrame(fix);
  setTimeout(fix, 200);
}
document.addEventListener("click", e => {
  const b = e.target.closest("button.src[data-page]");
  if (b) openPdf(+b.dataset.page, b.dataset.label, b);
});

/* ── истории и голоса ── */
function voiceHTML(id) {
  const v = VOICES[id];
  return `<figure class="voice"><blockquote>«${esc(v.q)}»</blockquote>
    <figcaption><b>${esc(v.who)}</b>${v.ctx ? `<span>${esc(v.ctx)}</span>` : ""}<small>Опрос о «Нужных подарках», 2026</small></figcaption></figure>`;
}
function storyHTML(id) {
  const s = STORIES[id];
  return `<button type="button" class="story" data-story="${id}">
    <span class="story-av" aria-hidden="true">${s.name[0]}</span>
    <span class="story-b"><small>История из программы «В большой мир»</small>
      <b>${esc(s.name)}, ${esc(s.region)}</b>
      <span>${s.quoteIsSummary ? esc(s.quote) : "«" + esc(s.quote) + "»"}</span>
      <em>Читать историю →</em></span></button>`;
}
let dlg;
function openStory(id) {
  const s = STORIES[id];
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "dlg";
    document.body.append(dlg);
    dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest(".dlg-x")) dlg.close(); });
  }
  dlg.innerHTML = `<article><button type="button" class="dlg-x" aria-label="Закрыть">✕</button>
    <small class="eyebrow">История из программы «В большой мир» · ${esc(s.region)}</small>
    <h3>${esc(s.name)}</h3><p class="status">${esc(s.status)}</p>
    ${s.quoteIsSummary ? "" : `<blockquote>«${esc(s.quote)}»</blockquote>`}
    ${s.text.map(p => `<p>${esc(p)}</p>`).join("")}
    <div class="facts">${s.facts.map(f => `<div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join("")}</div>
    <div class="tags">${s.tags.map(t => `<span>${esc(t)}</span>`).join("")}</div>
    <p class="srcline">Источник: ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.source)} ↗</a>` : esc(s.source)}</p></article>`;
  dlg.showModal();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-story]");
  if (b) openStory(b.dataset.story);
});
function mountStoriesAndVoices(root = document) {
  $$("[data-voice]", root).forEach(el => el.outerHTML = voiceHTML(el.dataset.voice));
  $$("[data-story-card]", root).forEach(el => el.outerHTML = storyHTML(el.dataset.storyCard));
}

/* ── сравнение групп А / Б / С с выбором критериев ── */
function mountGroupExplorer(el) {
  const groups = new Set([0, 1, 2]);
  const crit = new Set(GROUP_CRITERIA.filter(c => c.on).map(c => c.id));
  let view = "chart";
  const draw = () => {
    const cs = GROUP_CRITERIA.filter(c => crit.has(c.id));
    const gs = [...groups].sort();
    const body = !cs.length || !gs.length ? `<p class="empty">Отметьте хотя бы одну группу и один критерий.</p>`
      : view === "chart"
        ? `<div class="gbars">${cs.map(c => `<div class="gbar"><p>${esc(c.label)}${c.unit === "score" ? " <small>(балл из 10)</small>" : ""}</p>${gs.map(g => {
            const v = c.v[g], max = c.unit === "score" ? 10 : 100;
            return `<div class="gtrack" data-tip="${GROUPS[g].name} — ${esc(c.label)}: ${val(v, c.unit)}"><s style="--w:${v == null ? 0 : v / max * 100}%;background:${GROUPS[g].color}"></s><b>${val(v, c.unit)}</b></div>`;
          }).join("")}</div>`).join("")}</div>`
        : `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Критерий</th>${gs.map(g => `<th>${GROUPS[g].name}</th>`).join("")}<th>Стр.</th></tr></thead><tbody>${cs.map(c => `<tr><td>${esc(c.label)}</td>${gs.map(g => {
            const vals = gs.map(x => c.v[x]).filter(x => x != null);
            const best = c.v[g] != null && c.v[g] === Math.max(...vals) && gs.length > 1;
            return `<td${best ? ' class="best"' : ""}>${val(c.v[g], c.unit)}</td>`;
          }).join("")}<td>${srcLink(c.page, "Отчёт", "стр. " + c.page)}</td></tr>`).join("")}</tbody></table></div>`;
    el.innerHTML = `<div class="gx">
      <div class="gx-side">
        <p class="gx-h">Группы</p>
        <div class="chips">${GROUPS.map((g, i) => `<button type="button" class="chip" aria-pressed="${groups.has(i)}" data-g="${i}"><i style="background:${g.color}"></i>${g.name}</button>`).join("")}</div>
        <p class="gx-h">Критерии</p>
        <div class="checks">${GROUP_CRITERIA.map(c => `<label><input type="checkbox" value="${c.id}"${crit.has(c.id) ? " checked" : ""}><span>${esc(c.label)}</span></label>`).join("")}</div>
      </div>
      <div class="gx-main">
        <div class="seg small" role="tablist"><button type="button" role="tab" data-v="chart" aria-selected="${view === "chart"}">График</button><button type="button" role="tab" data-v="table" aria-selected="${view === "table"}">Таблица</button></div>
        ${body}
        <p class="note">Это сравнение групп, а не эксперимент: связь участия в программах с благополучием не доказывает причинность. Активные выпускники могли охотнее отвечать на опрос.</p>
      </div></div>`;
    $$("[data-g]", el).forEach(b => b.onclick = () => { const i = +b.dataset.g; groups.has(i) ? groups.delete(i) : groups.add(i); draw(); });
    $$("input[type=checkbox]", el).forEach(c => c.onchange = () => { c.checked ? crit.add(c.value) : crit.delete(c.value); draw(); });
    $$("[data-v]", el).forEach(b => b.onclick = () => { view = b.dataset.v; draw(); });
    lightUp(el);
  };
  draw();
}
