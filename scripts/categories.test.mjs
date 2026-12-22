// node scripts/categories.test.mjs
import assert from 'node:assert/strict';
import { categorize } from './categories.mjs';
import { plan } from './topics.mjs';
assert.deepEqual(categorize({ name: 'pong-for-garmin', language: 'Monkey C' }), ['games', 'garmin']);
assert.deepEqual(categorize({ name: 'x', topics: ['minecraft'] }), ['minecraft']);
assert.deepEqual(categorize({ name: 'Charging-screen', language: 'Monkey C' }), ['garmin']);
assert.deepEqual(categorize({ name: 'zzz' }), ['other']);
assert.deepEqual(categorize({ name: 'snake' }, { snake: ['pc'] }), ['pc']);
assert.deepEqual(categorize({ name: 'pizza-calc', language: 'HTML' }), ['web']);
assert.deepEqual(categorize({ name: 'last-ember', language: 'C#', description: 'survival game' }), ['games']);
assert.deepEqual(categorize({ name: 'snake' }, {}, { snake: ['pc'] }), ['games', 'pc']);
assert.deepEqual(categorize({ name: 'zzz' }, {}, { zzz: ['hp'] }), ['hp']);
assert.deepEqual(categorize({ name: 'snake' }, {}, {}, { snake: ['games'] }), ['other']);
assert.deepEqual(plan(['mine', 'ai'], ['ai'], ['game']), { next: ['mine', 'game'], managed: ['game'], changed: true });
assert.equal(plan(['game'], [], ['game']).changed, false);
assert.deepEqual(plan(['game'], [], []).next, ['game']); // a topic the owner added stays
console.log('ok');
