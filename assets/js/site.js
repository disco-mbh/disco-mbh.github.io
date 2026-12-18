/* =====================================================================
   DISCO website — everything is rendered from the YAML files in /data.
   You should not need to edit this file to change the content.
   ===================================================================== */

const PAGES = [
  { id: "home",         href: "index.html",        label: "Home" },
  { id: "news",         href: "news.html",         label: "News" },
  { id: "research",     href: "research.html",     label: "Research" },
  { id: "people",       href: "people.html",       label: "People" },
  { id: "publications", href: "publications.html", label: "Publications" },
  { id: "theses",       href: "theses.html",       label: "Theses" },
  { id: "conferences",  href: "conferences.html",  label: "Conferences" },
  { id: "meetings",     href: "meetings.html",     label: "Calendar" },
];

/* ---------------- helpers ---------------- */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = (s) => (s ? marked.parse(String(s)) : "");
const mdi = (s) => (s ? marked.parseInline(String(s)) : "");
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MON = MONTHS.map((m) => m.slice(0, 3));

// YAML turns 2027-01-12 into a Date: bring everything back to "YYYY-MM-DD"
function ds(v) {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parts(s) { const [y, m, d] = s.split("-").map(Number); return { y, m, d }; }
function addDays(s, n) {
  const { y, m, d } = parts(s); const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
function addMonths(s, n) {
  const { y, m, d } = parts(s); const t = new Date(Date.UTC(y, m - 1 + n, d));
  return t.toISOString().slice(0, 10);
}
function weekday(s) { const { y, m, d } = parts(s); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function fmtDate(s, opts = {}) {
  if (!s) return "";
  const { y, m, d } = parts(s);
  const wd = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][weekday(s)];
  return `${opts.weekday ? wd + " " : ""}${d} ${opts.long ? MONTHS[m - 1] : MON[m - 1]} ${y}`;
}
function fmtRange(a, b) {
  if (!b || a === b) return fmtDate(a, { long: true });
  const A = parts(a), B = parts(b);
  if (A.y === B.y && A.m === B.m) return `${A.d}–${B.d} ${MONTHS[A.m - 1]} ${A.y}`;
  if (A.y === B.y) return `${A.d} ${MON[A.m - 1]} – ${B.d} ${MON[B.m - 1]} ${A.y}`;
  return `${fmtDate(a)} – ${fmtDate(b)}`;
}
function initials(name) { return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase(); }

async function load(name) {
  try {
    const r = await fetch(`data/${name}.yml`, { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    return jsyaml.load(await r.text()) || [];
  } catch (e) {
    console.error(`Could not read data/${name}.yml`, e);
    showError(`There is a problem in <code>data/${name}.yml</code>: ${esc(e.message || e)}. Check indentation and quotes.`);
    return [];
  }
}
function showError(html) {
  const box = document.createElement("div");
  box.className = "data-error"; box.innerHTML = html;
  document.body.prepend(box);
}

/* ---------------- chrome: header + footer ---------------- */
function renderChrome(cfg, page) {
  $("#header").innerHTML = `
  <header class="site-header">
    <a class="brand" href="index.html" aria-label="${esc(cfg.name)} home">
      <img src="assets/img/logo.svg" alt="" width="44" height="44"><span>${esc(cfg.name)}</span>
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav"><ul>
      ${PAGES.map((p) => `<li><a href="${p.href}"${p.id === page ? ' aria-current="page"' : ""}>${p.label}</a></li>`).join("")}
    </ul></nav>
  </header>`;
  const btn = $(".nav-toggle");
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    $("#nav").classList.toggle("open", !open);
  });
  $("#footer").innerHTML = `
  <footer class="site-footer">
    <div><strong>${esc(cfg.name)}</strong> — ${esc(cfg.full_name)}</div>
    <div class="foot-links">
      ${cfg.email ? `<a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>` : ""}
      ${cfg.github ? `<a href="${esc(cfg.github)}">GitHub</a>` : ""}
      ${cfg.ads_library ? `<a href="${esc(cfg.ads_library)}">ADS library</a>` : ""}
    </div>
  </footer>`;
}

function acronym(cfg) {
  // highlights the letters D-I-S-C-O inside the full name
  const letters = (cfg.name || "").toUpperCase().split("");
  let i = 0;
  return esc(cfg.full_name).replace(/\b(\w)/g, (m, c) => {
    if (i < letters.length && c.toUpperCase() === letters[i]) { i++; return `<b>${c}</b>`; }
    return m;
  });
}

const scaleLabel = { local: "Local", distant: "Distant", both: "Local ↔ Distant" };

/* ---------------- meetings (shared by home + meetings page) ---------------- */
function expandMeetings(list) {
  const out = [];
  list.forEach((m, idx) => {
    const start = ds(m.date); if (!start) return;
    const skip = (m.skip || []).map(ds);
    const until = ds(m.until) || start;
    let cur = start, n = 0;
    const step = (s) => m.repeat === "weekly" ? addDays(s, 7) : m.repeat === "biweekly" ? addDays(s, 14) : m.repeat === "monthly" ? addMonths(s, 1) : null;
    while (cur && cur <= (m.repeat ? until : start) && n < 500) {
      if (!skip.includes(cur)) out.push({ ...m, date: cur, uid: `disco-${idx}-${cur}` });
      cur = step(cur); n++;
    }
  });
  return out.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
}

const VTZ = `BEGIN:VTIMEZONE\r\nTZID:Europe/Rome\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nTZNAME:CEST\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nTZNAME:CET\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n`;
function icsEscape(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1"); }
function icsFor(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  let s = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//DISCO//Group meetings//EN\r\nCALSCALE:GREGORIAN\r\n${VTZ}`;
  for (const e of events) {
    const d = e.date.replace(/-/g, "");
    const t = (e.time || "").replace(":", "");
    const te = (e.end || "").replace(":", "");
    s += "BEGIN:VEVENT\r\n";
    s += `UID:${e.uid}@disco\r\nDTSTAMP:${stamp}\r\n`;
    if (t) {
      s += `DTSTART;TZID=Europe/Rome:${d}T${t}00\r\n`;
      s += `DTEND;TZID=Europe/Rome:${d}T${te || String(Number(t.slice(0, 2)) + 1).padStart(2, "0") + t.slice(2)}00\r\n`;
    } else {
      s += `DTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, "")}\r\n`;
    }
    s += `SUMMARY:${icsEscape(e.title)}\r\n`;
    if (e.where) s += `LOCATION:${icsEscape(e.where)}\r\n`;
    if (e.notes) s += `DESCRIPTION:${icsEscape(e.notes)}\r\n`;
    s += "END:VEVENT\r\n";
  }
  return s + "END:VCALENDAR\r\n";
}
function downloadIcs(events, filename) {
  const blob = new Blob([icsFor(events)], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
}
function meetingItem(e, withButton = true) {
  const { d, m } = parts(e.date);
  return `<li class="meeting">
    <div class="datechip"><span>${MON[m - 1]}</span><b>${d}</b></div>
    <div class="meeting-body">
      <div class="meeting-title">${esc(e.title)}</div>
      <div class="meta">${fmtDate(e.date, { weekday: true })}${e.time ? ` · ${esc(e.time)}${e.end ? "–" + esc(e.end) : ""}` : ""}${e.where ? ` · ${mdi(e.where)}` : ""}</div>
      ${e.notes ? `<div class="notes">${mdi(e.notes)}</div>` : ""}
    </div>
    ${withButton ? `<button class="btn-ghost small" data-ics="${esc(e.uid)}" title="Add to your calendar">+ Calendar</button>` : ""}
  </li>`;
}
function bindIcs(root, events) {
  root.querySelectorAll("[data-ics]").forEach((b) =>
    b.addEventListener("click", () => {
      const e = events.find((x) => x.uid === b.dataset.ics);
      if (e) downloadIcs([e], `${e.title.replace(/[^\w]+/g, "-")}-${e.date}.ics`);
    }));
}

/* ---------------- pages ---------------- */
const render = {};

render.home = async (cfg, main) => {
  main.innerHTML = `
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-text">
        <h1>${esc(cfg.name)}</h1>
        <p class="acronym">${acronym(cfg)}</p>
        <p class="tagline">${esc(cfg.tagline)}</p>
        <div class="cta">
          <a class="btn" href="research.html">Our research</a>
          <a class="btn-ghost" href="people.html">Our group</a>
        </div>
      </div>
      <img class="hero-logo" src="assets/img/logo.svg" alt="DISCO logo: a disco ball wrapped in an accretion disc">
    </div>
    ${cfg.hero_credit ? `<span class="hero-credit">${esc(cfg.hero_credit)}</span>` : ""}
  </section>`;
};

function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }
function avatar(p, size) {
  return p.photo
    ? `<img class="avatar" src="assets/img/people/${esc(p.photo)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`
    : `<span class="avatar initials" style="width:${size}px;height:${size}px;font-size:${size * 0.36}px">${esc(initials(p.name))}</span>`;
}

render.research = async (cfg, main) => {
  const [research, pubs] = await Promise.all([load("research"), load("publications")]);
  main.innerHTML = `
  <section class="wrap page-head">
    <h1>Research</h1>
    <p class="lead">Accretion onto black holes is the same physics from the nearest galactic nuclei to the first quasars.
    We follow it across the whole range of distances and look-back times.</p>
    <div class="filters" role="group" aria-label="Filter by scale">
      <button class="chip active" data-f="all">All</button>
      <button class="chip" data-f="local">Local Universe</button>
      <button class="chip" data-f="distant">Distant Universe</button>
    </div>
  </section>
  <section class="wrap research-list">
    ${research.map((r) => {
      const n = pubs.filter((p) => p.topic === r.title).length;
      return `<article class="card research ${esc(r.scale)}" id="${slug(r.title)}" data-scale="${esc(r.scale)}">
        <span class="pill ${esc(r.scale)}">${scaleLabel[r.scale] || ""}</span>
        <h2>${esc(r.title)}</h2>
        <p class="short">${esc(r.short)}</p>
        <div class="prose">${md(r.text)}</div>
        ${n ? `<a class="more" href="publications.html?topic=${encodeURIComponent(r.title)}">${n} group paper${n > 1 ? "s" : ""} on this →</a>` : ""}
      </article>`;
    }).join("")}
  </section>`;
  main.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
    main.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
    const f = c.dataset.f;
    main.querySelectorAll("article.research").forEach((a) => {
      a.hidden = !(f === "all" || a.dataset.scale === f || a.dataset.scale === "both");
    });
  }));
  if (location.hash) $(location.hash)?.scrollIntoView();
};

