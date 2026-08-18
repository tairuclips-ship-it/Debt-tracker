// ----- CONFIG -----
// Local dev: leave as-is (assumes backend running on localhost:4000).
// After deploying the backend (e.g. to Render), replace this with that URL.
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:4000'
  : 'https://debt-tracker-vcrm.onrender.com'; // <-- replace after deploying

const PROJECT_END = new Date('2026-09-08T00:00:00');
const today = new Date();
const todayKey = today.toISOString().slice(0,10);

function fmt(n){ return '$' + Math.round(n).toLocaleString(); }
function daysBetween(a,b){ return Math.max(0, Math.ceil((b-a)/(1000*60*60*24))); }

document.getElementById('st-date-sub').textContent = today.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
document.getElementById('st-days-to-sept8').textContent = daysBetween(today, PROJECT_END);

// ---------- TABS ----------
document.querySelectorAll('.st-tab').forEach(tab=>{
  tab.addEventListener('click', ()=>{
    document.querySelectorAll('.st-tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('st-tab-debt').classList.toggle('st-hidden', tab.dataset.tab!=='debt');
    document.getElementById('st-tab-routine').classList.toggle('st-hidden', tab.dataset.tab!=='routine');
  });
});

// ---------- DEBT CONSOLE ----------
let debts = [];
let extra = 0;

async function loadDebts(){
  try{
    const res = await fetch(`${API_BASE}/api/debts`);
    const data = await res.json();
    debts = data.debts || [];
    extra = data.extraPayment || 0;
  }catch(e){
    console.error('Could not reach backend:', e);
    debts = [];
  }
  document.getElementById('st-extra-slider').value = extra;
  document.getElementById('st-extra-val').textContent = fmt(extra);
  renderDebts();
}

function renderDebts(){
  const list = document.getElementById('st-debt-list');
  list.innerHTML = '';
  if(debts.length===0){
    list.innerHTML = '<div class="st-empty">No debts logged yet — add your cards below to start tracking payoff.</div>';
  }
  let totalRemaining=0, totalOriginal=0, totalMin=0;
  debts.forEach((d)=>{
    totalRemaining += d.balance;
    totalOriginal += d.original;
    totalMin += d.min;
    const pctPaid = d.original>0 ? Math.min(100, Math.round((1-(d.balance/d.original))*100)) : 0;
    const row = document.createElement('div');
    row.className = 'st-channel';
    row.innerHTML = `
      <div class="st-channel-top">
        <div class="st-channel-name">${d.name}</div>
        <div class="st-channel-nums">${fmt(d.balance)} left · ${d.apr}% APR · ${fmt(d.min)}/mo min</div>
      </div>
      <div class="st-fader-track"><div class="st-fader-fill" style="width:${pctPaid}%"></div></div>
      <div class="st-channel-actions">
        <button class="st-btn" data-act="pay" data-id="${d.id}">Log Payment</button>
        <button class="st-btn danger" data-act="del" data-id="${d.id}">Remove</button>
      </div>`;
    list.appendChild(row);
  });

  document.getElementById('st-total-remaining').textContent = fmt(totalRemaining);
  document.getElementById('st-total-min').textContent = fmt(totalMin);
  const pctCleared = totalOriginal>0 ? Math.round((1-(totalRemaining/totalOriginal))*100) : 0;
  document.getElementById('st-pct-cleared').textContent = pctCleared + '%';

  const monthlyPower = totalMin + extra;
  const monthsToClear = monthlyPower>0 ? Math.ceil(totalRemaining/monthlyPower) : 0;
  document.getElementById('st-months-to-clear').textContent = totalRemaining>0 ? monthsToClear : 0;

  list.querySelectorAll('[data-act="del"]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      await fetch(`${API_BASE}/api/debts/${btn.dataset.id}`, { method:'DELETE' });
      loadDebts();
    });
  });
  list.querySelectorAll('[data-act="pay"]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      const amt = prompt('Payment amount?');
      const val = parseFloat(amt);
      if(!isNaN(val) && val>0){
        await fetch(`${API_BASE}/api/debts/${btn.dataset.id}/payment`, {
          method:'PATCH',
          headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ amount: val })
        });
        loadDebts();
      }
    });
  });
}

