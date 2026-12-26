// Ethiopian Calendar — DOM wiring. All calendar behaviour comes from the package via
// model.js; this file only renders state and handles input.
import { EthiopianDate } from "../lib/index.js";
import {
  MONTHS,
  WEEKDAYS,
  GREG_MONTHS,
  monthName,
  weekdayName,
  num,
  monthGrid,
  gregorianSpan,
  shiftMonth,
  holidaysFor,
  holidayIndex,
  monthlyFeast,
  GROUPS,
  fastsFor,
  fastOn,
  dayFacts,
  parseIsoDate,
  isoGregorian,
} from "./model.js";
import { readingsFor, sundayReadingsFor, movableReadingsFor, passageKey, psalmInMostBibles, READINGS_MONTHS } from "./readings.js";
import { t, setLang, applyStatic, GREG_MONTHS_AM } from "./i18n.js";

const $ = (id) => document.getElementById(id);

// --- preferences (per-viewer conveniences only) -------------------------------
function loadPref(key, fallback, allowed) {
  try {
    const v = localStorage.getItem("ethcal:" + key);
    return allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
function savePref(key, value) {
  try { localStorage.setItem("ethcal:" + key, value); } catch { /* storage unavailable */ }
}

// --- state ------------------------------------------------------------------------
function todayEthiopian() {
  // The clock is used ONLY to choose the starting page (Principle VIII).
  const now = new Date();
  return EthiopianDate.fromGregorian({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

const today = todayEthiopian();
/** A date from the link (?d=YYYY-MM-DD, Ethiopian), so a shared day opens on that day. */
function linkedDate() {
  try {
    const m = /^(\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(new URLSearchParams(location.search).get("d") || "");
    if (!m) return null;
    return new EthiopianDate(Number(m[1]), Number(m[2]), Number(m[3]));
  } catch { return null; }
}
const start = linkedDate() || today;
const state = {
  lang: loadPref("lang", "am", ["am", "en"]),
  numerals: loadPref("num", "arabic", ["arabic", "geez"]),
  theme: loadPref("theme", "", ["", "light", "dark"]),
  view: loadPref("view", "month", ["month", "year"]),
  fasts: loadPref("fasts", "on", ["on", "off"]),
  saints: loadPref("saints", "on", ["on", "off"]),
  holFilter: loadPref("holFilter", "all", ["all", "public", ...GROUPS.map((g) => g.key)]),
  year: start.year,
  month: start.month,
  selected: start,
  holQuery: "",
};
const ethIso = (d) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

// --- formatting ---------------------------------------------------------------------
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const n = (v) => num(v, state.numerals);
const other = () => (state.lang === "am" ? "en" : "am");

function ethLong(d, lang = state.lang) {
  return `${weekdayName(d.weekday(), lang)}, ${monthName(d.month, lang)} ${n(d.day)}, ${n(d.year)}`;
}
function ethShort(d, lang = state.lang) {
  return `${monthName(d.month, lang)} ${n(d.day)}, ${n(d.year)}`;
}
/** A Gregorian month's name (1–12) in the label language; short = three letters in English. */
function gm(month, short = false) {
  if (state.lang === "am") return GREG_MONTHS_AM[month - 1];
  const name = GREG_MONTHS[month - 1];
  return short ? name.slice(0, 3) : name;
}
/** English Gregorian month names in a string (from model.js) → the label language. */
function gmText(s) {
  if (state.lang !== "am") return s;
  return GREG_MONTHS.reduce((acc, name, i) => acc.replace(new RegExp(`\\b${name}\\b`, "g"), GREG_MONTHS_AM[i]), s);
}
function gregLong(g, weekday) {
  const wd = weekday == null ? "" : (state.lang === "am" ? WEEKDAYS[weekday].am : WEEKDAYS[weekday].en) + ", ";
  return `${wd}${gm(g.month)} ${g.day}, ${g.year}`;
}
function relative(days) {
  if (days === 0) return t("today");
  if (days === 1) return t("tomorrow");
  if (days === -1) return t("yesterday");
  const k = Math.abs(days).toLocaleString("en");
  if (state.lang === "am") return days > 0 ? `ከ${k} ቀን በኋላ` : `ከ${k} ቀን በፊት`;
  return days > 0 ? `In ${k} days` : `${k} days ago`;
}
function fastClass(date) {
  if (state.fasts !== "on") return "";
  const f = fastOn(date);
  return !f ? "" : f.fast.key === "weekly" ? "fast-weekly" : "fast";
}
function holidayLabel(h) {
  return state.lang === "am" ? `${h.am} · ${h.en}` : h.en;
}
/** Holidays pass the current filter chip (all / public / a group). */
function shown(h) {
  const f = state.holFilter;
  return f === "all" || (f === "public" ? h.kind === "public" : h.group === f);
}
function groupName(key) {
  const g = GROUPS.find((x) => x.key === key);
  return state.lang === "am" ? g.am : g.en;
}
/** CSS class for a set of same-day holidays: the strongest kind wins. */
function holClass(hs) {
  return hs.some((h) => h.kind === "public") ? "pub" : "obs-only";
}
function shortName(h) {
  return state.lang === "am" ? h.am : h.en.replace(/ \(.*\)$/, "");
}

// --- render -------------------------------------------------------------------------
function render() {
  document.documentElement.lang = state.lang;
  setLang(state.lang);
  applyStatic();
  if (state.theme) document.documentElement.dataset.theme = state.theme;
  else delete document.documentElement.dataset.theme;

  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-checked", String(b.dataset.lang === state.lang));
  for (const b of document.querySelectorAll("[data-num]")) b.setAttribute("aria-checked", String(b.dataset.num === state.numerals));
  for (const b of document.querySelectorAll("[data-view]")) b.setAttribute("aria-checked", String(b.dataset.view === state.view));

  $("today-line").innerHTML =
    `${esc(t("todayIs"))} <b>${esc(ethLong(today))}</b> · ${esc(gregLong(today.toGregorian()))}`;

  if (state.view === "month") renderMonth();
  else renderYear();
  renderDetail();
  renderHolidays();
  renderFasts();
  renderConverterMonths();
}

function renderMonth() {
  const { year, month } = state;
  $("cal-title").innerHTML =
    `${esc(monthName(month, state.lang))} ${esc(n(year))}<span class="sub">${esc(monthName(month, other()))}</span>`;
  $("cal-span").textContent = gmText(gregorianSpan(year, month));
  $("prev-btn").setAttribute("aria-label", t("prevMonth"));
  $("next-btn").setAttribute("aria-label", t("nextMonth"));

  const weeks = monthGrid(year, month);
  const hol = holidayIndex([year - 1, year, year + 1]);
  const todayJdn = today.toJdn();
  const selJdn = state.selected.toJdn();

  let html = '<div class="grid" role="grid" aria-labelledby="cal-title"><div role="row" style="display:contents">';
  WEEKDAYS.forEach((w, i) => {
    const label = state.lang === "am" ? w.am : w.en.slice(0, 3);
    html += `<div class="dow${i === 6 ? " sun" : ""}" role="columnheader" title="${esc(w.en)}">${esc(label)}</div>`;
  });
  html += "</div>";

  weeks.forEach((week, r) => {
    html += '<div role="row" style="display:contents">';
    week.forEach((cell, c) => {
      const { date, greg, outside } = cell;
      const jdn = date.toJdn();
      const hs = (hol.get(jdn) || []).filter(shown);
      const hc = hs.length ? holClass(hs) : "";
      const cls = ["day"];
      if (outside) cls.push("outside");
      if (c === 6) cls.push("sun");
      if (hs.length) cls.push("holiday", hc);
      const fc = fastClass(date);
      if (fc) cls.push(fc);
      if (jdn === todayJdn) cls.push("today");
      if (jdn === selJdn) cls.push("selected");
      const gLabel = greg.day === 1 || (r === 0 && c === 0) || (!outside && date.day === 1)
        ? `${gm(greg.month, true)} ${greg.day}`
        : String(greg.day);
      const hText = hs.map((h) => shortName(h) + (h.estimated ? " ≈" : "")).join(" · ");
      const saint = !hs.length && state.saints === "on" ? monthlyFeast(date)[0] : null;
      const fo = fc ? fastOn(date) : null;
      const aria = `${ethLong(date)}; ${gregLong(greg)}${hs.length ? "; " + hs.map((h) => h.en).join(", ") : ""}${fo ? "; " + fo.fast.en : ""}`;
      html += `<button type="button" role="gridcell" class="${cls.join(" ")}" data-jdn="${jdn}" tabindex="${jdn === selJdn ? 0 : -1}" aria-label="${esc(aria)}" aria-selected="${jdn === selJdn}">
        <span class="n">${esc(n(date.day))}</span>
        <span class="g">${esc(gLabel)}</span>
        ${hs.length ? `<span class="h ${hc}">${esc(hText)}</span>` : ""}
        ${saint ? `<span class="h saint">${esc(state.lang === "am" ? saint.am : saint.en.replace(/ \(.*\)$/, ""))}</span>` : ""}
      </button>`;
    });
    html += "</div>";
  });
  html += "</div>";
  html += legend();
  const monthHols = holidaysFor(year).filter((h) => h.date.month === month && shown(h));
  if (monthHols.length) {
    html += `<div class="month-feasts"><h4>${esc(t("thisMonth"))}</h4><ul>${monthHols.map((h) =>
      `<li class="${h.kind}"><button type="button" data-jdn="${h.date.toJdn()}"><b>${esc(n(h.date.day))}</b> ${esc(shortName(h))}${h.estimated ? " ≈" : ""}</button></li>`).join("")}</ul></div>`;
  }

  if (month === 13) {
    const days = EthiopianDate.daysInMonth(year, 13);
    html += state.lang === "am"
      ? `<p class="pagume-note"><b>${esc(monthName(13, "am"))}</b> ፲፫ኛው ወር ነው፤ በዚህ ዓመት ${esc(n(days))} ቀናት አሉት${days === 6 ? " (ሠግር ዓመት)" : ""}። ሌሎቹ ፲፪ ወራት ሁልጊዜ ፴ ቀናት አላቸው።</p>`
      : `<p class="pagume-note"><b>${esc(monthName(13, state.lang))}</b> is the 13th month — ${days} days this year${
      days === 6 ? " (a leap year)" : ""}. The other twelve months always have 30.</p>`;
  }
  $("view").innerHTML = html;
}

function renderYear() {
  const { year } = state;
  const ev = dayFacts(new EthiopianDate(year, 1, 1), null).evangelist;
  $("cal-title").innerHTML =
    `${esc(n(year))}<span class="sub">${state.lang === "am" ? "ዘመነ " + esc(ev.am) : "Year of " + esc(ev.en)}</span>`;
  const a = new EthiopianDate(year, 1, 1).toGregorian();
  const b = new EthiopianDate(year, 13, EthiopianDate.daysInMonth(year, 13)).toGregorian();
  $("cal-span").textContent = `${gm(a.month)} ${a.day}, ${a.year} – ${gm(b.month)} ${b.day}, ${b.year}`;
  $("prev-btn").setAttribute("aria-label", t("prevYear"));
  $("next-btn").setAttribute("aria-label", t("nextYear"));

  const hol = holidayIndex([year]);
  const todayJdn = today.toJdn();
  let html = '<div class="year">';
  for (let m = 1; m <= 13; m++) {
    const isCur = today.year === year && today.month === m;
    html += `<button type="button" class="mini${isCur ? " current" : ""}" data-month="${m}" aria-label="${esc(monthName(m, "en"))} ${year}">
      <header><b>${esc(monthName(m, state.lang))}</b><span>${esc(gmText(gregorianSpan(year, m).replace(/ \d{4}/g, "")))}</span></header>
      <div class="mgrid">`;
    for (const w of WEEKDAYS) html += `<span class="w">${esc(state.lang === "am" ? w.am.slice(0, 1) : w.en.slice(0, 1))}</span>`;
    for (const week of monthGrid(year, m)) {
      week.forEach((cell, c) => {
        const jdn = cell.date.toJdn();
        const hs = (hol.get(jdn) || []).filter(shown);
        const hk = hs.length ? holClass(hs) : "";
        const base = cell.outside ? "o" : jdn === todayJdn ? "t" : hk === "pub" ? "hd" : hk === "obs-only" ? "ho" : c === 6 ? "su" : "";
        const cls = cell.outside ? base : `${base} ${fastClass(cell.date)}`.trim();
        html += `<span class="${cls}">${cell.outside ? "" : esc(n(cell.date.day))}</span>`;
      });
    }
    html += "</div></button>";
  }
  html += "</div>";
  html += legend();
  $("view").innerHTML = html;
}

function legend() {
  const on = state.fasts === "on";
  return `<div class="legend">
    <span><i class="lg-hol"></i>${esc(t("publicHoliday"))}</span>
    <span><i class="lg-obs"></i>${esc(t("feastObs"))}</span>
    ${on ? `<span><i class="lg-fast"></i>${esc(t("fastingSeason"))}</span><span><i class="lg-weekly"></i>${esc(t("wedFriFast"))}</span>` : ""}
    <span class="toggles">
      <label class="switch"><input type="checkbox" id="saints-toggle"${state.saints === "on" ? " checked" : ""} /> ${esc(t("showSaints"))}</label>
      <label class="switch"><input type="checkbox" id="fasts-toggle"${on ? " checked" : ""} /> ${esc(t("showFasts"))}</label>
    </span>
  </div>`;
}

function renderDetail() {
  const d = state.selected;
  const f = dayFacts(d, today);
  const hs = holidaysFor(d.year).filter((h) => h.date.toJdn() === d.toJdn());
  const ev = f.evangelist;
  const rows = [
    [t("gregorian"), esc(gregLong(f.greg, f.weekday))],
    [t("dayOfYear"), `${esc(n(f.dayOfYear))} / ${esc(n(f.daysInYear))}`],
    [t("year"), f.leap ? `<span class="chip">${esc(t("leapYear"))} · ${esc(n(366))} ${esc(t("days"))}</span>` : `${esc(t("commonYear"))} · ${esc(n(365))} ${esc(t("days"))}`],
    [t("evangelist"), `<span lang="am">ዘመነ ${esc(ev.am)}</span> · ${esc(ev.en)}`],
    [t("ameteAlem"), esc(n(f.alemYear))],
    [t("fiscal"), `FY ${esc(n(f.fiscal.year))} · Q${esc(n(f.fiscal.quarter))} · P${esc(n(f.fiscal.period))}`],
    [t("relative"), esc(relative(f.fromToday))],
  ];
  // What a churchgoer opens a day for comes first: the date, its feast and fast, the
  // saints and the readings. The calendar facts are one tap away under "More about this date".
  const fo = fastOn(d);
  $("detail").innerHTML = `
    <button type="button" class="back-to-cal" id="back-to-cal">↑ ${esc(t("backToMonth"))}</button>
    <div class="big">
      <div class="badge">${esc(n(d.day))}</div>
      <div>
        <div class="headline">${esc(ethLong(d))}</div>
        <div class="subline">${esc(gregLong(f.greg, f.weekday))}${f.fromToday ? ` · ${esc(relative(f.fromToday))}` : ""}</div>
      </div>
      <button type="button" class="day-share" data-share-day aria-label="${esc(t("shareDay"))}" title="${esc(t("shareDay"))}">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0-12l-4 4m4-4l4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>
      </button>
    </div>
    ${hs.map(holidayCard).join("")}
    ${fo ? `<p class="fast-line">${fastingFact(d)}</p>` : ""}
    ${monthlyBlock(d)}
    ${readingsBlock(d)}
    <details class="more">
      <summary>${esc(t("moreAboutDate"))}</summary>
      <dl class="facts">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>
    </details>`;
}

function holidayCard(h) {
  const kind = h.kind === "public" ? t("publicHoliday") : t("notDayOff");
  const extra = [
    h.estimated ? (h.group === "islamic" ? t("estimatedMoon") : t("approximate")) : "",
    h.note || "",
  ].filter(Boolean);
  return `<div class="hol ${h.kind}">
    <b>${esc(holidayLabel(h))}${h.estimated ? " ≈" : ""}</b>
    <span class="hol-meta">${esc(groupName(h.group))} · ${esc(kind)}</span>
    ${extra.map((t) => `<span class="hol-note">${esc(t)}</span>`).join("")}
  </div>`;
}

/** The day's monthly commemorations (ወርኃዊ በዓላት), principal first. */
function monthlyBlock(d) {
  const list = monthlyFeast(d);
  if (!list.length) return "";
  const name = (m) => (state.lang === "am" ? `<span lang="am">${esc(m.am)}</span> <span class="muted">· ${esc(m.en)}</span>` : esc(m.en));
  return `<div class="monthly">
    <h4>${state.lang === "am" ? "ወርኃዊ በዓል" : "Monthly commemoration"} · ${esc(n(d.day))}</h4>
    <ul>${list.map((m, i) => `<li${i === 0 ? ' class="main"' : ""}>${name(m)}</li>`).join("")}</ul>
  </div>`;
}

/** The day's Bible readings from the መጽሐፈ ግጻዌ (draft data in readings.js), when transcribed. */
let readingsShare = { text: "", url: "" };

// --- sharing ----------------------------------------------------------------------------
// One panel for every Share button: Telegram first (the most used messenger here), then
// WhatsApp, Facebook, Copy, and the phone's own share menu for anything else.
const SITE = "https://zemencalendars.com/";
const dayUrl = (d) => (d.toJdn() === today.toJdn() ? SITE : `${SITE}?d=${ethIso(d)}`);
let share = { text: "", url: SITE };

function openShare(heading, text, url) {
  share = { text, url };
  const enc = encodeURIComponent;
  $("share-h").textContent = heading;
  $("share-preview").textContent = `${text}\n${url}`;
  $("share-tg").href = `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`;
  $("share-wa").href = `https://wa.me/?text=${enc(`${text}\n${url}`)}`;
  $("share-fb").href = `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`;
  $("share-more").hidden = typeof navigator.share !== "function";
  $("share-sheet").showModal();
}
function closeShare() { $("share-sheet").close(); }
function shareReadings() { openShare(t("shareReadings"), readingsShare.text, readingsShare.url); }
function shareSelectedDay() { openShare(t("shareDay"), dayShareText(state.selected), dayUrl(state.selected)); }
async function copyShare() {
  const all = `${share.text}\n${share.url}`;
  try { await navigator.clipboard.writeText(all); toast(t("copied")); }
  catch { window.prompt("", all); }
}

/** A day as a short message: date, its feasts, fast and principal saint. */
function dayShareText(d) {
  const g = d.toGregorian();
  const lines = [`${ethLong(d)} (${gregLong(g)})`];
  const hs = holidaysFor(d.year).filter((x) => x.date.toJdn() === d.toJdn());
  for (const h of hs) lines.push(`• ${state.lang === "am" ? h.am : h.en}`);
  const fo = fastOn(d);
  if (fo) lines.push(`• ${state.lang === "am" ? fo.fast.am : fo.fast.en}`);
  // The day's saint, unless a feast above already names them (ታኅሣሥ ገብርኤል on the 19th).
  const saint = monthlyFeast(d)[0];
  const saintWord = saint ? saint.am.split(" ").pop() : "";
  if (saint && !hs.some((h) => h.am.includes(saintWord))) lines.push(`• ${state.lang === "am" ? saint.am : saint.en}`);
  return lines.join("\n");
}
function toast(msg) {
  let el = document.getElementById("toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2200);
}

// Fasika of an Ethiopian year (for the Sunday readings), cached per year.
const fasikaCache = new Map();
function fasikaOf(year) {
  if (!fasikaCache.has(year)) fasikaCache.set(year, holidaysFor(year).find((h) => h.en.startsWith("Fasika")).date);
  return fasikaCache.get(year);
}

function readingsBlock(d) {
  const r = readingsFor(d);
  // Sundays also get the book's Sunday readings (ግጻዌ ዘሰናብት), placed by draft rules.
  const sun = d.weekday() === 6 ? sundayReadingsFor(d, fasikaOf(d.year)) : null;
  // Movable feasts and fasts (Nineveh, Lent, ርክበ ካህናት, Ascension …), placed from Fasika.
  const mov = movableReadingsFor(d, fasikaOf(d.year));
  if (!r && !sun && !mov) return "";
  const am = state.lang === "am";
  const ref = (x) => {
    if (!x.book) return am ? "ምስባክ (ማጣቀሻ)" : "Psalm (cross-reference)";
    const name = am ? x.book.am : x.book.en;
    if (x.chapter == null) return name;
    let s = `${name} ${n(x.chapter)}:${x.verse == null ? "?" : n(x.verse)}`;
    if (x.end === "EOC") s += am ? " – ፍጻሜ ምዕራፍ" : " – end of chapter";
    else if (x.end != null) s += x.end < x.verse ? `–${n(x.chapter + 1)}:${n(x.end)}` : `–${n(x.end)}`;
    return s;
  };
  // The Gitsawe numbers psalms as the Ethiopian (Septuagint) psalter; most Bibles, the
  // Amharic one included, use the Hebrew numbering, so show that too where it differs.
  const alt = (x) => {
    if (!x.book || x.book.key !== "PSA" || x.chapter == null || x.verse == null) return "";
    const h = psalmInMostBibles(x.chapter, x.verse);
    if (h.chapter === x.chapter && h.verse === x.verse) return "";
    return ` <span class="r-alt">(${esc(n(h.chapter))}:${esc(n(h.verse))} ${esc(t("inMostBibles"))})</span>`;
  };
  const head = (x) => `
      <span class="r-kind">${am ? `<span lang="am">${esc(x.kind[0])}</span>` : esc(x.kind[1])}</span>
      <span class="r-ref">${esc(ref(x))}${alt(x)}${x.check ? ` <span class="r-check" title="${am ? "ከመጽሐፉ ጋር ገና አልተመሳከረም" : "Not yet checked against the book"}">?</span>` : ""}</span>
      <span class="r-inc" lang="gez">${esc(x.incipit)}</span>`;
  // A reading with a resolvable reference opens to its verses (loaded on first open).
  const item = (file) => (x) => {
    const key = passageKey(x);
    // the ምስባክ and the Gospels are the readings people look for first
    const li = x.kind[1] === "Psalm" || x.kind[1] === "Gospel" ? '<li class="r-key">' : "<li>";
    if (!key) return `${li}<div class="r-row">${head(x)}</div></li>`;
    return `${li}<details class="r-open" data-file="${file}" data-key="${esc(key)}">
      <summary class="r-row">${head(x)}</summary>
      <div class="passage" aria-live="polite"></div>
    </details></li>`;
  };
  const group = (label, xs, file) => (xs.length ? `<h5>${label}</h5><ul>${xs.map(item(file)).join("")}</ul>` : "");
  const services = (x, file) => `
    ${group(am ? "ዘነግህ" : "Morning (ዘነግህ)", x.morning, file)}
    ${group(am ? "ዘቅዳሴ" : "Kidase (ዘቅዳሴ)", x.kidase, file)}
    ${x.anaphora ? `<p class="r-meta">${am ? "ቅዳሴ" : "Anaphora"}: <span lang="gez">${esc(x.anaphora)}</span></p>` : ""}`;
  let sunday = "";
  if (sun && sun.missing) {
    sunday = `<div class="r-sunday">
      <h4>${am ? "የሰንበት ንባባት" : "Sunday readings"} · <span lang="gez">${esc(sun.missing)}</span></h4>
      <p class="r-meta">${am ? "የዚህ ሰንበት ንባባት ባለን ቅጂ በጎደለው ገጽ (፻፸፫) ላይ ናቸው።" : "This Sunday's readings are on a page (book page 173) missing from our copy of the book."}</p>
    </div>`;
  } else if (sun) {
    sunday = `<div class="r-sunday">
      <h4>${am ? "የሰንበት ንባባት" : "Sunday readings"}${sun.mezmur ? ` · <span lang="gez">${esc(sun.mezmur)}</span>` : ""}</h4>
      ${sun.season ? `<p class="r-saint" lang="gez">${esc(sun.season)}</p>` : ""}
      ${services(sun, "su")}
      <p class="r-meta">${am ? "ግጻዌ ዘሰናብት · የቀኑ አወሳሰን ረቂቅ ነው" : "Sunday section (ግጻዌ ዘሰናብት) · date rule is a draft"}</p>
    </div>`;
  }
  const movable = mov ? `<div class="r-sunday">
      <h4>${am ? "የተውሳክ በዓል ንባባት" : "Movable feast readings"} · <span lang="gez">${esc(mov.group || "")}</span></h4>
      <p class="r-saint" lang="gez">${esc(mov.heading)}</p>
      ${services(mov, "su")}
      <p class="r-meta">${am ? "የተውሳክ በዓላት · ቀኑ ከፋሲካ ተቈጥሯል (ረቂቅ)" : "Movable feasts · day counted from Fasika (draft)"}</p>
    </div>` : "";
  // plain-text version for the Share button
  const plain = (x) => `${ref(x)}${alt(x).replace(/<[^>]+>/g, "")}`;
  const lines = [`${t("readingsOf")} ${ethLong(d)}`];
  const addSet = (label, set) => {
    if (!set) return;
    if (set.heading) lines.push(set.heading);
    if (set.morning.length) lines.push(`${am ? "ዘነግህ" : "Morning"}: ${set.morning.map(plain).join(" · ")}`);
    if (set.kidase.length) lines.push(`${am ? "ዘቅዳሴ" : "Kidase"}: ${set.kidase.map(plain).join(" · ")}`);
  };
  if (mov) addSet("", mov);
  if (sun && !sun.missing) addSet("", sun);
  if (r) { lines.push(r.commemoration); addSet("", { morning: r.morning, kidase: r.kidase }); }
  readingsShare = { text: lines.join("\n"), url: dayUrl(d) };
  return `<div class="readings">
    <div class="r-head"><h4>${am ? "የዕለቱ ንባባት" : "Readings of the day"}</h4>
      <button type="button" class="r-share" data-share aria-label="${esc(t("shareReadings"))}">${esc(t("share"))}</button></div>
    <p class="r-hint">${am
      ? "ለማንበብ ንባቡን ይንኩ · ረቂቅ ነው፤ ? ያለበት ቍጥር ገና አልተመሳከረም"
      : "Tap a reading to read it · Draft: ? marks a number not yet checked"}</p>
    ${movable}
    ${sunday}
    ${r ? `<p class="r-saint" lang="gez">${esc(r.commemoration)}</p>
    ${(sun && !sun.missing) || mov ? `<h5 class="r-sub">${am ? "የዕለቱ (የወሩ ቀን) ንባባት" : "Readings for the date"}</h5>` : ""}
    ${services(r, String(d.month).padStart(2, "0"))}` : ""}
    <p class="r-meta">${am ? "ምንጭ፦ መጽሐፈ ግጻዌ" : "Source: the መጽሐፈ ግጻዌ (lectionary)"}</p>
  </div>`;
}

// --- verse text (data/passages/NN.json, one file per month, fetched on first use) ------
const passageFiles = new Map();
function loadPassages(name) {   // "01" … "13", or "su" for the Sunday readings
  const month = String(name).padStart(2, "0");
  if (!passageFiles.has(month)) {
    const file = `data/passages/${month}.json`;
    passageFiles.set(month, fetch(file).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))));
    passageFiles.get(month).catch(() => passageFiles.delete(month)); // retry on the next open
  }
  return passageFiles.get(month);
}

/** Fill an opened reading with its verses, in the app's language, with the other one a tap away. */
async function openPassage(el) {
  const box = el.querySelector(".passage");
  if (box.dataset.ready) return;
  const am = state.lang === "am";
  box.innerHTML = `<p class="p-msg">${am ? "በመጫን ላይ…" : "Loading…"}</p>`;
  let doc;
  try {
    doc = await loadPassages(el.dataset.file);
  } catch {
    box.innerHTML = `<p class="p-msg">${am ? "ጥቅሱን መጫን አልተቻለም። ከመስመር ጋር ሲገናኙ እንደገና ይሞክሩ።" : "Couldn't load the verses. Try again when you're online."}</p>`;
    return;
  }
  const verses = doc.passages[el.dataset.key];
  if (!verses) {
    box.innerHTML = `<p class="p-msg">${am ? "የዚህ ንባብ ጥቅስ ገና አልተጨመረም።" : "No verse text for this reading yet."}</p>`;
    return;
  }
  const lines = (lang) => {
    const out = [];
    let prevCh = null;
    for (let i = 0; i < verses.length; i++) {
      const [ch, v, a, e] = verses[i];
      const text = lang === "am" ? a : e;
      if (text === "" || text == null) continue; // joined to the verse before
      // a verse the Amharic joins with the next ones (e.g. Matthew 2:1–2) shows its range
      let last = v;
      for (let j = i + 1; lang === "am" && verses[j] && verses[j][2] === "" && verses[j][0] === ch; j++) last = verses[j][1];
      const label = (ch !== prevCh ? `${n(ch)}:` : "") + n(v) + (last !== v ? `–${n(last)}` : "");
      prevCh = ch;
      out.push(`<p data-i="${i}"><sup>${esc(label)}</sup> ${esc(text)}</p>`);
    }
    return out.join("");
  };
  const show = am ? "am" : "en";
  box.dataset.ready = "1";
  box.dataset.show = show;
  // Narration (Amharic), when this month has been recorded: data/audio/am/*.mp3 with verse timings.
  const audio = doc.audio?.[el.dataset.key];
  box.innerHTML = `
    ${audio ? `<audio class="p-audio p-am" controls preload="none" src="${esc(audio.src)}"></audio>` : ""}
    <div class="p-text p-am" lang="am">${lines("am")}</div>
    <div class="p-text p-en" lang="en">${lines("en")}</div>
    <div class="p-foot">
      <button type="button" class="p-swap" data-swap>${am ? "English" : "አማርኛ"}</button>
      <span class="p-note p-am">${esc(doc.notice.am)}</span>
      <span class="p-note p-en">${esc(doc.notice.en)}</span>
    </div>`;
  if (audio) {
    // Highlight the verse being read.
    const player = box.querySelector("audio");
    const paras = [...box.querySelectorAll(".p-am p[data-i]")];
    player.addEventListener("timeupdate", () => {
      const t = player.currentTime;
      let cur = null;
      for (const p of paras) if (audio.t[p.dataset.i] <= t) cur = p;
      for (const p of paras) p.classList.toggle("reading", p === cur && !player.paused);
    });
    player.addEventListener("pause", () => paras.forEach((p) => p.classList.remove("reading")));
  }
}

document.addEventListener("toggle", (e) => {
  if (!e.target.matches?.("details.r-open")) return;
  if (e.target.open) openPassage(e.target);
  else e.target.querySelector("audio")?.pause();
}, true);
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-swap]");
  if (!b) return;
  const box = b.closest(".passage");
  const next = box.dataset.show === "am" ? "en" : "am";
  box.dataset.show = next;
  b.textContent = next === "am" ? "English" : "አማርኛ";
});

function fastingFact(d) {
  const fo = fastOn(d);
  if (!fo) return `<span class="muted">${esc(t("noFast"))}</span>`;
  const name = state.lang === "am" ? `<span lang="am">${esc(fo.fast.am)}</span>` : esc(fo.fast.en);
  if (fo.dayNumber == null) return `<span class="fast-chip weekly">${name}</span>`;
  const count = state.lang === "am"
    ? `ከ${n(fo.fast.days)} ቀናት ${n(fo.dayNumber)}ኛው ቀን`
    : `day ${n(fo.dayNumber)} of ${n(fo.fast.days)}`;
  return `<span class="fast-chip">${name}</span> <span class="muted">${esc(count)}</span>`;
}

function renderFasts() {
  const y = state.year;
  $("fast-h").textContent = `${t("fastingSeasons")} · ${n(y)}`;
  const todayJdn = today.toJdn();
  $("fasts").innerHTML = fastsFor(y)
    .map((f) => {
      const s = f.start.toJdn();
      const e = f.end.toJdn();
      const status = todayJdn > e ? " past" : todayJdn >= s ? " now" : "";
      const range = f.days === 1
        ? `${monthName(f.start.month, state.lang)} ${n(f.start.day)}`
        : `${monthName(f.start.month, state.lang)} ${n(f.start.day)} – ${f.end.month === f.start.month ? "" : monthName(f.end.month, state.lang) + " "}${n(f.end.day)}`;
      const g1 = f.start.toGregorian();
      const g2 = f.end.toGregorian();
      const gRange = f.days === 1
        ? `${gm(g1.month, true)} ${g1.day}`
        : `${gm(g1.month, true)} ${g1.day} – ${gm(g2.month, true)} ${g2.day}`;
      return `<li class="${status.trim()}">
        <button type="button" data-jdn="${s}">
          <span class="bar"></span>
          <span class="fname">${state.lang === "am" ? `<span lang="am">${esc(f.am)}</span>` : esc(f.en)}${status === " now" ? ` <span class="now-tag">${esc(t("now"))}</span>` : ""}
            <span class="when">${esc(range)} · ${esc(gRange)}</span></span>
          <span class="len">${esc(n(f.days))} ${esc(f.days === 1 ? t("day") : t("days"))}</span>
        </button></li>`;
    })
    .join("");
}

function renderHolidays() {
  const y = state.year;
  const all = holidaysFor(y);
  const q = state.holQuery.trim().toLowerCase();
  const list = all.filter(shown).filter((h) => !q || h.am.includes(q) || h.en.toLowerCase().includes(q));
  $("hol-h").textContent = `${t("holidays")} · ${n(y)}`;
  const chips = [
    { key: "all", label: t("all") },
    { key: "public", label: t("publicShort") },
    ...GROUPS.map((g) => ({ key: g.key, label: groupName(g.key) })),
  ];
  $("hol-filter").innerHTML = chips
    .map((c) => {
      const count = c.key === "all" ? all.length : all.filter((h) => (c.key === "public" ? h.kind === "public" : h.group === c.key)).length;
      return `<button type="button" data-hol-filter="${c.key}" aria-pressed="${state.holFilter === c.key}">${esc(c.label)} <span>${esc(n(count))}</span></button>`;
    })
    .join("");

  const todayJdn = today.toJdn();
  let html = "";
  let month = 0;
  for (const h of list) {
    if (h.date.month !== month) {
      month = h.date.month;
      html += `<li class="mhead">${esc(monthName(month, state.lang))}</li>`;
    }
    const past = h.date.toJdn() < todayJdn;
    const g = h.date.toGregorian();
    html += `<li class="${h.kind}${past ? " past" : ""}">
        <button type="button" data-jdn="${h.date.toJdn()}">
          <span class="dot"></span>
          <span class="hname"><span>${state.lang === "am" ? `<span lang="am">${esc(h.am)}</span>` : esc(h.en)}${h.estimated ? ` <span class="est" title="${esc(t("estimatedDate"))}">≈</span>` : ""}</span>
            <span class="tag">${esc(groupName(h.group))}${h.kind === "public" ? " · " + t("publicTag") : ""}</span></span>
          <span class="when">${esc(n(h.date.day))} · ${esc(gm(g.month, true))} ${g.day}</span>
        </button></li>`;
  }
  $("holidays").innerHTML = html || `<li class="empty">${esc(t("noneThisYear"))}</li>`;
}

function renderConverterMonths() {
  const sel = $("conv-eth-month");
  const cur = sel.value || String(state.selected.month);
  sel.innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}">${esc(state.lang === "am" ? m.am : m.en)}</option>`).join("");
  sel.value = cur;
}

