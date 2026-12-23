'use strict';
const $=i=>document.getElementById(i);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const f=n=>n.toFixed(1);

/* One knife cut: a rough, tapering sliver from a to b, plus a chip or two of plaster */
function cut(x1,y1,x2,y2,w,r,even){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,a=[],b=[];
  const prof=even?[[0,.75],[.25,1],[.6,.85],[1,.6]]:[[0,.35],[.1,.95],[.3,1.1],[.5,.85],[.7,.95],[.88,.6],[1,.08]];
  for(const[t,k]of prof){const s=(r()-.5)*w*.55,h=w*k*(.8+r()*.4)/2,x=x1+dx*t+nx*s,y=y1+dy*t+ny*s;a.push(f(x+nx*h)+' '+f(y+ny*h));b.unshift(f(x-nx*h)+' '+f(y-ny*h))}
  let d='M'+a.concat(b).join('L')+'Z';
  if(L>14)for(let i=0;i<(even?1:2);i++){const t=r(),o=(r()<.5?-1:1)*(w*.8+r()*2),x=x1+dx*t+nx*o,y=y1+dy*t+ny*o,z=.7+r();d+=`M${f(x)} ${f(y-z)}l${f(z)} ${f(z)}l${f(-z*1.5)} ${f(z*.6)}Z`}
  return d;
}
const carved=(d,c='')=>`<g class="${c}"><path class="dk" d="${d}" transform="translate(-1.6 -1.4)"/><path class="lit" d="${d}"/></g>`;
const D=['5,0 1,4 1,12 5,16 9,12 9,4 5,0','2,3 6,0|6,-.5 5.5,16','1,3 5,0 9,4 1,16|.5,16 10,15.5','1,1 9,1 4,7 9,11 5,16 1,14','7,0 1,10 10.5,10|7.5,5 7,16','9,0 2,.4|2,0 1.5,7 7,6.5 9,11 5,16 1,14','8,0 2,7 1,12 5,16 9,12 6,8 2,10','.5,.8 9,0 4,16','5,0 1,4 9,11 5,16 1,12 9,4 5,0','8,6 4,8 1,4 5,0 9,3 8,6 6,16'];
function digits(n){
  const s=String(n),k=2.9,r=rng(n*77+5);let d='';
  [...s].forEach((c,i)=>D[c].split('|').forEach(l=>{const p=l.split(' ').map(q=>q.split(',').map(Number));for(let j=1;j<p.length;j++)d+=cut(i*37+3+p[j-1][0]*k,3+p[j-1][1]*k,i*37+3+p[j][0]*k,3+p[j][1]*k,3.7,r,1)}));
  return `<svg width="${s.length*37}" height="54" aria-hidden="true">${carved(d)}</svg>`;
}
/* Four uprights, then the fifth across the middle */
function mark(n,i){
  const r=rng(n*1009+i*31),j=i%5,q=()=>(r()-.5)*4;
  return j<4?cut(9+j*12+q(),4+q(),9+j*12+q(),42+q(),4.6,r):cut(-1+q(),32+q(),57+q(),13+q(),5,r);
}
function tally(n,c,fresh){
  let h='';
  for(let g=0;g<=Math.floor(c/5);g++){let s='';for(let i=g*5;i<=Math.min(g*5+4,c);i++)s+=carved(mark(n,i),i===c?'ghost':i===c-1&&fresh?'new'+(i%5===4?' x':''):'');h+=`<svg width="56" height="48" aria-hidden="true">${s}</svg>`}
  return h;
}

/* Data. items: number -> {hits:[ms], at:ms}. days: 'YYYY-MM-DD' marked as studied by hand.
   log: when a thing last changed, negative if it was removed. Things are 'p<number>', 'h<number>:<ms>' and 'd<day>';
   one without an entry has been there from the start.
   Undo holds lists of [key, state before], where key is a problem number or a day. */
