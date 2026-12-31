'use strict';
const ART={"hero":"img/hero.webp","war":"img/war.webp","arena":"img/arena.webp","kingdom":"img/kingdom.webp","games":"img/games.webp","chronicles":"img/chronicles.webp","background":"img/background.webp","lopu":"img/lopu.webp","okgames":"img/okgames.webp","ushie":"img/ushie.webp","panorama":"img/panorama.webp"};
const pages=[
{id:'war',name:'Alliance Duel',title:'The War Room',label:'Members only'},
{id:'arena',name:'Congress Duel',title:'The Arena'},
{id:'map',name:'Map',title:'The Kingdom Map',art:'kingdom',label:'Members only'}
];
const data=window.RANKING, $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('en-US');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const source of document.querySelectorAll('[data-art-source]')) source.srcset=ART[source.dataset.artSource];
for(const img of document.querySelectorAll('[data-art]')) img.src=ART[img.dataset.art];
$('nav').innerHTML=[{id:'home',name:'Home'},...pages].map(p=>'<a href="#'+p.id+'">'+safe(p.name)+'</a>').join('');
$('tiles').innerHTML=pages.map(p=>`<a class="tile" href="#${p.id}"><div class="tile-art"><img src="${ART[p.art||p.id]}" alt="" loading="eager">${p.label?'<span class="access">🔒 '+p.label+'</span>':''}</div><div class="tile-content"><div class="tile-title">${safe(p.name)}</div><h3>${safe(p.title)}</h3><span class="arrow" aria-hidden="true">→</span></div></a>`).join('');
function render(){
  const p=pages.find(x=>x.id===location.hash.slice(1));const current=p?p.id:'home';
  $('home').hidden=!!p;$('detail').hidden=!p;
  for(const a of $('nav').querySelectorAll('a')){a.removeAttribute('aria-current');if(a.hash==='#'+current)a.setAttribute('aria-current','page')}
  if(!p){$('detail').replaceChildren();return;}
  $('detail').innerHTML=`<header class="page-head" style="--scene:url('${ART[p.art||p.id]}')"><div class="page-head-text"><h1>${safe(p.title)}</h1></div></header><article class="panel" id="content"></article>`;
  if(p.id==='war')members(showDuel);
  if(p.id==='arena')arena();
  if(p.id==='map')location.href='map.html';
}

