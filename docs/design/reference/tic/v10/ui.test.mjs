import fs from "node:fs";import vm from "node:vm";import assert from "node:assert/strict";
const read=p=>fs.readFileSync(p,"utf8");
const script=html=>[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
function el(){return {innerHTML:"",textContent:"",value:"",hidden:false,attrs:{},style:{setProperty(){}},classList:{toggle(){},contains(){return false}},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},querySelector(){return null},focus(){},addEventListener(){}}}
function ctx(path){const nodes={},listeners={};const get=id=>nodes[id]??=el();const c=vm.createContext({document:{getElementById:get,querySelector:get,querySelectorAll:()=>[],addEventListener:(ev,fn)=>(listeners[ev]??=[]).push(fn)},window:{scrollTo(){},addEventListener(){}},location:{hash:""},console,Intl,Date});const js=script(read(path)),cut=js.indexOf('el("scenario").innerHTML=Object.values(pages)');assert(cut>0);vm.runInContext(js.slice(0,cut),c);return {c,get,listeners,run:s=>vm.runInContext(s,c)}}
const ctx40=ctx(new URL("../../../prototypes/tic/v10/prototype.html",import.meta.url));
const r=ctx40.run;
const result=JSON.parse(r('JSON.stringify(Object.values(pages).map(p=>{phase=p.phase;current=p.id;fieldCounter=0;try{return {id:p.id,len:p.body().length}}catch(e){return {id:p.id,error:e.message}}}))'));
console.log("Routes",result.length,"errors",result.filter(x=>x.error));assert.equal(result.length,168);assert(!result.some(x=>x.error));
assert.match(r('current="days-start";qDrafts.days={from:"2027-01-04",to:"2027-01-08",start:true,end:true};dayAutoAnswer(current,qDrafts.days)'),/5 dias úteis/);
assert.match(r('current="deadline-start";dayOverrides={};weeklyHours=null;deadlineResult(current,{effort:"9",date:"2027-01-04",daily:"2",limit:"2027-01-08",margin:"0"})'),/8 de janeiro de 2027/);
assert.match(r('current="capacity-start";capacityResult(current,{need:"19",offer:"12"})'),/Faltam 7h/);
assert.equal(r('hForms.sum=[hRow("2","30"),hRow("3","15")];hEvaluate("sum").raw.net'),345);
assert.equal(r('workRows=[workRow("08:45","17:20","00:45")];workEvaluate().period.net'),470);
console.log("UI adapters passed")
for(const id of ["workhours","workhours-week","hours","hours-result","interval","hours-convert","days-start","days","days-shift","deadline-start","deadline","capacity-start","capacity"]){
const html=r('phase="A";current='+JSON.stringify(id)+';fieldCounter=0;pages[current].body()');const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size,"Duplicate IDs on "+id);
assert.match(html,/class="r41-layout"/);assert.match(html,/class="r41-tool-nav"/);assert(!html.includes("Exemplos e opções"));
}
const empty=r('current="workhours";workRows=[workBlank()];workMarkup()');assert.match(empty,/id="q-repeat" disabled/);
const filled=r('workRows=[workRow("08:00","17:00"),workRow("08:00","16:00")];workMarkup()');assert.match(filled,/r41-work-columns/);assert.match(filled,/aria-label="Entrada do dia 1"/);assert(!filled.includes('id="q-repeat" disabled'));
const html=r('current="days";qDrafts={};qLast={};pages.days.body()');assert.equal((html.match(/id="q-answer"/g)||[]).length,1);assert.match(html,/summary><span>Opções de contagem<\/span><svg/);
console.log("R41 markup checks: 13 calculator routes; unique IDs, visible repeat action, labelled duplicate inputs, Lucide disclosure");

const v09=read(new URL("../../../prototypes/tic/v09/prototype.html",import.meta.url)); const v10=read(new URL("../../../prototypes/tic/v10/prototype.html",import.meta.url));
const getDomain=html=>html.slice(html.indexOf("const TicDomain ="),html.indexOf("// R40 UI adapters:"));assert.equal(getDomain(v09),getDomain(v10),"Domain must remain byte-identical");console.log("R40 embedded domain identical");
