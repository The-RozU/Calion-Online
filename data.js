// Format sesji współdzielony z Calion/assets/calion-auth.js na tym samym originie.
const base = "https://jwwvwhomjqnozyqwbzwp.supabase.co";
const key = "sb_publishable__a2SI5r42X4eC6bcZFkZCQ_Q6_l4-vT";
export const sessionKey = "calion-auth-session-v1";
const guestKey = "calion-online:guest:v1";
const heroes = "/rest/v1/calion_online_heroes";
export function session(){
  try {return JSON.parse(localStorage.getItem(sessionKey))} catch {return null}
}
async function request(path, data, token){
  const headers = {apikey:key,"Content-Type":"application/json"};
  if(token) headers.Authorization = "Bearer "+token;
  if(path===heroes && data) headers.Prefer = "return=representation";
  const result = await fetch(base+path, {
    method:data?"POST":"GET", headers, body:JSON.stringify(data),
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
  const response=await request("/auth/v1/"+(signup?"signup":"token?grant_type=password"),data);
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
    if(fields) localStorage.setItem(guestKey,JSON.stringify({...fields,level:1,xp:0,coins:50,health:100,energy:100,strength:5,dexterity:5,intelligence:5,endurance:5}));
    return JSON.parse(localStorage.getItem(guestKey));
  }
  const access=await token();
  const result=await request(heroes,fields,access);
  if(session()?.access_token!==access) throw Error("Sesja zmieniła się. Wejdź do gry ponownie.");
  return result[0];
}