function arena(){
 let alliances=[...new Set(data.map(r=>r.alliance))].sort((a,b)=>a.localeCompare(b));
 $('content').innerHTML=`<div class="rank-top"><div><h2>Points Ranking</h2><p>Week 50 · recorded 12 December 2026</p></div></div>
 <form id="filters"><div class="servers"><strong>Servers</strong><label><input type="checkbox" name="server" value="28" checked> #28</label><label><input type="checkbox" name="server" value="22" checked> #22</label></div><div class="filter-grid"><label class="field">Search<input id="search" placeholder="Commander or alliance" autocomplete="off"></label><label class="field">Alliance<select id="alliance"><option value="">All alliances</option>${alliances.map(x=>'<option>'+safe(x)+'</option>').join('')}</select></label></div></form>
 <div class="table-top"><p id="count" aria-live="polite"></p></div><div class="table-wrap"><table><thead><tr><th>Rank</th><th>Commander</th><th>Alliance</th><th>Server</th><th class="num">Points</th></tr></thead><tbody id="rows"></tbody></table></div>`;
 let displayed=[];
 function update(){const servers=new Set([...$('filters').querySelectorAll('input[name=server]:checked')].map(e=>+e.value)),q=$('search').value.toLowerCase().trim(),a=$('alliance').value;
 displayed=data.filter(r=>servers.has(r.server)&&(!a||r.alliance===a)&&(!q||[r.name,r.alliance,r.tag].some(x=>String(x).toLowerCase().includes(q))));
 $('count').textContent=fmt.format(displayed.length)+' commanders';
 $('rows').innerHTML=displayed.length?displayed.map(r=>`<tr class="rank-${r.rank}"><td>${r.rank}</td><td>${safe(r.name)}</td><td><span class="tag">${safe(r.tag)}</span> ${safe(r.alliance===r.tag?'':r.alliance)}</td><td>#${r.server}</td><td class="num">${fmt.format(r.points)}</td></tr>`).join(''):'<tr><td colspan="5" style="text-align:center">No results</td></tr>';}
 $('filters').addEventListener('input',update);$('filters').addEventListener('change',update);$('filters').addEventListener('submit',e=>e.preventDefault());update();
}
let vault=null;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function unlock(password){
  const res=await fetch('data.enc.json',{cache:'no-store'});
  if(!res.ok)throw new Error('nodata');
  const d=await res.json();
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(d.zout),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(d.iv)},key,bytes(d.data))));
}
function members(show){
  if(vault)return show();
  $('content').innerHTML='<h2>🔒 Members only</h2><p>Enter the alliance password.</p><form id="login"><label class="field">Password<input id="pw" type="password" required autocomplete="off"></label><button class="gold">Unlock</button><p id="login-error" role="alert"></p></form>';
  const here=location.hash;
  $('login').addEventListener('submit',async e=>{e.preventDefault();$('login-error').textContent='Checking…';
    try{vault=await unlock($('pw').value);try{sessionStorage.setItem('gtg-pw',$('pw').value)}catch(e){}if(location.hash===here)show();}
    catch(err){const el=$('login-error');if(el)el.textContent=err.message==='nodata'?'No member data has been published yet.':'Could not unlock. Check your password.';}});
}
// ---------- Alliance Duel ----------
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const COLS=[...DAYS,'week'];
const colName=(c,short)=>c==='roster'?'Power':c==='week'?(short?'Week':'Week total'):short?c.slice(0,3):c;
function distance(a,b){let p=Array.from({length:b.length+1},(_,j)=>j);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c;}return p[b.length];}
// Een speler staat maar één keer in een lijst: dezelfde naam met een weggevallen cijfer is een leesfout.
const nameKey=s=>s.toLowerCase().replace(/[\s°]/g,'').replace(/[0q]/g,'o').replace(/ε/g,'e').replace(/ll/g,'u');
const lostDigit=(a,b)=>{if(b.length>=a.length)return false;let j=0;for(const c of a)if(c===b[j])j++;return j===b.length;};
const tidyRows=rows=>rows.filter(e=>!rows.some(f=>f!==e&&nameKey(f[0])===nameKey(e[0])&&(lostDigit(String(f[1]),String(e[1]))||(f[0]===e[0]&&f[1]>e[1]))));
// Eén speler per regel, ook als de naam op een dag net anders is gelezen. Namen die samen in één lijst staan blijven apart.
function duelPlayers(lists){
  const groups=[],byKey=new Map();
  const found=[];
  for(const col of ['roster',...COLS])for(const [name,points] of tidyRows(lists[col]?.rows||[]))found.push({col,name,points,key:name.toLowerCase().replace(/[\s°]/g,'').replace(/[0q]/g,'o').replace(/ε/g,'e').replace(/ll/g,'u')});
  const counts={};for(const f of found)counts[f.key]=(counts[f.key]||0)+1;
  for(const f of [...found].sort((a,b)=>counts[b.key]-counts[a.key])){
    let g=byKey.get(f.key);
    if(!g||g.score[f.col]!==undefined)g=groups.find(x=>x.score[f.col]===undefined&&f.key.length>=6&&x.keys.some(k=>distance(k,f.key)<=Math.max(1,Math.floor(f.key.length/5))));
    if(!g){g={score:{},names:{},keys:[]};groups.push(g);}
    if(!g.keys.includes(f.key)){g.keys.push(f.key);if(!byKey.has(f.key))byKey.set(f.key,g);}
    g.score[f.col]=f.points;g.names[f.name]=(g.names[f.name]||0)+1;
  }
  return groups.map(g=>({name:Object.keys(g.names).sort((a,b)=>g.names[b]-g.names[a])[0],score:g.score}));
}
const csvCell=v=>/[",\n]|^[=+\-@]/.test(v)?'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"':v;
function showDuel(){
  const all=vault.Duel||{},weeks=Object.keys(all).sort().reverse();
  if(!weeks.length){$('content').innerHTML='<h2>Alliance Duel</h2><p>No scores have been added yet.</p>';return;}
  const date=w=>new Date(w+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  $('content').innerHTML=`<h2>Alliance Duel</h2><div class="filter-grid"><label class="field">Week<select id="duel-week">${weeks.map(w=>`<option value="${safe(w)}">Week of ${safe(date(w))}</option>`).join('')}</select></label><label class="field">Search<input id="duel-search" autocomplete="off"></label></div>
  <div class="guide-filter duel-sort" role="group" aria-label="Sort by"></div><div class="table-top"><p id="duel-count" aria-live="polite"></p><button class="gold" id="duel-csv" type="button">Download CSV</button></div><div class="table-wrap"><table id="duel-table"></table></div><p id="duel-note"></p>`;
  let sort='week',players=[],lists={};
  // Wie in de spelerslijst staat maar niet in een gelezen dag, heeft 0 punten ('0?' als die lijst niet compleet gelezen is).
  const value=(p,c)=>p.score[c]!==undefined?p.score[c]:c!=='roster'&&lists[c]&&p.score.roster!==undefined?0:undefined;
  const text=(p,c)=>{const v=value(p,c);return v===undefined?'–':p.score[c]===undefined&&lists[c].missing?'0?':fmt.format(v);};
  const columns=()=>lists.roster?['roster',...COLS]:COLS;
  function load(){
    lists=all[$('duel-week').value];players=duelPlayers(lists);
    if(!lists[sort])sort=[...COLS].reverse().find(c=>lists[c])||'roster';
    $('content').querySelector('.duel-sort').innerHTML=(lists.roster?[...COLS,'roster']:COLS).map(c=>`<button type="button" data-col="${c}" aria-pressed="${c===sort}"${lists[c]?'':' disabled'}>${colName(c,true)}</button>`).join('');
    const missed=columns().filter(c=>lists[c]?.missing).map(c=>colName(c)+': '+lists[c].missing);
    $('duel-note').textContent=missed.length?'Players that could not be read — '+missed.join(', ')+'.':'';
    draw();
  }
  const sorted=()=>[...players].sort((a,b)=>(value(b,sort)??-1)-(value(a,sort)??-1)||a.name.localeCompare(b.name));
  function draw(){
    const q=$('duel-search').value.toLowerCase().trim();
    const list=sorted().map((p,i)=>({...p,place:value(p,sort)===undefined?'':i+1}));
    const shown=list.filter(p=>p.name.toLowerCase().includes(q));
    $('duel-count').textContent=shown.length+' players · sorted by '+colName(sort).toLowerCase();
    const cell=(p,c)=>`<td class="num${c===sort?' picked':''}">${text(p,c)}</td>`;
    const gone=p=>lists.roster&&p.score.roster===undefined?' <small>(not in player list)</small>':'';
    $('duel-table').innerHTML='<thead><tr><th>#</th><th>Player</th>'+columns().map(c=>`<th class="num${c===sort?' picked':''}">${colName(c,true)}</th>`).join('')+'</tr></thead><tbody>'+
      (shown.length?shown.map(p=>`<tr><td>${p.place}</td><td class="who">${safe(p.name)}${gone(p)}</td>${columns().map(c=>cell(p,c)).join('')}</tr>`).join(''):'<tr><td colspan="10">No results</td></tr>')+'</tbody>';
  }
  $('duel-week').addEventListener('change',load);$('duel-search').addEventListener('input',draw);
  $('content').querySelector('.duel-sort').addEventListener('click',e=>{const c=e.target.dataset.col;if(!c)return;sort=c;load();});
  $('duel-csv').addEventListener('click',()=>{
    const rows=[['Place','Player',...columns().map(c=>colName(c))],...sorted().map((p,i)=>[i+1,p.name,...columns().map(c=>value(p,c)??'')])];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv'}));
    a.download='alliance-duel-'+$('duel-week').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  });
  load();
}

window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});render();