// --- converter ------------------------------------------------------------------------
function jumpButton(d) {
  return ` <button type="button" data-jdn="${d.toJdn()}">${esc(t("show"))}</button>`;
}
function convertFromGregorian() {
  const out = $("conv-greg-out");
  const g = parseIsoDate($("conv-greg").value);
  if (!g) { out.innerHTML = ""; return; }
  try {
    const d = EthiopianDate.fromGregorian(g);
    out.innerHTML = `<b>${esc(ethLong(d))}</b>${jumpButton(d)}`;
  } catch (e) {
    out.innerHTML = `<span class="err">${esc(e.message)}</span>`;
  }
}
function convertFromEthiopian() {
  const out = $("conv-eth-out");
  const y = Number($("conv-eth-year").value);
  const m = Number($("conv-eth-month").value);
  const dd = Number($("conv-eth-day").value);
  if (!$("conv-eth-year").value || !$("conv-eth-day").value) { out.innerHTML = ""; return; }
  try {
    const d = new EthiopianDate(y, m, dd);
    out.innerHTML = `<b>${esc(gregLong(d.toGregorian(), d.weekday()))}</b>${jumpButton(d)}`;
  } catch (e) {
    out.innerHTML = `<span class="err">${esc(e.message)}</span>`;
  }
}
function syncConverter(d) {
  $("conv-greg").value = isoGregorian(d.toGregorian());
  $("conv-eth-year").value = d.year;
  $("conv-eth-month").value = String(d.month);
  $("conv-eth-day").value = d.day;
  convertFromGregorian();
  convertFromEthiopian();
}

