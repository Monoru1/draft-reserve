"use strict";
const roles = ["Top", "Jungle", "Mid", "Bot", "Support"];
const split = s => [...new Set(s.split(/[,\n]+/).map(x => x.trim()).filter(Boolean))];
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
const sample={pools:["Kestrel, Aster, Maple","Moth, Birch","Kestrel, Cedar","Dawn, Echo","Fern, Grove"],
  games:[["Ash, Bee, Fox, Hare, Ivy","Lynx, Orchid, Reed, Moth, Sage"]],bans:"Cedar"};
if(typeof module!=="undefined") module.exports={split,solve,diagnose,verifyGames,sample};
if(typeof document!=="undefined") {
 const e=id=>document.getElementById(id);
 const node=(tag,text,klass)=>{const a=document.createElement(tag); if(text!==undefined)a.textContent=text; if(klass)a.className=klass; return a;};
 let denied="";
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
   e("games").replaceChildren();sample.games.forEach(g=>addGame(...g));e("bans").value=sample.bans;denied="";render();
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
       const b=d.bottleneck;out.append(node("p",b.roles.join(" + ")+" need "+b.roles.length+" distinct picks but share only "+b.picks.length+(b.picks.length?": "+b.picks.join(", "):"."),"finding"));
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
 }
 e("draft").addEventListener("input",()=>{denied=""; render();});
 e("example").onclick=loadSample;
 e("add-game").onclick=()=>{if(e("games").children.length<4){addGame();denied="";render();e("games").lastElementChild.querySelector("input").focus();}};
 e("reset-scenario").onclick=()=>{denied="";render();(e("output").querySelector("button")||e("example")).focus();};
 loadSample();
}
