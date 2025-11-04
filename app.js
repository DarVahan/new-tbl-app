// Minimal prototype JS for Telegram Mini App booking flow
// Demonstrates ThemeParams usage, simple salon list, details, calendar, and booking via sendData
import { t, switchLanguage, currentLang } from './translations.js';

const tg = window.Telegram.WebApp;
tg.ready(); // сообщает Telegram, что WebApp загружен

// Пример получения данных пользователя
const user = tg.initDataUnsafe?.user;
console.log("User from Telegram:", user);

// Пример: показать имя в интерфейсе
document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("user-info");
  if (el && user) el.textContent = `Привет, ${user.first_name}!`;
});

const appEl = document.getElementById('app');
const mainEl = document.getElementById('main');
const bottomBar = document.getElementById('bottomBar');
const themeToggle = document.getElementById('themeToggle');
const langSelect = document.getElementById('langSelect');

// Backend API base (change if your API runs elsewhere)
const API_BASE = 'http://localhost:3000';

// local cache for fetched salons
let salonsCache = null;

// --- Sample data ---
const salons = [
  {
    id: 's1', name: 'Barber & Co', address: 'ул. Ленина, 10', photo: 'https://picsum.photos/seed/salon1/400/300', rating: 4.8,
    services: [ {id:'svc1', name:'Мужская стрижка', duration:45, price:800}, {id:'svc2', name:'Стрижка + укладка', duration:60, price:1200} ],
    masters: [ {id:'m1', name:'Иван', photo:'https://picsum.photos/seed/ivan/200', rating:4.9, specialties:['стрижка']}, {id:'m2', name:'Елена', photo:'https://picsum.photos/seed/elena/200', rating:4.7, specialties:['укладка']} ]
  },
  {
    id: 's2', name: 'Style Studio', address: 'пр-т Мира, 5', photo: 'https://picsum.photos/seed/salon2/400/300', rating:4.5,
    services: [ {id:'svc3', name:'Женская стрижка', duration:50, price:1500}, {id:'svc4', name:'Маникюр', duration:40, price:900} ],
    masters: [ {id:'m3', name:'Ольга', photo:'https://picsum.photos/seed/olga/200', rating:4.8, specialties:['женская стрижка'] } ]
  }
];

// Simulated existing bookings: {salonId, masterId, startISO, endISO}
const existingBookings = [
  { salonId:'s1', masterId:'m1', start:'2025-11-03T10:00:00+03:00', end:'2025-11-03T10:45:00+03:00' }
];

let state = {
  view: 'list', // list | details | calendar | confirm | success
  selectedSalon: null,
  selectedService: null,
  selectedMaster: null,
  selectedDate: null,
  selectedTime: null,
  theme: 'auto'
};

// Initialize Telegram WebApp
if (window.Telegram && window.Telegram.WebApp) {
  const webApp = window.Telegram.WebApp;
  webApp.ready();
  webApp.expand();
}

// --- Theme params (try to pick from Telegram WebApp if available) ---
const theme = (function(){
  try{
    const w = window.Telegram && window.Telegram.WebApp;
    if(w && w.themeParams){
      return {mode: w.isDarkMode ? 'dark' : 'light', params: w.themeParams};
    }
  }catch(e){}
  // fallback
  return {mode: 'light', params: {bg_color:'#ffffff', text_color:'#111827', button_color:'#2b85f5'}};
})();

function applyTheme(mode){
  document.body.classList.toggle('dark', mode==='dark');
}
applyTheme(theme.mode);

themeToggle.addEventListener('click', ()=>{
  document.body.classList.toggle('dark');
});

// Language switcher
langSelect.addEventListener('change', (e) => {
  if (switchLanguage(e.target.value)) {
    document.getElementById('title').textContent = t('salons');
    render();
  }
});

// initialize title and language selector
document.getElementById('title').textContent = t('salons');
if (langSelect) langSelect.value = currentLang;

// --- Render functions ---
function render(){
  if(state.view==='list') renderList();
  else if(state.view==='details') renderDetails();
  else if(state.view==='calendar') renderCalendar();
  else if(state.view==='confirm') renderConfirm();
  else if(state.view==='success') renderSuccess();
}