// --- actions --------------------------------------------------------------------------
function select(d, { focus = false } = {}) {
  state.selected = d;
  try { history.replaceState(null, "", d.toJdn() === today.toJdn() ? location.pathname : `?d=${ethIso(d)}`); } catch { /* file:// */ }
  state.year = d.year;
  state.month = d.month;
  render();
  syncConverter(d);
  if (focus && state.view === "month") {
    const el = document.querySelector(`.day[data-jdn="${d.toJdn()}"]`);
    if (el) el.focus();
  }
}

function go(delta) {
  if (state.view === "month") {
    const t = shiftMonth(state.year, state.month, delta);
    state.year = t.year;
    state.month = t.month;
  } else {
    state.year += delta;
  }
  render();
  slide(delta);
}

/** Slide the freshly rendered month/year in from the side it came from. */
function slide(delta) {
  const el = $("view").firstElementChild;
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.classList.remove("slide-next", "slide-prev");
  void el.offsetWidth; // restart the animation
  el.classList.add(delta > 0 ? "slide-next" : "slide-prev");
}

// --- swipe left/right on the calendar to change month (or year) -------------------------
(() => {
  const view = $("view");
  let x0 = 0, y0 = 0, t0 = 0, tracking = false;
  view.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { tracking = false; return; }
    tracking = true;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
    t0 = Date.now();
  }, { passive: true });
  view.addEventListener("touchend", (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    // A quick, mostly horizontal flick; vertical drags keep scrolling the page.
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy) && Date.now() - t0 < 800) {
      go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
})();

