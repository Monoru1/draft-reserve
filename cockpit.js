"use strict";
const roles = ["Top", "Jungle", "Mid", "Bot", "Support"];
const championKey = s => s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const championNames = new Map((typeof championCatalog === "undefined" ? [] : championCatalog).map(c=>[championKey(c),c]));
const split = s => [...new Set(s.split(/[,\n]+/).map(x => x.trim()).filter(Boolean).map(c=>championNames.get(championKey(c))||c))];
function solve(pools, excluded) {
  const choices = pools.map(cs => [...new Set(cs)].filter(c => !excluded.has(c)).sort());
  const owners = new Map(), picks = [];
  function place(role, seen) {
    for (const c of choices[role]) {
      if (seen.has(c)) continue;
      seen.add(c);
      if (!owners.has(c) || place(owners.get(c), seen)) {
        owners.set(c, role); picks[role] = c; return true;
      }
    }
    return false;
  }
  for (const r of roles.map((_, i) => i).sort((a,b) => choices[a].length-choices[b].length))
    if (!place(r, new Set())) return null;
  return picks;
}
function diagnose(pools, blocked, denied = "") {
  const excluded = new Set(denied ? [...blocked, denied] : blocked);
  const available = pools.map(cs => [...new Set(cs)].filter(c => !excluded.has(c)));
  const lineup = solve(available, new Set());
  const critical = lineup ? [...new Set(available.flat())].sort().filter(c => !solve(available, new Set([c]))) : [];
  let bottleneck = null;
  if (!lineup) {
    for(let i=1;i<32;i++){
      const group = roles.map((_,n)=>n).filter(n=>i & (1<<n));
      const picks = [...new Set(group.flatMap(n=>available[n]))];
      if(picks.length < group.length && (!bottleneck || group.length < bottleneck.roles.length))
        bottleneck = {roles:group.map(n=>roles[n]), picks};
    }
  }
  return {available,lineup,critical,bottleneck};
}
function verifyGames(games) {
  const active = new Set();
  for(const g of games){
    for(const side of g) if(side.length!==5) throw Error("Each finished game needs five different picks per team.");
    for(const c of g.flat()){
      if(active.has(c)) throw Error("Repeated Fearless pick: " + c);
      active.add(c);
    }
  }
  return active;
}
function forecast(pools, history, bans, own, opponent) {
  const size = own.length + opponent.length;
  if (own.length !== 5 || opponent.length !== 5) throw Error("Enter five picks for each side.");
  const picks = new Set([...own, ...opponent]);
  if (picks.size !== size) throw Error("The ten picks must be distinct across both sides.");
  const unavailable = new Set([...history, ...bans]);
  if ([...picks].some(c => unavailable.has(c))) throw Error("A proposed pick is banned or was already played.");
  const mismatch = own.findIndex((c, i) => !pools[i].includes(c));
  if (mismatch >= 0) throw Error(own[mismatch] + " is not in the " + roles[mismatch] + " reserve.");
  // Standard bans last one game; previous and newly played picks carry over.
  return diagnose(pools, new Set([...history, ...picks]));
}
const sample={pools:["Kestrel, Aster, Maple","Moth, Birch","Kestrel, Cedar","Dawn, Echo","Fern, Grove"],
  games:[["Ash, Bee, Fox, Hare, Ivy","Lynx, Orchid, Reed, Moth, Sage"]],bans:"Cedar"};
