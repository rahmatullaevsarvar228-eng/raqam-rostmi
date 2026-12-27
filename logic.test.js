const test = require("node:test");
const assert = require("node:assert");
const L = require("./logic.js");
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);
const code = (fn, c) => assert.throws(fn, (e) => e.code === c);

test("real salary growth", () => {
  near(L.realGrowth(15, 10).value, 4.55);
  assert.deepStrictEqual(L.realGrowth(15, 10).statuses, ["follows", "ned"]);
  assert.strictEqual(L.realGrowth(10, 10).value, 0);
  assert.strictEqual(L.realGrowth(10, 10).statuses[0], "not");
  near(L.realGrowth(5, 10).value, -4.55);
  assert.strictEqual(L.realGrowth(5, 10).statuses[0], "not");
});
test("percent and percentage points", () => {
  const r = L.points(5, 7);
  near(r.pp, 2); near(r.relative, 40);
  assert.deepStrictEqual(r.statuses, ["follows", "follows", "ned"]);
  assert.strictEqual(L.points(0, 3).relative, null);
  assert.strictEqual(L.points(7, 5).statuses[2], "not");
});
test("GDP per capita", () => {
  near(L.perCapita(20, 10).value, 9.09);
  assert.strictEqual(L.perCapita(2, 2).value, 0);
  assert.strictEqual(L.perCapita(2, 2).statuses[0], "not");
});
test("mean and median", () => {
  const a = L.meanMedian([2, 2, 2, 2, 42]);
  near(a.mean, 10); near(a.median, 2);
  const b = L.meanMedian([1, 2, 3, 4, 100]);
  near(b.mean, 22); near(b.median, 3); near(b.meanWithoutMax, 2.5);
  assert.strictEqual(b.below, 4);
  assert.deepStrictEqual(b.statuses, ["ned"]);
});
test("low base", () => {
  const r = L.lowBase(100, 400);
  near(r.percent, 300); near(r.units, 300);
});
test("input validation", () => {
  code(() => L.num(""), "empty");
  code(() => L.num("abc"), "nan");
  code(() => L.num("1e999"), "nan");
  code(() => L.realGrowth(5, -100), "min100");
  code(() => L.perCapita(5, -150), "min100");
  code(() => L.lowBase(0, 5), "zeroBase");
  code(() => L.lowBase(-1, 5), "negative");
  code(() => L.parseList("5"), "few");
  near(L.num("4,5"), 4.5);
  assert.doesNotThrow(() => L.realGrowth(5, -2)); // deflation is valid
});
test("display never hides a non-zero value", () => {
  assert.strictEqual(L.format(0.00001), "0.00001");
  assert.strictEqual(L.format(4.5454545), "4.55");
  assert.strictEqual(L.format(0), "0");
});
