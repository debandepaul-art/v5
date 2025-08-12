
async function j(path){ const r = await fetch(path); return r.json(); }
function el(html){ const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstChild; }

function markActive(tab){
  // header nav
  const page = tab;
  document.getElementById('nav-home').classList.toggle('active', page==='home');
  document.getElementById('nav-teams').classList.toggle('active', page==='teams');
  document.getElementById('nav-bracket').classList.toggle('active', page==='bracket');
  // bottom nav
  document.getElementById('bn-home').classList.toggle('active', page==='home');
  document.getElementById('bn-teams').classList.toggle('active', page==='teams');
  document.getElementById('bn-bracket').classList.toggle('active', page==='bracket');
}

// HOME: featured posters
async function loadFeatured(){
  const [teams, items] = await Promise.all([j('data/teams.json'), j('data/featured.json')]);
  const tmap = Object.fromEntries(teams.map(t=>[t.id,t]));
  const wrap = document.getElementById('featured');
  wrap.innerHTML = '';
  items.forEach(m => {
    const A=tmap[m.teamA], B=tmap[m.teamB];
    const node = el(`<div class="poster appear">
      <div class="halo"></div>
      <div class="row">
        <div class="logo"><img src="${A.logo}" width="40" height="40" alt="${A.name}"></div>
        <div style="font-weight:900">${A.name}</div>
        <span class="badge">vs</span>
        <div style="font-weight:900">${B.name}</div>
        <div class="logo"><img src="${B.logo}" width="40" height="40" alt="${B.name}"></div>
        <div style="margin-left:auto;text-align:right">
          <div class="badge">${m.stage}</div>
          <div class="badge" style="margin-top:6px">${m.date}</div>
        </div>
      </div>
    </div>`);
    wrap.appendChild(node);
  });
}

// HOME: teams preview
async function loadTeamsPreview(){
  const teams = await j('data/teams.json');
  const list = document.getElementById('home-teams');
  list.innerHTML = '';
  teams.slice(0,6).forEach(t => {
    const card = el(`<div class="card team-card">
      <div class="logo"><img src="${t.logo}" width="40" height="40" alt="${t.name}"></div>
      <div class="info">
        <div class="name">${t.name}</div>
        <div class="bio"> ${t.bio} </div>
      </div>
    </div>`);
    list.appendChild(card);
  });
}

// TEAMS
async function loadTeamsList(){
  const teams = await j('data/teams.json');
  const list = document.getElementById('teams-list');
  list.innerHTML = '';
  teams.forEach(t => {
    const card = el(`<div class="card team-card">
      <div class="logo"><img src="${t.logo}" width="40" height="40" alt="${t.name}"></div>
      <div class="info">
        <div class="name">${t.name}</div>
        <div class="bio">${t.bio}</div>
      </div>
      <span class="badge">${t.abbr||t.id}</span>
    </div>`);
    list.appendChild(card);
  });
}

// BRACKET
let ALL_TEAMS = [];
async function initBracketPage(){
  ALL_TEAMS = await j('data/teams.json');
  const sel = document.getElementById('team-selectors');
  sel.innerHTML = '';
  ALL_TEAMS.forEach(t => {
    const node = el(`<label class="pill" style="display:flex;align-items:center;gap:6px">
      <input type="checkbox" data-id="${t.id}">
      <img src="${t.logo}" width="16" height="16" /> ${t.name}
    </label>`);
    sel.appendChild(node);
  });
  // Preselect first 8
  [...sel.querySelectorAll('input')].slice(0,8).forEach(i=>i.checked=true);
  sel.addEventListener('change', ()=>{
    const checked = sel.querySelectorAll('input:checked');
    if(checked.length>8){ checked[checked.length-1].checked=false; alert('Max 8 équipes.'); }
    renderBracket();
  });
  renderBracket();
}

function selectedTeamIds(){
  return [...document.querySelectorAll('#team-selectors input:checked')].map(i=>i.dataset.id);
}

function randomizeSeeds(){
  const ids = selectedTeamIds();
  for(let i=ids.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [ids[i],ids[j]]=[ids[j],ids[i]]; }
  // reapply checks
  document.querySelectorAll('#team-selectors input').forEach(i=>i.checked=false);
  ids.forEach(id => { const box=[...document.querySelectorAll('#team-selectors input')].find(x=>x.dataset.id===id); if(box) box.checked=true; });
  renderBracket();
}

