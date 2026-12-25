import assert from 'node:assert/strict';
import { factsOf } from '../../src/facts.mjs';
/** Reads the log of facts through receipts that refuse an unknown field, so a renamed fact cannot go silent. */
export function checkFacts(campaign) {
  const strict = receipts => Object.fromEntries(Object.entries(receipts).map(([id, receipt]) => [id, new Proxy(receipt, { get(target, key) { assert.ok(typeof key === 'symbol' || key in target, `${id} has no fact named ${String(key)}`); return target[key]; } })]));
  const facts = factsOf({ ...campaign, completed: strict(campaign.completed), contracts: strict(campaign.contracts) });
  for (const fact of facts) for (const [key, value] of Object.entries(fact)) assert.ok(value && !/\b(undefined|NaN|null)\b/.test(value), `${fact.id} ${key}: ${value}`);
  for (const id of [...Object.keys(campaign.completed), ...Object.keys(campaign.contracts)]) assert.ok(facts.some(fact => fact.report === id), `${id} leaves nothing in the log`);
  return facts;
}
