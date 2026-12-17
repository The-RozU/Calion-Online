import {character,orders,power} from './data.js';
import assert from 'node:assert/strict';
const m=new Map();let now=Date.now();Date.now=()=>now;
global.localStorage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
const go=c=>orders(true,c);
await character(true,{name:"Test",portrait:1});
await go(1);await assert.rejects(go(-1));await assert.rejects(go(42));
await go(32);await assert.rejects(go(32));
await go(22);let h=await go(24);assert.deepEqual(power(h),[14,3]);
h=await go(41);assert.equal(h.health,94);
assert.equal((await go(27)).health,100);
now+=600000;assert.equal((await go(-1)).xp,27);
for(let i=0;i<7;i++)h=await go(41);
assert.equal(h.level,2);assert.equal(h.xp,11);assert.equal(h.points,3);
for(let i=0;i<3;i++)h=await go(11);
await assert.rejects(go(11));assert.equal(h.strength,8);
h=await go(42);assert.equal(h.victory,true);
while(h.health)h=await go(42);
assert.equal(h.victory,false);assert.equal((await go(45)).health,25);
console.log("PASS")
assert.equal((await go(51)).honors[0],1);
await assert.rejects(go(51));
console.log('PASS rewards')