function renderBracket(){
  const ids = selectedTeamIds();
  const teamsMap = Object.fromEntries(ALL_TEAMS.map(t=>[t.id,t]));
  const container = document.getElementById('bracket');
  container.innerHTML = '';
  if(ids.length<8){ container.innerHTML='<div class="muted">Sélectionne 8 équipes pour afficher le bracket.</div>'; return; }
  const seeds = ids.slice(0,8);
  const pairs = [[seeds[0],seeds[1]],[seeds[2],seeds[3]],[seeds[4],seeds[5]],[seeds[6],seeds[7]]];

  const state = { r1:pairs.map(p=>({a:p[0], b:p[1], w:null})), r2:[{a:null,b:null,w:null},{a:null,b:null,w:null}], r3:[{a:null,b:null,w:null}] };

  function draw(){
    container.className='grid';
    container.style.gridTemplateColumns='repeat(4,1fr)';
    // Round 1
    const col1 = el('<div class="grid"></div>');
    state.r1.forEach((m,i)=>{
      const A=teamsMap[m.a], B=teamsMap[m.b];
      const box = el('<div class="card pad"></div>');
      const s1 = el(`<div class="team-card" style="cursor:pointer"><div class="logo"><img src="${A.logo}" width="32" height="32"/></div><div class="name">${A.name}</div></div>`);
      const s2 = el(`<div class="team-card" style="cursor:pointer"><div class="logo"><img src="${B.logo}" width="32" height="32"/></div><div class="name">${B.name}</div></div>`);
      if(m.w===m.a) s1.style.outline='2px solid var(--pink)';
      if(m.w===m.b) s2.style.outline='2px solid var(--pink)';
      s1.onclick=()=>{ m.w=m.a; propagate(); draw(); };
      s2.onclick=()=>{ m.w=m.b; propagate(); draw(); };
      box.append(s1,s2); col1.appendChild(box);
    });
    container.appendChild(col1);
    // Round 2
    const col2 = el('<div class="grid"></div>');
    for(let i=0;i<2;i++){
      const A = state.r1[i*2].w, B = state.r1[i*2+1].w;
      const box = el('<div class="card pad"></div>');
      const s1 = el(`<div class="team-card" style="cursor:pointer">${A?`<div class="logo"><img src="${teamsMap[A].logo}" width="32" height="32"/></div><div class="name">${teamsMap[A].name}`:'—'}</div>`);
      const s2 = el(`<div class="team-card" style="cursor:pointer">${B?`<div class="logo"><img src="${teamsMap[B].logo}" width="32" height="32"/></div><div class="name">${teamsMap[B].name}`:'—'}</div>`);
      if(state.r2[i].w===A) s1.style.outline='2px solid var(--blue)';
      if(state.r2[i].w===B) s2.style.outline='2px solid var(--blue)';
      s1.onclick=()=>{ if(A){ state.r2[i].a=A; state.r2[i].b=B; state.r2[i].w=A; propagate(); draw(); } };
      s2.onclick=()=>{ if(B){ state.r2[i].a=A; state.r2[i].b=B; state.r2[i].w=B; propagate(); draw(); } };
      box.append(s1,s2); col2.appendChild(box);
    }
    container.appendChild(col2);
    // Final
    const col3 = el('<div class="grid"></div>');
    const A = state.r2[0].w, B = state.r2[1].w;
    const box = el('<div class="card pad"></div>');
    const s1 = el(`<div class="team-card" style="cursor:pointer">${A?`<div class="logo"><img src="${teamsMap[A].logo}" width="32" height="32"/></div><div class="name">${teamsMap[A].name}`:'—'}</div>`);
    const s2 = el(`<div class="team-card" style="cursor:pointer">${B?`<div class="logo"><img src="${teamsMap[B].logo}" width="32" height="32"/></div><div class="name">${teamsMap[B].name}`:'—'}</div>`);
    if(state.r3[0].w===A) s1.style.outline='2px solid var(--pink)';
    if(state.r3[0].w===B) s2.style.outline='2px solid var(--pink)';
    s1.onclick=()=>{ if(A){ state.r3[0].w=A; draw(); } };
    s2.onclick=()=>{ if(B){ state.r3[0].w=B; draw(); } };
    box.append(s1,s2); col3.appendChild(box);
    container.appendChild(col3);
    // Champion
    const col4 = el('<div class="grid"></div>');
    const champ = state.r3[0].w;
    const champCard = el('<div class="card pad"></div>');
    champCard.appendChild(el(`<div class="team-card" style="justify-content:center;font-weight:900">${champ?`🏆 ${teamsMap[champ].name}`:'🏆 Vainqueur'}</div>`));
    col4.appendChild(champCard); container.appendChild(col4);
  }

  function propagate(){
    for(let i=0;i<2;i++){
      const A = state.r1[i*2].w, B = state.r1[i*2+1].w;
      if(state.r2[i].w && state.r2[i].w!==A && state.r2[i].w!==B) state.r2[i].w=null;
    }
    const A = state.r2[0].w, B = state.r2[1].w;
    if(state.r3[0].w && state.r3[0].w!==A && state.r3[0].w!==B) state.r3[0].w=null;
  }

  draw();
}
