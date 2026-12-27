/* Pure calculations and status rules. Works in the browser and in Node. */
(function (root) {
  "use strict";
  const EPS = 1e-9;
  const FOLLOWS = "follows", NOT = "not", NED = "ned";

  const zero = (x) => (Math.abs(x) < EPS ? 0 : x);
  const fail = (code) => { const e = new Error(code); e.code = code; throw e; };

  // Accepts "4.5", "4,5", "-2"; rejects empty and non-numeric text.
  function num(text) {
    const s = String(text).trim().replace(/\s/g, "").replace(",", ".");
    if (s === "") fail("empty");
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) fail("nan");
    const v = Number(s);
    if (!Number.isFinite(v)) fail("nan");
    return v;
  }
  const above100 = (v) => (v > -100 ? v : fail("min100"));

  // (1 + a) / (1 + b) - 1, in percent
  function ratioGrowth(a, b) {
    above100(a); above100(b);
    return zero(((1 + a / 100) / (1 + b / 100) - 1) * 100);
  }
  const positive = (x) => (x > 0 ? FOLLOWS : NOT);

  function realGrowth(salary, inflation) {
    const value = ratioGrowth(salary, inflation);
    return { value, statuses: [positive(value), NED] };
  }
  function perCapita(gdp, population) {
    const value = ratioGrowth(gdp, population);
    return { value, statuses: [positive(value), NED] };
  }
  function points(from, to) {
    if (from < 0 || to < 0) fail("negative");
    const pp = zero(to - from);
    const relative = from === 0 ? null : zero(((to - from) / from) * 100);
    const up = pp > 0;
    // "rose by N%" using the point difference: unclear unless both readings coincide
    const vague = !up ? NOT : (relative !== null && zero(relative - pp) === 0 ? FOLLOWS : NED);
    return { pp, relative, statuses: [positive(pp), relative === null ? NED : positive(relative), vague] };
  }
  function parseList(text) {
    const parts = String(text).split(/[\s,;]+/).filter(Boolean);
    if (parts.length === 0) fail("empty");
    const values = parts.map(num);
    if (values.length < 2) fail("few");
    return values;
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  function median(a) {
    const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function meanMedian(values) {
    const avg = mean(values);
    const withoutMax = [...values].sort((x, y) => x - y).slice(0, -1);
    return {
      mean: avg,
      median: median(values),
      below: values.filter((v) => avg - v > EPS).length,
      count: values.length,
      meanWithoutMax: mean(withoutMax),
      statuses: [NED],
    };
  }
  function lowBase(from, to) {
    if (from < 0 || to < 0) fail("negative");
    if (from === 0) fail("zeroBase");
    const percent = zero(((to - from) / from) * 100);
    return { percent, units: zero(to - from), times: to / from, statuses: [positive(percent), NED] };
  }

  // Rounding is for display only. A non-zero value never shows as zero.
  function format(x, digits = 2) {
    if (x === 0) return "0";
    let d = digits;
    while (d < 12 && Number(x.toFixed(d)) === 0) d++;
    return String(Number(x.toFixed(d)));
  }

  const api = { FOLLOWS, NOT, NED, num, realGrowth, perCapita, points, parseList, meanMedian, lowBase, format };
  if (typeof module !== "undefined") module.exports = api; else root.Logic = api;
})(this);
