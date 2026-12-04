import assert from 'node:assert/strict';
import test from 'node:test';
import { entrySignal } from '../src/strategies/sol-ha4-ls/entry-signal.ts';

const ready = { enabled:true, ha4h:true, dailyHa:true, range:false, afterStop:false, quantity:1 };
const context = { hasData:true, inWindow:true, accountBusy:false };
test('daily HA BUY blocks a new SELL even when SELL 4H HA is bearish', () => {
  const r = entrySignal({...ready, ha4h:false}, {...ready, dailyHa:false}, context);
  assert.equal(r.signal, 'CZEKAJ');
  assert.deepEqual(r.sell, ['dailyHa']);
});
test('daily HA SELL blocks BUY independently from SELL filters', () => {
  const r = entrySignal({...ready, dailyHa:false}, {...ready, range:true}, context);
  assert.equal(r.signal, 'CZEKAJ');
  assert.deepEqual(r.buy, ['dailyHa']);
  assert.deepEqual(r.sell, ['range']);
});
test('eligible SELL is shown only when all its entry conditions pass', () => {
  assert.equal(entrySignal({...ready, ha4h:false}, ready, context).signal, 'SELL');
});
test('eligible BUY has source priority over an eligible SELL', () => {
  assert.equal(entrySignal(ready, ready, context).signal, 'BUY');
});
test('an occupied account blocks new entries without presenting its position as a signal', () => {
  const r = entrySignal(ready, ready, {...context, accountBusy:true});
  assert.equal(r.signal, 'CZEKAJ');
  assert.deepEqual(r.common, ['accountBusy']);
});
for (const [key, value, blocker] of [
  ['enabled',false,'disabled'], ['range',true,'range'], ['afterStop',true,'afterStop'], ['quantity',0,'quantity'],
]) test(`${blocker} prevents a new SELL`, () => {
  const r = entrySignal({...ready, enabled:false}, {...ready, [key]:value}, context);
  assert.equal(r.signal, 'CZEKAJ');
  assert.deepEqual(r.sell, [blocker]);
});
for (const [key, blocker] of [['hasData','noData'], ['inWindow','outsideWindow']]) test(`${blocker} blocks both directions`, () => {
  const r = entrySignal(ready, ready, {...context, [key]:false});
  assert.equal(r.signal, 'CZEKAJ');
  assert.deepEqual(r.common, [blocker]);
});
test('the current ATR value is carried through to the panel', () => {
  assert.equal(entrySignal(ready, ready, {...context, atr:2.34}).atr, 2.34);
});
test('an active SHORT without an exit signal is held, even if daily HA blocks new entries', () => {
  const r = entrySignal({...ready, ha4h:false}, {...ready, dailyHa:false}, {...context, accountBusy:true, holdSide:'SELL'});
  assert.equal(r.signal, 'TRZYMAJ SHORT');
  assert.deepEqual(r.sell, ['dailyHa']);
});
test('an active LONG without an exit signal is held', () => {
  assert.equal(entrySignal(ready, ready, {...context, accountBusy:true, holdSide:'BUY'}).signal, 'TRZYMAJ LONG');
});
test('a hold assessment cannot appear on an empty account or without confirmed data', () => {
  assert.equal(entrySignal(ready, ready, {...context, holdSide:'SELL'}).signal, 'BUY');
  assert.equal(entrySignal(ready, ready, {...context, hasData:false, accountBusy:true, holdSide:'SELL'}).signal, 'CZEKAJ');
});
test('ATR is omitted when the engine has no finite value', () => {
  assert.ok(!('atr' in entrySignal(ready, ready, context)));
  assert.ok(!('atr' in entrySignal(ready, ready, {...context, atr:NaN})));
});