'use strict';
const assert=require('node:assert/strict');const C=require('../core.js');
const {HOUR:H,DAY:D}=C;const now=Date.UTC(2026,0,2,12);let serial=0;
// Arbitrary fictional test values only. Not medication instructions.
function fixture(){const s=C.fresh();for(const m of C.MEDS)s.plan.meds[m.id]={strength:m.strengths[0],dose:1,interval:6,max24:m.strengths[0]*3,maxDoses:m.id==='acamol'?null:3};for(const [a,b] of C.PAIRS)s.plan.gaps[C.pairKey(a,b)]=0;s.plan.confirmed=true;s.plan.historyConfirmed=true;return s;}
const add=(s,med,at,count=1,strength=s.plan.meds[med].strength)=>s.entries.push({id:String(++serial),med,at,count,strength});
const item=(s,id,n=now)=>C.evaluate(s,n).items.find(i=>i.id===id);
let tests=0;function test(name,fn){fn();tests++;console.log('PASS',name);}
test('Fresh installation never gives dose eligibility',()=>assert.equal(C.evaluate(C.fresh(),now).status,'unconfigured'));
test('Missing history confirmation prevents checks',()=>{const s=fixture();s.plan.historyConfirmed=false;assert.equal(C.evaluate(s,now).status,'incomplete');});
test('Unknown cross-medication gap prevents checks',()=>{const s=fixture();s.plan.gaps['acamol:advil']=null;assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Confirmed empty history has all three windows open',()=>assert(C.evaluate(fixture(),now).items.every(i=>i.ready)));
test('Separate same-medication interval and exact boundary',()=>{const s=fixture();add(s,'acamol',now-H);assert.equal(item(s,'acamol').at,now+5*H);assert(item(s,'acamol',now+5*H).ready);assert(item(s,'advil').ready);});
test('Rolling 24h limit waits until oldest dose expires',()=>{const s=fixture();add(s,'acamol',now-22*H);add(s,'acamol',now-12*H);add(s,'acamol',now-6*H);assert.equal(item(s,'acamol').at,now+2*H);assert.equal(C.totals(s.entries,'acamol',now+2*H).count,2);assert(item(s,'acamol',now+2*H).ready);});
test('The later of interval and rolling limit wins',()=>{const s=fixture();add(s,'acamol',now-23*H);add(s,'acamol',now-15*H);add(s,'acamol',now-H);assert.equal(item(s,'acamol').at,now+5*H);});
test('Directional cross-medication spacing',()=>{const s=fixture();s.plan.gaps['acamol:advil']=4;s.plan.gaps['advil:acamol']=1;add(s,'acamol',now-H);assert.equal(item(s,'advil').at,now+3*H);assert(item(s,'optalgin').ready);});
test('Mixed Advil strengths aggregate in mg, not tablet count',()=>{const s=fixture();s.plan.meds.advil={strength:400,dose:1,interval:4,max24:800,maxDoses:3};add(s,'advil',now-22*H,1,200);add(s,'advil',now-8*H,1,400);assert.equal(C.totals(s.entries,'advil',now).mg,600);assert.equal(item(s,'advil').at,now+2*H);});
test('Unknown strength never counts as zero mg',()=>{const s=fixture();add(s,'advil',now-H,1,null);assert.equal(C.totals(s.entries,'advil',now).mg,null);assert.equal(C.evaluate(s,now).status,'unknown');});
test('An actual over-limit dose blocks checks',()=>{const s=fixture();add(s,'optalgin',now-H,4);assert.equal(C.evaluate(s,now).status,'exception');});
test('Too-close actual doses block all checks',()=>{const s=fixture();add(s,'acamol',now-2*H);add(s,'acamol',now-H);assert.equal(C.evaluate(s,now).status,'exception');});
test('Cross-medication violation blocks checks',()=>{const s=fixture();s.plan.gaps['acamol:advil']=4;add(s,'acamol',now-2*H);add(s,'advil',now-H);assert.equal(C.evaluate(s,now).status,'exception');});
test('Future record blocks checks',()=>{const s=fixture();add(s,'advil',now+1);assert.equal(C.evaluate(s,now).status,'future');});
test('Midnight has no effect on rolling 24h total',()=>{const s=fixture();add(s,'acamol',now-23*H);assert.equal(C.totals(s.entries,'acamol',now).count,1);assert.equal(C.totals(s.entries,'acamol',now+H).count,0);});
test('Invalid data fails closed',()=>{const s=fixture();add(s,'advil',now-H,-1);assert.equal(C.evaluate(s,now).status,'invalid');});
test('Maximum below fixed dose prevents enabling plan',()=>{const s=fixture();s.plan.meds.acamol.max24=1;assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Unconfirmed label rules do not activate eligibility',()=>{const s=C.fresh();assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Advil fourth dosing occasion is not eligible even when mg remains',()=>{const s=fixture();s.plan.meds.advil={strength:200,dose:1,interval:4,max24:1200,maxDoses:3};add(s,'advil',now-22*H);add(s,'advil',now-14*H);add(s,'advil',now-6*H);assert.equal(item(s,'advil').at,now+2*H);assert(item(s,'advil',now+2*H).ready);});
test('Missing dose-occasion cap in old plan fails closed',()=>{const s=fixture();delete s.plan.meds.advil.maxDoses;assert(C.validState(s));assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Confirmed plan cannot exceed label ceiling or shorten interval',()=>{const s=fixture();s.plan.meds.advil.max24=1400;assert.equal(C.evaluate(s,now).status,'unconfigured');s.plan.meds.advil.max24=1200;s.plan.meds.advil.interval=3;assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Two 200 mg Advil or two 500 mg Acamol/Optalgin fit single-dose reference; two 400 mg Advil do not',()=>{const s=C.fresh();add(s,'advil',now-10*H,2,200);add(s,'acamol',now-10*H,2,500);add(s,'optalgin',now-10*H,2,500);assert.equal(C.labelIssues(s.entries,now).length,0);add(s,'advil',now-H,2,400);assert(C.labelIssues(s.entries,now).some(i=>i.code==='single'));});
test('Label warning counts fourth Advil occasion independently of mg',()=>{const s=C.fresh();for(const h of [22,16,10,4])add(s,'advil',now-h*H,1,200);const f=C.labelIssues(s.entries,now);assert(f.some(i=>i.code==='frequency'));assert(!f.some(i=>i.code==='daily'));});
test('Label warning detects combined Advil mg from different strengths',()=>{const s=C.fresh();for(const h of [21,15,9])add(s,'advil',now-h*H,1,400);add(s,'advil',now-H,1,200);assert(C.labelIssues(s.entries,now).some(i=>i.code==='daily'));});
test('Label warnings detect unknown strength and too-close doses without a confirmed plan',()=>{const s=C.fresh();add(s,'advil',now-2*H,1,null);add(s,'advil',now-H,1,200);const f=C.labelIssues(s.entries,now);assert(f.some(i=>i.code==='unknown'));assert(f.some(i=>i.code==='interval'));assert.equal(C.evaluate(s,now).status,'unconfigured');});
test('Exact 24-hour boundary permits another occasion under confirmed plan',()=>{const s=fixture();s.plan.meds.advil={strength:200,dose:1,interval:4,max24:1200,maxDoses:3};add(s,'advil',now-24*H);add(s,'advil',now-16*H);add(s,'advil',now-8*H);assert(item(s,'advil').ready);});
console.log(`\n${tests} tests passed.`);