// --- month / year picker (tap the title) -------------------------------------------------
const jump = { year: state.year };
function renderJump() {
  $("jump-h").textContent = t("goTo");
  $("jump-year").value = jump.year;
  $("jump-months").innerHTML = MONTHS.map((m, i) => {
    const month = i + 1;
    const cur = state.view === "month" && jump.year === state.year && month === state.month;
    const isToday = jump.year === today.year && month === today.month;
    const label = state.lang === "am" ? m.am : m.en;
    const sub = state.lang === "am" ? m.en : m.am;
    return `<button type="button" data-jm="${month}" class="${cur ? "current" : ""}${isToday ? " has-today" : ""}"${cur ? ' aria-current="true"' : ""}>
      <b>${esc(label)}</b><span>${esc(sub)}</span></button>`;
  }).join("");
}
function openJump() {
  jump.year = state.year;
  renderJump();
  $("jump").showModal();
  const cur = $("jump-months").querySelector(".current") || $("jump-months").firstElementChild;
  if (cur) cur.focus();
}
function closeJump() { $("jump").close(); }
function jumpTo(year, month) {
  const before = state.year * 13 + state.month;
  state.year = year;
  state.month = month;
  state.view = "month";
  savePref("view", "month");
  closeJump();
  render();
  const after = state.year * 13 + state.month;
  if (after !== before) slide(after - before);
}
$("title-btn").addEventListener("click", openJump);
$("jump-close").addEventListener("click", closeJump);
$("jump-prev-year").addEventListener("click", () => { jump.year -= 1; renderJump(); });
$("jump-next-year").addEventListener("click", () => { jump.year += 1; renderJump(); });
$("jump-year").addEventListener("change", (e) => {
  const y = parseInt(e.target.value, 10);
  if (Number.isInteger(y) && y > 0 && y < 10000) { jump.year = y; renderJump(); }
  else e.target.value = jump.year;
});
$("jump-months").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-jm]");
  if (b) jumpTo(jump.year, Number(b.dataset.jm));
});
$("jump-today").addEventListener("click", () => { closeJump(); select(today); });
// Tapping the dimmed backdrop (outside the panel) closes the picker.
$("jump").addEventListener("click", (e) => { if (e.target === $("jump")) closeJump(); });

