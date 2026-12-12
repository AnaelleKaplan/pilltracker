'use strict';
const assert=require('node:assert/strict');const C=require('../core.js');
const {HOUR:H,DAY:D}=C;const now=Date.UTC(2026,0,2,12);let serial=0;
// Arbitrary fictional test values only. Not medication instructions.
function fixture(){const s=C.fresh();for(const m of C.MEDS)s.plan.meds[m.id]={strength:m.strengths[0],dose:1,interval:3,max24:m.strengths[0]*3};for(const [a,b] of C.PAIRS)s.plan.gaps[C.pairKey(a,b)]=0;s.plan.confirmed=true;s.plan.historyConfirmed=true;return s;}
const add=(s,med,at,count=1,strength=s.plan.meds[med].strength)=>s.entries.push({id:String(++serial),med,at,count,strength});
const item=(s,id,n=now)=>C.evaluate(s,n).items.find(i=>i.id===id);
let tests=0;function test(name,fn){fn();tests++;console.log('PASS',name);}
test('Fresh installation never gives dose eligibility',()=>assert.equal(C.evaluate(C.fresh(),now).status,'unconfigured'));
test('Missing history confirmation prevents checks',()=>{const s=fixture();s.plan.historyConfirmed=false;assert.equal(C.evaluate(s,now).status,'incomplete');});
test('Unknown cross-medication gap prevents checks',()=>{const s=fixture();s.plan.gaps['acamol:advil']=null;assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Confirmed empty history has all three windows open',()=>assert(C.evaluate(fixture(),now).items.every(i=>i.ready)));
test('Separate same-medication interval and exact boundary',()=>{const s=fixture();add(s,'acamol',now-H);assert.equal(item(s,'acamol').at,now+2*H);assert(item(s,'acamol',now+2*H).ready);assert(item(s,'advil').ready);});
test('Rolling 24h limit waits until oldest dose expires',()=>{const s=fixture();add(s,'acamol',now-22*H);add(s,'acamol',now-12*H);add(s,'acamol',now-5*H);assert.equal(item(s,'acamol').at,now+2*H);assert.equal(C.totals(s.entries,'acamol',now+2*H).count,2);assert(item(s,'acamol',now+2*H).ready);});
test('The later of interval and rolling limit wins',()=>{const s=fixture();add(s,'acamol',now-23*H);add(s,'acamol',now-15*H);add(s,'acamol',now-H);assert.equal(item(s,'acamol').at,now+2*H);});
test('Directional cross-medication spacing',()=>{const s=fixture();s.plan.gaps['acamol:advil']=4;s.plan.gaps['advil:acamol']=1;add(s,'acamol',now-H);assert.equal(item(s,'advil').at,now+3*H);assert(item(s,'optalgin').ready);});
test('Mixed Advil strengths aggregate in mg, not tablet count',()=>{const s=fixture();s.plan.meds.advil={strength:400,dose:1,interval:3,max24:800};add(s,'advil',now-22*H,1,200);add(s,'advil',now-8*H,1,400);assert.equal(C.totals(s.entries,'advil',now).mg,600);assert.equal(item(s,'advil').at,now+2*H);});
test('Unknown strength never counts as zero mg',()=>{const s=fixture();add(s,'advil',now-H,1,null);assert.equal(C.totals(s.entries,'advil',now).mg,null);assert.equal(C.evaluate(s,now).status,'unknown');});
test('An actual over-limit dose blocks checks',()=>{const s=fixture();add(s,'optalgin',now-H,4);assert.equal(C.evaluate(s,now).status,'exception');});
test('Too-close actual doses block all checks',()=>{const s=fixture();add(s,'acamol',now-2*H);add(s,'acamol',now-H);assert.equal(C.evaluate(s,now).status,'exception');});
test('Cross-medication violation blocks checks',()=>{const s=fixture();s.plan.gaps['acamol:advil']=4;add(s,'acamol',now-2*H);add(s,'advil',now-H);assert.equal(C.evaluate(s,now).status,'exception');});
test('Future record blocks checks',()=>{const s=fixture();add(s,'advil',now+1);assert.equal(C.evaluate(s,now).status,'future');});
test('Midnight has no effect on rolling 24h total',()=>{const s=fixture();add(s,'acamol',now-23*H);assert.equal(C.totals(s.entries,'acamol',now).count,1);assert.equal(C.totals(s.entries,'acamol',now+H).count,0);});
test('Invalid data fails closed',()=>{const s=fixture();add(s,'advil',now-H,-1);assert.equal(C.evaluate(s,now).status,'invalid');});
test('Maximum below fixed dose prevents enabling plan',()=>{const s=fixture();s.plan.meds.acamol.max24=1;assert.equal(C.evaluate(s,now).status,'unconfigured');});
console.log(`\n${tests} tests passed.`);