const KEY='leetcode-wall',items=new Map(),els=new Map(),days=new Set(),log=new Map(),undo=[];
const EX=[[1,7],[20,5],[121,12],[206,9],[53,4],[15,2],[200,6],[70,3],[146,1]];
let unsaved=false,order='',open=0,sayT=0;
const plural=(n,w)=>n+' '+w+(n===1?'':w.endsWith('h')?'es':'s');
function say(t,stay){clearTimeout(sayT);$('say').textContent=t;if(!stay)sayT=setTimeout(()=>{$('say').textContent=rest()},5000)}
const rest=()=>unsaved?'This browser is not letting the wall save. Use Save to download a backup.':items.size?'Tap under a number each time you solve it again.':'These are example marks. Carve your first number and the wall is yours.';

function sorted(){
  const a=[...items.keys()],s=$('sort').value,g=k=>items.get(k);
  return a.sort(s==='number'?(x,y)=>x-y:s==='most'?(x,y)=>g(y).hits.length-g(x).hits.length||x-y:(x,y)=>g(x).at-g(y).at||x-y);
}
function build(n,ex){
  const li=document.createElement('li'),r=rng(n*13);
  li.style.setProperty('--r',f(r()*5-2.5)+'deg');li.style.setProperty('--y',f(r()*12)+'px');
  li.innerHTML='<button class="num" type="button"></button><button class="hit" type="button"><span class="tally"></span></button>';
  li.children[0].innerHTML=digits(n);
  li.children[0].onclick=()=>ex?nudge():show(n);
  li.children[1].onclick=()=>ex?nudge():scratch(n);
  return li;
}
function fill(li,n,c,fresh){
  li.dataset.c=c;li.querySelector('.tally').innerHTML=tally(n,c,fresh);
  li.children[0].setAttribute('aria-label',`Problem ${n}, details`);
  li.children[1].setAttribute('aria-label',`Scratch problem ${n}, ${c} so far`);
}
function nudge(){say('That one is an example. Type your own number to start your wall.');$('num').focus()}
function draw(fresh,resort){
  const ul=$('marks'),empty=!items.size;
  if(empty){
    if(order!=='ex'){els.clear();ul.replaceChildren(...EX.map(([n,c])=>{const li=build(n,1);fill(li,n,c);return li}));order='ex'}
  }else{
    if(order==='ex')ul.replaceChildren();
    for(const[n,li]of els)if(!items.has(n)){li.remove();els.delete(n)}
    let added=false;
    for(const[n,v]of items){
      let li=els.get(n);
      if(!li){li=build(n);els.set(n,li);ul.append(li);added=true;if(fresh===n)li.children[0].classList.add('new')}
      if(+li.dataset.c!==v.hits.length||!li.dataset.c)fill(li,n,v.hits.length,fresh===n);
    }
    if(added||resort||order==='ex')sorted().forEach(n=>ul.append(els.get(n)));
    order='mine';
  }
  head();
  $('undo').disabled=!undo.length;
  if(open)card();
  if($('cal').open)calendar();
}
function head(){
  $('count').textContent=(items.size?`${plural(total(),'scratch')} on ${plural(items.size,'problem')}`:'Every solve leaves a mark.')+(code&&sync!=='ok'&&sync!=='busy'?' · not synced':'');
}
function dust(li){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const g=li.querySelector('.tally .new');if(!g)return;const b=g.getBoundingClientRect();
  for(let i=0;i<9;i++){const p=document.createElement('i');p.className='dust';p.style.cssText=`left:${b.left+Math.random()*b.width}px;top:${b.top+Math.random()*b.height}px;--dx:${f(Math.random()*36-18)}px;--dy:${f(50+Math.random()*70)}px;animation-delay:${i*18}ms`;document.body.append(p);setTimeout(()=>p.remove(),1100)}
}

const two=n=>String(n).padStart(2,'0');
const dayKey=t=>{const d=new Date(t);return`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`};
const dayTime=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12).getTime()};