// --- events ---------------------------------------------------------------------------
const narrow = () => window.matchMedia("(max-width: 960px)").matches;
const smoothScroll = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.lang) { state.lang = t.dataset.lang; savePref("lang", state.lang); render(); syncConverter(state.selected); return; }
  if (t.dataset.num) { state.numerals = t.dataset.num; savePref("num", state.numerals); render(); syncConverter(state.selected); return; }
  if (t.dataset.holFilter) { state.holFilter = t.dataset.holFilter; savePref("holFilter", state.holFilter); render(); return; }
  if (t.dataset.view) { state.view = t.dataset.view; savePref("view", state.view); render(); return; }
  if (t.dataset.month) {
    state.month = Number(t.dataset.month);
    state.view = "month";
    savePref("view", "month");
    render();
    return;
  }
  if (t.dataset.share !== undefined) { shareReadings(); return; }
  if (t.dataset.shareDay !== undefined) { shareSelectedDay(); return; }
  if (t.dataset.ics !== undefined) { downloadIcs(); return; }
  if (t.id === "back-to-cal") {
    document.querySelector(".cal").scrollIntoView({ behavior: smoothScroll(), block: "start" });
    return;
  }
  if (t.dataset.jdn) {
    const d = EthiopianDate.fromJdn(Number(t.dataset.jdn));
    if (state.view === "year" && !t.classList.contains("day")) state.view = "month";
    const isDay = t.classList.contains("day");
    select(d, { focus: isDay && !narrow() });
    // On a phone the day panel is below the calendar: bring it into view, or a tap on a
    // day would seem to do nothing.
    if (isDay && narrow()) $("detail").scrollIntoView({ behavior: smoothScroll(), block: "start" });
    return;
  }
});