function renderList(){
  mainEl.innerHTML = '';
  const search = document.createElement('input');
  search.type='search';search.placeholder=t('search');search.className='search';
  search.style.width='100%';search.style.padding='10px';search.style.marginBottom='10px';
  mainEl.appendChild(search);
  // If we have a cached list from the backend, use it. Otherwise try to fetch and show placeholders.
  const list = salonsCache || salons;
  // Try fetching backend salons in background, but render local fallback immediately
  if(!salonsCache){
    fetch(`${API_BASE}/api/salons`).then(r=>r.json()).then(data=>{ salonsCache = data; renderList(); }).catch(()=>{ /* keep fallback data */ });
  }

  list.forEach(salon =>{
    const card = document.createElement('div');card.className='card';card.tabIndex=0;card.setAttribute('role','button');
    const img = document.createElement('img');img.src=salon.photo;img.alt=salon.name;
    const meta = document.createElement('div');meta.className='meta';
    const h3 = document.createElement('h3');h3.textContent=salon.name;
    const p = document.createElement('p');p.textContent=`${salon.address} · ${salon.rating || ''} ⭐`;
    meta.appendChild(h3);meta.appendChild(p);
    card.appendChild(img);card.appendChild(meta);
    card.addEventListener('click', async ()=>{ state.selectedSalon = await fetchSalonDetails(salon.id); state.view='details'; render(); });
    mainEl.appendChild(card);
  });
  bottomBar.innerHTML='';
}

function renderDetails(){
  const s = state.selectedSalon;
  if(!s){ state.view='list'; return render(); }
  mainEl.innerHTML = '';
  const hero = document.createElement('div');hero.className='details-hero';
  const img = document.createElement('img');img.src=s.photo;img.alt=s.name;hero.appendChild(img);
  mainEl.appendChild(hero);
  const name = document.createElement('h2');name.textContent=s.name; mainEl.appendChild(name);
  const addr = document.createElement('p');addr.className='small';addr.textContent=s.address; mainEl.appendChild(addr);

  const servicesTitle = document.createElement('div');servicesTitle.className='section-title';servicesTitle.textContent=t('services'); mainEl.appendChild(servicesTitle);
  const sl = document.createElement('div');sl.className='services-list';
  s.services.forEach(svc=>{
    const row = document.createElement('div');row.className='row';
    const left = document.createElement('div');left.innerHTML=`<div><strong>${svc.name}</strong></div><div class="small">${svc.duration} ${t('minutes')} • ${svc.price} ${t('price')}</div>`;
    const btn = document.createElement('button');btn.textContent = (state.selectedService && state.selectedService.id===svc.id) ? t('selected') : t('select');
    btn.addEventListener('click', ()=>{ state.selectedService = svc; render(); });
    row.appendChild(left);row.appendChild(btn);sl.appendChild(row);
  });
  mainEl.appendChild(sl);

  const mastersTitle = document.createElement('div');mastersTitle.className='section-title';mastersTitle.textContent=t('masters'); mainEl.appendChild(mastersTitle);
  const ml = document.createElement('div');ml.className='masters-list';
  s.masters.forEach(m=>{
    const box = document.createElement('div');
    box.className = `master${state.selectedMaster && state.selectedMaster.id === m.id ? ' selected' : ''}`;
    const mi = document.createElement('img');mi.src=m.photo;mi.alt=m.name; box.appendChild(mi);
    const mn = document.createElement('div');mn.textContent=m.name; mn.style.fontWeight='600'; box.appendChild(mn);
    const ms = document.createElement('div');ms.className='small';ms.textContent=m.specialties.join(', '); box.appendChild(ms);
    box.addEventListener('click', ()=>{ state.selectedMaster = m; render(); });
    ml.appendChild(box);
  });
  mainEl.appendChild(ml);

  // bottom bar: show selection and CTA
  bottomBar.innerHTML = '';
  const info = document.createElement('div');info.style.display='flex';info.style.gap='8px';
  const leftInfo = document.createElement('div'); leftInfo.innerHTML = `<div class="small">${state.selectedService?state.selectedService.name:t('serviceNotSelected')}</div><div class="small">${state.selectedMaster?state.selectedMaster.name:t('masterNotSelected')}</div>`;
  const btn = document.createElement('button');btn.className='cta';btn.textContent=t('book');
  btn.disabled = !(state.selectedService);
  btn.addEventListener('click', ()=>{ state.view='calendar'; render(); });
  bottomBar.appendChild(leftInfo); bottomBar.appendChild(btn);
}