/* Saving: the whole wall lives in this browser's localStorage */
const wall=()=>({m:items,d:days,l:log});
const pack=()=>({app:KEY,version:1,problems:[...items].sort((a,b)=>a[0]-b[0]).map(([n,v])=>({n,at:v.at,hits:v.hits})),days:[...days].sort(),log:Object.fromEntries([...log].sort((a,b)=>a[0]<b[0]?-1:1))});
function unpack(o){
  if(o?.app!==KEY||!Array.isArray(o.problems))throw Error('not a wall');
  const m=new Map(),d=new Set(),l=new Map(),num=n=>Number.isInteger(n)&&n>0&&n<=9999,ok=t=>Number.isFinite(t)&&Math.abs(t)<=864e13;
  const date=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&dayKey(dayTime(k))===k;
  for(const p of o.problems){
    if(!num(p?.n)||!Array.isArray(p.hits))continue;
    const hits=new Set();for(let t of p.hits)if(ok(t)){while(hits.has(t))t++;hits.add(t)}
    m.set(p.n,{hits:[...hits].sort((a,b)=>a-b),at:ok(p.at)?p.at:Date.now()});
  }
  if(Array.isArray(o.days))for(const k of o.days)if(date(k))d.add(k);
  if(o.log&&typeof o.log==='object')for(const[k,t]of Object.entries(o.log)){
    const[n,h]=k.slice(1).split(':');
    if(ok(t)&&t&&(k[0]==='d'?date(k.slice(1)):k[0]==='p'?num(+n)&&h===undefined:k[0]==='h'&&num(+n)&&!!h&&ok(+h)))l.set(k,t);
  }
  return{m,d,l};
}
/* Two copies of the wall become one: for each thing, the latest change wins.
   The order never matters, so other tabs, other devices, an old copy or a repeated answer are all safe. */
function merge(a,b){
  const flat=({m,d,l})=>{const s=new Map(l),add=k=>{if(!s.has(k))s.set(k,0)};for(const[n,v]of m){add('p'+n);for(const t of v.hits)add(`h${n}:${t}`)}for(const k of d)add('d'+k);return s};
  const s=flat(a),m=new Map(),d=new Set(),l=new Map();
  for(const[k,t]of flat(b)){const o=s.get(k);if(o===undefined||Math.abs(t)>Math.abs(o)||t===-o&&t>o)s.set(k,t)}
  for(const[k,t]of s){
    if(t)l.set(k,t);
    if(t<0)continue;
    if(k[0]==='d'){d.add(k.slice(1));continue}
    const[n,h]=k.slice(1).split(':').map(Number);
    if(!m.has(n)){const at=Math.min(a.m.get(n)?.at??Infinity,b.m.get(n)?.at??Infinity);m.set(n,{hits:[],at:at<Infinity?at:t})}
    if(h!==undefined)m.get(n).hits.push(h);
  }
  for(const v of m.values())v.hits.sort((x,y)=>x-y);
  return{m,d,l};
}
function apply({m,d,l}){
  items.clear();for(const[n,v]of m)items.set(n,v);
  days.clear();for(const k of d)days.add(k);
  log.clear();for(const[k,t]of l)log.set(k,t);
}
/* Take in what is stored, which another tab may have changed */
function pull(){
  const raw=localStorage.getItem(KEY);if(!raw)return;
  let o;try{o=unpack(JSON.parse(raw))}catch(e){try{localStorage.setItem(KEY+'-damaged',raw)}catch(_){}return}
  apply(merge(wall(),o));
}
function load(){try{pull()}catch(e){unsaved=true}}
function save(){try{pull();localStorage.setItem(KEY,JSON.stringify(pack()));unsaved=false}catch(e){unsaved=true}}
load(); /* before anything can save */
function stamp(k,on){const t=Math.max(Date.now(),Math.abs(log.get(k)||0)+1);log.set(k,on?t:-t)}
function put(list,fresh){
  const now=Date.now();
  for(const[n,v]of list){
    if(typeof n==='string'){if(!!v!==days.has(n)){stamp('d'+n,v);v?days.add(n):days.delete(n)}continue}
    const old=items.get(n)?.hits||[],hits=v?.hits||[];
    for(const t of old)if(!hits.includes(t))stamp(`h${n}:${t}`,false);
    /* a scratch made right now is new everywhere, so it needs no entry */
    for(const t of hits)if(!old.includes(t)&&(log.has(`h${n}:${t}`)||Math.abs(now-t)>6e4))stamp(`h${n}:${t}`,true);
    if(!!v!==(items.has(n)&&!(log.get('p'+n)<0)))stamp('p'+n,!!v);
    v?items.set(n,v):items.delete(n);
  }
  save();draw(fresh);
}
function change(list,fresh){
  queueSync();
  undo.push(list.map(([n])=>[n,typeof n==='string'?days.has(n):items.get(n)]));if(undo.length>50)undo.shift();
  put(list,fresh);
}
/* day: leave out for right now, or 'YYYY-MM-DD' for a day you studied earlier */
function scratch(n,day){
  const v=items.get(n),now=Date.now(),old=v?.hits||[];
  let t=day&&day!==dayKey(now)?dayTime(day)+Math.floor(Math.random()*36e5):now;while(old.includes(t))t++;
  change([[n,{hits:[...old,t].sort((a,b)=>a-b),at:v?.at||now}]],n);
  const li=els.get(n),c=items.get(n).hits.length;
  li.scrollIntoView({block:'nearest'});dust(li);
  if(unsaved)return say(rest(),1);
  say(v?`Problem ${n}: ${plural(c,'scratch')}.`:`Problem ${n} is on the wall.`);
}

