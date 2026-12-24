// Executable specification, not a production module. No DOM/network/storage.
export const TicDomain = (() => {
 const fail=message=>{throw new Error(message)};
 const validInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const integer=(v,min,max,label)=>{if(!/^\d+$/.test(String(v))||!validInt(Number(v),min,max))fail(label+" deve estar entre "+min+" e "+max+".");return Number(v)};
 const decimal=(v,max=100000,limit=4)=>{const s=String(v).trim();if(!new RegExp("^\\d{1,6}([,.]\\d{1,"+limit+"})?$").test(s)||Number(s.replace(",","."))>max)fail("Informe um número de 0 a "+max+".");return Number(s.replace(",","."))};
 const hoursMin=(v,max=100000)=>Math.round(decimal(v,max)*60);
 const duration=(h,m)=>integer(h,0,100000,"Horas")*60+integer(m,0,59,"Minutos");
 const clock=v=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fail("Use horários no formato HH:MM.");const [h,m]=v.split(":").map(Number);return h*60+m};
 const fmt=n=>{let a=Math.abs(n),h=Math.floor(a/60),m=a%60;return (n<0?"−":"")+h+"h"+(m?" "+m+"min":"")};
 const fmtClock=n=>String(Math.floor((n%1440)/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 const toDecimal=n=>(n/60).toFixed(2).replace(".",",");
 function interval(start,end,next,pause=0){const a=clock(start),b=clock(end)+(next?1440:0),gross=b-a;if(gross<0)fail("Confirme se terminou no dia seguinte.");if(gross>1440)fail("Use um intervalo de até 24 horas.");if(!validInt(pause,0,gross))fail("A pausa supera o tempo entre os horários.");return {gross,pause,net:gross-pause}}
 function sum(rows){if(!rows.length||rows.length>100)fail("Informe de 1 a 100 durações.");return rows.reduce((n,r,i)=>n+(i&&r.op!=="+"?-1:1)*duration(r.h,r.m),0)}
 const dayMs=86400000;
 function civil(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))fail("Informe uma data válida.");const [y,m,d]=s.split("-").map(Number);if(y<1900||y>2100)fail("Use datas entre 1900 e 2100.");const u=Date.UTC(y,m-1,d);if(new Date(u).toISOString().slice(0,10)!==s)fail("Informe uma data válida.");return u/dayMs}
 function iso(n){return new Date(n*dayMs).toISOString().slice(0,10)}
 const week=n=>(new Date(n*dayMs).getUTCDay()+6)%7;
 const fixed={"01-01":"Confraternização Universal","04-21":"Tiradentes","05-01":"Dia do Trabalho","09-07":"Independência","10-12":"Nossa Senhora Aparecida","11-02":"Finados","11-15":"Proclamação da República","11-20":"Consciência Negra","12-25":"Natal"};
 const calDefault=()=>({national:true,weekdays:[true,true,true,true,true,false,false],excluded:[]});
 function reason(n,c){const d=iso(n);civil(d);if(c.national&&(+d.slice(0,4)<2026||+d.slice(0,4)>2027))fail("Feriados nacionais verificados apenas em 2026 e 2027. Desative esse calendário para calcular outras datas manualmente.");let why=[];if(!c.weekdays[week(n)])why.push("Dia não selecionado");if(c.national&&fixed[d.slice(5)])why.push(fixed[d.slice(5)]);if(c.excluded.includes(d))why.push("Data bloqueada");return why}
 function count(from,to,includeFrom,includeTo,c){const a=civil(from),b=civil(to);if(b<a)fail("A data final não pode ser anterior à inicial.");if(b-a>=3660)fail("Use um intervalo de até 3.660 dias.");let useful=0,total=0,blocked=[];for(let n=a+(!includeFrom?1:0);n<=b-(!includeTo?1:0);n++){total++;const why=reason(n,c);if(!why.length)useful++;else blocked.push({date:iso(n),why})}return {useful,total,blocked}}
 function shift(date,amount,direction,useful,c){let n=civil(date),left=integer(amount,0,3660,"Dias");if(!left)return date;if(useful&&!c.weekdays.some(Boolean))fail("Nenhum dia útil selecionado.");let step=direction==="Antes"?-1:1;if(!useful){let d=iso(n+step*left);civil(d);return d}for(let i=0;i<3660;i++){n+=step;if(!reason(n,c).length&&!--left)return iso(n)}fail("Não foi possível encontrar a data dentro de 3.660 dias.")}
 function deadline({effort,start,daily,limit="",margin=0,calendar=calDefault(),overrides={},weekly=null}){
  const a=civil(start),b=limit?civil(limit):null;if(b!==null&&(b<a||b-a>=3660))fail("Informe uma data limite entre o início e os próximos 3.659 dias.");
  if(!validInt(effort,0,6000000)||!validInt(daily,0,1440)||!validInt(margin,0,100))fail("Revise esforço, disponibilidade e margem.");
  let planned=effort+Math.ceil(effort*margin/100),remaining=planned,completion=null,capacity=0,rows=[],unavailable=null;
  if(!planned)return {planned,completion:null,remaining:0,capacity:0,slack:0,deficit:0,rows};
  for(let i=0;i<3660;i++){
   const n=a+i;let date=iso(n),why;try{why=reason(n,calendar)}catch(e){unavailable=e.message;break}
   let cap=why.length?0:weekly?weekly[week(n)]:daily;
   const o=overrides[date];if(o){if(!validInt(o.minutes,0,1440))fail("Use até 24 horas por dia.");if(!why.length||o.open||o.minutes===0)cap=o.minutes;else fail("Confirme a disponibilidade excepcional num dia fechado.");}
   if(!validInt(cap,0,1440))fail("Revise horas por dia.");
   if(b!==null&&n<=b)capacity+=cap;
   const allocated=Math.min(remaining,cap);remaining-=allocated;
   rows.push({date,capacity:cap,allocated,remaining,reason:o?"Ajuste do dia":why.join(", ")});
   if(!remaining&&!completion)completion=date;
   if(completion&&(b===null||n>=b))break;
   // If no recurring capacity and no future override, only the due-date horizon matters.
   if(!daily&&(!weekly||!weekly.some(Boolean))&&(!Object.keys(overrides).some(d=>d>date))&&(b===null||n>=b))break;
  }
  const limitCovered=b===null||rows.some(r=>r.date===limit);
  return {planned,completion,remaining,capacity:b===null||!limitCovered?null:capacity,slack:b===null||!limitCovered?null:Math.max(capacity-planned,0),deficit:b===null||!limitCovered?null:Math.max(planned-capacity,0),rows,unavailable:unavailable||(!completion?"Não há disponibilidade suficiente no horizonte.":null)};
 }
 function capacity(need,offer){if(!validInt(need,0,6000000)||!validInt(offer,0,6000000))fail("Informe horas válidas.");return {need,offer,balance:offer-need,deficit:Math.max(need-offer,0),surplus:Math.max(offer-need,0)}}
 function group(people,hours,absence){if(!validInt(people,0,1000)||!validInt(hours,0,10080)||!validInt(absence,0,6000000)||people*hours<absence)fail("As ausências não podem superar as horas disponíveis.");return people*hours-absence}
 function shiftSegments(x){const a=clock(x.start)+x.day*1440,b=clock(x.end)+x.day*1440+(x.next?1440:0);if(b<=a||b-a>1440)fail("Turno inválido.");if(!x.pause)return [[a,b]];const p=clock(x.pause[0])+x.day*1440,q=clock(x.pause[1])+x.day*1440;if(p<a||q>b||p>=q)fail("Pausa fora do turno.");return [[a,p],[q,b]].filter(([a,b])=>b>a)}
 function scheduleReview(s){
  const totals=Object.fromEntries(s.people.map(p=>[p.id,0])),segments=[],violations=[],minRest=s.rules?.rest??0,maxWeek=s.rules?.maxWeek??10080,maxDay=s.rules?.maxDay??1440,one=s.rules?.one??false;
  const counts=new Map(),perDay=new Map(),duties=new Map();
  for(const x of s.shifts){if(x.p==="OPEN")continue;const p=s.people.find(p=>p.id===x.p);if(!p){violations.push("Pessoa inexistente");continue}
   let seg;try{seg=shiftSegments(x)}catch(e){violations.push(e.message);continue}
   const n=seg.reduce((v,[a,b])=>v+b-a,0);totals[p.id]+=n;
   const key=p.id+":"+x.day;counts.set(key,(counts.get(key)||0)+1);perDay.set(key,(perDay.get(key)||0)+n);
   const start=clock(x.start)+x.day*1440,end=clock(x.end)+x.day*1440+(x.next?1440:0);
   let dates=duties.get(p.id)||[];dates.push([start,end]);duties.set(p.id,dates);
   const avail=p.windows?.[x.day];
   if(p.availability==="Não informada")violations.push(p.label+": disponibilidade não confirmada");
   if(p.availability==="Indisponível"||s.off.includes(p.id+":"+x.day)||p.windows&&(!avail||x.next||clock(x.start)<clock(avail.start)||clock(x.end)>clock(avail.end)))violations.push(p.label+": fora da disponibilidade");
   seg.forEach(([a,b])=>segments.push({p:p.id,a,b}));
  }
  for(const p of s.people){if(totals[p.id]>Math.min(maxWeek,p.maxWeek??maxWeek))violations.push(p.label+": limite semanal excedido");const shifts=(duties.get(p.id)||[]).sort((a,b)=>a[0]-b[0]);let last=-Infinity;for(const [a,b] of shifts){if(a<last)violations.push(p.label+": turnos sobrepostos");else if(a-last<minRest)violations.push(p.label+": descanso abaixo do definido");last=Math.max(last,b)}for(let i=0;i<7;i++){const k=p.id+":"+i;if(one&&(counts.get(k)||0)>1)violations.push(p.label+": mais de um turno no dia");if((perDay.get(k)||0)>maxDay)violations.push(p.label+": limite diário excedido")}}
  let days=[],deficit=0,surplus=0,need=0;
  for(let day=0;day<7;day++){const d=s.demand[day];if(!d){days.push(null);continue}const a=day*1440+clock(d.start),b=day*1440+clock(d.end),count=integer(d.count,1,20,"Pessoas por turno");if(b<=a)fail("A cobertura diária deve terminar depois de começar.");let bounds=[a,b];for(const x of segments){if(x.a<b&&x.b>a)bounds.push(Math.max(a,x.a),Math.min(b,x.b))}bounds=[...new Set(bounds)].sort((a,b)=>a-b);let gap=0,extra=0,rows=[];for(let i=0;i<bounds.length-1;i++){let l=bounds[i],r=bounds[i+1],n=new Set(segments.filter(x=>x.a<=l&&x.b>=r).map(x=>x.p)).size;gap+=Math.max(count-n,0)*(r-l);extra+=Math.max(n-count,0)*(r-l);rows.push({start:fmtClock(l),end:fmtClock(r),actual:n,required:count})}deficit+=gap;surplus+=extra;need+=count*(b-a);days.push({gap,extra,rows})}
  return {totals,total:Object.values(totals).reduce((a,b)=>a+b,0),days,need,deficit,surplus,violations:[...new Set(violations)]}
 }
 function generate({people,days,start,end,length,count,weekStart,rules,off=[]}){
  if(!people.length||people.length>20)fail("Inclua de 1 a 20 pessoas.");const a=clock(start),b=clock(end);civil(weekStart);if(b<=a||!validInt(length,30,1440)||!validInt(count,1,20)||!days.some(Boolean))fail("Revise dias, cobertura e duração dos turnos.");if(week(civil(weekStart))!==0)fail("Escolha uma segunda-feira para iniciar a semana.");
  if(Math.ceil((b-a)/length)*count*days.filter(Boolean).length>140)fail("Use até 140 turnos por semana nesta versão.");
  if(!validInt(rules.maxWeek,0,10080)||!validInt(rules.maxDay,0,1440)||!validInt(rules.rest,0,1440))fail("Revise limites e descanso.");
  let s={people,shifts:[],demand:{},off,rules,weekStart};
  for(let day=0;day<7;day++){if(!days[day])continue;s.demand[day]={start,end,count:String(count)};for(let l=a;l<b;l+=length){let r=Math.min(l+length,b);for(let i=0;i<count;i++){
   let candidates=people.filter(p=>p.availability!=="Indisponível"&&p.availability!=="Não informada").map(p=>{let shift={id:"gen-"+day+"-"+l+"-"+i,p:p.id,day,start:fmtClock(l),end:fmtClock(r),pause:null,next:false};let review=scheduleReview({...s,shifts:[...s.shifts,shift]});return {p,shift,review}}).filter(x=>!x.review.violations.length).sort((x,y)=>x.review.totals[x.p.id]-y.review.totals[y.p.id]||people.indexOf(x.p)-people.indexOf(y.p));
   s.shifts.push(candidates[0]?.shift||{id:"gen-"+day+"-"+l+"-"+i,p:"OPEN",day,start:fmtClock(l),end:fmtClock(r),pause:null,next:false});
  }}}
  return {...s,review:scheduleReview(s)};
 }
 function ratings(values){const clean=values.filter(n=>validInt(n,1,5)),count=clean.length;return {count,average:count?clean.reduce((a,b)=>a+b,0)/count:null,distribution:[1,2,3,4,5].map(n=>clean.filter(x=>x===n).length)}}
 return {integer,decimal,hoursMin,duration,clock,fmt,fmtClock,toDecimal,interval,sum,civil,iso,week,calDefault,reason,count,shift,deadline,capacity,group,scheduleReview,generate,ratings};
})();