function renderCalendar(){
  mainEl.innerHTML='';
  const title = document.createElement('h2'); title.textContent=t('selectDateTime'); mainEl.appendChild(title);
  const calendar = document.createElement('div');calendar.className='calendar';

  const daysRow = document.createElement('div');daysRow.className='days';
  const now = new Date();
  for(let d=0; d<10; d++){
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()+d);
    const dayEl = document.createElement('div');dayEl.className='day';
    dayEl.innerHTML = `<div class="date">${day.getDate()}</div><div class="small">${day.toLocaleDateString(currentLang === 'en' ? 'en-US' : 'ru-RU',{weekday:'short'})}</div>`;
    // mark selected day with a class so it can be styled
    if(state.selectedDate && sameDay(state.selectedDate, day)){
      dayEl.classList.add('selected');
    }
    dayEl.addEventListener('click', ()=>{ state.selectedDate = new Date(day.getFullYear(), day.getMonth(), day.getDate()); render(); });
    daysRow.appendChild(dayEl);
  }
  calendar.appendChild(daysRow);

  // Slots list for selectedDate (or today). Prefer backend availability if available.
  const date = state.selectedDate || now;
  const slotsWrap = document.createElement('div');slotsWrap.className='slots';
  const isoDate = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  fetch(`${API_BASE}/api/availability?salonId=${state.selectedSalon.id}&serviceId=${state.selectedService.id}${state.selectedMaster?`&masterId=${state.selectedMaster.id}`:''}&date=${isoDate}`)
    .then(r=>r.json()).then(data=>{
      (data.slots||[]).forEach(s =>{
        const b = document.createElement('button'); b.className='slot'; b.textContent = s.start;
        if(!s.free) b.classList.add('disabled');
        if(state.selectedTime && state.selectedTime === s.start){
          b.classList.add('selected-slot');
        }
        if(state.selectedTime && state.selectedTime !== s.start && state.selectedService){
          // compute slot start (API may provide startISO)
          const slotStart = s.startISO ? new Date(s.startISO) : new Date(date.getFullYear(), date.getMonth(), date.getDate(), ...s.start.split(':').slice(0,2).map(x=>parseInt(x,10)));
          const slotEnd = new Date(slotStart.getTime() + (state.selectedService.duration*60000));
          const selStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), ...state.selectedTime.split(':').map(x=>parseInt(x,10)));
          const selEnd = new Date(selStart.getTime() + (state.selectedService.duration*60000));
          if(!(slotEnd <= selStart || slotStart >= selEnd)){
            b.classList.add('conflict-with-selection');
            b.classList.add('disabled');
          }
        }
        b.addEventListener('click', ()=>{
          if(!s.free) return;
          if(state.selectedTime === s.start){
            // deselect
            state.selectedTime = null;
            state.view = 'calendar';
            render();
            return;
          }
          state.selectedTime = s.start; state.view='confirm'; render();
        });
        slotsWrap.appendChild(b);
      });
    }).catch(()=>{
      // fallback to local generator
      const slots = computeSlotsForDay(date, state.selectedSalon, state.selectedMaster, state.selectedService);
      slots.forEach(s =>{
        const b = document.createElement('button');b.className='slot'; b.textContent = s.start;
        if(!s.free) b.classList.add('disabled');
        if(state.selectedTime && state.selectedTime === s.start){
          b.classList.add('selected-slot');
        }
        if(state.selectedTime && state.selectedTime !== s.start && state.selectedService){
          const slotStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), ...s.start.split(':').slice(0,2).map(x=>parseInt(x,10)));
          const slotEnd = new Date(slotStart.getTime() + (state.selectedService.duration*60000));
          const selStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), ...state.selectedTime.split(':').map(x=>parseInt(x,10)));
          const selEnd = new Date(selStart.getTime() + (state.selectedService.duration*60000));
          if(!(slotEnd <= selStart || slotStart >= selEnd)){
            b.classList.add('conflict-with-selection');
            b.classList.add('disabled');
          }
        }
        b.addEventListener('click', ()=>{ if(!s.free) return; if(state.selectedTime === s.start){ state.selectedTime = null; state.view='calendar'; render(); return; } state.selectedTime = s.start; state.view='confirm'; render(); });
        slotsWrap.appendChild(b);
      });
    });

  calendar.appendChild(slotsWrap);
  mainEl.appendChild(calendar);
  bottomBar.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><div class="small">${state.selectedDate?formatSelectedStart():''}</div></div>`;
}

function sameDay(a,b){
  if(!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function renderConfirm(){
  mainEl.innerHTML='';
  const card = document.createElement('div');card.className='card';
  const meta = document.createElement('div');meta.className='meta';
  meta.innerHTML = `<h3>${state.selectedSalon.name}</h3><div class="small">${state.selectedSalon.address}</div><div style="margin-top:8px"><strong>${state.selectedService.name}</strong> — ${state.selectedService.duration} ${t('minutes')}</div><div class="small">${t('masters')}: ${state.selectedMaster?state.selectedMaster.name:t('anyMaster')}</div><div style="margin-top:8px"><strong>${formatSelectedStart()}</strong></div>`;
  card.appendChild(meta); mainEl.appendChild(card);
  const note = document.createElement('textarea');note.placeholder=t('comment');note.style.width='100%';note.style.marginTop='10px'; mainEl.appendChild(note);

  bottomBar.innerHTML='';
  const btn = document.createElement('button');btn.className='cta';btn.textContent=t('confirm');
  btn.addEventListener('click', async ()=>{
    btn.disabled=true; btn.textContent=t('sending');
    const payload = buildBookingPayload(note.value||'');
    await sendBooking(payload);
    btn.disabled=false;btn.textContent=t('confirm');
  });
  bottomBar.appendChild(btn);
}

function renderSuccess(){
  mainEl.innerHTML = `<div class="card"><div class="meta"><h3>${t('thankYou')}</h3><div class="small">${formatSelectedStart()}</div></div></div>`;
  bottomBar.innerHTML = `<div style="display:flex;gap:8px"><button class="cta" onclick="window.location.reload()">${t('backToList')}</button></div>`;
}

// --- Helpers ---
async function fetchSalonDetails(id){
  try{
    const r = await fetch(`${API_BASE}/api/salon/${id}`);
    if(r.ok) return await r.json();
  }catch(e){/* fallthrough */}
  // fallback: look up in local sample data
  return salons.find(s=>s.id===id) || null;
}

function computeSlotsForDay(date, salon, master, service){
  // Simple generator: working hours 09:00-19:00, granularity 30 min
  const g = 30; // minutes
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const slots = [];
  const startHour = 9, endHour = 19;
  for(let h=startHour; h<endHour; h++){
    for(let m=0; m<60; m+=g){
      const dt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0);
      // check against existingBookings
      const startISO = dt.toISOString();
      const endDt = new Date(dt.getTime() + (service ? service.duration*60000 : 30*60000));
      const endISO = endDt.toISOString();
      const conflict = existingBookings.some(b=>{
        if(b.salonId !== salon.id) return false;
        // if master selected, only check bookings for that master; otherwise any master
        if(master && b.masterId && master.id !== b.masterId) return false;
        // overlap?
        return !(endISO <= b.start || startISO >= b.end);
      });
      slots.push({start: formatTime(dt), free: !conflict});
    }
  }
  return slots;
}

function formatTime(dt){
  return dt.toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'ru-RU',{hour:'2-digit',minute:'2-digit'});
}

function formatSelectedStart(){
  if(!state.selectedDate || !state.selectedTime) return '';
  const date = state.selectedDate;
  return `${date.toLocaleDateString(currentLang === 'en' ? 'en-US' : 'ru-RU')} ${state.selectedTime}`;
}

function buildBookingPayload(note){
  const date = state.selectedDate;
  const [h,m] = state.selectedTime.split(':').map(x=>parseInt(x,10));
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
  const end = new Date(start.getTime() + state.selectedService.duration*60000);
  return {
    type:'booking_request',
    payload:{
      salonId: state.selectedSalon.id,
      serviceId: state.selectedService.id,
      masterId: state.selectedMaster?state.selectedMaster.id:null,
      startISO: start.toISOString(),
      endISO: end.toISOString(),
      note
    }
  };
}

async function sendBooking(payload){
  // Prefer backend POST to /api/bookings, then notify Telegram if available.
  try{
    const body = payload.payload;
    const resp = await fetch(`${API_BASE}/api/bookings`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    if(resp.status === 201){
      // add booking locally so UI updates immediately
      try{ existingBookings.push({ salonId: body.salonId, masterId: body.masterId, start: body.startISO, end: body.endISO }); }catch(e){}
      // notify Telegram bot as well (optional)
      if(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.sendData){
        try{ window.Telegram.WebApp.sendData(JSON.stringify(payload)); }catch(e){}
      }
      state.view='success'; render();
    }else if(resp.status === 409){
      alert(t('timeOccupied'));
      state.view='calendar'; render();
    }else{
      const err = await resp.json().catch(()=>null);
      alert(t('serverError')+' '+(err && err.error ? err.error : resp.status));
    }
  }catch(e){
    alert(t('sendError')+' '+(e.message||e));
  }
}

// --- Init ---
(function init(){
  // start at list view; try to prefetch salons
  state.view='list';
  fetch(`${API_BASE}/api/salons`).then(r=>r.json()).then(data=>{ salonsCache = data; render(); }).catch(()=>{ render(); });
})();

// Expose reload to bottom bar button
window.prototypeReload = ()=>{ window.location.reload(); };