document.getElementById('st-add-debt').addEventListener('click', async ()=>{
  const name = document.getElementById('st-new-name').value.trim();
  const balance = parseFloat(document.getElementById('st-new-balance').value);
  const apr = parseFloat(document.getElementById('st-new-apr').value) || 0;
  const min = parseFloat(document.getElementById('st-new-min').value) || 0;
  if(!name || isNaN(balance)) return;
  await fetch(`${API_BASE}/api/debts`, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ name, balance, apr, min })
  });
  document.getElementById('st-new-name').value='';
  document.getElementById('st-new-balance').value='';
  document.getElementById('st-new-apr').value='';
  document.getElementById('st-new-min').value='';
  loadDebts();
});

const slider = document.getElementById('st-extra-slider');
slider.addEventListener('input', ()=>{
  document.getElementById('st-extra-val').textContent = fmt(parseInt(slider.value));
});
slider.addEventListener('change', async ()=>{
  extra = parseInt(slider.value);
  await fetch(`${API_BASE}/api/extra-payment`, {
    method:'PUT',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ amount: extra })
  });
  renderDebts();
});

// ---------- DAILY SESSION ----------
const PILLARS = [
  {key:'body', name:'Body', items:[
    {id:'pushups', label:'100 pushups'},
    {id:'gym', label:'Gym session'}
  ]},
  {key:'discipline', name:'Discipline', items:[
    {id:'focus', label:'Protect creative energy / no drift'},
    {id:'sleep', label:'Sleep + recovery on track'}
  ]},
  {key:'craft', name:'Craft', items:[
    {id:'reading', label:'Read 10 pages'},
    {id:'japanese', label:'Duolingo / Japanese'}
  ]},
  {key:'business', name:'Business', items:[
    {id:'zeraph', label:'Zeraph work block'},
    {id:'code', label:'Claude Code practice'}
  ]}
];

let history = {};
let streaks = {};

async function loadRoutine(){
  try{
    const res = await fetch(`${API_BASE}/api/routine`);
    history = await res.json();
  }catch(e){
    console.error('Could not reach backend:', e);
    history = {};
  }
  computeStreaks();
  renderRoutine();
}

function computeStreaks(){
  streaks = {};
  PILLARS.forEach(p=>p.items.forEach(item=>{
    let streak = 0;
    let d = new Date(today);
    while(true){
      const key = d.toISOString().slice(0,10);
      if(history[key] && history[key][item.id]){
        streak++;
        d.setDate(d.getDate()-1);
      } else if(key === todayKey){
        d.setDate(d.getDate()-1);
        continue;
      } else break;
    }
    streaks[item.id] = streak;
  }));
}

function renderRoutine(){
  const wrap = document.getElementById('st-pillars');
  wrap.innerHTML = '';
  const todayChecks = history[todayKey] || {};
  let total=0, done=0;
  PILLARS.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'st-pillar';
    let itemsHtml = '';
    p.items.forEach(item=>{
      total++;
      const checked = !!todayChecks[item.id];
      if(checked) done++;
      itemsHtml += `
        <div class="st-item">
          <input type="checkbox" id="chk-${item.id}" data-id="${item.id}" ${checked?'checked':''}/>
          <label for="chk-${item.id}" class="${checked?'done':''}">${item.label}</label>
        </div>`;
    });
    const pillarStreak = Math.max(...p.items.map(i=>streaks[i.id]||0));
    card.innerHTML = `
      <div class="st-pillar-head">
        <div class="st-pillar-name">${p.name}</div>
        <div class="st-pillar-streak">${pillarStreak>0 ? pillarStreak+'d streak' : ''}</div>
      </div>
      ${itemsHtml}`;
    wrap.appendChild(card);
  });

  document.getElementById('st-today-fill').style.width = (total? Math.round(done/total*100):0) + '%';
  document.getElementById('st-today-count').textContent = done + '/' + total;

  wrap.querySelectorAll('input[type=checkbox]').forEach(cb=>{
    cb.addEventListener('change', async ()=>{
      await fetch(`${API_BASE}/api/routine/${todayKey}`, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ itemId: cb.dataset.id, checked: cb.checked })
      });
      loadRoutine();
    });
  });
}

loadDebts();
loadRoutine();
