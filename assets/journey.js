"use strict";

/* ── общие виджеты страницы ── */
mountStoriesAndVoices();
mountCharts();
$$("[data-scores]").forEach(el => {
  el.innerHTML = scoresHTML(el.dataset.scores.split(";").map(p => { const i = p.lastIndexOf(":"); return [p.slice(0, i), +p.slice(i + 1)]; }));
});
$$("[data-src]").forEach(el => { const t = tableById(el.dataset.src); if (t) el.outerHTML = tableSrc(t); });

const PERSON = `<path d="M8 3.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2zM3.6 19v-5.4A4.4 4.4 0 0 1 8 9.2a4.4 4.4 0 0 1 4.4 4.4V19z"/>`;
$$("[data-picto]").forEach(el => {
  const k = +el.dataset.picto, warn = el.classList.contains("warn");
  const on = warn ? "var(--clay)" : "var(--teal)";
  el.innerHTML = `<svg width="${10 * 17}" height="22" viewBox="0 0 ${10 * 17} 22" role="img" aria-label="${esc(el.dataset.pictoLabel)}">${
    Array.from({ length: 10 }, (_, i) => `<g transform="translate(${i * 17} 1)" fill="${i < k ? on : "#dcdfd8"}">${PERSON}</g>`).join("")
  }</svg><span>${esc(el.dataset.pictoLabel)}</span>`;
});

$$("[data-tabs]").forEach(box => {
  const btns = $$("[data-tab]", box);
  btns.forEach(b => b.onclick = () => {
    btns.forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$("[data-panel]", box).forEach(p => {
      p.hidden = p.dataset.panel !== b.dataset.tab;
      if (!p.hidden) { mountCharts(p); }
    });
    requestAnimationFrame(buildPath);
  });
});

/* ── остановка 2: профориентация, таблица 6 ── */
(() => {
  const t6 = tableById("t6");
  const opts = [
    { t: "Профориентационные мероприятия", d: "«Каникулы со смыслом», экскурсии, дни и часы тени", row: 0 },
    { t: "«Компас»", d: "занятия с репетиторами", row: 1 },
    { t: "Профориентолог", d: "индивидуальная и групповая работа", row: 2 }
  ];
  const picked = new Set();
  const box = $("#profPicker"), out = $("#profResult");
  const CHECK = `<i class="box"><svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 6.2 4.6 9 10 3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  box.innerHTML = opts.map((o, i) => `<button type="button" class="pick" aria-pressed="false" data-i="${i}">${CHECK}<span><b>${esc(o.t)}</b><small>${esc(o.d)}</small></span></button>`).join("");
  const bar = (label, v, cls = "") => `<div class="bar ${cls}" style="--w:${v}%"><div class="bar-l"><span>${esc(label)}</span><b>${num(v)}%</b></div><i><s></s></i></div>`;
  const draw = () => {
    const sel = [...picked].sort();
    let big, label, rows;
    if (!sel.length) {
      big = 50.39; label = "все опрошенные — ни одна программа не выбрана";
      rows = [];
    } else if (sel.length === 3) {
      big = t6.rows[3][1]; label = "участвовали во всех трёх направлениях";
      rows = sel.map(i => [opts[i].t, t6.rows[opts[i].row][1]]);
    } else if (sel.length === 1) {
      big = t6.rows[opts[sel[0]].row][1]; label = t6.rows[opts[sel[0]].row][0].toLowerCase();
      rows = [];
    } else {
      big = null; label = "для такого сочетания в отчёте нет отдельной цифры — ниже значения по каждой программе";
      rows = sel.map(i => [opts[i].t, t6.rows[opts[i].row][1]]);
    }
    out.innerHTML = `<div class="big"><b>${big == null ? "—" : num(big) + "%"}</b><span>поступили туда, куда хотели: ${esc(label)}</span></div>
      <div class="vs bars">${rows.map(r => bar(r[0], r[1])).join("")}${bar("В среднем по всем опрошенным", 50.39, "base")}</div>`;
    lightUp(out);
  };
  $$(".pick", box).forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    picked.has(i) ? picked.delete(i) : picked.add(i);
    b.setAttribute("aria-pressed", String(picked.has(i)));
    draw();
    requestAnimationFrame(buildPath);
  });
  draw();
})();