render.people = async (cfg, main) => {
  const people = await load("people");
  const groups = [["founder", "Founders"], ["member", "Members"], ["student", "Students"], ["alumni", "Alumni"]];
  const linkIcons = { email: "Email", orcid: "ORCID", website: "Website", ads: "ADS", github: "GitHub" };
  main.innerHTML = `<section class="wrap page-head"><h1>People</h1>
    <p class="lead">We are a distributed group working across institutes in Italy and Europe.</p></section>
    ${groups.map(([role, label]) => {
      const list = people.filter((p) => (p.role || "member") === role);
      if (!list.length) return "";
      return `<section class="wrap"><h2 class="group-title">${label}</h2><div class="grid people">
        ${list.map((p) => `<article class="card person">
          ${avatar(p, 96)}
          <h3>${esc(p.name)}</h3>
          <div class="meta">${esc(p.position || "")}${p.affiliation ? `<br>${esc(p.affiliation)}` : ""}</div>
          ${p.interests ? `<p>${esc(p.interests)}</p>` : ""}
          <div class="links">${Object.entries(p.links || {}).filter(([, v]) => v).map(([k, v]) =>
            `<a href="${k === "email" ? "mailto:" + esc(v) : esc(v)}">${linkIcons[k] || esc(k)}</a>`).join("")}</div>
        </article>`).join("")}</div></section>`;
    }).join("")}`;
};

