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
const row=(cells,t)=>'<tr>'+cells.map(v=>'<'+t+'>'+safe(v)+'</'+t+'>').join('')+'</tr>';
function showDuel(){
  const all=vault['Alliance duel'];
  if(!all){$('content').innerHTML='<h2>Alliance Duel</h2><p>No scores have been added yet.</p>';return;}
  const [head,...rows]=all;
  $('content').innerHTML='<h2>Alliance Duel</h2><label class="field">Search<input id="duel-search" autocomplete="off"></label><div class="table-wrap"><table id="duel-table"></table></div>';
  const draw=()=>{const q=$('duel-search').value.toLowerCase();$('duel-table').innerHTML='<thead>'+row(head,'th')+'</thead><tbody>'+rows.filter(r=>r.join(' ').toLowerCase().includes(q)).map(r=>row(r,'td')).join('')+'</tbody>';};
  $('duel-search').addEventListener('input',draw);draw();
}

window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});render();