function show(n){open=n;card();$('card').showModal()}
function card(){
  const v=items.get(open);if(!v){$('card').close();return}
  $('cardT').textContent='Problem '+open;$('cardN').textContent=v.hits.length?`Solved ${plural(v.hits.length,'time')}`:'No scratches yet';
  $('cardL').href='https://leetcode.com/problemset/?search='+open;
  $('cardD').replaceChildren(...v.hits.map((t,i)=>{const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span');a.textContent='Scratch '+(i+1);b.textContent=new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});li.append(a,b);return li}).reverse());
  $('cardD').hidden=$('sand').disabled=!v.hits.length;
}
$('card').addEventListener('close',()=>{open=0});
$('card').addEventListener('click',e=>{if(e.target===$('card'))$('card').close()});
$('shut').onclick=()=>$('card').close();
$('sand').onclick=()=>{const v=items.get(open);change([[open,{...v,hits:v.hits.slice(0,-1)}]])};
$('drop').onclick=()=>{const n=open;$('card').close();change([[n,null]]);say(`Problem ${n} is off the wall. Undo brings it back.`)};
$('undo').onclick=()=>{const u=undo.pop();if(u){put(u);say(u.length>1?'Undid the backup you loaded.':typeof u[0][0]==='string'?'Undid the last change to your calendar.':`Undid the last change to problem ${u[0][0]}.`)}};
$('sort').onchange=()=>{draw(0,true);try{localStorage.setItem(KEY+'-order',$('sort').value)}catch(e){}};
$('num').oninput=$('dayNum').oninput=e=>{const c=e.target.value.replace(/\D/g,'');if(c!==e.target.value)e.target.value=c};
$('carve').onsubmit=e=>{
  e.preventDefault();const n=parseInt($('num').value,10);
  if(!n){say('Type the problem number first, like 217.');$('num').focus();return}
  $('num').value='';scratch(n);
};

/* Scenery */
{const r=rng(4);
$('snow').innerHTML=Array.from({length:26},()=>{const d=5+r()*6;return`<circle class="flake" cx="${f(r()*230)}" cy="${f(r()*20)}" r="${f(1+r()*1.8)}" style="animation-duration:${f(d)}s;animation-delay:-${f(r()*d)}s"/>`}).join('');
$('boards').innerHTML=Array.from({length:30},(_,i)=>`<path d="M${i*60+30} 0v268"/>`).join('');
let b='';for(let y=0;y<12;y++)for(let x=-1;x<7;x++){const l=Math.max(724,724+x*60+(y%2)*30),e=Math.min(1076,724+x*60+(y%2)*30+55);if(e-l>4)b+=`<path d="M${l} ${y*24+3}H${e}v19H${l}z" fill="${['#a8573c','#b9664a','#96492f','#c17455'][r()*4|0]}"/>`}
$('bricks').innerHTML=b;
let k='';for(const base of[180,310]){let x=1352;while(x<1618){const w=12+r()*17,h=56+r()*34;k+=`<path d="M${f(x)} ${f(base-h)}h${f(w)}V${base}h${f(-w)}z" fill="${['#d9a441','#2f6a6c','#b8433a','#efd6b0','#6f3a52','#e07b43'][r()*6|0]}"/><path d="M${f(x)} ${f(base-h+10)}h${f(w)}v4h${f(-w)}z" fill="#2b120b55"/>`;x+=w+2+(r()<.12?22:0)}}
$('books').innerHTML=k;}

/* Calendar: a day counts as studied if it has a scratch or was marked by hand */
let month=null,day='';
const long=(k,o)=>new Date(dayTime(k)).toLocaleDateString('en-US',o);
function byDay(){
  const m=new Map();
  for(const[n,v]of items)for(const t of v.hits){const k=dayKey(t);if(!m.has(k))m.set(k,new Map());m.get(k).set(n,(m.get(k).get(n)||0)+1)}
  return m;
}
const studied=()=>new Set([...days,...byDay().keys()]);
function streak(all){
  const d=new Date();d.setHours(12,0,0,0);
  if(!all.has(dayKey(d)))d.setDate(d.getDate()-1);
  let n=0;while(all.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}
  return n;
}
function calendar(){
  const by=byDay(),all=new Set([...days,...by.keys()]),y=month.getFullYear(),m=month.getMonth(),now=dayKey(Date.now()),pre=`${y}-${two(m+1)}-`;
  const here=[...all].filter(k=>k.startsWith(pre)).length,s=streak(all),at=$('days').contains(document.activeElement)&&document.activeElement.dataset.k;
  $('calT').textContent=month.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  $('calN').textContent=`${plural(here,'day')} studied this month. ${s?`Streak: ${plural(s,'day')}.`:'Study today to start a streak.'}`;
  $('next').disabled=now.startsWith(pre);
  $('days').replaceChildren(...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>{
    const k=pre+two(i+1),b=document.createElement('button'),c=[...(by.get(k)?.values()||[])].reduce((a,x)=>a+x,0);
    b.type='button';b.dataset.k=k;b.disabled=k>now;b.className=(all.has(k)?'did ':'')+(k===now?'today':'');
    if(!i)b.style.gridColumnStart=month.getDay()+1;
    b.setAttribute('aria-pressed',k===day);
    b.setAttribute('aria-label',`${long(k,{month:'long',day:'numeric'})}${c?`, ${plural(c,'scratch')}`:all.has(k)?', studied':''}`);
    b.append(String(i+1));
    if(c)b.insertAdjacentHTML('beforeend',c>5?`<span>×${c}</span>`:`<svg viewBox="0 0 56 48" aria-hidden="true">${Array.from({length:c},(_,x)=>`<path class="lit" d="${mark(i+1,x)}"/>`).join('')}</svg>`);
    b.onclick=()=>{day=k;$('dayM').textContent='';calendar()};
    return b;
  }));
  if(at)($('days').querySelector(`[data-k="${at}"]`)||$('days').querySelector('[aria-pressed=true]')).focus();
  const list=by.get(day);
  $('dayT').textContent=(day===now?'Today, ':'')+long(day,{weekday:day===now?undefined:'long',month:'long',day:'numeric',year:day.startsWith(now.slice(0,4))?undefined:'numeric'});
  $('dayN').textContent=list?`Solved ${plural(list.size,'problem')}`:days.has(day)?'Marked as studied':'No study on this day yet';
  $('dayL').hidden=!list;
  $('dayL').replaceChildren(...[...(list||[])].map(([n,c],at)=>{
    const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('button');
    a.textContent=`Problem ${n}`+(c>1?` ×${c}`:'');b.type='button';b.className='plain';b.textContent='−';b.setAttribute('aria-label',`Remove one scratch of problem ${n} from this day`);
    b.onclick=()=>{const v=items.get(n),i=v.hits.findLastIndex(t=>dayKey(t)===day);change([[n,{...v,hits:v.hits.filter((_,x)=>x!==i)}]]);$('dayM').textContent=`Removed one scratch of problem ${n}.`;const left=$('dayL').querySelectorAll('button');(left[Math.min(at,left.length-1)]||$('dayT')).focus()};
    li.append(a,b);return li;
  }));
  $('dayS').textContent=days.has(day)?'Unmark day':'Mark as studied';
  $('dayS').hidden=!!list&&!days.has(day);
}
const go=n=>{month=new Date(month.getFullYear(),month.getMonth()+n,1);const now=dayKey(Date.now()),k=dayKey(month);day=now.startsWith(k.slice(0,8))?now:k;$('dayM').textContent='';calendar()};
$('week').innerHTML=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span>${d}</span>`).join('');
$('calB').onclick=()=>{const d=new Date();month=new Date(d.getFullYear(),d.getMonth(),1);day=dayKey(d);$('dayM').textContent=$('dayNum').value='';calendar();$('cal').showModal();$('days').querySelector('[aria-pressed=true]').focus()};
$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
$('calX').onclick=()=>$('cal').close();
$('cal').addEventListener('click',e=>{if(e.target===$('cal'))$('cal').close()});
$('dayS').onclick=()=>{const on=!days.has(day);change([[day,on]]);$('dayM').textContent=on?'Day marked as studied.':'Day unmarked.'};
$('dayAdd').onclick=()=>{
  const n=parseInt($('dayNum').value,10);
  if(!n){$('dayM').textContent='Type the problem number first, like 217.';$('dayNum').focus();return}
  $('dayNum').value='';scratch(n,day);$('dayM').textContent=unsaved?rest():`Problem ${n} added to this day.`;
};
$('dayNum').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dayAdd').click()}};

/* Backup: move the wall between devices */
const total=()=>[...items.values()].reduce((a,v)=>a+v.hits.length,0);
const saved=()=>`Saved in this browser: ${plural(total(),'scratch')} on ${plural(items.size,'problem')}, ${plural(studied().size,'day')} studied.`;
$('save').onclick=()=>{
  const any=items.size||days.size;if(any)save();
  $('keepM').textContent='';$('down').disabled=!any;
  $('keepS').textContent=unsaved?'This browser is blocking storage, so your wall will be lost when you close the page. Download a backup.':any?saved()+' Every change saves by itself.':'Nothing to save yet. Once you carve a number, every scratch saves by itself in this browser.';
  syncText();$('keep').showModal();
};
$('keepX').onclick=()=>$('keep').close();
$('keep').addEventListener('click',e=>{if(e.target===$('keep'))$('keep').close()});
$('down').onclick=()=>{
  const a=document.createElement('a'),{log:_,...file}=pack();
  a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
  a.download=`leetcode-wall-${dayKey(Date.now())}.json`;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  $('keepM').textContent='Backup downloaded.';
};
$('up').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  let m,d;try{({m,d}=unpack(JSON.parse(await file.text())))}catch(_){$('keepM').textContent='That file is not a wall backup. Choose the .json file you downloaded here.';return}
  const before=total(),list=[];
  for(const[n,v]of m){
    const w=items.get(n);
    if(!w){list.push([n,v]);continue}
    const extra=v.hits.filter(t=>!w.hits.includes(t));
    if(extra.length)list.push([n,{hits:[...w.hits,...extra].sort((a,b)=>a-b),at:Math.min(w.at,v.at)}]);
  }
  const fresh=[...d].filter(k=>!days.has(k));for(const k of fresh)list.push([k,true]);
  if(list.length)change(list);
  $('down').disabled=!items.size&&!days.size;
  $('keepM').textContent=list.length?`Added ${[total()-before&&plural(total()-before,'scratch'),fresh.length&&plural(fresh.length,'marked day')].filter(Boolean).join(' and ')||'the missing problems'} from the backup.`:'This wall already has everything in that backup.';
  $('keepS').textContent=unsaved?rest():saved();
  say(rest(),1);
};

/* Sync: one private wall in the cloud, opened with a code kept on this device.
   Read the cloud, merge, write back. Writing twice or never hearing the answer changes nothing. */
const API=['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:8787/wall':'https://leetcode-wall-sync.renilson-personal-site.workers.dev/wall';
const CODE=KEY+'-code';
let code='',sync='',syncAt=0,syncT=0,linking=false;
async function call(method,body){
  const r=await fetch(API,{method,headers:{Authorization:'Bearer '+encodeURIComponent(code),...(body&&{'Content-Type':'application/json'})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  if(r.status===409)return null;
  if(!r.ok)throw Error(r.status);
  return r.json();
}
async function syncOnce(){
  for(let i=0;i<5;i++){
    const mine=code,cloud=await call('GET');
    if(code!==mine)return;
    const was=JSON.stringify(pack());
    if(cloud.data)apply(merge(wall(),unpack(cloud.data)));
    save();
    const now=pack(),text=JSON.stringify(now);
    if(text!==was){undo.length=0;draw(0,true);say('Your wall was updated from another device.')}
    if(text===JSON.stringify(cloud.data)||await call('PUT',{rev:cloud.rev,data:now}))return;
    if(code!==mine)return;
  }
  throw Error('busy');
}
let running=null,again=false;
function doSync(){
  clearTimeout(syncT);
  if(!code)return Promise.resolve();
  if(running){again=true;return running}
  sync='busy';syncText();
  const job=()=>syncOnce();
  running=(navigator.locks?navigator.locks.request(KEY,job):job())
    .then(()=>{sync='ok';syncAt=Date.now()},e=>{sync=e.message==='401'?'denied':e.message==='429'?'wait':/^\d+$/.test(e.message)?'down':'offline'})
    .then(()=>{running=null;head();syncText();if(again){again=false;queueSync()}});
  return running;
}
function queueSync(){clearTimeout(syncT);if(code)syncT=setTimeout(doSync,1200)}
function syncText(){
  $('syncIn').hidden=!!code&&!linking;$('syncOn').hidden=!code||linking;
  $('syncS').textContent=!code?(sync==='denied'?'That code is not right. Check it and try again.':'Type your private code once on each device. After that they stay the same by themselves.')
    :{ok:`Synced at ${new Date(syncAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`,busy:'Syncing…',denied:'The code was not accepted. Disconnect and type it again.',wait:'Too many tries. Wait a minute and sync again.',down:'The cloud is not answering right now. Your scratches are safe here and will sync later.',offline:'No connection. Your scratches are safe here and will sync later.'}[sync]||'';
}
const keepCode=()=>{try{code?localStorage.setItem(CODE,code):localStorage.removeItem(CODE)}catch(e){}};
$('link').onclick=async()=>{
  const c=$('code').value.trim();if(!c){$('code').focus();return}
  if(linking)return;
  linking=true;if(running)await running;
  code=c;await doSync();linking=false;
  if(sync==='denied'){code='';head();syncText();$('code').select()}
  else{$('code').value='';keepCode();syncText();$('syncNow').focus()}
};
$('code').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('link').click()}};
$('syncNow').onclick=doSync;
$('unlink').onclick=()=>{code='';sync='';clearTimeout(syncT);keepCode();head();syncText();$('link').focus()};
document.addEventListener('visibilitychange',doSync);
addEventListener('online',doSync);
setInterval(()=>{if(!document.hidden)doSync()},60000);

/* Another tab changed the wall: follow it */
addEventListener('storage',e=>{
  if(e.key===KEY)refresh();
  if(e.key===CODE){code=e.newValue||'';sync='';head();doSync();syncText()}
});
/* Back button: the page returns as it was left */
addEventListener('pageshow',e=>{if(e.persisted){refresh();doSync()}});
function refresh(){load();undo.length=0;draw(0,true)}

try{const o=localStorage.getItem(KEY+'-order');if(['carved','number','most'].includes(o))$('sort').value=o;code=localStorage.getItem(CODE)||''}catch(e){}
sync=code?'busy':'';draw();say(rest(),1);sync='';doSync();
navigator.storage?.persist?.().catch(()=>{});