if(typeof module!=="undefined") module.exports={split,solve,diagnose,verifyGames,forecast,sample};
if(typeof document!=="undefined") {
 const e=id=>document.getElementById(id);
 const node=(tag,text,klass)=>{const a=document.createElement(tag); if(text!==undefined)a.textContent=text; if(klass)a.className=klass; return a;};
 let denied="";
 const explainBottleneck=b=>b.roles.length===1 && b.picks.length===0
   ? "No champion remains for " + b.roles[0] + "."
   : b.roles.join(" + ") + " need " + b.roles.length + " distinct picks but have only " + b.picks.length + " between them: " + b.picks.join(", ") + ".";
 const historyInputs=()=>[...e("games").children].map(el=>[...el.querySelectorAll("input")].map(input=>split(input.value)));
 function compare(){
   const out=e("comparison-results");out.replaceChildren();
   const setError=msg=>out.append(node("p",msg,"bad"));
   try{
     const games=historyInputs(), history=verifyGames(games);
     if(games.length>=4) throw Error("Game 5 is the last game in a best-of-five.");
     const pools=pinputs.map(i=>split(i.value));
     const bans=new Set(split(e("bans").value));
     if([...bans].some(c=>history.has(c))) throw Error("Remove past picks from current bans.");
     if(denied) bans.add(denied);
     e("forecast-label").textContent="Planning Game "+(games.length+1)+" → checking Game "+(games.length+2)+(denied?" · includes the simulated ban":"");
     for(const [suffix, label] of [["a","Plan A"],["b","Plan B"]]){
       const card=node("article",undefined,"forecast-card");
       card.append(node("h3",label));
       const own=split(e("own-"+suffix).value),enemy=split(e("enemy-"+suffix).value);
       try{
         const d=forecast(pools,history,bans,own,enemy);
         card.append(node("strong",d.lineup?"Next game: five roles covered":"Next game: no legal lineup",d.lineup?"good":"bad"));
         if(d.bottleneck) card.append(node("p",explainBottleneck(d.bottleneck),"finding"));
         const list=node("ul",undefined,"rolelist");
         for(let i=0;i<5;i++){
           const items=d.available[i];
           const row=node("li");row.append(node("strong",roles[i]),node("span",items.join(", ")||"None"),node("small",String(items.length)));list.append(row);
         }
         card.append(list);
         if(d.lineup) card.append(node("p",d.critical.length?"Single bans that still break it: "+d.critical.join(", ")+".":"Still viable after any one additional ban."));
       }catch(error){card.append(node("p",error.message,"bad"));}
       out.append(card);
     }
   }catch(error){
     e("forecast-label").textContent="";
     setError(error.message);
   }
 }
 function planningExample(){
   ["Aatrox, Yone, Gnar","Vi, Sejuani","Yone, Ahri","Jinx, Ezreal","Braum, Leona"].forEach((v,i)=>pinputs[i].value=v);
   e("games").replaceChildren();e("bans").value="Gnar";
   e("own-a").value="Yone, Vi, Ahri, Jinx, Braum";
   e("own-b").value="Aatrox, Vi, Ahri, Jinx, Braum";
   e("enemy-a").value=e("enemy-b").value="Ornn, Lee Sin, Orianna, Ashe, Rakan";
   denied="";e("comparison").open=true;render();
 }

 const pinputs=roles.map((r,i)=>{
   const label=node("label",r), input=node("input");
   input.id="pool-"+i;input.placeholder="Champion, Champion…";label.append(input);e("pools").append(label);return input;
 });
 function addGame(blue="",red=""){
   const item=node("fieldset",undefined,"game");
   const title=node("legend","Game "+(e("games").children.length+1));item.append(title);
   [blue,red].forEach((value,i)=>{const l=node("label",i===0?"Blue picks":"Red picks"), input=node("input");input.value=value;input.placeholder="Five picks, comma-separated";l.append(input);item.append(l);});
   const remove=node("button","Remove","minor");remove.type="button";remove.onclick=()=>{item.remove();[...e("games").children].forEach((el,i)=>el.querySelector("legend").textContent="Game "+(i+1));denied="";render();};
   item.append(remove);e("games").append(item);
 }
 function loadSample(){
   sample.pools.forEach((v,i)=>pinputs[i].value=v);
   e("games").replaceChildren();sample.games.forEach(g=>addGame(...g));e("bans").value=sample.bans;denied="";for(const id of ["own-a","own-b","enemy-a","enemy-b"]) e(id).value="";render();
 }
 function render(){
   const out=e("output");out.replaceChildren();
   const btn=e("reset-scenario");btn.hidden=!denied;
   try{
     const games=[...e("games").children].map(el=>[...el.querySelectorAll("input")].map(input=>split(input.value)));
     const history=verifyGames(games);
     const bans=split(e("bans").value);
     if(bans.some(c=>history.has(c))) throw Error("A previous pick is already locked out. Remove it from current bans.");
     const blocked=new Set([...history,...bans]);
     const d=diagnose(pinputs.map(i=>split(i.value)),blocked,denied);
     e("stage").textContent="Game "+(games.length+1)+" · "+history.size+" prior picks locked";
     e("scenario").textContent=denied?"Simulating an extra ban on "+denied:"Baseline · no extra ban";
     out.append(node("h2",d.lineup?"Five roles covered":"No legal lineup",d.lineup?"good":"bad"));
     const list=node("ul",undefined,"rolelist");
     for(let i=0;i<5;i++){
       const row=node("li");row.append(node("strong",roles[i]),node("span",d.lineup?d.lineup[i]:"—"),node("small",d.available[i].length+" available"));list.append(row);
     }
     out.append(list);
     if(d.bottleneck){
       const b=d.bottleneck;out.append(node("p",explainBottleneck(b),"finding"));
     }
     if(d.lineup&&!denied){
       out.append(node("p",d.critical.length?"Click a critical ban to stress-test this draft.":"The lineup survives any one additional ban."));
       const box=node("div",undefined,"chips");
       for(const c of d.critical){const b=node("button",c,"chip");b.type="button";b.onclick=()=>{denied=c;render();e("reset-scenario").focus();};box.append(b);}
       out.append(box);
     }
   }catch(err){
     e("stage").textContent="Finish entering the draft";
     e("scenario").textContent="No result calculated";
     out.append(node("p",err.message,"bad"));
   }
   if(["own-a","own-b","enemy-a","enemy-b"].some(id=>e(id).value))compare();
   else{e("comparison-results").replaceChildren();e("forecast-label").textContent="";}
 }
 e("draft").addEventListener("input",()=>{denied=""; render();});
 e("example").onclick=loadSample;
 e("plan-example").onclick=planningExample;
 e("compare-plans").onclick=compare;
 e("comparison").addEventListener("input",compare);
 e("add-game").onclick=()=>{if(e("games").children.length<4){addGame();denied="";render();e("games").lastElementChild.querySelector("input").focus();}};
 e("reset-scenario").onclick=()=>{denied="";render();(e("output").querySelector("button")||e("example")).focus();};
 loadSample();
}
