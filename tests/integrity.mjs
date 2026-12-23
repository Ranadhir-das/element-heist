import assert from 'node:assert/strict'
import db from 'periodic-table/data.json' with { type: 'json' }
import { cases, shops } from '../cases.ts'
import { extra, profile } from '../exhibits.ts'
const first = [
  'C',
  'Ca',
  'H',
  'O',
  'Na',
  'Cl',
  'Fe',
  'Cu',
  'Mg',
  'Ag',
  'Zn',
  'N',
]
const rows = [...db].sort(
  (a, b) =>
    (first.indexOf(a.symbol) + 1 || 99) - (first.indexOf(b.symbol) + 1 || 99) ||
    ((a.atomicNumber * 53) % 119) - ((b.atomicNumber * 53) % 119),
)
assert.equal(new Set(db.map((e) => e.symbol)).size, 118)
assert.deepEqual(
  db.map((r) => r.atomicNumber),
  Array.from({ length: 118 }, (_, i) => i + 1),
)
assert.equal(cases.length, 15)
assert.equal(new Set(shops).size, 60)
let total = 0,
  authored = 0
for (let [i, t] of rows.entries()) {
  let s = t.symbol
  t.n =
    t.groupBlock === 'noble gas'
      ? 5 + (i % 6)
      : ['alkali metal', 'halogen'].includes(t.groupBlock)
        ? 40 + (i % 61)
        : 10 + (i % 16)
  t.items = [
    ...new Set([
      s,
      ...cases
        .flatMap((r) => [r[3] === s ? r[4] : null, r[5] === s ? r[6] : null])
        .filter(Boolean),
      ...(extra[s] || []),
    ]),
  ]
  assert(t.items.length <= t.n)
  assert.equal(t.items[0], s)
  total += t.n
  authored += t.items.length
  for (let j = 0; j < t.n; j++) {
    if (t.items[j]) assert(t.items[j].match(/[A-Z][a-z]?/g).includes(s))
    assert(profile(t, j).length === 4)
  }
}
for (let c of cases) {
  assert(c[0] >= 7 && c[0] <= 12)
  assert.notEqual(c[7], c[8])
  for (let j of [3, 5])
    assert(rows.find((r) => r.symbol === c[j])?.items.includes(c[j + 1]))
}
assert.equal(
  new Set([0, 1, 4, 5, 6, 8, 11, 13].map((i) => cases[i][3])).size,
  8,
)
console.log('PASS', {
  towers: db.length,
  places: shops.length,
  cases: cases.length,
  total,
  authored,
  archives: total - authored,
})
