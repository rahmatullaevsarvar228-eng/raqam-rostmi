(function () {
  "use strict";
  const L = window.Logic;
  const $ = (s) => document.querySelector(s);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const f = (x) => L.format(x);
  const CODES = { cpi: "FP.CPI.TOTL.ZG", gdp: "NY.GDP.MKTP.KD.ZG", pc: "NY.GDP.PCAP.KD.ZG", pop: "SP.POP.GROW" };

  const TOOLS = {
    real: { example: ["15", "10"], run: ([a, b]) => { const r = L.realGrowth(L.num(a), L.num(b)); return { r, v: { v: f(r.value) } }; } },
    points: { example: ["5", "7"], run: ([a, b], t) => { const r = L.points(L.num(a), L.num(b)); return { r, v: { pp: f(r.pp), rel: r.relative === null ? t.na : f(r.relative) }, skip: r.relative === null ? [1] : [] }; } },
    capita: { example: ["20", "10"], run: ([a, b]) => { const r = L.perCapita(L.num(a), L.num(b)); return { r, v: { v: f(r.value) } }; } },
    mean: { example: ["1 2 3 4 100"], run: ([a]) => { const r = L.meanMedian(L.parseList(a)); return { r, v: { mean: f(r.mean), median: f(r.median), below: r.below, count: r.count, wm: f(r.meanWithoutMax) } }; } },
    low: { example: ["100", "400"], run: ([a, b]) => { const r = L.lowBase(L.num(a), L.num(b)); return { r, v: { p: f(r.percent), u: f(r.units), t: f(r.times), from: a } }; } },
  };

  let lang = "en", current = "real", data = window.SNAPSHOT, isLive = false, chart = null, wbYear = null;
  const values = {}, checked = {};
  try { if (localStorage.getItem("lang") === "uz") lang = "uz"; } catch (e) { /* storage may be blocked */ }
  for (const k in TOOLS) values[k] = [...TOOLS[k].example];
  const T = () => window.I18N[lang];

  function renderStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = T()[n.dataset.t]; });
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    const tabs = $("#tabs");
    tabs.setAttribute("aria-label", T().tools);
    tabs.replaceChildren(...Object.keys(TOOLS).map((k) => {
      const b = el("button", T()[k].name);
      b.type = "button";
      b.setAttribute("aria-pressed", k === current);
      b.onclick = () => { current = k; renderStatic(); tabs.querySelector('[aria-pressed="true"]').focus(); };
      return b;
    }));
    renderTool();
    renderData();
  }

  function renderTool() {
    const t = T()[current], form = $("#form");
    $("#tool-q").textContent = t.q;
    form.replaceChildren();
    t.f.forEach((label, i) => {
      const wrap = el("label", undefined, "field");
      const input = el(current === "mean" ? "textarea" : "input");
      if (current !== "mean") input.inputMode = "decimal";
      input.value = values[current][i];
      input.oninput = () => { values[current][i] = input.value; checked[current] = false; wbYear = null; $("#out").replaceChildren(); };
      wrap.append(el("span", label), input);
      form.append(wrap);
    });
    const actions = el("div", undefined, "actions");
    const go = el("button", T().calc, "primary");
    const reset = el("button", T().reset);
    reset.type = "button";
    reset.onclick = () => { values[current] = [...TOOLS[current].example]; checked[current] = false; wbYear = null; renderTool(); };
    actions.append(go, reset);
    form.append(actions);
    if (current === "real" || current === "capita") form.append(wbPicker());
    form.onsubmit = (e) => { e.preventDefault(); checked[current] = true; renderResult(); };
    renderResult();
  }

  function wbPicker() {
    const row = el("div", undefined, "actions");
    row.style.marginTop = "12px";
    const label = el("label", T().year + " ");
    const select = el("select");
    [...data.years].reverse().forEach((y) => select.append(new Option(y, y)));
    if (wbYear) select.value = wbYear;
    label.append(select);
    const b = el("button", T().wb);
    b.type = "button";
    b.onclick = () => {
      const y = Number(select.value), i = data.years.indexOf(y);
      const get = (c) => String(Number(data.series[c][i].toFixed(2)));
      if (current === "real") values.real[1] = get(CODES.cpi);
      else values.capita = [get(CODES.gdp), get(CODES.pop)];
      wbYear = y; checked[current] = true; renderTool();
    };
    row.append(label, b);
    return row;
  }

  function renderResult() {
    const out = $("#out"), err = $("#error"), t = T()[current];
    out.replaceChildren(); err.textContent = "";
    if (!checked[current]) return;
    let res;
    try { res = TOOLS[current].run(values[current], t); }
    catch (e) { if (!e.code) throw e; err.textContent = T()["err_" + e.code]; return; }
    const { r, v, skip = [] } = res;
    const inputs = t.f.map((label, i) => `${label}: ${values[current][i]}`);
    const summary = fill(t.out, v);
    out.append(el("h3", T().input), el("p", inputs.join("; ")));
    out.append(el("h3", T().result), el("p", summary, "big"), el("p", t.formula, "formula"));
    if (current === "capita" && wbYear) {
      const official = data.series[CODES.pc][data.years.indexOf(wbYear)];
      out.append(el("p", fill(T().official, { y: wbYear, v: f(official) }), "muted"));
    }
    out.append(el("h3", T().claims));
    const claimLines = [];
    t.c.forEach((claim, i) => {
      if (skip.includes(i)) return;
      const text = fill(claim, v), status = r.statuses[i];
      const row = el("div", undefined, "claim");
      const mark = { follows: "✓ ", not: "✗ ", ned: "? " }[status];
      row.append(el("span", `“${text}”`), el("span", mark + T()[status], "status " + status));
      out.append(row);
      claimLines.push(`“${text}” - ${T()[status]}`);
    });
    const limit = fill(t.limit, v);
    out.append(el("h3", T().need), el("p", t.need), el("h3", T().limit), el("p", limit));
    const report = ["Raqam rostmi?", ...inputs, t.formula, summary, ...claimLines, `${T().need}: ${t.need}`, `${T().limit}: ${limit}`].join("\n");
    const copy = el("button", T().copy);
    copy.type = "button";
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(report); copy.textContent = T().copied; }
      catch (e) { const area = el("textarea"); area.value = report; area.rows = 8; out.append(el("p", T().copyFail), area); area.select(); }
    };
    out.append(copy);
  }

  function renderData() {
    $("#source").textContent = fill(T().wbNote, { d: data.updated, m: isLive ? T().live : T().snap });
    const rows = [["cpi", "#a12a1f", []], ["gdp", "#0b5d55", [8, 4]], ["pc", "#2f5fa8", [2, 3]], ["pop", "#7a5500", [12, 3, 2, 3]]];
    const table = $("#table");
    const head = el("tr");
    head.append(el("th", T().year), ...data.years.map((y) => el("th", String(y))));
    table.replaceChildren(head, ...rows.map(([k]) => {
      const tr = el("tr");
      tr.append(el("th", T()[k]), ...data.series[CODES[k]].map((x) => el("td", x === null ? "-" : x.toFixed(1))));
      return tr;
    }));
    if (!window.Chart) return;
    if (chart) chart.destroy();
    chart = new window.Chart($("#chart"), {
      type: "line",
      data: { labels: data.years, datasets: rows.map(([k, color, dash]) => ({ label: T()[k], data: data.series[CODES[k]], borderColor: color, backgroundColor: color, borderDash: dash, borderWidth: 2 })) },
      options: { maintainAspectRatio: false, animation: false, plugins: { legend: { position: "bottom" } } },
    });
  }

  async function loadLive() {
    const url = `https://api.worldbank.org/v2/country/UZB/indicator/${Object.values(CODES).join(";")}?source=2&format=json&per_page=200&date=${data.years[0]}:${new Date().getFullYear()}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return;
      const [meta, rows] = await res.json();
      // keep only years where all four indicators have a value
      const years = [...new Set(rows.map((r) => Number(r.date)))].sort((a, b) => a - b)
        .filter((y) => Object.values(CODES).every((c) => rows.some((r) => r.indicator.id === c && Number(r.date) === y && r.value !== null)));
      if (years.length < 2) return;
      const series = {};
      Object.values(CODES).forEach((c) => { series[c] = years.map((y) => rows.find((r) => r.indicator.id === c && Number(r.date) === y).value); });
      data = { updated: meta.lastupdated, years, series };
      isLive = true;
      renderData();
      if (current === "real" || current === "capita") renderTool();
    } catch (e) { /* offline or blocked: the saved copy stays */ }
  }

  document.querySelectorAll("[data-lang]").forEach((b) => {
    b.onclick = () => { lang = b.dataset.lang; try { localStorage.setItem("lang", lang); } catch (e) { /* ignore */ } renderStatic(); };
  });
  renderStatic();
  loadLive();
})();
