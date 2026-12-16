import assert from 'node:assert/strict';
import { parseValorDecimal } from '../src/utils/valores.ts';
for (const [s, n] of [
  ['1.200,30', 1200.3],
  ['14.20', 14.2],
  ['1.000', 1000],
  ['0,02', 0.02],
  ['1,2', 1.2],
])
  assert.equal(parseValorDecimal(s), n);
for (const s of ['-2', '1,2,3', '-1.00', '2,003', 'abc1', '', '1e4'])
  assert(Number.isNaN(parseValorDecimal(s)));
