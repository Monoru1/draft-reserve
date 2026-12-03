/* Coach selects champion names, never assigns roles from patch popularity. */
(() => {
  const roleNames = ["Top", "Jungle", "Mid", "Bot", "Support"];
  const $ = id => document.getElementById(id);
  const el = (tag, value, css) => {
    const n = document.createElement(tag);
    if (value) n.textContent = value;
    if (css) n.className = css;
    return n;
  };
  const button = (label, css) => {const b=el("button",label,css);b.type="button";return b;};
  const text = s => s.split(/[,\n]+/).map(c=>c.trim()).filter(Boolean);
  const key = s => s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const names = new Map(championCatalog.map(c=>[key(c),c]));
  const norm = s => names.get(key(s)) || s;
  const list = s => [...new Set(text(s).map(norm))];
  const icon = s => s ? (s.includes(" ") ? s.split(" ").slice(0,2).map(w=>w[0]).join("") : s.slice(0,2)).toUpperCase() : "+";
  const dialog = $("champion-picker");
  const search = $("picker-search");
  const grid = $("picker-grid");
  const wired = new Map();
  let active;
  function refresh() {
    for (const [input, entry] of wired) {
      if (!input.isConnected) {wired.delete(input);continue;}
      entry.controls.forEach(({preview, badge, index, trigger})=>{
        const picks = entry.slots ? input.value.split(",").map(c=>norm(c.trim())) : list(input.value);
        const shown = index === undefined ? picks : [picks[index]].filter(Boolean);
        preview.textContent = shown.length ? shown.join(", ") : "Choose champion" + (index === undefined ? "s" : "");
        trigger.setAttribute("aria-description",preview.textContent);
        badge.textContent = shown.length===1 ? icon(shown[0]) : (shown.length || "+");
      });
    }
  }
  function context(input, i) {
    const role = i === undefined ? null : list($("pool-"+i).value);
    const own = /^own-/.test(input.id), opponent = /^enemy-/.test(input.id);
    const blocked = new Map();
    if (own || opponent) {
      document.querySelectorAll("#games input").forEach(g=>list(g.value).forEach(c=>blocked.set(c,"Already played")));
      list($("bans").value).forEach(c=>blocked.set(c,"Banned now"));
      const opposite = $(input.id.replace(own?"own":"enemy",own?"enemy":"own"));
      list(opposite.value).forEach(c=>blocked.set(c,"Other team pick"));
      if(own) input.value.split(",").forEach((value,j)=>{
        const c = norm(value.trim());
        if (j!==i && c) blocked.set(c, "Another role");
      });
    }
    return {role, blocked};
  }
  function show() {
    if (!active) return;
    const {role,blocked}=active.context;
    const oldFocus=document.activeElement?.dataset.champion;
    const available = role || [...new Set([...championCatalog,...active.initial])].sort((a,b)=>a.localeCompare(b,"en"));
    const term = key(search.value);
    const matches=available.filter(c=>key(c).includes(term));
    $("picker-count").textContent=matches.length+" options"+(active.max>1?" · "+active.picks.length+" selected":"");
    $("picker-selected").replaceChildren(...active.picks.map(c=>{
      const b=button(c+" ×");b.setAttribute("aria-label","Remove "+c);
      b.onclick=()=>{active.picks=active.picks.filter(x=>x!==c);show();search.focus();};return b;
    }));
    grid.replaceChildren();
    for (const c of matches) {
      const picked=active.picks.includes(c);
      const reason=blocked.get(c) || (!picked && active.picks.length>=active.max && active.max>1 ? "Limit reached" : "");
      const b=button("","champion-card");
      b.dataset.champion=c;
      b.setAttribute("aria-pressed",String(picked));
      b.append(el("span",icon(c),"pick-icon"),el("span",c));
      b.firstChild.setAttribute("aria-hidden","true");
      if(reason) b.append(el("small",reason));
      b.disabled=!!reason && !picked;
      b.onclick=()=>{
        if (active.max===1) {active.picks=[c];apply();return;}
        active.picks=picked ? active.picks.filter(x=>x!==c) : [...active.picks,c];
        show();
      };
      grid.append(b);
      if(oldFocus===c && !b.disabled) b.focus();
    }
  }
  function open(input, title, index, max, trigger) {
    const initialArr=index===undefined ? list(input.value) : input.value.split(",").map(c=>norm(c.trim())).slice(index,index+1).filter(Boolean);
    active={input,title,index,max,trigger,initial:initialArr,picks:[...initialArr],context:context(input,index)};
    $("picker-title").textContent=title;
    $("picker-help").textContent=active.context.role
      ? "Only your "+roleNames[index]+" reserve is shown. Edit Role reserves to add more options."
      : max===5 ? "Choose five distinct champions. Click a selected tile again to remove it." :
        "Click any champion to add or remove it.";
    $("picker-apply").textContent=max===1 ? "Apply selection" : "Apply picks";
    search.value="";
    dialog.showModal();
    show();search.focus();
  }
  function apply() {
    if (!active) return;
    const {input,index,picks}=active;
    if (index===undefined) input.value=picks.join(", ");
    else {
      const slots=input.value.split(",").map(x=>norm(x.trim()));
      while(slots.length<5)slots.push("");
      slots[index]=picks[0]||"";
      input.value=slots.slice(0,5).join(", ");
      if (!slots.some(Boolean)) input.value="";
    }
    dialog.close();
    input.dispatchEvent(new Event("input",{bubbles:true}));
    refresh();
  }
  function wire(input,title,max,slots=false) {
    if(!input || wired.has(input)) return;
    const label=input.parentElement;
    const group=el("div",null,slots?"picker-slots":"");
    const advanced=el("details",null,"pick-advanced");
    advanced.append(el("summary","Edit as text"));
    label.before(group,advanced);
    advanced.append(label);
    const controls=(slots?roleNames:[title]).map((r,i)=>{
      const index=slots?i:undefined, wrap=el("div",null,"pick-control");
      const heading=el("small",r), badge=el("span","+","pick-icon");
      badge.setAttribute("aria-hidden","true");
      const preview=el("span",null,"pick-preview");
      const trigger=button("","pick-trigger");
      trigger.setAttribute("aria-haspopup","dialog");
      trigger.setAttribute("aria-label",slots?title+": "+r:title);
      const mark=el("span","▾","pick-mark");mark.setAttribute("aria-hidden","true");
      trigger.append(badge,preview,mark);wrap.append(heading,trigger);group.append(wrap);
      trigger.onclick=()=>open(input,slots?title+" · "+r:title,index,slots?1:max,trigger);
      return {badge,preview,index,trigger};
    });
    wired.set(input,{slots,controls});
  }
  function history() {
    [...$("games").children].forEach(game=>{
      [...game.querySelectorAll("input")].forEach((input,i)=>wire(input,(i?"Red":"Blue")+" picks",5));
    });
    refresh();
  }
  roleNames.forEach((role,i)=>wire($("pool-"+i),role,Infinity));
  wire($("bans"),"Current standard bans",Infinity);
  for (const suffix of ["a","b"]) {
    const title="Plan "+suffix.toUpperCase();
    wire($("own-"+suffix),title+" own picks",1,true);
    wire($("enemy-"+suffix),title+" opponent picks",5);
  }
  $("picker-apply").onclick=apply;
  $("picker-close").onclick=$("picker-cancel").onclick=()=>dialog.close();
  search.addEventListener("input",show);
  dialog.addEventListener("close",()=>{const t=active?.trigger;active=null;t?.focus();});
  document.addEventListener("input",e=>{if(wired.has(e.target))refresh();});
  ["example","plan-example","add-game"].forEach(id=>$(id).addEventListener("click",()=>{
    history();
    if(id==="add-game") $("games").lastElementChild?.querySelector(".pick-trigger")?.focus();
  }));
  $("start-planning").onclick=()=>{
    $("plan-example").click();
    $("comparison").querySelector("summary").focus();
  };
  history();
})();
