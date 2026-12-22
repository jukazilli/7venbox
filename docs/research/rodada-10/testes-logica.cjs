// Sem dependências. Exercita as funções efetivamente embutidas no HTML.
// Não substitui testes funcionais em navegador.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync(path.join(__dirname,"prototipo-tempo.html"),"utf8");
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script); // sintaxe de todo o JavaScript, incluindo a ligação com a UI
const cut=script.indexOf('$("export-planner").onclick');
assert.ok(cut>0);
const context=vm.createContext({});
vm.runInContext(script.slice(0,cut)+'\nthis.core={plan,calculateHours,calculateDays,csv,iso,hours,decimal,sample};',context);
const {plan,calculateHours,calculateDays,csv,iso,hours,sample}=context.core;
const state=()=>structuredClone(sample);
const values=r=>Array.from(r.rows.filter(x=>x.allocated),x=>x.allocated);
let n=0;function test(name,fn){fn();console.log("PASS "+name);n++}
test("A01: 28/12, 4+4+4+3, 25/12 bloqueado",()=>{const r=plan(state());assert.equal(iso(r.finish),"2026-12-28");assert.deepEqual(values(r),[240,240,240,180]);assert.equal(r.rows.find(x=>iso(x.d)==="2026-12-25").allocated,0);assert.equal(r.capUntil,960);});
test("A02: exceção 23/12=2h, término 29/12, déficit 1h",()=>{const s=state();s.exceptions.push({day:"2026-12-23",cap:"2"});const r=plan(s);assert.equal(iso(r.finish),"2026-12-29");assert.equal(r.deficit,60);assert.deepEqual(values(r),[240,120,240,240,60]);assert.equal(s.effort,"15");assert.equal(s.exceptions.length,2);});
test("A03: turno noturno 420 minutos",()=>{const r=calculateHours("22:00","06:00",true,"60");assert.equal(r.net,420);assert.equal(r.gross,480);});
test("A04: intervalo excessivo rejeitado",()=>assert.throws(()=>calculateHours("22:00","06:00",true,"500"),/intervalo não pode superar/));
test("A04: fim anterior sem virada rejeitado",()=>assert.throws(()=>calculateHours("22:00","06:00",false,"60"),/anterior/));
test("A05: zero esforço",()=>{const s=state();s.effort="0";const r=plan(s);assert.equal(r.finish,null);assert.equal(r.rows.length,0);});
test("A05: nenhuma disponibilidade",()=>{const s=state();s.week.fill("0");assert.throws(()=>plan(s),/Nenhum dia/);});
test("A06: inclusão e exclusão inicial",()=>{assert.equal(calculateDays("2026-12-24","2026-12-28",true,"2026-12-25").business,2);assert.equal(calculateDays("2026-12-24","2026-12-28",false,"2026-12-25").business,1);});
test("A07 parcial: CSV com BOM, separador e escape",()=>{assert.equal(csv([["a","b"],['x"y',60]]),'\uFEFF"a";"b"\r\n"x""y";"60"\r\n');});
test("A07 parcial: soma exata em minutos após replanejamento",()=>{const s=state();s.exceptions.push({day:"2026-12-23",cap:"2"});const r=plan(s);assert.equal(r.rows.reduce((a,b)=>a+b.allocated,0),900);assert.equal(r.rows.at(-1).remaining,0);});
test("Margem: arredondamento para minuto inteiro",()=>{const s=state();s.effort="1.01666666667";s.margin="10";const r=plan(s);assert.equal(r.total,68);assert.equal(hours(r.total),"1h 8min");});
test("Exceção duplicada",()=>{const s=state();s.exceptions.push({day:"2026-12-25",cap:"2"});assert.throws(()=>plan(s),/duas exceções/);});
test("Prazo anterior ao início",()=>{const s=state();s.deadline="2026-12-21";assert.throws(()=>plan(s),/anterior/);});
test("Exceção positiva mesmo sem disponibilidade semanal",()=>{const s=state();s.week.fill("0");s.effort="2";s.exceptions.push({day:"2026-12-23",cap:"2"});assert.equal(iso(plan(s).finish),"2026-12-23");});
test("Horizonte finito",()=>{const s=state();s.effort="100000";assert.throws(()=>plan(s),/3.660 dias/);});
test("Datas inválidas, duplicadas e fim de semana",()=>{assert.throws(()=>calculateDays("2026-12-24","2026-12-28",true,"2026-02-30"),/inválida/);const r=calculateDays("2026-12-24","2026-12-28",true,"2026-12-25\n2026-12-25\n2026-12-26");assert.equal(r.blocked,1);assert.equal(r.weekend,2);assert.equal(r.business,2);});
test("Sem referências de rede estáticas; IDs únicos",()=>{assert.ok(!/<(?:script|img|link)\b[^>]*(?:src|href)\s*=\s*["']https?:/i.test(html));const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);assert.ok(/role="tablist"/.test(html));assert.ok(/@media\(max-width:800px\)/.test(html));});
console.log("TOTAL: "+n+" cenários de lógica e verificações estáticas aprovados.");
