// R46: executable local reference, not a production solver or legal validation.
// All intervals are civil minutes, half-open [start,end). No external data or clock.
export const JourneyPlanner = (() => {
  const DAY=1440, clone=x=>JSON.parse(JSON.stringify(x)), fail=s=>{throw Error(s)};
  function date(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))fail('Informe uma data válida.');const n=Date.parse(iso+'T00:00:00Z')/86400000;if(!Number.isFinite(n)||dayISO(n)!==iso||+iso.slice(0,4)<1900||+iso.slice(0,4)>2100)fail('Informe uma data válida.');return n}
  const dayISO=n=>new Date(n*86400000).toISOString().slice(0,10);
  const weekday=n=>(n+3)%7<0?((n+3)%7+7):((n+3)%7);
  function clock(s){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))fail('Preencha os horários no formato HH:mm.');return +s.slice(0,2)*60+ +s.slice(3)}
  const time=n=>{const v=((n%DAY)+DAY)%DAY;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')};
  const duration=n=>Math.floor(n/60)+'h'+(n%60?' '+n%60+'min':'');
  function integer(v,min,max,label){const n=Number(v);if(v===''||v===null||v===undefined||!Number.isInteger(n)||n<min||n>max)fail(label+' deve estar entre '+min+' e '+max+'.');return n}
  function span(d,w){const a=date(d)*DAY+clock(w.start)+(w.startNext?DAY:0),b=date(d)*DAY+clock(w.end)+(w.next?DAY:0);if(b<=a||b-a>DAY)fail('Revise a entrada, a saída e a virada de dia.');return [a,b]}
  const align=(t,a)=>Math.floor(a/DAY)*DAY+clock(t)+(clock(t)<a%DAY?DAY:0);
  const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
  function pauseOptions(s,a,b){
    if(!s.pause)return [null];
    if(s.pauseMode==='auto'){const n=integer(s.pauseMinutes,1,720,'Duração da pausa');const lo=align(s.pauseFrom,a),hi=align(s.pauseTo,a);if(lo<a||hi>b||hi-lo<n||n>=b-a)fail('A janela da pausa deve caber na jornada.');let result=[];for(let t=lo;t<=hi-n;t+=30)result.push([t,t+n]);if(result.at(-1)?.[0]!==hi-n)result.push([hi-n,hi]);return result}
    const start=align(s.pauseStart,a),end=align(s.pauseEnd,a);if(start<a||end>b||end<=start||end-start>=b-a)fail('A pausa deve começar e terminar dentro da jornada.');return [[start,end]]
  }
  function shift(s){const [a,b]=span(s.date,s);if(b-a>720)fail('Use jornadas de até 12 horas nesta prévia.');if(b-a<30)fail('Use jornadas de pelo menos 30 minutos.');const pauses=pauseOptions(s,a,b);return {...s,a,b,pauses,count:s.count===''||s.count==null?null:integer(s.count,1,20,'Pessoas necessárias')}}
  function normalize(raw,{team=true}={}){
    const m=clone(raw);if(!['special','weekly','coverage'].includes(m.mode))fail('Escolha o tipo de escala.');
    if(!m.dates.length||m.dates.length>7)fail('Selecione de 1 a 7 datas.');const dates=m.dates.map(d=>{date(d);return d}).sort();if(new Set(dates).size!==dates.length)fail('Não repita datas.');if(date(dates.at(-1))-date(dates[0])>=31)fail('Selecione datas dentro de 31 dias.');m.dates=dates;
    if(!m.shifts.length||m.shifts.length>42)fail('Inclua de 1 a 42 jornadas.');if(new Set(m.shifts.map(s=>s.id)).size!==m.shifts.length)fail('Jornadas duplicadas.');
    m.shifts=m.shifts.map(s=>{if(!dates.includes(s.date))fail('Jornada fora das datas selecionadas.');try{return shift(s)}catch(e){fail(s.date.split('-').reverse().join('/')+' · '+e.message)}}).sort((a,b)=>a.a-b.a||a.b-b.b||a.id.localeCompare(b.id));
    for(let d of dates)if(!m.shifts.some(s=>s.date===d))fail('Crie pelo menos uma jornada para '+d.split('-').reverse().join('/')+'.');
    m.operations=m.mode==='coverage'?dates.map(d=>{const op=m.operations?.find(o=>o.date===d);if(!op)fail('Informe o horário de funcionamento.');const [a,b]=span(d,op);return {...op,a,b,required:integer(op.required,1,20,'Pessoas ao mesmo tempo')}}):[];
    if(m.mode==='coverage'){for(const s of m.shifts){const op=m.operations.find(o=>o.date===s.date);if(s.a<op.a||s.b>op.b)fail('Uma jornada está fora do horário de funcionamento.')}for(let i=1;i<m.operations.length;i++)if(m.operations[i].a<m.operations[i-1].b)fail('Os horários de funcionamento de duas datas se sobrepõem.')}
    const r=m.rules||{};m.rules={...r,maxDay:integer(r.maxDay,1,1440,'Limite diário em minutos'),maxWeek:integer(r.maxWeek,1,10080,'Limite semanal em minutos'),rest:integer(r.rest,0,2160,'Descanso entre dias em minutos'),intraGap:integer(r.intraGap??0,0,720,'Intervalo entre jornadas no mesmo dia'),multi:!!r.multi,rotation:r.rotation||'alternate',pattern:r.pattern||'none'};
    if(!['alternate','exclusive','repeat'].includes(m.rules.rotation))fail('Escolha uma regra de repetição.');
    if(m.mode!=='special'&&m.rules.pattern==='12x36'&&(m.rules.rest<2160||m.shifts.some(s=>s.b-s.a!==720)))fail('Para o modelo 12x36, use jornadas de 12h e descanso de 36h.');
    if(m.mode!=='special'&&['4x2','2x2','custom'].includes(m.rules.pattern)){m.rules.cycleWork=integer(r.cycleWork,1,31,'Dias de trabalho');m.rules.cycleOff=integer(r.cycleOff,1,31,'Dias de descanso');date(r.anchor)}
    if(team){if(!m.people.length||m.people.length>20)fail('Inclua de 1 a 20 pessoas.');if(new Set(m.people.map(p=>p.id)).size!==m.people.length)fail('Pessoas duplicadas.');for(const p of m.people){if(!p.label?.trim())fail('Dê um nome a cada pessoa.');for(const [d,w] of Object.entries(p.windows||{})){if(dates.includes(d)&&w)span(d,w)}if(p.anchor)date(p.anchor)}}
    m.byId=new Map(m.shifts.map(s=>[s.id,s]));m.byPerson=new Map(m.people.map(p=>[p.id,p]));return m
  }
  const active=(s,pause)=>pause?[[s.a,pause[0]],[pause[1],s.b]].filter(([a,b])=>a<b):[[s.a,s.b]];
  const net=(s,pause)=>s.b-s.a-(pause?pause[1]-pause[0]:0);
  function buckets(s,pause,week=false){let out=new Map();for(const [a,b] of active(s,pause))for(let d=Math.floor(a/DAY);d<=Math.floor((b-1)/DAY);d++){let k=week?d-weekday(d):d;out.set(k,(out.get(k)||0)+overlap(a,b,d*DAY,(d+1)*DAY))}return out}
  function available(p,s){if(p.availability?.[s.date]===false||p.shiftAvailability?.[s.id]===false)return false;const w=p.windows?.[s.date];if(w){const [a,b]=span(s.date,w);if(s.a<a||s.b>b)return false}return true}
  function obstruction(m,p,s,pause,other){
    if(!p||!s)return 'Pessoa ou jornada não encontrada.';
    if(!available(p,s))return p.label+' não está disponível para a jornada completa.';
    if(!s.pauses.some(x=>JSON.stringify(x)===JSON.stringify(pause)))return 'Revise a pausa da jornada.';
    const r=m.rules,same=other.filter(x=>x.personId===p.id),cohort=other.filter(x=>x.shiftId===s.id);
    if(s.count!==null&&cohort.length>=s.count)return 'Todas as vagas desta jornada já estão preenchidas.';
    if(same.some(x=>x.shiftId===s.id))return p.label+' já está nesta jornada.';
    if(m.mode!=='special'&&['4x2','2x2','custom'].includes(r.pattern)){const elapsed=date(s.date)-date(p.anchor||r.anchor),cycle=r.cycleWork+r.cycleOff;if(((elapsed%cycle)+cycle)%cycle>=r.cycleWork)return 'Dia de folga no ciclo de '+p.label+'.'}
    for(const x of same){const t=m.byId.get(x.shiftId);if(!t)return 'Jornada não encontrada.';if(overlap(s.a,s.b,t.a,t.b))return 'Horários sobrepostos para '+p.label+'.';
      const sameDay=s.date===t.date,gap=Math.max(s.a-t.b,t.a-s.b);
      if(sameDay&&!r.multi)return p.label+' já tem uma jornada nesta data.';
      if(sameDay&&gap<r.intraGap)return 'Intervalo insuficiente entre jornadas de '+p.label+'.';
      if(!sameDay&&gap<r.rest)return 'Descanso insuficiente entre dias de '+p.label+'.';
      if(m.mode==='special'&&!sameDay){if(r.rotation==='exclusive')return p.label+' já trabalha em outra data especial.';if(r.rotation==='alternate'&&Math.abs(m.dates.indexOf(s.date)-m.dates.indexOf(t.date))===1)return p.label+' já trabalha em uma data especial seguida.';}
    }
    if(m.mode!=='special'&&r.pattern==='5x2'){const d=date(s.date),w=d-weekday(d),starts=new Set([s.date,...same.map(x=>m.byId.get(x.shiftId).date)].filter(v=>{const n=date(v);return n>=w&&n<w+7}));if(starts.size>5)return 'Limite de dias do modelo 5x2 excedido.'}
    for(const weekly of [false,true])for(const [k,n] of buckets(s,pause,weekly)){let total=n;for(const x of same)total+=buckets(m.byId.get(x.shiftId),x.pause,weekly).get(k)||0;if(total>(weekly?r.maxWeek:r.maxDay))return 'Limite '+(weekly?'semanal':'diário')+' de '+p.label+' excedido.'}
    return ''
  }
  function coverage(m,assignments){let all=[];for(const op of m.operations){const pts=new Set([op.a,op.b]),ranges=[];for(const x of assignments){const s=m.byId.get(x.shiftId);for(const [a,b] of active(s,x.pause)){if(overlap(a,b,op.a,op.b)){const l=Math.max(a,op.a),r=Math.min(b,op.b);pts.add(l);pts.add(r);ranges.push({a:l,b:r,p:x.personId})}}}const q=[...pts].sort((a,b)=>a-b);let rows=[],deficit=0,uncovered=0;for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],n=new Set(ranges.filter(x=>x.a<=a&&x.b>=b).map(x=>x.p)).size;const lack=Math.max(0,op.required-n);deficit+=lack*(b-a);if(lack)uncovered+=b-a;const last=rows.at(-1);if(last&&last.n===n)last.b=b;else rows.push({a,b,n,required:op.required,lack})}all.push({date:op.date,rows,deficit,uncovered})}return all}
  function review(raw,assignments){const m=normalize(raw),accepted=[],errors=[];if(assignments.length>140)errors.push('Limite de 140 atribuições.');for(const x of assignments){const p=m.byPerson.get(x.personId),s=m.byId.get(x.shiftId),err=obstruction(m,p,s,x.pause,accepted);if(err)errors.push(err);else accepted.push(x)}const results=m.shifts.map(s=>{const xs=accepted.filter(x=>x.shiftId===s.id);return {id:s.id,date:s.date,count:xs.length,missing:s.count===null?0:Math.max(0,s.count-xs.length),total:xs.reduce((n,x)=>n+net(s,x.pause),0)}});const cov=coverage(m,accepted);const assigned=new Set(accepted.map(x=>x.personId));return {errors,results,coverage:cov,deficit:cov.reduce((n,x)=>n+x.deficit,0),uncovered:cov.reduce((n,x)=>n+x.uncovered,0),missing:results.reduce((n,x)=>n+x.missing,0),empty:results.filter(x=>!x.count).length,total:results.reduce((n,x)=>n+x.total,0),assigned:assigned.size,unassigned:m.people.filter(p=>!assigned.has(p.id)).map(p=>p.id)}}
  function less(a,b){for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]<b[i]}return false}
  function gain(m,s,pause,cov){let n=0;for(const c of cov)for(const row of c.rows)if(row.lack)for(const [a,b] of active(s,pause))n+=overlap(a,b,row.a,row.b);return n}
  function generate(raw,locks=[],previous=[]){
    const m=normalize(raw),fixed=clone(locks).map(x=>({...x,fixed:true}));const lockedReview=review(raw,fixed);if(lockedReview.errors.length)fail('Revise pessoas fixadas: '+lockedReview.errors[0]);
    // A small deterministic multi-start greedy search. Candidate quality is compared
    // lexicographically; bounded search never claims an optimal or infeasible solution.
    const possible=new Map(m.people.map(p=>[p.id,m.shifts.filter(s=>available(p,s)).length]));
    const prev=new Set(previous.map(x=>x.personId+'|'+x.shiftId));
    let bestResult=null;
    for(let variant=0;variant<3;variant++){
      let xs=clone(fixed),iterations=0;
      while(xs.length<140&&iterations++<140){
        let byShift=new Map(m.shifts.map(s=>[s.id,0])),byDate=new Map(m.dates.map(d=>[d,0])),personLoads=new Map(m.people.map(p=>[p.id,0])),personDates=new Map(m.people.map(p=>[p.id,new Set()]));
        for(let x of xs){const s=m.byId.get(x.shiftId);byShift.set(s.id,byShift.get(s.id)+1);byDate.set(s.date,byDate.get(s.date)+1);personLoads.set(x.personId,personLoads.get(x.personId)+net(s,x.pause));personDates.get(x.personId).add(s.date)}
        const cov=coverage(m,xs),explicitOpen=m.shifts.some(s=>s.count!==null&&byShift.get(s.id)<s.count),coverOpen=cov.some(c=>c.deficit>0);
        let best=null;
        for(let si=0;si<m.shifts.length;si++){const s=m.shifts[si],n=byShift.get(s.id),explicit=s.count!==null&&n<s.count;if(s.count!==null&&n>=s.count)continue;
          for(let pi=0;pi<m.people.length;pi++){const p=m.people[pi],used=personLoads.get(p.id)>0,usedDate=personDates.get(p.id).has(s.date);
            if(!available(p,s))continue;
            // With no demand, only give additional work to unused people (special) or
            // unused people on this date (weekly/coverage), except to open empty shifts.
            const autoEligible=s.count===null&&(!n||(m.mode==='special'?!used:!usedDate))&&(m.mode!=='coverage'||m.rules.distributeRest!==false||!n);
            if(!explicit&&!autoEligible&&m.mode!=='coverage')continue;
            for(const pause of s.pauses){const g=m.mode==='coverage'&&coverOpen?gain(m,s,pause,cov):0;if(!explicit&&!g&&!autoEligible)continue;if(m.mode==='coverage'&&!g&&!explicit&&m.rules.distributeRest===false)continue;
              if(obstruction(m,p,s,pause,xs))continue;
              const dateLoad=byDate.get(s.date),scarcity=possible.get(p.id);
              const primary=[explicit?-1:0,-g,dateLoad===0?-1:0,n===0?-1:0,used?-0:-1];
              const pauseOverlap=pause?xs.filter(x=>x.shiftId===s.id&&x.pause).reduce((v,x)=>v+overlap(pause[0],pause[1],x.pause[0],x.pause[1]),0):0;
              const key=[...primary,variant===1?scarcity:dateLoad,variant===1?dateLoad:scarcity,n,personLoads.get(p.id),prev.has(p.id+'|'+s.id)?-1:0,variant===2?-si:si,pi,pauseOverlap,pause?Math.abs(pause[0]+pause[1]-s.a-s.b):0];
              if(!best||less(key,best.key))best={key,x:{personId:p.id,shiftId:s.id,pause:pause?clone(pause):null,fixed:false}}
            }
          }
        }
        if(!best)break;xs.push(best.x);
      }
      const r=review(raw,xs);if(r.errors.length)fail('Revise a escala: '+r.errors[0]);const counts=r.results.map(x=>x.count),dateCounts=m.dates.map(d=>r.results.filter(x=>x.date===d).reduce((n,x)=>n+x.count,0));let loads=m.people.map(p=>xs.filter(x=>x.personId===p.id).reduce((n,x)=>n+net(m.byId.get(x.shiftId),x.pause),0));
      const score=[r.missing,r.deficit,dateCounts.filter(n=>!n).length,r.empty,-r.assigned,dateCounts.reduce((n,x)=>n+x*x,0),counts.reduce((n,x)=>n+x*x,0),loads.reduce((n,x)=>n+x*x,0),xs.filter(x=>!prev.has(x.personId+'|'+x.shiftId)).length];
      if(!bestResult||less(score,bestResult.score))bestResult={assignments:xs,review:r,score,method:'bounded-heuristic',limited:xs.length>=140};
    }
    return bestResult
  }
  function add(raw,assignments,personId,shiftId,pause=null,fixed=true){const m=normalize(raw),p=m.byPerson.get(personId),s=m.byId.get(shiftId);if(!p||!s)fail('Escolha uma pessoa e uma jornada.');if(assignments.length>=140)fail('Limite de 140 atribuições.');let options=pause===null?s.pauses:[pause],x,reason;for(let q of options){reason=obstruction(m,p,s,q,assignments);if(!reason){x={personId,shiftId,pause:q,fixed};break}}if(!x)fail(reason||'Não foi possível incluir a pessoa.');return [...assignments,x]}
  return {date,dayISO,weekday,clock,time,duration,span,shift,normalize,available,active,net,review,generate,add,DAY}
})();