/* ── группы благополучия ── */
(() => {
  const tabs = $("#gtabs"), prof = $("#gprof");
  const t21 = tableById("t21"), gb = tableById("gb"), ga = tableById("ga"), gr = tableById("gr");
  GROUPS.forEach((g, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.role = "tab"; b.className = g.id;
    b.style.flex = `${Math.max(g.share, 14)} 1 0`;
    b.innerHTML = `<strong>${g.name}</strong><small>${num(g.share)}% · ${esc(g.tag)}</small>`;
    b.onclick = () => show(i);
    tabs.append(b);
  });
  function show(i) {
    const g = GROUPS[i], c = i + 1;
    $$("button", tabs).forEach((b, j) => b.setAttribute("aria-selected", String(i === j)));
    const pseudo = { unit: "%", sort: false, rows: [], max: 100 };
    pseudo.rows = [
      ["Был наставник", gb.rows[3][c]],
      ["Активное участие в программах до выпуска", gb.rows[0][c]],
      ["Активное участие после выпуска", ga.rows[0][c]],
      ["Регулярно общаются с родственниками", gr.rows[0][c]]
    ];
    prof.innerHTML = `<div>
        <p class="lead" style="font-size:18px">${esc(g.lead)}</p>
        <ul>${g.crit.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="flag">${esc(g.flag)}</p>
      </div>
      <div>
        <div class="sat3">${t21.cols.map((col, k) => `<div><b style="color:${t21.rows[i][k + 1] != null && t21.rows[i][k + 1] < 6 ? "var(--clay)" : "var(--teal)"}">${val(t21.rows[i][k + 1], "score")}</b><small>доволен ${col.toLowerCase()}</small></div>`).join("")}</div>
        ${barsHTML(pseudo, 0, { hi: 0 })}
      </div>`;
    lightUp(prof);
  }
  show(0);
  mountGroupExplorer($("#explorer"));

  const yrs = $("#years");
  const drawYear = id => { yrs.innerHTML = stackedHTML(tableById(id)); };
  $$("[data-yearswitch] button").forEach(b => b.onclick = () => {
    $$("[data-yearswitch] button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    drawYear(b.dataset.y);
  });
  drawYear("y2025");
})();

/* ── конструктор поддержки ── */
(() => {
  const box = $("#progs"), evEl = $("#ev"), levelEl = $("#level"), stepsEl = $("#steps");
  const picked = new Set();
  const CHECK = `<i class="box"><svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 6.2 4.6 9 10 3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  box.innerHTML = PROGRAMS.map((p, i) => `<button type="button" class="pick" aria-pressed="false" data-i="${i}">${CHECK}<span><b>${esc(p.t)}</b><small>${esc(p.d)}</small></span></button>`).join("");
  const POST = 5;
  function render() {
    const n = picked.size;
    let title, desc, lit;
    if (!n) { title = "Нет контакта с фондом"; desc = "Среди тех, кто не участвовал в программах, в 2025 году нет ни одного выпускника из благополучной группы А."; lit = 0; }
    else if (n === 1 && picked.has(POST)) { title = "Только сопровождение"; desc = "Постинтернат без участия в мероприятиях: помощь приходит, когда проблема уже возникла."; lit = 1; }
    else if (n === 1) { title = "Пассивное участие"; desc = "Одно направление. Контакт есть, но подготовка к самостоятельности остаётся точечной."; lit = 2; }
    else if (n === 2) { title = "Почти активное"; desc = "Два направления. По методике исследования активным считается участие больше чем в двух."; lit = 3; }
    else { title = "Активное участие"; desc = "Больше двух направлений. Так до выпуска участвовали 78,72% выпускников из благополучной группы А."; lit = 4; }
    levelEl.className = "level" + (n ? "" : " none");
    levelEl.innerHTML = `<b>${esc(title)}</b><p>${esc(desc)}</p>`;
    $$("i", stepsEl).forEach((el, i) => el.classList.toggle("lit", i < lit));
    const list = [...picked].sort((a, b) => a - b);
    evEl.innerHTML = list.length
      ? list.map((i, k) => `<p data-k="${String(k + 1).padStart(2, "0")}">${esc(PROGRAMS[i].ev)} ${srcLink(PROGRAMS[i].page, "стр. " + PROGRAMS[i].page)}</p>`).join("")
      : `<p class="empty" style="padding-left:0">Выберите направления слева, чтобы увидеть, что исследование говорит о его участниках.</p>`;
  }
  $$(".pick", box).forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    picked.has(i) ? picked.delete(i) : picked.add(i);
    b.setAttribute("aria-pressed", String(picked.has(i)));
    render();
  });
  render();
})();

$("#fundScores").innerHTML = scoresHTML(tableById("fund").rows);

/* ── путь: дорога, вехи, идущая группа ── */
const pathEl = $("#path"), svg = $("#pathSvg"), road = $("#road"), done = $("#roadDone"), crowd = $("#crowd");
const stops = $$(".stop", pathEl);
const mobile = () => innerWidth <= 820;

const PAL = [[0,'#f9b406','#ffd9b8','#3a2a20','#0f7a77'],[1,'#ff9d8a','#f1c08f','#1d1d1d','#0f7a77'],[0,'#8fd0c8','#c68e62','#1d1d1d','#2b4a6b'],[1,'#d9e8e4','#ffd9b8','#a5622b','#0f7a77'],[1,'#f9b406','#8d5a3b','#1d1d1d','#2b4a6b'],[0,'#ff9d8a','#ffd9b8','#e0b04a','#2b4a6b'],[1,'#8fd0c8','#f1c08f','#3a2a20','#0f7a77'],[0,'#d9e8e4','#c68e62','#3a2a20','#2b4a6b'],[0,'#f9b406','#f1c08f','#a5622b','#0f7a77'],[1,'#ff9d8a','#c68e62','#1d1d1d','#2b4a6b']];
function figure([g, hd, sk, hr, pn], d) {
  return `<g class="fg" style="--d:${d}s"><ellipse cx="0" cy="0" rx="20" ry="5" fill="#000" opacity=".12"/>` +
    (g ? `<path fill="${hr}" d="M-21 -88Q-28 -58 -16 -56L16 -56Q28 -58 21 -88Z"/>` : "") +
    `<g class="leg l"><rect x="-10" y="-26" width="9" height="22" rx="4.5" fill="${pn}"/><ellipse cx="-4" cy="-3" rx="9" ry="4.5" fill="#fff" stroke="#0d2b2a" stroke-width="1.5"/></g><g class="leg r"><rect x="1" y="-26" width="9" height="22" rx="4.5" fill="${pn}"/><ellipse cx="7" cy="-3" rx="9" ry="4.5" fill="#fff" stroke="#0d2b2a" stroke-width="1.5"/></g>` +
    `<rect x="-24" y="-62" width="14" height="28" rx="6" fill="${pn}"/><rect x="-16" y="-66" width="32" height="42" rx="14" fill="${hd}"/>` +
    (g ? `<path d="M-17 -32L17 -32L23 -14L-23 -14Z" fill="${pn}"/>` : "") +
    `<g class="arm l"><rect x="-6" y="-62" width="10" height="26" rx="5" fill="${hd}"/><circle cx="-1" cy="-35" r="5" fill="${sk}"/></g><g class="arm r"><rect x="-4" y="-62" width="10" height="26" rx="5" fill="${hd}"/><circle cx="1" cy="-35" r="5" fill="${sk}"/></g>` +
    `<circle cx="0" cy="-86" r="20" fill="${sk}"/><path d="M-20 -88A20 20 0 0 1 20 -88Q10 -102 0 -95Q-12 -99 -20 -88Z" fill="${hr}"/>` +
    `<circle cx="-7" cy="-84" r="2.6" fill="#0d2b2a"/><circle cx="8" cy="-84" r="2.6" fill="#0d2b2a"/><circle cx="-12" cy="-77" r="3.2" fill="#ff9d8a" opacity=".6"/><circle cx="13" cy="-77" r="3.2" fill="#ff9d8a" opacity=".6"/><path d="M-5 -76Q1 -71 7 -76" fill="none" stroke="#0d2b2a" stroke-width="2" stroke-linecap="round"/></g>`;
}
const walkers = [], facing = [];
for (let j = 9; j >= 0; j--) {
  crowd.insertAdjacentHTML("beforeend", `<g>${figure(PAL[j], (j % 5) * -.09)}</g>`);
  walkers[j] = crowd.lastElementChild; facing[j] = 1;
}
const miles = stops.map((s, i) => {
  const m = document.createElement("div");
  m.className = "mile " + (s.classList.contains("l") ? "lr" : "ll");
  m.innerHTML = `<i></i><span class="lab"><span>${esc(s.dataset.ageLabel)}</span><b>${esc(s.dataset.age)}</b></span>`;
  pathEl.append(m);
  return m;
});

let S = [], len = 0, H = 0, mileY = [], cur = 0, target = 0, raf = 0, sc = .62, gap = 30, ox = 14;
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

function buildPath() {
  const W = pathEl.clientWidth, pr = pathEl.getBoundingClientRect();
  const mob = mobile();
  const boxes = stops.map(s => {
    const r = s.getBoundingClientRect();
    return { top: r.top - pr.top, bot: r.bottom - pr.top, left: r.left - pr.left, right: r.right - pr.left };
  });
  const gx = boxes.map(b => mob ? 22 : (b.left > W * .2 ? b.left / 2 : (b.right + W) / 2));
  const endY = $("#pathEnd").offsetTop + 30;
  H = endY + 20;
  let d = `M${gx[0]} 0 L${gx[0]} ${boxes[0].top + 90}`;
  mileY = [];
  boxes.forEach((b, i) => {
    const y = b.top + 90;
    mileY.push(y);
    miles[i].style.left = gx[i] + "px";
    miles[i].style.top = y + "px";
    const nextX = i < boxes.length - 1 ? gx[i + 1] : (mob ? 22 : W / 2);
    const nextY = i < boxes.length - 1 ? boxes[i + 1].top + 90 : endY;
    const turnFrom = Math.max(y, b.bot - 10);
    const turnTo = i < boxes.length - 1 ? Math.min(nextY, boxes[i + 1].top + 10) : endY;
    d += ` L${gx[i]} ${turnFrom}`;
    const k = (turnTo - turnFrom) * .55;
    d += ` C${gx[i]} ${turnFrom + k} ${nextX} ${turnTo - k} ${nextX} ${turnTo} L${nextX} ${nextY}`;
  });
  svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  road.setAttribute("d", d); done.setAttribute("d", d);
  len = road.getTotalLength();
  done.style.strokeDasharray = len;
  S = [];
  const N = Math.max(400, Math.round(len / 6));
  for (let i = 0; i <= N; i++) { const p = road.getPointAtLength(len * i / N); S.push([p.x, p.y, len * i / N]); }
  sc = mob ? .3 : .62; gap = mob ? 16 : 30; ox = mob ? 4 : 14;
  read();
}
function atY(y) { let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m][1] < y) lo = m + 1; else hi = m; } return S[lo]; }
function atL(l) { return S[Math.max(0, Math.min(S.length - 1, Math.round(l / len * (S.length - 1))))]; }
function read() {
  const r = pathEl.getBoundingClientRect();
  target = Math.max(0, Math.min(H, innerHeight * .55 - r.top));
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  raf = 0;
  if (!S.length) return;
  cur += (target - cur) * (reduce ? 1 : .14);
  const Lc = atY(cur)[2];
  done.style.strokeDashoffset = len - Lc;
  for (let j = 0; j < 10; j++) {
    const l = Lc - j * gap;
    let x, y, dx = 0;
    if (l <= 0) { const a = S[0]; x = a[0] + ((j % 3) - 1) * ox; y = a[1] + l * .35; }
    else { const a = atL(l), b = atL(l + 25); x = a[0] + ((j % 3) - 1) * ox * .6; y = a[1]; dx = b[0] - a[0]; }
    if (Math.abs(dx) > .6) facing[j] = dx > 0 ? 1 : -1;
    walkers[j].setAttribute("transform", `translate(${x} ${y + 40 * sc + Math.sin(cur / 9 + j) * 1.2 * sc}) scale(${facing[j] * sc} ${sc})`);
    walkers[j].style.opacity = l < -60 ? 0 : 1;
  }
  crowd.classList.toggle("walk", Math.abs(target - cur) > .8);
  miles.forEach((m, i) => m.classList.toggle("on", cur >= mileY[i] - 10));
  if (Math.abs(target - cur) > .5) raf = requestAnimationFrame(tick);
}

/* ── мини-карта и появление остановок ── */
const map = $("#map");
map.innerHTML = stops.map(s => `<li><a href="#${s.id}"><i></i>${esc(s.dataset.name)}</a></li>`).join("") +
  `<li><a href="#groups"><i></i>Финиш</a></li>`;
const links = $$("a", map);
const marks = [...stops, $("#groups")];
function syncMap() {
  const y = innerHeight * .45;
  let idx = -1;
  marks.forEach((m, i) => { if (m.getBoundingClientRect().top < y) idx = i; });
  links.forEach((a, i) => {
    a.classList.toggle("done", i < idx);
    if (i === idx) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
  });
  if (idx >= 0) {
    const a = links[idx].parentElement;
    const want = a.offsetLeft - (map.clientWidth - a.offsetWidth) / 2;
    if (Math.abs(map.scrollLeft - want) > 4) map.scrollLeft = want;
  }
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("seen"); lightUp(e.target); io.unobserve(e.target); }
}), { threshold: 0, rootMargin: "0px 0px -10% 0px" });
stops.forEach(s => io.observe(s));

addEventListener("scroll", () => { read(); syncMap(); }, { passive: true });
let rz;
addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(buildPath, 120); });
new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(buildPath, 60); }).observe(pathEl);
$$("details", pathEl).forEach(d => d.addEventListener("toggle", () => { if (d.open) { mountCharts(d); lightUp(d); } }));
if (document.fonts?.ready) document.fonts.ready.then(buildPath);
buildPath();
syncMap();