$("prev-btn").addEventListener("click", () => go(-1));
$("next-btn").addEventListener("click", () => go(1));
$("today-btn").addEventListener("click", () => select(today));
$("theme-btn").addEventListener("click", () => {
  const dark = state.theme
    ? state.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  state.theme = dark ? "light" : "dark";
  savePref("theme", state.theme);
  render();
});

document.addEventListener("input", (e) => {
  if (e.target.id === "hol-search") { state.holQuery = e.target.value; renderHolidays(); }
});

// --- calendar export (.ics): the year's fasts and the holidays shown, so the phone's own
// calendar app gives the reminders --------------------------------------------------------
function icsDate(d) {
  const g = d.toGregorian();
  return `${g.year}${String(g.month).padStart(2, "0")}${String(g.day).padStart(2, "0")}`;
}
function icsEscape(s) { return String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n"); }
function downloadIcs() {
  const y = state.year;
  const name = (x) => (state.lang === "am" ? x.am : x.en);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const ev = [];
  const add = (uid, summary, start, endExclusive, desc) => ev.push([
    "BEGIN:VEVENT", `UID:${uid}@zemencalendars.com`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(start)}`, `DTEND;VALUE=DATE:${icsDate(endExclusive)}`,
    `SUMMARY:${icsEscape(summary)}`, desc ? `DESCRIPTION:${icsEscape(desc)}` : null, "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEscape(summary)}`, "TRIGGER:-PT6H", "END:VALARM",
    "END:VEVENT",
  ].filter(Boolean).join("\r\n"));
  for (const f of fastsFor(y)) add(`fast-${f.start.toJdn()}`, name(f), f.start, f.end.addDays(1), ethShort(f.start) + " – " + ethShort(f.end));
  for (const h of holidaysFor(y).filter(shown)) add(`hol-${h.date.toJdn()}-${h.en.replace(/[^A-Za-z]/g, "").slice(0, 24)}`, name(h), h.date, h.date.addDays(1), ethLong(h.date));
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Zemen Calendar//zemencalendars.com//EN", "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:Zemen ${y}`, ...ev, "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  a.download = `zemen-${y}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

document.addEventListener("change", (e) => {
  if (e.target.id === "saints-toggle") {
    state.saints = e.target.checked ? "on" : "off";
    savePref("saints", state.saints);
    render();
  }
  if (e.target.id === "fasts-toggle") {
    state.fasts = e.target.checked ? "on" : "off";
    savePref("fasts", state.fasts);
    render();
  }
});

$("conv-greg").addEventListener("input", convertFromGregorian);
for (const id of ["conv-eth-year", "conv-eth-month", "conv-eth-day"]) {
  $(id).addEventListener("input", convertFromEthiopian);
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, select, textarea, dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (step != null && state.view === "month") {
    e.preventDefault();
    select(state.selected.addDays(step), { focus: true });
  } else if (e.key === "PageUp" || e.key === "PageDown") {
    e.preventDefault();
    if (state.view === "month") select(state.selected.addMonths(e.key === "PageUp" ? -1 : 1), { focus: true });
    else go(e.key === "PageUp" ? -1 : 1);
  } else if (e.key === "t" || e.key === "T") {
    select(today, { focus: true });
  }
});

