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
  // Adult product-label reference only, not a patient-specific plan.
  const LABELS = Object.freeze({
    acamol: Object.freeze({minHours:4, usual:'4–6', maxMg:4000, maxSingleMg:1000, maxDoses:null, source:'https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_14_100532724.pdf'}),
    advil: Object.freeze({minHours:4, usual:'6–8', maxMg:1200, maxSingleMg:400, maxDoses:3, source:'https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_2_281740922.pdf', forteSource:'https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum_20_510583121.pdf'}),
    optalgin: Object.freeze({minHours:6, usual:'6–8', maxMg:4000, maxSingleMg:1000, maxDoses:4, source:'https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_26_398087125.pdf'})
  });
  const IDS = MEDS.map(m => m.id);
  const pairKey = (from,to) => `${from}:${to}`;
  const PAIRS = IDS.flatMap(from => IDS.filter(to=>to!==from).map(to=>[from,to]));
  function blankPlan() {
    return {confirmed:false, historyConfirmed:false,
      meds:Object.fromEntries(MEDS.map(m=>[m.id,{strength:m.strengths.length===1?m.strengths[0]:null,dose:null,interval:null,max24:null,maxDoses:null}])),
      gaps:Object.fromEntries(PAIRS.map(([a,b])=>[pairKey(a,b),null]))};
  }
  // Prefill population-level numeric ceilings, never a patient-specific dose or cross-drug approval.
  function labelPreset(plan=blankPlan()) {
    const p=JSON.parse(JSON.stringify(plan));
    p.confirmed=false; p.historyConfirmed=false;
    for(const id of IDS) {
      const r=LABELS[id];
      p.meds[id].interval=r.minHours;
      p.meds[id].max24=r.maxMg;
      p.meds[id].maxDoses=r.maxDoses;
      p.meds[id].dose=null;
    }
    for(const [a,b] of PAIRS) p.gaps[pairKey(a,b)]=null;
    return p;
  }
  function migratePreset(s) {
    // Preserve existing custom and confirmed plans; only upgrade untouched older plans.
    const p=s.plan;
    if(!p.confirmed && IDS.every(id=>{const r=p.meds[id];return r.dose==null&&r.interval==null&&r.max24==null&&r.maxDoses==null;}) && PAIRS.every(([a,b])=>p.gaps[pairKey(a,b)]===null)) s.plan=labelPreset(p);
    if(s.activeMeds===undefined) s.activeMeds=['acamol','optalgin'];
    return s;
  }
  function fresh() { return {version:1, lang:'en', entries:[], plan:labelPreset(), notify:true, activeMeds:['acamol','optalgin']}; }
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
      // Older backups may not contain this field; they cannot activate a plan with missing caps.
      if(!(x.maxDoses==null||(isInteger(x.maxDoses)&&x.maxDoses>0&&x.maxDoses<=24))) return false;
    }
    return PAIRS.every(([a,b])=>{const n=p.gaps?.[pairKey(a,b)];return n===null||(isNumber(n)&&n>=0&&n<=168);});
  }
  function validState(s) {
    return !!s && s.version===1 && ['en','he'].includes(s.lang) && typeof s.notify==='boolean' && validPlan(s.plan) &&
      (s.activeMeds===undefined || (Array.isArray(s.activeMeds) && s.activeMeds.every(id=>IDS.includes(id)) && new Set(s.activeMeds).size===s.activeMeds.length)) && Array.isArray(s.entries) && s.entries.every(validEntry) && new Set(s.entries.map(e=>e.id)).size===s.entries.length;
  }
  function completePlan(p) {
    return validPlan(p) && IDS.every(id=>{
      const r=p.meds[id]; return r.strength!==null && r.dose!==null && r.interval!==null && r.max24!==null && r.dose*r.strength<=r.max24 && (LABELS[id].maxDoses===null || (isInteger(r.maxDoses)&&r.maxDoses<=LABELS[id].maxDoses)) && r.dose*r.strength<=LABELS[id].maxSingleMg && r.max24<=LABELS[id].maxMg && r.interval>=LABELS[id].minHours;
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
        if(rule.maxDoses!=null && q.length+1>rule.maxDoses) issues.push({code:'frequency',med:id,at:e.at});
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
      let occasions=relevant.filter(e=>e.at>at-DAY).length;
      if(used+dose>r.max24 || (r.maxDoses!=null&&occasions+1>r.maxDoses)) {
        const expiries=relevant.filter(e=>e.at>at-DAY).sort((a,b)=>a.at-b.at);
        for(const e of expiries) {
          used-=amount(e); occasions--; at=Math.max(at,e.at+DAY);
          if(used+dose<=r.max24 && (r.maxDoses==null||occasions+1<=r.maxDoses)) break;
        }
      }
      return {id,at:Math.ceil(at),ready:at<=now,dose:r.dose,mg:dose,max24:r.max24};
    });
    return {status:'ok',items};
  }
  // Historical label ceilings only; an empty array does not mean a dose is safe.
  function labelIssues(entries,now=Date.now()) {
    const issues=[];
    for(const id of IDS) {
      const r=LABELS[id], ordered=entries.filter(e=>e.med===id&&e.at<=now).slice().sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
      const q=[]; let previous=null, mg=0, unknown=0;
      for(const e of ordered) {
        while(q.length&&q[0].at<=e.at-DAY) {const old=q.shift();if(old.strength===null)unknown--;else mg-=amount(old);}
        q.push(e);if(e.strength===null)unknown++;else mg+=amount(e);
        if(e.at>now-DAY) {
          if(e.strength!==null&&amount(e)>r.maxSingleMg)issues.push({med:id,code:'single',at:e.at});
          if(previous&&e.at-previous.at<r.minHours*HOUR)issues.push({med:id,code:'interval',at:e.at});
          if(mg>r.maxMg)issues.push({med:id,code:'daily',at:e.at});
          if(r.maxDoses!==null&&q.length>r.maxDoses)issues.push({med:id,code:'frequency',at:e.at});
          if(unknown)issues.push({med:id,code:'unknown',at:e.at});
        }
        previous=e;
      }
    }
    return issues;
  }
  // Independent arithmetic against public label ceilings, NOT a clinical plan.
  // No assumptions about combinations, suitability or missing medication history.
  function labelTiming(state, now=Date.now()) {
    if(!validState(state)||!isNumber(now)) return {status:'invalid',items:[]};
    if(state.entries.some(e=>e.at>now)) return {status:'future',items:[]};
    const issues=labelIssues(state.entries,now);
    if(issues.some(i=>i.code!=='unknown')) return {status:'labelException',issues,items:[]};
    if(issues.length) return {status:'unknown',issues,items:[]};
    const items=[];
    for(const m of MEDS) {
      const r=LABELS[m.id], total=totals(state.entries,m.id,now);
      const relevant=windowEntries(state.entries,now).filter(e=>e.med===m.id);
      // In automatic mode show each formulation; no selected strength is needed.
      // This does not authorize mixing strengths in one dose.
      for(const s of m.strengths) {
        for(let count=1;count<=Math.floor(r.maxSingleMg/s);count++) {
          const dose=s*count;
          let at=total.last?Math.max(now,total.last.at+r.minHours*HOUR):now;
          const expiries=relevant.filter(e=>e.at>at-DAY).sort((a,b)=>a.at-b.at);
          let used=expiries.reduce((sum,e)=>sum+amount(e),0), occasions=expiries.length;
          for(const e of expiries) {
            if(used+dose<=r.maxMg&&(r.maxDoses===null||occasions+1<=r.maxDoses)) break;
            at=Math.max(at,e.at+DAY); used-=amount(e); occasions--;
          }
          items.push({id:m.id,strength:s,dose:count,mg:dose,at,ready:at<=now,max24:r.maxMg});
        }
      }
    }
    return {status:'label',items};
  }
  function activeMeds(s) { return s.activeMeds ?? ['acamol','optalgin']; }
  function activeTiming(s,res) { return {...res,items:res.items.filter(i=>activeMeds(s).includes(i.id))}; }
  function summarizeTiming(res) {
    if(!['ok','label'].includes(res.status)) return {kind:'blocked',items:[]};
    if(!res.items.length) return {kind:'empty',items:[]};
    const ready=res.items.filter(i=>i.ready);
    if(ready.length) return {kind:'ready',items:ready};
    const at=Math.min(...res.items.map(i=>i.at));
    return {kind:'wait',at,items:res.items.filter(i=>i.at===at)};
  }
  return {activeMeds,activeTiming,summarizeTiming,HOUR,DAY,MEDS,LABELS,labelIssues,labelTiming,IDS,PAIRS,pairKey,blankPlan,labelPreset,migratePreset,fresh,validEntry,validPlan,validState,completePlan,totals,evaluate,windowEntries,amount};
});