render.publications = async (cfg, main) => {
  const [pubs, people] = await Promise.all([load("publications"), load("people")]);
  const topics = [...new Set(pubs.map((p) => p.topic).filter(Boolean))];
  const years = [...new Set(pubs.map((p) => p.year))].sort((a, b) => b - a);
  const regs = people.map((p) => {
    const w = p.name.trim().split(/\s+/); const sur = w[w.length - 1];
    return new RegExp(`(${w[0][0]}\\.\\s?(?:[A-Z]\\.\\s?)*${sur.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "g");
  });
  const highlight = (s) => regs.reduce((acc, r) => acc.replace(r, '<b class="me">$1</b>'), esc(s));
  const authorsHtml = (a) => {
    const list = String(a).split(/,\s*/);
    if (list.length <= 8) return highlight(a);
    const short = list.slice(0, 3).join(", ");
    const ours = list.slice(3).filter((x) => regs.some((r) => { r.lastIndex = 0; return r.test(x); }));
    return `<span class="a-short">${highlight(short)} et al.${ours.length ? ` (incl. ${highlight(ours.join(", "))})` : ""}
      <button class="linkish" data-expand>all ${list.length} authors</button></span><span class="a-full" hidden>${highlight(a)}</span>`;
  };
  const params = new URLSearchParams(location.search);
  const state = { q: "", topic: params.get("topic") || "", type: "" };
  main.innerHTML = `
  <section class="wrap page-head">
    <h1>Publications</h1>
    <p class="lead">Papers co-authored by members of the group.${cfg.ads_library ? ` Full list on <a href="${esc(cfg.ads_library)}">NASA/ADS</a>.` : ""}</p>
    <div class="pub-tools">
      <input type="search" id="q" placeholder="Search title, author, journal…" aria-label="Search publications">
      <select id="topic" aria-label="Topic"><option value="">All topics</option>${topics.map((t) => `<option${t === state.topic ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
      <select id="type" aria-label="Type"><option value="">All types</option><option value="refereed">Refereed</option><option value="proceedings">Proceedings</option><option value="submitted">Submitted</option></select>
    </div>
    <p class="muted" id="count"></p>
  </section>
  <section class="wrap" id="publist"></section>`;
  const draw = () => {
    const q = state.q.toLowerCase();
    const shown = pubs.filter((p) =>
      (!state.topic || p.topic === state.topic) && (!state.type || p.type === state.type) &&
      (!q || `${p.title} ${p.authors} ${p.journal} ${p.year}`.toLowerCase().includes(q)));
    $("#count").textContent = `${shown.length} of ${pubs.length} papers`;
    $("#publist").innerHTML = years.map((y) => {
      const ps = shown.filter((p) => p.year === y); if (!ps.length) return "";
      return `<h2 class="year">${y}</h2><ol class="pubs">${ps.map((p) => {
        const link = p.link || `https://ui.adsabs.harvard.edu/search/q=${encodeURIComponent(`title:"${p.title}"`)}`;
        return `<li class="pub">
          <a class="pub-title" href="${esc(link)}" target="_blank" rel="noopener">${esc(p.title)}</a>
          <div class="authors">${authorsHtml(p.authors)}</div>
          <div class="meta"><i>${esc(p.journal)}</i> (${esc(p.year)})${p.type && p.type !== "refereed" ? ` · <span class="tag">${esc(p.type)}</span>` : ""}${p.topic ? ` · <span class="tag">${esc(p.topic)}</span>` : ""}</div>
        </li>`; }).join("")}</ol>`;
    }).join("") || `<p class="muted">No papers match.</p>`;
    $("#publist").querySelectorAll("[data-expand]").forEach((b) => b.addEventListener("click", () => {
      const li = b.closest(".authors"); li.querySelector(".a-short").hidden = true; li.querySelector(".a-full").hidden = false;
    }));
  };
  $("#q").addEventListener("input", (e) => { state.q = e.target.value; draw(); });
  $("#topic").addEventListener("change", (e) => { state.topic = e.target.value; draw(); });
  $("#type").addEventListener("change", (e) => { state.type = e.target.value; draw(); });
  draw();
};

render.theses = async (cfg, main) => {
  const theses = await load("theses");
  const order = { open: 0, "in progress": 1, assigned: 2, closed: 3 };
  theses.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
  main.innerHTML = `
  <section class="wrap page-head">
    <h1>Thesis proposals</h1>
    <p class="lead">Looking for a Bachelor, Master or PhD project on black holes? These are the projects we are currently offering.
    Don't see the right one? Write to us${cfg.email ? ` at <a href="mailto:${esc(cfg.email)}?subject=${encodeURIComponent("Thesis enquiry")}">${esc(cfg.email)}</a>` : ""} — we are happy to shape a project around your interests.</p>
    <div class="filters" role="group" aria-label="Filter by status">
      <button class="chip active" data-f="open">Open</button>
      <button class="chip" data-f="all">All</button>
    </div>
  </section>
  <section class="wrap grid theses">
    ${theses.map((t) => `<article class="card thesis" data-status="${esc(t.status)}">
      <div class="badges"><span class="pill">${esc(t.level)}</span><span class="pill status ${slug(t.status)}">${esc(t.status)}</span></div>
      <h2>${esc(t.title)}</h2>
      <dl>
        ${t.supervisors ? `<dt>Supervisors</dt><dd>${esc(t.supervisors)}</dd>` : ""}
        ${t.student ? `<dt>Student</dt><dd>${esc(t.student)}</dd>` : ""}
        ${t.where ? `<dt>Where</dt><dd>${esc(t.where)}</dd>` : ""}
        ${t.skills ? `<dt>Skills</dt><dd>${esc(t.skills)}</dd>` : ""}
      </dl>
      <div class="prose">${md(t.description)}</div>
      ${t.status === "open" && cfg.email ? `<a class="btn small" href="mailto:${esc(cfg.email)}?subject=${encodeURIComponent("Thesis: " + t.title)}">I'm interested</a>` : ""}
    </article>`).join("")}
  </section>`;
  const apply = (f) => main.querySelectorAll(".thesis").forEach((a) => (a.hidden = f === "open" && a.dataset.status !== "open"));
  main.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
    main.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c)); apply(c.dataset.f);
  }));
  apply("open");
};

render.conferences = async (cfg, main) => {
  const confs = await load("conferences");
  const today = todayStr();
  confs.sort((a, b) => ds(a.start).localeCompare(ds(b.start)));
  const up = confs.filter((c) => (ds(c.end) || ds(c.start)) >= today);
  const past = confs.filter((c) => (ds(c.end) || ds(c.start)) < today).reverse();
  main.innerHTML = `
  <section class="wrap page-head"><h1>Conferences & workshops</h1>
    <p class="lead">Meetings organised by the DISCO group.</p></section>
  <section class="wrap">
    ${up.length ? up.map((c) => `<article class="card conf">
      ${c.image ? `<img class="conf-img" src="${esc(c.image)}" alt="">` : ""}
      <div class="conf-main">
        <span class="pill status-${slug(c.status || "")}">${esc(c.status || "")}</span>
        <h2>${esc(c.name)}</h2>
        <div class="meta big">${fmtRange(ds(c.start), ds(c.end))} · ${esc(c.location || "")}</div>
        <div class="prose">${md(c.description)}</div>
        ${c.sessions?.length ? `<h3>Sessions</h3><ul class="sessions">${c.sessions.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
        ${c.speakers?.length ? `<h3>Invited speakers</h3><p class="speakers">${c.speakers.map(esc).join(" · ")}</p>` : ""}
        ${c.website ? `<a class="btn" href="${esc(c.website)}">Conference website</a>` : ""}
      </div>
      ${c.deadlines?.length ? `<aside class="deadlines"><h3>Key dates</h3><ul>${c.deadlines.map((d) =>
        `<li class="${ds(d.date) < today ? "done" : ""}"><span>${esc(d.label)}</span><time>${fmtDate(ds(d.date))}</time></li>`).join("")}
        <li><span>Conference</span><time>${fmtDate(ds(c.start))}</time></li></ul></aside>` : ""}
    </article>`).join("") : `<p class="muted">No upcoming events — stay tuned!</p>`}
  </section>
  ${past.length ? `<section class="wrap"><h2 class="group-title">Past events</h2><ul class="past">
    ${past.map((c) => `<li><b>${c.website ? `<a href="${esc(c.website)}">${esc(c.name)}</a>` : esc(c.name)}</b> · ${fmtRange(ds(c.start), ds(c.end))} · ${esc(c.location || "")}</li>`).join("")}
  </ul></section>` : ""}`;
};

render.news = async (cfg, main) => {
  const news = await load("news");
  news.sort((a, b) => ds(b.date).localeCompare(ds(a.date)));
  main.innerHTML = `<section class="wrap page-head"><h1>News</h1>
    <p class="lead">What the group has been up to.</p></section>
  <section class="wrap"><ul class="news-list">
    ${news.map((n) => `<li class="card news-item"><time>${fmtDate(ds(n.date))}</time><div class="prose">${md(n.text)}</div></li>`).join("")}
  </ul></section>`;
};

render.meetings = async (cfg, main) => {
  const meetings = await load("meetings");
  const events = expandMeetings(meetings);
  const today = todayStr();
  const upcoming = events.filter((e) => e.date >= today);
  let view = parts(upcoming[0]?.date || today); // start on the month of the next meeting
  main.innerHTML = `
  <section class="wrap page-head">
    <h1>Calendar</h1>
    <p class="lead">When and where the group meets. Use <b>+ Calendar</b> to add a meeting to your own calendar,
    or download them all at once.</p>
    <button class="btn" id="all-ics">Download all meetings (.ics)</button>
  </section>
  <section class="wrap cal-layout">
    <div class="card calendar">
      <div class="cal-head">
        <button class="btn-ghost small" id="prev" aria-label="Previous month">←</button>
        <h2 id="cal-title"></h2>
        <button class="btn-ghost small" id="next" aria-label="Next month">→</button>
      </div>
      <div class="cal-grid" id="cal"></div>
    </div>
    <div>
      <h2 class="group-title" id="list-title">Upcoming</h2>
      <ul class="meetings" id="mlist"></ul>
    </div>
  </section>
  ${cfg.google_calendar_embed ? `<section class="wrap"><h2 class="group-title">Shared calendar</h2>
    <iframe class="gcal" src="${esc(cfg.google_calendar_embed)}" loading="lazy" title="Group calendar"></iframe></section>` : ""}`;

  const showList = (list, title) => {
    $("#list-title").textContent = title;
    $("#mlist").innerHTML = list.length ? list.map((e) => meetingItem(e)).join("") : `<li class="muted">Nothing scheduled.</li>`;
    bindIcs($("#mlist"), events);
  };
  const drawCal = () => {
    const { y, m } = view;
    $("#cal-title").textContent = `${MONTHS[m - 1]} ${y}`;
    const first = `${y}-${String(m).padStart(2, "0")}-01`;
    const lead = (weekday(first) + 6) % 7; // Monday first
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let html = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => `<div class="dow">${d}</div>`).join("");
    for (let i = 0; i < lead; i++) html += `<div class="day empty"></div>`;
    for (let d = 1; d <= days; d++) {
      const s = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const evs = events.filter((e) => e.date === s);
      html += `<button class="day${s === today ? " today" : ""}${evs.length ? " has" : ""}" data-d="${s}" ${evs.length ? "" : "tabindex=-1"}>
        <span class="n">${d}</span>${evs.map((e) => `<span class="ev" title="${esc(e.title)}">${esc(e.time || "")} ${esc(e.title)}</span>`).join("")}</button>`;
    }
    $("#cal").innerHTML = html;
    $("#cal").querySelectorAll(".day.has").forEach((b) => b.addEventListener("click", () =>
      showList(events.filter((e) => e.date === b.dataset.d), fmtDate(b.dataset.d, { weekday: true, long: true }))));
  };
  $("#prev").onclick = () => { view = view.m === 1 ? { y: view.y - 1, m: 12 } : { y: view.y, m: view.m - 1 }; drawCal(); };
  $("#next").onclick = () => { view = view.m === 12 ? { y: view.y + 1, m: 1 } : { y: view.y, m: view.m + 1 }; drawCal(); };
  $("#all-ics").onclick = () => downloadIcs(events, "DISCO-meetings.ics");
  drawCal();
  showList(upcoming.slice(0, 6), "Upcoming");
};

/* ---------------- boot ---------------- */
(async function () {
  const page = document.body.dataset.page || "home";
  const cfg = await load("config");
  renderChrome(cfg, page);
  await render[page](cfg, $("#main"));
})();
