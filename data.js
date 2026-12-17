// Format sesji współdzielony z Calion/assets/calion-auth.js na tym samym originie.
const base = "https://jwwvwhomjqnozyqwbzwp.supabase.co";
const key = "sb_publishable__a2SI5r42X4eC6bcZFkZCQ_Q6_l4-vT";
export const sessionKey = "calion-auth-session-v1";
const guestKey = "calion-online:guest:v1";
const heroes = "/rest/v1/calion_online_heroes";
export function session(){
  try {return JSON.parse(localStorage.getItem(sessionKey))} catch {return null}
}
async function request(path, data, token, method){
  const headers = {apikey:key,"Content-Type":"application/json"};
  if(token) headers.Authorization = "Bearer "+token;
  if(path===heroes && data) headers.Prefer = "return=representation";
  const result = await fetch(base+path, {
    method:method||(data?"POST":"GET"), headers, body:JSON.stringify(data),
    cache:"no-store", signal:AbortSignal.timeout(12000)
  });
  const body = await result.json().catch(()=>null);
  if(result.ok) return body;
  if(result.status===409) throw Error("Imię jest zajęte lub masz już postać. Wróć do menu, aby wczytać postać.");
  if(result.status===429) throw Error("Za dużo prób. Odczekaj chwilę.");
  if(result.status===401 || path.includes("refresh_token")) throw Error("Sesja wygasła. Zaloguj się ponownie.");
  if(path.includes("password")) throw Error("Sprawdź adres, hasło i potwierdzenie konta.");
  if(path.includes("signup")) throw Error("Sprawdź adres e-mail i wybierz mocniejsze hasło.");
  throw Error("Nie udało się odczytać lub zapisać danych. Spróbuj ponownie.");
}
function save(response){
  const {access_token,refresh_token,expires_in} = response;
  localStorage.setItem(sessionKey,JSON.stringify({access_token,refresh_token,expires_at:Date.now()+expires_in*1000}));
}
async function token(){
  const s=session();
  if(!s) throw Error("Zaloguj się ponownie.");
  if(s.expires_at>Date.now()+60000) return s.access_token;
  const next=await request("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.refresh_token});
  if(session()?.refresh_token!==s.refresh_token) throw Error("Sesja zmieniła się. Spróbuj ponownie.");
  save(next);
  return next.access_token;
}
export async function login(data,signup){
  const response=await request("/auth/v1/"+(signup?"signup"+redirect:"token?grant_type=password"),data);
  if(!response?.access_token) return false;
  save(response);
  return true;
}
export async function logout(){
  const s=session();
  localStorage.removeItem(sessionKey);
  if(s) await request("/auth/v1/logout?scope=local",{},s.access_token);
}
export async function character(guest,fields){
  if(guest){
    if(fields) localStorage.setItem(guestKey,JSON.stringify({...fields,points:0,gear:[1,4],weapon:0,armor:0,potions:2,wins:0,level:1,xp:0,coins:50,health:100,energy:100,strength:5,dexterity:5,intelligence:5,endurance:5}));
    return JSON.parse(localStorage.getItem(guestKey));
  }
  const access=await token();
  const result=await request(heroes,fields,access);
  if(session()?.access_token!==access) throw Error("Sesja zmieniła się. Wejdź do gry ponownie.");
  return result[0];
}

export const jobs=[
  null,
  {name:"Rozładunek w porcie",min:10,cost:1,xp:15,coins:10},
  {name:"Patrol targowiska",min:25,cost:2,xp:32,coins:24},
  {name:"Eskorta karawany",min:45,cost:4,xp:55,coins:45}
];
export function energyNow(h,now){
  const elapsed=now-Date.parse(h.energy_at);
  return Math.min(100,h.energy+Math.max(0,Math.floor(elapsed/1800000)||0));
}
export async function orders(guest,choice=0){
  if(!guest){
    const access=await token();
    const h=await request("/rest/v1/rpc/calion_orders",{choice},access);
    if(access!==session()?.access_token) throw Error("Sesja zmieniła się.");
    return h;
  }
  const h=JSON.parse(localStorage.getItem(guestKey)),now=Date.now();
  if(!h.energy_at) h.energy_at=new Date(now).toISOString();
  const energy=energyNow(h,now);
  h.energy_at=new Date(energy===100?now:Date.parse(h.energy_at)+(energy-h.energy)*1800000).toISOString();
  h.energy=energy;
  h.kills??=[0,0,0,0];
  h.honors??=[];
  h.gear??=[1,4];
  h.potions??=2;
  h.weapon??=0;
  h.armor??=0;
  const idx=choice%10;
  let report={};
  const job=jobs[h.task_id];
  if(choice===-1){
    if(!job||Date.parse(h.ready_at)>now) throw Error("Brak nagrody do odebrania.");
    h.coins+=job.coins;
    h.xp+=job.xp;
    h.task_id=h.ready_at=null;
  }else if(choice>=11&&choice<=14){
    if(!h.points)throw Error("Brak punktów.");
    h.points--;
    h[["strength","dexterity","intelligence","endurance"][choice-11]]++;
  }else if(choice>=21&&choice<=26){
    if(!h.gear.includes(idx))throw Error("Brak przedmiotu.");
    const slot=idx<4?"weapon":"armor";
    h[slot]=h[slot]===idx?0:idx;
  }else if(choice===27){
    if(!h.potions||h.health>=100)throw Error("Nie możesz użyć mikstury.");
    h.potions--;
    h.health=Math.min(100,h.health+40);
  }else if(choice>=31&&choice<=37){
    if(h.coins<prices[idx]||h.level<limits[idx]||h.gear.includes(idx))throw Error("Nie możesz kupić tego przedmiotu.");
    h.coins-=prices[idx];
    if(idx===7)h.potions++;else h.gear.push(idx);
  }else if(choice>=41&&choice<=44){
    report=duel(h,idx);
  }else if(choice>=51&&choice<=54){
    if(h.honors.includes(idx)||h.kills[idx-1]<goals[idx])throw Error("Nagroda niedostępna.");
    h.honors.push(idx);h.coins+=10*idx;h.xp+=15*idx;
  }else if(choice===45){
    if(h.health>=100||!h.energy)throw Error("Nie możesz teraz odpocząć.");
    h.energy--;
    h.health=Math.min(100,h.health+25);
  }else if(choice){
    const next=jobs[choice];
    if(job||h.energy<next.cost) throw Error("Odśwież tablicę zleceń.");
    h.energy-=next.cost;
    h.task_id=choice;
    h.ready_at=new Date(now+next.min*60000).toISOString();
  }
  h.points??=0;
  while(h.xp>=50*(h.level+1)){
    h.xp-=50*(h.level+1);
    h.level++;
    h.points+=3;
    h.health=100;
  }
  localStorage.setItem(guestKey,JSON.stringify(h));
  return {...h,...report};
}
export const prices=[0,10,35,110,10,40,120,6];
export const limits=[0,1,1,3,1,2,3,1];
export const enemies=[null,
 ["Szczur portowy",35,6,12,5],
 ["Wilk z Orklagu",68,10,24,11],
 ["Gobliński łupieżca",110,15,40,19],
 ["Warg z północy",160,19,65,30]
];
export function power(h){
  return [h.strength+Math.floor(h.dexterity/2)+Math.floor(h.intelligence/2)+[0,2,5,10][h.weapon||0],
    Math.floor(h.endurance/2)+Math.max(0,(h.armor||0)-3)];
}
function duel(h,id){
  const [,hp,attack,xp,coins]=enemies[id];
  if(h.level<id||h.energy<id+1||h.health<1)throw Error("Nie możesz teraz walczyć.");
  h.energy-=id+1;
  const [damage,defense]=power(h);
  const hit=Math.max(1,attack-defense),turns=Math.ceil(hp/damage);
  const rounds=Math.min(turns,Math.ceil(h.health/hit));
  h.health=Math.max(0,h.health-(turns-1)*hit);
  const victory=h.health>0;
  if(victory){
    h.wins=(h.wins||0)+1;
    h.kills[id-1]++;
    h.xp+=xp;
    h.coins+=coins;
  }
  return {hit,damage,rounds,victory};
}
export const goals=[0,3,3,2,1];

export function ranking(page_no){
  return request("/rest/v1/rpc/calion_ranking",{page_no});
}
export async function duelLog(rival=null){
  return request("/rest/v1/rpc/calion_arena",{rival},await token());
}

const redirect="?redirect_to="+encodeURIComponent("https://the-rozu.github.io/Calion-Online/");
export const sendReset=email=>request("/auth/v1/recover"+redirect,{email});
export const recoveryUser=access=>request("/auth/v1/user",undefined,access);
export async function verifyMail(raw){
  const u=new URL(raw);
  const hash=u.searchParams.get("token");
  if(u.origin!==base||u.pathname!=="/auth/v1/verify"||!hash||u.searchParams.get("type")!=="recovery")
    throw Error("Użyj oryginalnego odnośnika z maila o zmianie hasła.");
  return request("/auth/v1/verify",{type:"recovery",token_hash:hash});
}
export async function changePassword(access,password){
  await request("/auth/v1/user",{password},access,"PUT");
  localStorage.removeItem(sessionKey);
  await request("/auth/v1/logout?scope=local",{},access).catch(()=>{});
}
