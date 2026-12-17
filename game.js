import {sendReset,verifyMail,changePassword,recoveryUser,duelLog,ranking,goals,enemies,power,prices,limits,session,sessionKey,login,logout,character,jobs,orders,energyNow} from "./data.js?v=13";
const $=s=>document.querySelector(s);
const dialog=$("dialog"), body=$("#body"), status=$("#status");
const icons={
  menu:"M2 5h20 M2 12h20 M2 19h20",
  settings:"M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1z M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
  world:"M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17 M15 5v17",
  news:"M6 3h14c3 0 3 5 0 5h-2 M18 6v13q0 3-3 3H5q-3 0-3-5h11q0 5 4 4 M5 17V5q0-2 2-2 M9 8h5 M9 12h5",
  heart:"M12 21 3 12C-2 5 6 0 12 7c6-7 14-2 9 5z",
  bolt:"M14 2 4 14h7l-1 8 10-13h-7z",
  coin:"M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M12 6l4 6-4 6-4-6z",
  hero:"M12 2 3 6v7q0 5 9 9 9-4 9-9V6z M12 6v12 M8 10h8",
  bag:"M8 6q0-8 8 0 M4 11q0-6 8-6t8 6v10H4z M4 11l8 3 8-3 M12 13v4",
  swords:"M3 2l4 1 12 13-3 3L3 6z M14 20l6-6 M18 18l4 4 M15 9l6-7-1 5-3 4 M9 14l-7 8 M4 14l6 6",
  shop:"M3 10l2-7h14l2 7q-2 5-6 1-3 4-6 0-4 4-6-1 M5 13v8h14v-8 M10 21v-6h4v6"
};
for(const el of document.querySelectorAll("[data-icon]")){
  el.insertAdjacentHTML("afterbegin",'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[el.dataset.icon]+'"/></svg>');
}
let hero=null, guest=false, revision=0;
const btn=(action,text,kind="plate")=>'<button type="button" class="'+kind+'" data-action="'+action+'">'+text+'</button>';
function modal(title,html){
  revision++;
  dialog.classList.remove("drawer");
  $("#heading").textContent=title;
  body.innerHTML=html;
  status.textContent="";
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function home(){
  revision++;
  dialog.close();
  hero=null;
  document.body.classList.remove("play");
  $("#town").hidden=true;
  $("#start").hidden=false;
  $("#account").textContent=session()?"Moje konto":"Zaloguj się / Załóż konto";
}
function town(data){
  hero=data;
  for(const [place,id] of [["port",1],["castle",2]]){
    const pin=document.querySelector(".pins [data-action="+place+"]");
    pin.classList.toggle("reward",id===1?eligible(1):[2,3,4].some(eligible));
  }
  offset=(data.server_ms||Date.now())-Date.now();
  tick();
  dialog.close();
  document.body.classList.add("play");
  $("#start").hidden=true;
  $("#town").hidden=false;
  $("#nickname").textContent=hero.name;
  $("#level").textContent="Poziom "+hero.level+(guest?" · Gość":"");
  $(".identity i").dataset.id=hero.portrait;
  for(const [id,value,label] of [["hp",hero.health,"Zdrowie"],["energy",hero.energy,"Energia"],["coins",hero.coins,"Monety"]]){
    const el=$("#"+id);
    el.replaceChildren(el.querySelector("svg"),String(value));
    el.setAttribute("aria-label",label+" "+value);
    el.title=label;
  }
}
function auth(signup=false){
  modal(signup?"Załóż konto":"Konto Calionu",`
    <form id="auth">
    <label>E-mail<input required type="email" name="email" autocomplete="email"></label>
    <label>Hasło<input required type="password" minlength="6" name="password" autocomplete="${signup?"new":"current"}-password"></label>
    ${signup?'<label>Powtórz hasło<input type="password" name="repeat" required autocomplete="new-password"></label>':""}
    <button class="primary">${signup?"Utwórz konto":"Zaloguj się"}</button></form>
    ${signup?btn("login","Mam już konto"):btn("signup","Załóż konto")+btn("forgot","Nie pamiętam hasła","text")}`);
  $("#auth").onsubmit=e=>{
    e.preventDefault();
    const {email,password,repeat}=Object.fromEntries(new FormData(e.target));
    if(signup && password!==repeat){status.textContent="Hasła nie są identyczne.";return}
    run(async valid=>{
      const ok=await login({email,password},signup);
      if(!valid()) return;
      if(ok){home();enter(false)}
      else{auth();status.textContent="Sprawdź skrzynkę i potwierdź adres e-mail, a następnie zaloguj się."}
    });
  };
}
async function run(fn){
  const id=++revision;
  const valid=()=>id===revision && dialog.open;
  const controls=Array.from(body.querySelectorAll("button,input"));
  controls.forEach(el=>el.disabled=true);
  status.textContent="Chwileczkę…";
  try{await fn(valid)}
  catch(e){
    if(valid()) status.textContent=e.name==="Error"?e.message:"Brak połączenia lub dostępu do pamięci przeglądarki. Spróbuj ponownie.";
  }finally{controls.forEach(el=>el.disabled=false)}
}
function enter(asGuest){
  guest=asGuest;
  if(!guest&&!session()) return auth();
  modal("Brama miasta",btn(asGuest?"guest":"enter","Spróbuj ponownie")+(asGuest?"":btn("login","Zaloguj się ponownie","text")));
  run(async valid=>{
    let data=await character(guest);
    if(data)data=await orders(guest);
    if(valid()) data?town(data):creator();
  });
}
function creator(){
  modal("Stwórz postać",`
    <i class="face preview" data-id="0"></i>
    <div class="faces">${["Najemnik","Łuczniczka","Weteran","Czarodziejka"].map((name,i)=>`<button aria-label="${name}" aria-pressed="${i===0}" class="face" data-id="${i}"></button>`).join("")}</div>
    <form id="create"><label>Imię postaci<input placeholder="Wpisz imię" required minlength="3" maxlength="24" autocomplete="off"></label>
    <small>${guest?"Gość · Zapis tylko w tej przeglądarce. Postać gościa pozostanie osobna.":"Imię, portret, poziom, EXP, zwycięstwa i założony sprzęt będą publiczne. Wybór imienia i portretu jest stały."}</small>
    <button class="primary">Wejdź do miasta</button></form>`);
  $(".faces").onclick=e=>{
    if(!e.target.matches("button"))return;
    $(".preview").dataset.id=e.target.dataset.id;
    for(const face of $(".faces").children) face.setAttribute("aria-pressed",face===e.target);
  };
  $("#create").onsubmit=e=>{
    e.preventDefault();
    const name=$("#create input").value.trim().normalize("NFC");
    if(name.length<3||!/^[a-ząćęłńóśźż]+([ -][a-ząćęłńóśźż]+)*$/i.test(name)){
      status.textContent="Wpisz 3–24 litery. Wyrazy możesz oddzielić spacją lub łącznikiem.";return;
    }
    const portrait=Number($(".preview").dataset.id);
    run(async valid=>{
      const data=await character(guest,{name,portrait});
      if(valid())town(data);
    });
  };
}
const places={

  news:["Kronika zmian","0.0.13 · Odzyskiwanie hasła w grze</p><p>0.0.12 · Pięciu rywali sterowanych przez grę</p><p>0.0.11 · Arena PvP, trening i historia walk</p><p>0.0.10 · Ranking i publiczne profile</p><p>0.0.9 · Nagrody za łowy w porcie i zamku</p><p>0.0.8 · Zapis obrażeń i leczenia</p><p>0.0.7 · Łowy, raporty walk i odpoczynek</p><p>0.0.6 · Targowisko i zakupy za monety</p><p>0.0.5 · Plecak, broń, pancerz i mikstury</p><p>0.0.4 · Awanse i punkty cech</p><p>0.0.3 · Trzy zlecenia, regeneracja energii i nagrody</p><p>0.0.2 · Boczne menu i karta postaci</p><p>Wersja 0.0.1 · Otwarcie bram</p><p>Stwórz postać, wybierz portret i poznaj miasto. Możesz grać na koncie Calionu lub jako gość."]
};
const actions={
  arena:()=>arena(),history:()=>arenaRequest(),challenge:()=>arenaRequest(selected),
  ranks:()=>ranks(0),prev:()=>ranks(page-1),next:()=>ranks(page+1),backlist:()=>showRanks(),
  port:()=>bounties(1),castle:()=>bounties(2),guild:()=>board(),bag:()=>inventory(),shop:()=>shop(),battle:()=>hunt(),
  close:()=>dialog.close(),home,enter:()=>enter(false),guest:()=>enter(true),
  login:()=>auth(),signup:()=>auth(true),
  account:()=>session()?modal("Konto Calionu",btn("enter","Wejdź do gry","primary")+btn("logout","Wyloguj z Calionu")):auth(),
  logout:async()=>{const result=logout();home();try{await result}catch{modal("Wylogowano lokalnie","Sesja na serwerze mogła pozostać aktywna.")}},
  settings:()=>{
    modal("Ustawienia",'<label><input id="pins" type="checkbox">Pokaż nazwy miejsc w mieście</label>'+ (hero?btn("home","Wróć do menu"):"")+btn("close","Gotowe","primary"));
    $("#pins").checked=!document.body.classList.contains("compact");
    $("#pins").onchange=e=>{
      document.body.classList.toggle("compact",!e.target.checked);
      try{localStorage.setItem("calion-online:pins",e.target.checked)}catch{}
    };
  },
  menu:()=>{
    modal("Calion",[
      ["close","Miasto","world"],["hero","Postać","hero"],["bag","Plecak","bag"],
      ["guild","Zlecenia","news"],["battle","Walka","swords"],["shop","Sklep","shop"],
      ["arena","Arena","swords"],
      ["ranks","Ranking","hero"],
      ["port","Port","world"],["castle","Zamek","hero"],["settings","Ustawienia","settings"],
      ["home","Ekran startowy","menu"]
    ].map(([action,label,icon])=>btn(action,document.querySelector('[data-icon="'+icon+'"] svg').outerHTML+label,"link")).join(""));
    dialog.classList.add("drawer");
  },
  hero:()=>{
    const bar=(label,value,color,max=100)=>`<label class="meter">${label}<b>${+value} / ${max}</b><progress value="${+value}" max="${max}" style="accent-color:${color}"></progress></label>`;
    modal(hero.name,`<div class="summary"><i class="face" data-id="${+hero.portrait}"></i>
      <div>Poziom ${+hero.level}<small>${+hero.coins} monet</small></div></div>
      ${bar("Doświadczenie",hero.xp,"#e7b55b",50*(hero.level+1))}${bar("Zdrowie",hero.health,"#c75249")}${bar("Energia",energyNow(hero,Date.now()+offset),"#54baca")}
      <small>Atak ${power(hero)[0]} · Obrona ${power(hero)[1]} · Wygrane ${hero.wins||0}</small><small>Punkty do rozdania: ${hero.points||0} · +3 za poziom</small><div class="stats">`+[
        ["Siła",hero.strength,"Atak +1 za pkt"],["Zręczność",hero.dexterity,"Atak +1 co 2 pkt"],
        ["Inteligencja",hero.intelligence,"Atak +1 co 2 pkt"],["Wytrzymałość",hero.endurance,"Obrona +1 co 2 pkt"]
      ].map(([label,n,desc],i)=>`<div>${label} <b>${+n}</b><small>${desc}</small>${hero.points?btn("act_"+(11+i),"+1","plus"):""}</div>`).join("")+"</div>"+loadout()+btn("bag","Plecak"));
  }
};
dialog.addEventListener("click",e=>{
  if(e.target===dialog && dialog.classList.contains("drawer") && e.clientX>dialog.getBoundingClientRect().right)dialog.close();
});
document.addEventListener("click",e=>{
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(!action)return;
  if(action.startsWith("spar_"))return spar(+action.slice(5));
  if(action.startsWith("player_"))return profile(+action.slice(7));
  if(action.startsWith("foe_"))return encounter(+action.slice(4));
  if(action.startsWith("act_"))return perform(+action.slice(4));
  if(action.startsWith("job_"))return board(Number(action.slice(4)));
  if(places[action]){
    const [title,text]=places[action];
    modal(title,"<p>"+text+"</p>"+btn("close",hero?"Wróć do miasta":"Zamknij"));
  }else actions[action]();
});
window.addEventListener("storage",e=>{
  if(guest&&hero&&e.key==="calion-online:guest:v1"&&e.newValue)town(JSON.parse(e.newValue));
  if(e.key===sessionKey||e.key===null)home();
});
try{document.body.classList.toggle("compact",localStorage.getItem("calion-online:pins")==="false")}catch{}
home();

let offset=0;
function tick(){
  if(!hero)return;
  const now=Date.now()+offset;
  const energy=energyNow(hero,now);
  const el=$("#energy");
  if(el.lastChild.textContent!==String(energy)){
    el.lastChild.textContent=energy;
    el.title="Energia "+energy;
    el.setAttribute("aria-label",el.title);
  }
  const timer=$(".timer");
  timer.hidden=!hero.task_id;
  if(!hero.task_id)return;
  const left=Math.max(0,Math.ceil((Date.parse(hero.ready_at)-now)/1000));
  const clock=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
  timer.textContent=left?"Zlecenie · "+clock:"Odbierz nagrodę";
  if($("#countdown")){
    $("#countdown").textContent=left?"Pozostało "+clock:"Zlecenie ukończone!";
    $("#claim").hidden=!!left;
  }
}
setInterval(tick,1000);
function board(choice=0){
  const reward=jobs[hero.task_id];
  modal("Tablica zleceń",btn("guild","Odśwież tablicę"));
  run(async valid=>{
    const before=hero.level;
    const data=await orders(guest,choice);
    if(!valid())return;
    town(data);
    const current=jobs[data.task_id];
    const gain=j=>`+${j.xp} EXP · +${j.coins} monet`;
    if(current){
      modal(current.name,`<p>${gain(current)}</p><strong id="countdown"></strong>
        <button id="claim" class="primary" data-action="job_-1" hidden>Odbierz nagrodę</button>`+btn("close","Wróć do miasta"));
      tick();
      return;
    }
    const note=choice===-1&&reward?levelUp(before)+"<strong>Odebrano · "+gain(reward)+"</strong>":"";
    modal("Tablica zleceń",note+`<p>Energia ${+data.energy}/100 · +1 co 30 min</p>`+
      jobs.slice(1).map((j,i)=>`<button class="plate order" data-action="job_${i+1}" ${data.energy<j.cost?"disabled":""}>
      <b>${j.name}</b><small>${j.min} min · Koszt energii: ${j.cost}</small>
      <span>${gain(j)}</span></button>`).join("")+"<small>Możesz wykonywać jedno zlecenie naraz. Czas płynie także po zamknięciu gry.</small>");
  });
}
function levelUp(before){
  return hero.level>before?`<strong>Awans na poziom ${hero.level}! +${3*(hero.level-before)} pkt. · Pełne zdrowie</strong>`:"";
}
let pending=false;
async function perform(code){
  if(pending)return;
  pending=true;
  const before=hero.level;
  try{
    await run(async valid=>{
      const result=await orders(guest,code);
      if(!valid())return;
      town(result);
      if(code>50)bounties(code===51?1:2,levelUp(before)+"<strong>Odebrano · +"+(code%10)*15+" EXP · +"+(code%10)*10+" monet</strong>");else if(code<20)actions.hero();else if(code<30)inventory();else if(code<40)shop(code%10);else if(code===45)hunt();else recap(code%10,before);
    });
  }finally{pending=false}
}
const items=[null,
 ["Stary miecz","+2 do ataku"],["Miecz strażnika","+5 do ataku"],["Runiczne ostrze","+10 do ataku"],
 ["Skórzany kaftan","+1 do obrony"],["Kolczuga","+2 do obrony"],["Zbroja płytowa","+3 do obrony"],
 ["Mikstura zdrowia","+40 HP"]
];
function loadout(p=hero){
  return `<div class="slots"><small>Broń<b>${items[p.weapon]?.[0]||"Brak"}</b></small><small>Pancerz<b>${items[p.armor]?.[0]||"Brak"}</b></small></div>`;
}
function line(id,label,action){
  const [name,desc]=items[id];
  const icon=id===7?"heart":id<4?"swords":"hero";
  return `<div class="item">${document.querySelector('[data-icon="'+icon+'"] svg').outerHTML}<div>${name}${id===7?" × "+(hero.potions??2):""}<small>${desc}</small></div>${action?btn("act_"+action,label,"trade"):"<small>"+label+"</small>"}</div>`;
}
function inventory(){
  modal("Plecak",loadout()+(hero.gear||[1,4]).map(id=>line(id,[hero.weapon,hero.armor].includes(id)?"Zdejmij":"Załóż",20+id)).join("")+
    line(7,hero.health===100?"Pełne HP":hero.potions===0?"Brak":"Wypij",hero.health<100&&hero.potions?27:null)+btn("shop","Na targ")+btn("hero","Postać"));
}
function shop(bought){
  const stock=[7,2,5,3,6].map(id=>{
    if(hero.gear.includes(id))return line(id,"W plecaku");
    if(hero.level<limits[id])return line(id,"Od poz. "+limits[id]);
    if(hero.coins<prices[id])return line(id,"Brakuje "+(prices[id]-hero.coins)+" monet");
    return line(id,prices[id]+" monet",30+id);
  }).join("");
  modal("Targowisko",`<strong>Sakwa · ${+hero.coins} monet</strong>`+
   (bought?`<small>Kupiono · ${items[bought][0]}</small>`:"<small>Wybierz cenę, aby kupić przedmiot.</small>")+stock+btn("bag","Otwórz plecak"));
}
function beast(id){
  return `<i class="face beast" data-id="${id-1}"></i>`;
}
function hunt(){
  const energy=energyNow(hero,Date.now()+offset);
  modal("Łowy",btn("arena","Arena i trening")+`<strong>${+hero.health} HP · ${energy} energii · Wygrane: ${hero.wins||0}</strong>`+
    enemies.slice(1).map(([name,hp,attack],i)=>{
      const locked=hero.level<i+1;
      return `<button class="plate foe" data-action="foe_${i+1}" ${locked?"disabled":""}>${beast(i+1)}<div>${name}
        <small>${locked?"Od poziomu "+(i+1):hp+" HP · Atak "+attack+" · Koszt "+(i+2)+" ⚡"}</small></div></button>`;
    }).join("")+(hero.health<100&&energy?btn("act_45","Odpocznij · +25 HP za 1 ⚡"):"")+btn("bag","Plecak"));
}
function encounter(id){
  const [name,hp,atk,xp,coins]=enemies[id];
  const [damage,def]=power(hero);
  const hit=Math.max(1,atk-def);
  const loss=(Math.ceil(hp/damage)-1)*hit;
  const ready=hero.health>0&&energyNow(hero,Date.now()+offset)>id;
  modal(name,beast(id)+`<p>${hp} HP · Atak ${atk}</p>
   <strong>+${xp} EXP · +${coins} monet</strong>
   <p>Uderzasz pierwszy. Zadajesz ${damage} obrażeń i otrzymujesz ${hit} za kontratak.</p>
   <small>${hero.health<=loss?"Grozi Ci porażka. Zmień sprzęt lub uzupełnij zdrowie.":"Przewidywana utrata zdrowia: "+loss+" HP"}</small>`+
   (ready?btn("act_"+(40+id),"Walcz · "+(id+1)+" ⚡","primary"):"<small>Uzupełnij zdrowie lub energię.</small>")+btn("battle","Wróć na łowy"));
}
function recap(id,before){
  const [name,hp,,xp,coins]=enemies[id];
  const {rounds,damage,hit,victory}=hero;
  const log=Array.from({length:rounds},(_,i)=>
   `<small>Runda ${i+1} · Cios ${Math.min(damage,hp-i*damage)}${i===rounds-1&&victory?" · Koniec walki":" · Kontra "+hit}</small>`).join("");
  modal(victory?"Zwycięstwo!":"Porażka",beast(id)+`<p>${name} · Rundy: ${rounds}</p>`+
    (victory?`<strong>+${xp} EXP · +${coins} monet</strong>`:"<p>Odpocznij lub wypij miksturę.</p>")+
    levelUp(before)+`<p>Zdrowie po walce: ${hero.health}/100</p><details><summary>Przebieg walki</summary>${log}</details>`+
    (eligible(id)?btn(id===1?"port":"castle","Odbierz nagrodę za łowy"):"")+(before<hero.level?btn("hero","Rozdaj punkty"):"")+btn("battle","Wróć na łowy","primary"));
}
function eligible(id){
  return !hero.honors?.includes(id)&&(hero.kills?.[id-1]||0)>=goals[id];
}
function bounties(zone,notice=""){
  const port=zone===1;
  const titles=["","Zęby w workach z mąką","Wilczy trakt","Rozbita zasadzka","Bestia z północy"];
  const intro=port?"Geran Voss, Straż Portowa":"Dziedziniec zamkowy";
  const story=port?"„Ktoś przegryza worki w magazynie. Pozbądź się trzech szczurów, zanim przypłynie kolejny transport.”":"Straż wyznaczyła nagrody za oczyszczenie dróg do Calionu.";
  const cards=(port?[1]:[2,3,4]).map(id=>{
    const taken=hero.honors?.includes(id);
    const n=hero.kills?.[id-1]||0;
    const action=taken?"":eligible(id)?btn("act_"+(50+id),"Odbierz","trade"):hero.level>=id?btn("foe_"+id,"Na łowy","trade"):"<small>Od poz. "+id+"</small>";
    return `<div class="item"><div>${titles[id]}<small>${enemies[id][0]} · ${n}/${goals[id]}</small>
      <small>${taken?"Nagroda odebrana":"+"+id*15+" EXP · +"+id*10+" monet"}</small></div>${action}</div>`;
  }).join("");
  modal(port?"Port":"Zamek",notice+"<strong>"+intro+"</strong><p>"+story+"</p>"+cards+
    "<small>Każdą nagrodę możesz odebrać raz. Cele zaliczają się automatycznie od wersji 0.0.9.</small>"+btn(port?"castle":"port",port?"Nagrody zamkowe":"Nagroda w porcie"));
}

let standings=[],page=0;
function ranks(n){
  modal("Ranking",btn("ranks","Spróbuj ponownie"));
  run(async valid=>{
    const rows=await ranking(n);
    if(!valid())return;
    standings=rows;
    page=n;
    showRanks();
  });
}
function escaped(text){
  const node=document.createElement("span");
  node.textContent=text;
  return node.innerHTML;
}
function showRanks(){
  const rows=standings.slice(0,10).map((p,i)=>btn("player_"+i,
    `<b>${p.place}</b><i class="face" data-id="${p.portrait}"></i><span>${escaped(p.name).replace("[BOT]","<em class=bot>BOT</em>")}
    <small>Poz. ${p.level} · ${p.xp} EXP · ${p.wins} wygr.</small></span>`,
    "rank"+(hero&&!guest&&hero.name===p.name?" mine":""))).join("");
  modal("Ranking",'<small>Poziom · EXP · zwycięstwa w łowach</small><div class="ladder">'+
    (rows||"<p>Żadna postać nie trafiła jeszcze do rankingu.</p>")+"</div>"+
    '<div class="paging">'+(page?btn("prev","Wstecz","trade"):"")+
    "<small>Strona "+(page+1)+"</small>"+(standings.length>10?btn("next","Dalej","trade"):"")+"</div>"+
    (guest&&hero?"<small>Do rankingu trafiają tylko postacie z kontem.</small>":""));
}
function profile(i){
  const p=standings[i];selected=p.name;
  modal(p.name,`<i class="face preview" data-id="${p.portrait}"></i>
    <strong>Miejsce ${p.place} · Poziom ${p.level}</strong>
    <p>${p.xp} / ${50*(p.level+1)} EXP · Wygrane łowy: ${p.wins}</p>`+
    loadout(p)+(p.name.endsWith("[BOT]")?"<small>Rywal sterowany przez grę. Zdobywa doświadczenie i ulepsza sprzęt z czasem.</small>":"")+(hero&&!guest&&p.name!==hero.name?btn("challenge","Pojedynek na arenie","primary"):"")+btn("backlist","Wróć do rankingu"));
}

let selected;
const verdict=score=>score>0?"Zwycięstwo":score<0?"Porażka":"Remis";
const sparring=[["Rekrut",0,8,1],["Strażniczka",1,13,3],["Weteran",2,18,6]];
function arena(){
  modal("Arena",`<small>Trening · bez kosztu i nagród</small>`+
    sparring.map(([name,face,atk,def],i)=>btn("spar_"+i,
      `<i class="face" data-id="${face}"></i><span>${name}<small>Atak ${atk} · Obrona ${def}</small></span>`,"plate foe")).join("")+
      "<small>Obaj walczący startują ze 100 HP i uderzają równocześnie. Zdrowie i energia postaci pozostają bez zmian.</small>"+
      (guest?"<p>Zaloguj się, aby wyzwać gracza z rankingu.</p>":btn("ranks","Wybierz gracza","primary")+btn("history","Ostatnie pojedynki")));
}
function spar(i){
  const [name,face,atk,def]=sparring[i];
  const [attack,defense]=power(hero);
  const out=Math.max(1,attack-def),inc=Math.max(1,atk-defense);
  const turns=Math.ceil(100/Math.max(out,inc));
  modal(verdict(Math.ceil(100/inc)-Math.ceil(100/out)),
    `<i class="face preview" data-id="${face}"></i><strong>${name} · Rundy: ${turns}</strong>
    <p>Twoje obrażenia na rundę: ${out}<br>Obrażenia rywala: ${inc}</p>
    <div class="slots"><small>Ty<b>${Math.max(0,100-turns*inc)} HP</b></small><small>${name}<b>${Math.max(0,100-turns*out)} HP</b></small></div>`+
    btn("arena","Wróć na arenę")+btn("bag","Zmień ekwipunek"));
}
function arenaRequest(rival){
  if(rival){
    modal("Wyzwanie","<strong>"+escaped(rival)+"</strong><p>Walka automatyczna bez utraty zdrowia, energii i monet. Wynik znajdziesz w historii areny. Tego samego gracza możesz wyzwać raz dziennie do północy czasu polskiego.</p>"+btn("confirmDuel","Walcz","primary")+btn("backlist","Anuluj"));
    return;
  }
  resolveDuel(null);
}
actions.confirmDuel=()=>resolveDuel(selected);
function resolveDuel(name){
  modal("Arena",btn("arena","Wróć na arenę"));
  run(async valid=>{
    const report=await duelLog(name);
    if(!valid())return;
    if(report.repeat){status.textContent="Dziś już wyzwano tego gracza. Spróbuj jutro.";return}
    const log=report.history.map(x=>`<div class="row"><small>${x.initiated?"Wyzwanie":"Obrona"} · ${escaped(x.name)}<br>${new Date(x.happened).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw",dateStyle:"short",timeStyle:"short"})}</small><b>${verdict(x.score)}</b></div>`).join("");
    modal(name?verdict(report.score):"Historia areny",(name?"<strong>Rywal · "+escaped(name)+"</strong>":"")+
      (log||"<p>Nie masz jeszcze pojedynków.</p>")+btn("arena","Wróć na arenę"));
  });
}

const invalidLink="Link jest nieważny, wykorzystany lub wygasł. Poproś o nowy.";
function forgot(message=""){
  modal("Odzyskaj hasło",`<form id="reset-mail">
    <label>E-mail konta Calionu<input required type="email" autocomplete="email"></label>
    <button class="primary">Wyślij link</button></form>
    ${btn("useMail","Mam już link z maila")}${btn("login","Wróć do logowania","text")}`);
  status.textContent=message;
  $("#reset-mail").onsubmit=e=>{
    e.preventDefault();
    const email=$("#reset-mail input").value.trim();
    run(async valid=>{
      await sendReset(email);
      if(valid())useMail("Jeśli konto istnieje, sprawdź pocztę i spam.");
    });
  };
}
function useMail(note=""){
  modal("Link z maila",`<p>${note}</p><p>W najnowszym mailu skopiuj adres odnośnika do resetu bez otwierania go. Wklej go tylko tutaj. Nie wysyłaj go innym osobom.</p>
    <form id="verify-mail"><label>Link z wiadomości<input required type="password" autocomplete="off"></label>
    <button class="primary">Sprawdź link</button></form>${btn("forgot","Poproś o nowy link","text")}`);
  $("#verify-mail").onsubmit=e=>{
    e.preventDefault();
    const raw=$("#verify-mail input").value.trim();
    e.target.reset();
    run(async valid=>{
      try{
        const proof=await verifyMail(raw);
        if(valid())resetPassword(proof.access_token,proof.user);
      }catch(err){
        if(valid())status.textContent=err.name==="TimeoutError"?"Przekroczono czas połączenia.":invalidLink;
      }
    });
  };
}
function resetPassword(access,user){
  if(!access||!user?.email)return forgot(invalidLink);
  modal("Nowe hasło",`<small id="reset-account"></small><form id="set-pass">
    <label>Nowe hasło<input type="password" minlength="6" required autocomplete="new-password"></label>
    <label>Powtórz hasło<input type="password" minlength="6" required autocomplete="new-password"></label>
    <button class="primary">Zmień hasło</button></form>${btn("forgot","Poproś o nowy link","text")}`);
  $("#reset-account").textContent="Konto: "+user.email;
  $("#set-pass").onsubmit=e=>{
    e.preventDefault();
    const [password,again]=e.target.querySelectorAll("input");
    if(password.value!==again.value){status.textContent="Hasła nie są identyczne.";return}
    run(async valid=>{
      try{await changePassword(access,password.value)}
      catch{if(valid())status.textContent="Nie udało się zmienić hasła. Wybierz inne hasło lub poproś o nowy link.";return}
      if(valid()){home();auth();status.textContent="Hasło zmienione. Zaloguj się nowym hasłem."}
    });
  };
}
actions.forgot=()=>forgot();
actions.useMail=()=>useMail();
function handleEmail(){
  const p=new URLSearchParams(location.hash.slice(1));
  if(!p.has("access_token")&&!p.has("error"))return;
  history.replaceState(null,"",location.pathname+location.search);
  if(p.has("error"))return forgot(invalidLink);
  if(p.get("type")==="signup"){auth();status.textContent="Zaloguj się po potwierdzeniu adresu.";return}
  if(p.get("type")!=="recovery")return;
  const access=p.get("access_token");
  if(!access)return forgot(invalidLink);
  modal("Sprawdzam link",btn("forgot","Nowy link"));
  run(async valid=>{
    try{
      const user=await recoveryUser(access);
      if(valid())resetPassword(access,user);
    }catch{if(valid())forgot(invalidLink)}
  });
}
dialog.addEventListener("close",()=>{if(!dialog.open&&$("#set-pass"))body.replaceChildren()});
window.addEventListener("hashchange",handleEmail);
handleEmail();