// share panel wiring
$("share-app-btn").addEventListener("click", () => openShare(t("shareApp"), t("appBlurb"), SITE));
$("share-close").addEventListener("click", closeShare);
$("share-sheet").addEventListener("click", (e) => {
  if (e.target === $("share-sheet")) { closeShare(); return; }
  if (e.target.closest("a.share-opt")) setTimeout(closeShare, 0); // the link opens Telegram/WhatsApp/Facebook
});
$("share-copy").addEventListener("click", async () => { await copyShare(); closeShare(); });
$("share-more").addEventListener("click", async () => {
  try { await navigator.share({ title: "Zemen Calendar", text: share.text, url: share.url }); }
  catch (e) { if (e && e.name === "AbortError") return; await copyShare(); }
  closeShare();
});

// --- install as an app (PWA) ------------------------------------------------------------
// The service worker makes the calendar work offline; the Install button uses the
// browser's install prompt where it exists (Android/desktop Chrome, Edge) and shows
// Add-to-Home-Screen steps on iPhone/iPad, where Safari has no prompt.
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./sw.js").catch(() => { /* offline support unavailable */ });
  // A new deploy's service worker takes over at once (skipWaiting + claim): reload once so
  // the page shows the new version instead of the copy it was opened from.
  if (navigator.serviceWorker.controller) {
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!reloaded) { reloaded = true; location.reload(); }
    });
  }
  // Fetch this month's verse text in the background so the readings open offline too.
  const warm = () => { if (READINGS_MONTHS.includes(today.month)) loadPassages(today.month).catch(() => {}); };
  ("requestIdleCallback" in window ? requestIdleCallback : setTimeout)(warm);
}

let installPrompt = null;
const installBtn = $("install-btn");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  if (!isStandalone()) installBtn.hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installBtn.hidden = true;
});
if (isIos && !isStandalone()) installBtn.hidden = false;
installBtn.addEventListener("click", async () => {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    installBtn.hidden = true;
  } else if (isIos) {
    $("ios-install").showModal();
  }
});

render();
syncConverter(state.selected);
