/* PillTrack: pure, deterministic medication-history and plan checks. No default dosing advice. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PillCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const HOUR = 3600000, DAY = 24 * HOUR;
  const MEDS = Object.freeze([
    {id:'acamol', strengths:[500], name:'Acamol', he:'אקמול', ingredient:'Paracetamol', ingredientHe:'פרצטמול'},
    {id:'advil', strengths:[200,400], name:'Advil', he:'אדוויל', ingredient:'Ibuprofen', ingredientHe:'איבופרופן'},
    {id:'optalgin', strengths:[500], name:'Optalgin', he:'אופטלגין', ingredient:'Metamizole (dipyrone)', ingredientHe:'מטמיזול (דיפירון)'}
  ]);
  const IDS = MEDS.map(m => m.id);
  const pairKey = (from,to) => `${from}:${to}`;
  const PAIRS = IDS.flatMap(from => IDS.filter(to=>to!==from).map(to=>[from,to]));
  function blankPlan() {
    return {confirmed:false, historyConfirmed:false,
      meds:Object.fromEntries(MEDS.map(m=>[m.id,{strength:m.strengths.length===1?m.strengths[0]:null,dose:null,interval:null,max24:null}])),
      gaps:Object.fromEntries(PAIRS.map(([a,b])=>[pairKey(a,b),null]))};
  }
  function fresh() { return {version:1, lang:'en', entries:[], plan:blankPlan(), notify:false}; }
  const isNumber = n=>typeof n==='number' && Number.isFinite(n);
  const isInteger = n=>Number.isSafeInteger(n);
  function validEntry(e) {
    const m=MEDS.find(m=>m.id===e?.med);
    return Boolean(m && typeof e.id==='string' && e.id.length>0 && e.id.length<=120 &&
      isInteger(e.count) && e.count>=1 && e.count<=1000 &&
      (e.strength===null || m.strengths.includes(e.strength)) &&
      isInteger(e.at) && e.at>0 && e.at<=8640000000000000);
  }
  function validPlan(p) {
    if (!p || typeof p.confirmed!=='boolean' || typeof p.historyConfirmed!=='boolean') return false;
    for(const m of MEDS) {
      const x=p.meds?.[m.id];
      if(!x || !(x.strength===null||m.strengths.includes(x.strength))) return false;
      if(!(x.dose===null||(isInteger(x.dose)&&x.dose>0&&x.dose<=1000))) return false;
      if(!(x.interval===null||(isNumber(x.interval)&&x.interval>0&&x.interval<=168))) return false;
      if(!(x.max24===null||(isInteger(x.max24)&&x.max24>0&&x.max24<=1000000))) return false;
    }
    return PAIRS.every(([a,b])=>{const n=p.gaps?.[pairKey(a,b)];return n===null||(isNumber(n)&&n>=0&&n<=168);});
  }
  function validState(s) {
    return !!s && s.version===1 && ['en','he'].includes(s.lang) && typeof s.notify==='boolean' && validPlan(s.plan) &&
      Array.isArray(s.entries) && s.entries.every(validEntry) && new Set(s.entries.map(e=>e.id)).size===s.entries.length;
  }
  function completePlan(p) {
    return validPlan(p) && IDS.every(id=>{
      const r=p.meds[id]; return r.strength!==null && r.dose!==null && r.interval!==null && r.max24!==null && r.dose*r.strength<=r.max24;
    }) && PAIRS.every(([a,b])=>p.gaps[pairKey(a,b)]!==null);
  }
  const windowEntries = (entries,now)=>entries.filter(e=>e.at>now-DAY&&e.at<=now);
  const amount = e=>e.strength===null?null:e.count*e.strength;
  function totals(entries,id,now) {
    const within=windowEntries(entries,now).filter(e=>e.med===id);
    return {count:within.reduce((sum,e)=>sum+e.count,0),mg:within.some(e=>e.strength===null)?null:within.reduce((sum,e)=>sum+amount(e),0),last:entries.filter(e=>e.med===id&&e.at<=now).reduce((last,e)=>!last||e.at>last.at?e:last,null)};
  }
  // Check recorded events against the plan as of their recorded times. This catches
  // current-window excesses, too-close doses, and cross-medication spacing violations.
  function recentExceptions(entries,p,now) {
    const ordered=entries.filter(e=>e.at<=now).slice().sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id));
    const last={}; const queue=Object.fromEntries(IDS.map(id=>[id,[]]));
    const sums=Object.fromEntries(IDS.map(id=>[id,0])); const unknown=Object.fromEntries(IDS.map(id=>[id,0]));
    // Keep exceptions visible for the longest applicable spacing, at least 24h.
    const lookback=Math.max(DAY,...IDS.map(id=>p.meds[id].interval*HOUR),...PAIRS.map(([a,b])=>p.gaps[pairKey(a,b)]*HOUR));
    const issues=[];
    for(const e of ordered) {
      const id=e.med, rule=p.meds[id], q=queue[id];
      while(q.length&&q[0].at<=e.at-DAY) {const expired=q.shift();if(expired.strength===null) unknown[id]--;else sums[id]-=amount(expired);}
      if(e.at>now-lookback) {
        if(e.strength===null) issues.push({code:'unknown',med:id,at:e.at});
        else if(amount(e)>rule.dose*rule.strength) issues.push({code:'single',med:id,at:e.at});
        if(last[id]!==undefined && e.at-last[id]<rule.interval*HOUR) issues.push({code:'interval',med:id,at:e.at});
        for(const other of IDS.filter(x=>x!==id)) {
          if(last[other]!==undefined && e.at-last[other]<p.gaps[pairKey(other,id)]*HOUR) issues.push({code:'gap',med:id,at:e.at});
        }
        if(unknown[id]>0) issues.push({code:'unknown',med:id,at:e.at});
        else if(e.strength!==null&&sums[id]+amount(e)>rule.max24) issues.push({code:'daily',med:id,at:e.at});
      }
      q.push(e); if(e.strength===null) unknown[id]++; else sums[id]+=amount(e);
      last[id]=e.at;
    }
    return issues;
  }
  // Evaluate a fixed, clinician-confirmed dose, not a choice of dose or treatment.
  function evaluate(state,now=Date.now()) {
    if(!validState(state)) return {status:'invalid',items:[]};
    const p=state.plan;
    if(!p.confirmed||!completePlan(p)) return {status:'unconfigured',items:[]};
    if(!p.historyConfirmed) return {status:'incomplete',items:[]};
    if(state.entries.some(e=>e.at>now)) return {status:'future',items:[]};
    const issues=recentExceptions(state.entries,p,now);
    if(issues.length) return {status:issues.some(e=>e.code==='unknown')?'unknown':'exception',issues,items:[]};
    const items=IDS.map(id=>{
      const r=p.meds[id], dose=r.strength*r.dose;
      const total=totals(state.entries,id,now);
      let at=now;
      if(total.last) at=Math.max(at,total.last.at+r.interval*HOUR);
      for(const other of IDS.filter(x=>x!==id)) {
        const last=totals(state.entries,other,now).last;
        if(last) at=Math.max(at,last.at+p.gaps[pairKey(other,id)]*HOUR);
      }
      const relevant=windowEntries(state.entries,now).filter(e=>e.med===id);
      // No future entries: all relevant historical doses expire monotonically.
      // Equality at exactly 24h is intentionally excluded from the rolling window.
      let used=relevant.filter(e=>e.at>at-DAY).reduce((sum,e)=>sum+amount(e),0);
      if(used+dose>r.max24) {
        const expiries=relevant.filter(e=>e.at>at-DAY).sort((a,b)=>a.at-b.at);
        for(const e of expiries) {
          used-=amount(e); at=Math.max(at,e.at+DAY);
          if(used+dose<=r.max24) break;
        }
      }
      return {id,at:Math.ceil(at),ready:at<=now,dose:r.dose,mg:dose,max24:r.max24};
    });
    return {status:'ok',items};
  }
  return {HOUR,DAY,MEDS,IDS,PAIRS,pairKey,blankPlan,fresh,validEntry,validPlan,validState,completePlan,totals,evaluate,windowEntries,amount};
});
