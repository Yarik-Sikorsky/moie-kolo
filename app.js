{
const TYPES={meet:{l:'Зустріч',w:40,i:'<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c.6-3 2.5-4.5 5-4.5s4.4 1.5 5 4.5M11 19c.6-3 2.5-4.5 5-4.5s4.4 1.5 5 4.5"/>'},
  act:{l:'Справа',w:45,i:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'},
  call:{l:'Дзвінок',w:25,i:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'},
  msg:{l:'Повідомл.',w:10,i:'<path d="M4 5h16v11H9l-5 4z"/>'}};
const TAGS={friend:'Друг',family:'Родина',work:'Колега',other:'Інше'};
const RINGS=[
  {n:'Найближчі',max:5,hard:true,r:180,rh:14,rt:'2 тижні',q:'Хто твої найближчі?',d:'Ті, кому ти подзвониш о третій ночі. Зазвичай 3⁠–⁠5 людей — друзі й рідні разом.'},
  {n:'Близькі',max:10,hard:true,r:308,rh:30,rt:'місяць',q:'Хто тобі близький?',d:'Ті, з ким ти регулярно ділиш життя. До&nbsp;10&nbsp;людей.'},
  {n:'Важливі',max:5,hard:false,r:436,rh:30,rt:'місяць',q:'З ким хочеш зблизитись?',d:'З сотень знайомих обери до 5 людей, у стосунки з якими хочеш вкладатися.'}];
const KEY='moie-kolo-test.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return ds(d)};
const since=s=>{const[y,m,d]=s.split('-').map(Number);const n=new Date();n.setHours(0,0,0,0);return Math.round((n-new Date(y,m-1,d))/864e5)};
const fmt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('uk-UA',{day:'numeric',month:'short'})};
const daysTxt=n=>n===0?'сьогодні':n===1?'вчора':n+' дн. тому';

/* «Контакти телефона» для прототипу: вигадані люди з вигаданою історією */
const POOL=[['Андрій Коваль','Найкращий друг','friend','strong'],['Мама','','family','strong'],['Олена Мельник','Подруга','friend','strong'],['Тарас Бондар','Друг з університету','friend','lost'],
  ['Тато','','family','mid'],['Марко Ткач','Товариш','work','strong'],['Ірина Шевчук','Разом на тренуваннях','friend','mid'],['Сергій','Брат','family','weak'],
  ['Дмитро Лисенко','Сусід','friend','weak'],['Дядько Петро','','family','lost'],['Софія Кравець','Знайома з курсів','friend','new'],['Ярема Гнатюк','Колега з нової команди','work','new'],
  ['Наталія Олійник','Подруга дитинства','friend','mid'],['Богдан Савчук','Колега','work','weak'],['Катерина Поліщук','Кума','family','mid'],['Остап Руденко','Друг по походах','friend','strong'],
  ['Юлія Марченко','Колишня колега','work','lost'],['Дідусь Василь','','family','weak'],['Христина Бойко','Знайома','friend','new'],['Максим Зайченко','Ментор','work','mid'],
  ['Анна Литвин','Сусідка','friend','weak'],['Роман Кушнір','Друг зі школи','friend','lost'],['Леся Гончар','Тренерка','other','new'],['Віктор Павленко','Партнер по бізнесу','work','mid']];
const HIST={strong:[['meet',2,'Кава і довга розмова'],['call',6],['act',12,'Разом на футболі'],['msg',4],['meet',20]],mid:[['act',25,'Прогулянка'],['msg',33],['meet',48]],weak:[['call',45],['msg',70]],lost:[['meet',120,'Остання зустріч'],['msg',150]],new:[['meet',4,'Кава'],['msg',9]]};
const contact=i=>{const[name,role,tag,k]=POOL[i];return{id:'c'+i,name,role,tag,hue:(i*47+150)%360,notes:'',photo:'',ix:HIST[k].map(([t,a,n])=>({t,d:ago(a+(i%3)),n:n||''}))}};

/* HOSTED: застосунок відкрито як звичайний сайт (телефон, GitHub Pages), а не всередині Claude */
const HOSTED=typeof claude==='undefined'||!claude.use;
if(HOSTED)document.documentElement.classList.add('hosted');
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(S&&!['syn','thread','bat'].includes(S.style))S.style='bat';
if(!S||!Array.isArray(S.people))S={me:'',onboarded:false,names:true,style:'bat',people:[]};
if(HOSTED&&!S.consent)S.consent=Date.now();
const save=()=>{S.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof queueRemote==='function')queueRemote()};
const demoSel=()=>({0:[0,1,2,3],1:[4,5,6,7,8,9],2:[10,11]});
/* Коли востаннє спілкувались — стартова історія, з якої рахується сила зв'язку */
const REC={recent:{l:'Недавно',d:'до 2 тижнів тому',h:[['meet',3],['call',9],['msg',5],['meet',14]]},
  long:{l:'Давно',d:'1–2 місяці тому',h:[['meet',20],['call',30]]},
  vlong:{l:'Дуже давно',d:'пів року і більше',h:[['meet',150]]}};
let rec={};
const hueOf=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;return h%360};
const buildFrom=sel=>{const out=[];[0,1,2].forEach(r=>sel[r].forEach(i=>{
  if(typeof i==='object'){out.push({id:i.id,name:i.name,role:'',tag:i.tag||'friend',ring:r,hue:i.hue,notes:'',photo:'',ix:REC[i.rec].h.map(([t,a])=>({t,d:ago(a),n:''}))});return}
  const p={...contact(i),ring:r};if(rec[i])p.ix=REC[rec[i]].h.map(([t,a])=>({t,d:ago(a),n:''}));out.push(p)}));return out};

const strength=p=>{const tau=p.tag==='family'?120:60;return Math.min(100,Math.round(p.ix.reduce((s,i)=>s+(TYPES[i.t]?.w||0)*Math.exp(-since(i.d)/tau),0)))};
const status=s=>s>=60?{k:'strong',l:"Міцний зв'язок",c:'var(--ok)'}:s>=25?{k:'mid',l:'Слабшає',c:'var(--mid)'}:{k:'weak',l:'Під загрозою',c:'var(--bad)'};
const last=p=>p.ix.length?Math.min(...p.ix.map(i=>since(i.d))):null;
const avS=p=>p.photo?`background-image:url(${p.photo})`:`background:linear-gradient(135deg,hsl(${p.hue} 50% 48%),hsl(${(p.hue+40)%360} 55% 32%))`;
/* Намальовані аватари-заглушки: стабільні для кожної людини */
const MALE_A=new Set(['ярема','сава','микола','ілля','кузьма','хома','лука']);
function avatarSVG(p){
  const first=String(p.name||'').trim().split(/\s+/)[0].toLowerCase();
  let h=0;for(const c of String(p.id)+first)h=(h*31+c.charCodeAt(0))>>>0;
  const pick=(a,k)=>a[(h>>>k)%a.length];
  const fem=first==='мама'||(/[ая]$/.test(first)&&!MALE_A.has(first)&&first!=='тато');
  const old=/^(дідусь|дядько|бабуся|тітка)/.test(first);
  const skin=pick(['#f3d5bd','#e9bc94','#d4a073','#a8714b','#7c4f33'],1);
  const hair=old?pick(['#9a9a9a','#c7c7c2','#7d7b78'],3):pick(['#2b1d16','#4b2f20','#7a4a2a','#b07a45','#d9b56f','#1d1d22'],3);
  const bg=`hsl(${p.hue} 55% 78%)`,shirt=`hsl(${(p.hue+180)%360} 45% 45%)`;
  const st=fem?pick(['long','bob','bun'],5):(old?pick(['bald','short'],5):pick(['short','side','curly','buzz'],5));
  const beard=!fem&&(old||((h>>>7)%4===0));
  let back='',front='';
  if(st==='long')back=`<path d="M17 31c0-12 6-19 15-19s15 7 15 19v16h-6V32H23v15h-6z" fill="${hair}"/>`,front=`<path d="M20 28c1-8 6-12 12-12s11 4 12 12c-4-5-8-6-12-6s-9 1-12 6z" fill="${hair}"/>`;
  else if(st==='bob')back=`<path d="M18 32c0-12 6-18 14-18s14 6 14 18v6h-5V31H23v7h-5z" fill="${hair}"/>`,front=`<path d="M20 27c1-7 6-11 12-11s11 4 12 11c-5-3-8-4-12-4-5 0-8 1-12 4z" fill="${hair}"/>`;
  else if(st==='bun')back=`<circle cx="32" cy="11" r="5.5" fill="${hair}"/>`,front=`<path d="M20 28c0-8 5-13 12-13s12 5 12 13c-3-4-7-6-12-6s-9 2-12 6z" fill="${hair}"/>`;
  else if(st==='short')front=`<path d="M20 27c0-9 5-13 12-13s12 4 12 13c-2-4-6-6-12-6s-10 2-12 6z" fill="${hair}"/>`;
  else if(st==='side')front=`<path d="M20 28c0-9 5-14 12-14s12 5 12 14c-1-3-3-5-6-6-3 3-9 4-18 6z" fill="${hair}"/>`;
  else if(st==='curly')front=`<g fill="${hair}"><circle cx="23" cy="21" r="5"/><circle cx="29" cy="17" r="5.5"/><circle cx="36" cy="17" r="5.5"/><circle cx="41" cy="22" r="5"/><circle cx="21" cy="26" r="3.5"/><circle cx="43" cy="27" r="3.5"/></g>`;
  else if(st==='buzz')front=`<path d="M20.5 26c0-8 5-12 11.5-12s11.5 4 11.5 12c-3-3-7-4-11.5-4s-8.5 1-11.5 4z" fill="${hair}" opacity=".85"/>`;
  else if(st==='bald')front=`<path d="M20 30c0-3 1-5 2-6v6zM44 30c0-3-1-5-2-6v6z" fill="${hair}"/>`;
  const bd=beard?`<path d="M23.5 35c1 4.5 4.5 7 8.5 7s7.5-2.5 8.5-7c-2 1.6-4.6 2.4-8.5 2.4s-6.5-.8-8.5-2.4z" fill="${hair}"/>`:'';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/>${back}<path d="M9 64c2-12 11-18 23-18s21 6 23 18z" fill="${shirt}"/><rect x="28" y="37" width="8" height="9" rx="3" fill="${skin}"/><circle cx="32" cy="29" r="12" fill="${skin}"/>${front}${bd}<circle cx="27.5" cy="30" r="1.3" fill="#2a211c"/><circle cx="36.5" cy="30" r="1.3" fill="#2a211c"/><path d="M29 35.5q3 2.2 6 0" stroke="#2a211c" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
}
const avH=(p,st='')=>p.photo?`<span class="av" style="${avS(p)};${st}"></span>`:`<span class="av avd" style="${st}">${avatarSVG(p)}</span>`;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const app=document.getElementById('app');

/* ---------- A/B: порівняння версій під час розробки ---------- */
const AB=[
];
const openFrac=()=>.74;
const SUN='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  MOON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
function applyTheme(){const l=S.theme==='light';document.documentElement.dataset.look=l?'light':'dark';const b=document.getElementById('themeBtn');if(b){b.innerHTML=l?MOON:SUN;b.setAttribute('aria-label',l?'Увімкнути темну тему':'Увімкнути світлу тему')}}
function applyAB(){S.ab=S.ab||{};AB.forEach(f=>{if(!f.opts.some(o=>o.v===S.ab[f.k]))S.ab[f.k]=f.def;const key='ab'+f.k[0].toUpperCase()+f.k.slice(1);app.dataset[key]=S.ab[f.k];document.documentElement.dataset[key]=S.ab[f.k]});document.documentElement.style.setProperty('--shopen',openFrac()*100+'%');const b=document.getElementById('abBtn');if(b)b.hidden=!AB.length}
function renderAB(){document.getElementById('abRows').innerHTML=AB.length?AB.map(f=>`<div class="abr"><b>${esc(f.l)}</b><div class="opts">${f.opts.map(o=>`<button data-abk="${f.k}" data-abv="${o.v}" class="${S.ab[f.k]===o.v?'on':''}">${esc(o.l)}<small>${esc(o.d)}</small></button>`).join('')}</div></div>`).join(''):'<p class="empty">Зараз нічого не порівнюємо.</p>'}
/* ---------- Мапа кіл (спільна для знайомства і головної) ---------- */
const STYLES=[
  {k:'bat',l:'Заряд',i:'<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4"/><path d="M6 10v4M9 10v4"/>'},
  {k:'syn',l:'Синапси',i:'<circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'},
  {k:'thread',l:'Нитка',i:'<path d="M3 12c3-5 6 5 9 0s6 5 9 0"/><path d="M3 12c3 5 6-5 9 0s6-5 9 0"/>'}];
/* Нитка: малюємо вздовж осі X, потім повертаємо до людини */
function threadSVG(dx,dy,st){
  const L=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)*180/Math.PI,a=62,b=L-56;let d='';
  const wave=(ph,amp)=>{let w='';for(let x=a;x<=b;x+=4){const env=Math.min(1,(x-a)/18,(b-x)/18);w+=(w?' L':'M')+x.toFixed(0)+' '+(amp*env*Math.sin((x-a)/8+ph)).toFixed(1)}return w};
  const m=(a+b)/2,sp='calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"';
  if(st.k==='strong')d=`<path d="M${a} 0 L${b} 0" class="blink" style="stroke:var(--ok);--o:0" stroke-width="2.5" opacity=".35"/><path class="tw" d="${wave(0,9)}" style="stroke:var(--ok)" stroke-width="5"/><path class="tw r" d="${wave(Math.PI,9)}" style="stroke:var(--ok2)" stroke-width="5"/>`;
  else if(st.k==='mid')d=`<path d="M${a} 0 Q${m} 16 ${b} 0" style="stroke:var(--mid)" stroke-width="3.5">${reduce?'':`<animate attributeName="d" dur="3.2s" values="M${a} 0 Q${m} 18 ${b} 0;M${a} 0 Q${m} 4 ${b} 0;M${a} 0 Q${m} 18 ${b} 0" ${sp}/>`}</path>`;
  else{const rot=(x,y,v)=>reduce?'':`<animateTransform attributeName="transform" type="rotate" dur="${v}s" values="-3 ${x} ${y};4 ${x} ${y};-3 ${x} ${y}" ${sp}/>`;
    d=`<g>${rot(a,0,2.1)}<path d="M${a} 0 Q${(a+m)/2} 4 ${m-20} 9 l7 -8 M${m-20} 9 l9 4" style="stroke:var(--bad)" stroke-width="2.6" opacity=".85"/></g><g>${rot(b,0,2.6)}<path d="M${b} 0 Q${(b+m)/2} -3 ${m+20} -7 l-8 -6 M${m+20} -7 l-8 6" style="stroke:var(--bad)" stroke-width="2.6" opacity=".85"/></g>`}
  return `<g transform="translate(500 500) rotate(${ang.toFixed(1)})" fill="none" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
}
/* Розміщення в колі: збережений кут людини (p.ang) або автоматично; без накладань */
const GAP=170,lastAng={};
const sepFor=ri=>GAP/RINGS[ri].r*180/Math.PI;
const norm=a=>((a%360)+360)%360;
function relax(ang,sep,fixedId){const ids=Object.keys(ang);if(ids.length<2)return;sep=Math.min(sep,360/ids.length);
  for(let it=0;it<120;it++){let moved=false;const o=ids.slice().sort((a,b)=>ang[a]-ang[b]);
    for(let i=0;i<o.length;i++){const a=o[i],b=o[(i+1)%o.length];let g=ang[b]-ang[a];if(i===o.length-1)g+=360;
      if(g<sep-.05){const d=sep-g;moved=true;
        if(a===fixedId)ang[b]=norm(ang[b]+d);else if(b===fixedId)ang[a]=norm(ang[a]-d);else{ang[a]=norm(ang[a]-d/2);ang[b]=norm(ang[b]+d/2)}}}
    if(!moved)break}}
function placeRing(l,ri,fixedId){
  const ang={},has=l.filter(p=>typeof p.ang==='number');
  if(!has.length){l.forEach((p,k)=>ang[p.id]=norm(-90+(k+.5)*360/l.length+ri*7));return ang}
  has.forEach(p=>ang[p.id]=norm(p.ang));
  l.filter(p=>typeof p.ang!=='number').forEach(p=>{const arr=Object.values(ang).sort((a,b)=>a-b);let best=-1,bi=0;
    arr.forEach((a,i)=>{const g=(i+1<arr.length?arr[i+1]:arr[0]+360)-a;if(g>best){best=g;bi=i}});ang[p.id]=norm(arr[bi]+best/2)});
  relax(ang,sepFor(ri),fixedId);return ang;
}
function mapHTML(list,o={}){
  const sty=S.style||'bat',pos={};
  RINGS.forEach((R,ri)=>{const l=list.filter(p=>p.ring===ri),ang=placeRing(l,ri);l.forEach(p=>{if(!o.pre)lastAng[p.id]=ang[p.id];const a=ang[p.id]*Math.PI/180;pos[p.id]={x:500+R.r*Math.cos(a),y:500+R.r*Math.sin(a)}})});
  let s='';
  [2,1,0].forEach(ri=>{s+=`<circle class="zone ${o.hot===ri?'hot':''}" data-r="${ri}" cx="500" cy="500" r="${RINGS[ri].r+62}"/>`});
  if(o.labels)RINGS.forEach((R,ri)=>{s+=`<text class="rlabel" x="500" y="${500-R.r-30}">${esc(R.n)}</text>`});
  list.forEach(p=>{const q=pos[p.id],v=strength(p),st=status(v),dx=q.x-500,dy=q.y-500;
    if(sty==='syn'){const mx=(500+q.x)/2,my=(500+q.y)/2;
      s+=`<path id="l-${o.pre||''}${p.id}" class="link" d="M500 500 Q${mx-dy*.12} ${my+dx*.12} ${q.x} ${q.y}" style="stroke:${st.c};stroke-width:${2.5+v*.1};opacity:${.35+v/160};--o:${v}" ${st.k==='weak'?'stroke-dasharray="7 12"':''}/>`;
      const n=reduce?0:st.k==='strong'?3:st.k==='mid'?1:0,dur=st.k==='strong'?1.8:3.4;
      for(let k=0;k<n;k++)s+=`<circle r="${5+v/28}" style="fill:${st.c}"><animateMotion dur="${dur}s" begin="-${(k*dur/n+.01).toFixed(2)}s" repeatCount="indefinite"><mpath href="#l-${o.pre||''}${p.id}"/></animateMotion></circle>`}
    else if(sty==='thread')s+=threadSVG(dx,dy,st);
    else{const id=`l-${o.pre||''}${p.id}`;
      s+=`<path id="${id}" class="blink" d="M500 500 L${q.x} ${q.y}" style="stroke:${st.c};stroke-width:2.5;opacity:.28;--o:0" ${st.k==='weak'?'stroke-dasharray="6 10"':''}/>`;
      const n=reduce?0:st.k==='strong'?2:st.k==='mid'?1:0,dur=st.k==='strong'?1.3:3;
      for(let k=0;k<n;k++)s+=`<rect x="-7" y="-3" width="14" height="6" rx="3" style="fill:${st.c}"><animateMotion dur="${dur}s" begin="-${(k*dur/n+.01).toFixed(2)}s" repeatCount="indefinite" rotate="auto"><mpath href="#${id}"/></animateMotion></rect>`}
  });
  s+=`<circle class="me" cx="500" cy="500" r="56"/><text class="metx" x="500" y="502">Я</text>`;
  return `<svg viewBox="0 0 1000 1000" aria-hidden="true">${s}</svg>`+list.map(p=>{const q=pos[p.id],v=strength(p),st=status(v);
    const deco=sty==='bat'?'<span class="bat"><i></i></span>':'';
    return `<button class="card ${st.k} ${o.pop===p.id?'pop':''}" data-id="${esc(p.id)}" style="left:${q.x/10}%;top:${q.y/10}%;--p:${v};--c:${st.c}" aria-label="${esc(p.name)}: ${st.l}, ${v}%" ${o.inert?'tabindex="-1"':''}>${deco}<span class="rg">${avH(p)}</span>${o.names?`<span class="nm">${esc(p.name.split(' ')[0])}</span>`:''}</button>`}).join('');
}

/* ---------- Знайомство ---------- */
const ob=document.getElementById('ob');
let step=0,sel={0:[],1:[],2:[]},q='',popId=null;
function obTools(){return `<div class="obtools">${AB.length?'<button class="abbtn" data-ob-ab style="height:40px">A/B</button>':''}</div>`}
let tab=0,editName=false;
function renderOb(){renderOb2(0)}
const storyMode=()=>true,DUR=[7000,11000,0,0,0];
const NST=()=>5;
const plural=(n,a,b,c)=>{const m10=n%10,m100=n%100;return m10===1&&m100!==11?a:m10>=2&&m10<=4&&(m100<10||m100>=20)?b:c};
const ppl=n=>`${n} ${plural(n,'людина','людини','людей')}`;
function goStep(n,inst){if(n<0||n>NST()-1||n===step)return;track('ob-nav:'+(inst?'tap':'btn'));track('ob-view:'+(n+1));const d=n>step?1:-1;step=n;q='';renderOb.sy=0;renderOb2(inst?0:d)}
let obAnim=false;
function obShow(dir,html,dx){dx=dx||0;
  const old=ob.querySelector('.face:not(.out)'),nf=document.createElement('div');nf.className='face';nf.innerHTML=html;
  if(!dir||!old||reduce){ob.querySelectorAll('.face').forEach(f=>f.remove());ob.prepend(nf);return}
  ob.querySelectorAll('.face.out').forEach(f=>f.remove());
  old.classList.add('out');old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));ob.prepend(nf);obAnim=true;
  const W=ob.clientWidth;let a;
  {const rest=1-Math.min(1,Math.abs(dx)/W),o={duration:Math.max(180,340*rest),easing:'cubic-bezier(.2,.8,.2,1)'};
    old.animate([{transform:`translateX(${dx}px)`},{transform:`translateX(${-dir*W}px)`}],o);
    a=nf.animate([{transform:`translateX(${dir*W+dx}px)`},{transform:'translateX(0)'}],o)}
  a.onfinish=a.oncancel=()=>{old.remove();obAnim=false};
}
/* свайп між слайдами: слайд іде за пальцем */
let sw=null;
ob.addEventListener('pointerdown',e=>{if(obAnim||e.target.closest('input,.clist'))return;sw={x:e.clientX,y:e.clientY,t:performance.now(),h:false,dx:0,tg:e.target,held:false};
  if(storyMode()&&!e.target.closest('button:not(.card),a,.rtabs,.sw,.pickg'))sw.hold=setTimeout(()=>{if(sw){sw.held=true;ob.classList.add('paused');track('ob-pause')}},220)});
ob.addEventListener('pointermove',e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
  if(!sw.h){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3){sw.h=true;clearTimeout(sw.hold)}else if(Math.abs(dy)>12){clearTimeout(sw.hold);if(sw.held)ob.classList.remove('paused');sw=null;return}else return}
  const can=dx<0?step<NST()-1:step>0;sw.dx=can?dx:dx*.25;
  {const f=ob.querySelector('.face:not(.out)');if(f)f.style.transform=`translateX(${sw.dx}px)`}});
const swEnd=e=>{if(!sw)return;const s0=sw;sw=null;clearTimeout(s0.hold);if(s0.held){ob.classList.remove('paused');return}const f=ob.querySelector('.face:not(.out)');
  if(!s0.h){/* дотик: ліва третина — назад, решта — далі */
    if(e.type!=='pointerup'||!storyMode()||Math.hypot(e.clientX-s0.x,e.clientY-s0.y)>10||performance.now()-s0.t>350)return;
    if(s0.tg.closest('button:not(.card),input,a,.clist,.rtabs,.sw,.pickg,.srch,.slots'))return;
    const r=ob.getBoundingClientRect(),left=e.clientX-r.left<r.width/3;
    if(left)goStep(step-1,true);else if(step<2){if(step===1)tab=0;goStep(step+1,true)}
    return}
  const W=ob.clientWidth,v=s0.dx/Math.max(1,performance.now()-s0.t),go=Math.abs(s0.dx)>W*.22||Math.abs(v)>.5;
  const n=s0.dx<0?step+1:step-1;
  if(go&&n>=0&&n<=NST()-1){track('ob-nav:swipe');track('ob-view:'+(n+1));if(f)f.style.transform='';if(step===1&&n===2)tab=0;const d=n>step?1:-1;step=n;q='';renderOb.sy=0;renderOb2(d,s0.dx)}
  else if(f){f.animate([{transform:`translateX(${s0.dx}px)`},{transform:'translateX(0)'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});f.style.transform=''}};
ob.addEventListener('pointerup',swEnd);ob.addEventListener('pointercancel',swEnd);
function renderOb2(dir,dx){dir=dir||0;dx=dx||0;
  const st=storyMode();
  const NS=NST(),idx=[...Array(NS).keys()];
  const prog=st?`<div class="sprog" style="grid-template-columns:repeat(${NS},1fr)">${idx.map(i=>`<i class="${i<step||(i===step&&!DUR[i])?'done':''}"><b${i===step&&DUR[i]?` class="run" style="animation-duration:${DUR[i]}ms"`:''}></b></i>`).join('')}</div>`
    :`<div class="prog" style="grid-template-columns:repeat(${NS},1fr);margin-right:0">${idx.map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div>`;
  const top=st?`<div class="obtop story">${prog}${obTools()}</div>`
    :`<div class="obtop">${step?'<button class="back" id="obBack" aria-label="Назад">←</button>':'<button class="back" hidden></button>'}${prog}${obTools()}</div>`;
  const hint=st?'<p class="shint">Торкнись праворуч, щоб продовжити</p>':'';
  if(step===0){
    const demo=buildFrom(demoSel());
    obShow(dir,`${top}<div class="obbody"><div class="appname">Моє коло</div>
      <div class="obtext under"><p class="lead">Якісні стосунки&nbsp;— це не сотні контактів у&nbsp;телефоні. Це кілька людей, яким ти справді приділяєш час.</p></div>
      <div class="herowrap"><div class="hero2"><div class="stage">${mapHTML(demo,{labels:true,inert:true,pre:'h'})}</div></div></div></div>
    <div class="obfoot"><button class="cta" id="obNext">Далі</button></div>`,dx);
    const n0=ob.querySelector('#obNext');if(n0)n0.onclick=()=>goStep(1);
  }else if(step===1){
    const ex=[[0,'Андрій'],[6,'Ірина'],[3,'Тарас']].map(([i])=>({...contact(i),ring:1}));
    obShow(dir,`${top}<div class="obbody"><div class="appname">Живі зв'язки</div>
      <div class="obtext under"><p class="lead">Кожна зустріч, дзвінок чи спільна справа посилює зв'язок. Без уваги він поступово слабшає&nbsp;— як м'яз без тренувань.</p></div>
      <div class="herowrap"><div class="hero2 sm"><div class="stage" data-style="${S.style||'bat'}">${mapHTML(ex,{inert:true,names:true,pre:'v'})}</div></div></div>
      <div class="legend1"><span><i style="background:var(--ok)"></i>Міцний</span><span><i style="background:var(--mid)"></i>Слабшає</span><span><i style="background:var(--bad)"></i>Під&nbsp;загрозою</span></div>
      <div class="pick"><b>Обери, як показувати зв'язки</b>
      <div class="pickg" id="obSw">${STYLES.map(t=>`<button class="${t.k===(S.style||'bat')?'on':''}" data-sty="${t.k}" aria-pressed="${t.k===(S.style||'bat')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t.i}</svg>${t.l}</button>`).join('')}</div></div></div>
    <div class="obfoot"><button class="cta" id="obNext">Далі</button></div>`,dx);
    ob.querySelector('#obSw').onclick=e=>{const b=e.target.closest('[data-sty]');if(!b)return;S.style=b.dataset.sty;save();track('ob-style:'+S.style);renderOb2()};
    const n1=ob.querySelector('#obNext');if(n1)n1.onclick=()=>{tab=0;goStep(2)};
  }else{
    const ri=step-2,R=RINGS[ri],list=sel[ri];
    const n=list.length,total=sel[0].length+sel[1].length+sel[2].length;
    const slots=Array.from({length:R.max},(_,k)=>{const x=list[k];return x?`<div class="slotw"><button class="slot on r-${x.rec} ${popId===x.id?'pop':''}" data-rm="${k}" aria-label="Прибрати ${esc(x.name)}">${avH({id:x.id,name:x.name,hue:x.hue})}</button><span class="nmx">${esc(x.name.split(' ')[0])}</span></div>`:'<div class="slotw"><span class="slot"></span><span class="nmx"></span></div>'}).join('');
    const btn=ri<2?'Далі':(total?`Готово · ${ppl(total)}`:'Завершити');
    obShow(dir,`${top}<div class="obbody" style="overflow-y:auto"><div class="appname q">${R.q}</div>
      <div class="obtext under"><p class="lead">${R.d}</p></div>
      <div class="slots s${R.max}">${slots}</div>
      <p class="slotc">Обрано ${n} з ${R.max}${ri===2?' · можна пропустити':''}${n?' · торкнись, щоб прибрати':''}</p>
      <form class="addp" id="addp" autocomplete="off"><input id="nmIn" placeholder="Ім'я людини" maxlength="40" enterkeyhint="done" aria-label="Ім'я людини"><button class="addbtn">Додати</button></form></div>
    <div class="obfoot"><button class="cta" id="obNext">${btn}</button></div>`,dx);
    popId=null;
    ob.querySelector('#addp').onsubmit=e=>{e.preventDefault();const inp=ob.querySelector('#nmIn'),nm=inp.value.trim().replace(/\s+/g,' ');
      if(!nm){toast('Впиши ім\'я людини');inp.focus();return}
      if(list.length>=R.max){toast(`У колі «${R.n}» до ${R.max} людей — у цьому і сила: менше, але глибше.`);return}
      const x={id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:nm,hue:hueOf(nm)};
      inp.blur();askPerson(x,(rk,tg)=>{x.rec=rk;x.tag=tg;list.push(x);popId=x.id;track('ob-add');track('ob-rec:'+rk);renderOb2();const i2=ob.querySelector('#nmIn');if(i2&&list.length<R.max)i2.focus()})};
    ob.querySelector('.slots').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;list.splice(+b.dataset.rm,1);renderOb2()};
    ob.querySelector('#obNext').onclick=()=>{
      if(ri<2){goStep(step+1);return}
      S.people=buildFrom(sel);S.onboarded=true;save();track('ob-complete');[0,1,2].forEach(r=>track('ob-ring'+(r+1),sel[r].length));
      showMain();toast(`Твоє коло готове: ${ppl(S.people.length)}.`)};
  }
  const bk=ob.querySelector('#obBack');if(bk)bk.onclick=()=>goStep(step-1);

}
ob.addEventListener('click',e=>{
  if(e.target.closest('[data-ob-theme]')){S.theme=S.theme==='light'?'dark':'light';save();applyTheme();renderOb()}
  else if(e.target.closest('[data-ob-ab]')){e.stopPropagation();renderAB();abp.classList.toggle('on')}
});
const rsh=document.getElementById('rsheet');
function askPerson(c,done){let tg='friend';rsh.dataset.kind='add-person';
  const draw=()=>{rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><span class="rav">${avH({...c,tag:tg})}</span><b>${esc(c.name)}</b>
    <div class="tagrow" style="margin-top:10px">${Object.entries(TAGS).map(([k,t])=>`<button data-ptag="${k}" class="${k===tg?'on':''}">${t}</button>`).join('')}</div>
    <p>Коли ви востаннє спілкувались?</p>
    ${Object.entries(REC).map(([k,r])=>`<button class="rbtn r-${k}" data-rec="${k}"><i></i><span><b>${r.l}</b><small>${r.d}</small></span></button>`).join('')}
    <button class="link" data-x>Скасувати</button></div>`};
  draw();rsh.classList.add('on');
  rsh.onclick=e=>{const t=e.target.closest('[data-ptag]');if(t){tg=t.dataset.ptag;draw();return}
    const b=e.target.closest('[data-rec]');if(b){rsh.classList.remove('on');done(b.dataset.rec,tg);return}if(e.target.closest('[data-x]'))rsh.classList.remove('on')};
}
function startOb(){track('ob-view:1');step=0;tab=0;editName=false;q='';sel={0:[],1:[],2:[]};rec={};app.dataset.view='ob';renderOb()}

/* ---------- Головна ---------- */
const stage=document.getElementById('stage'),sheet=document.getElementById('sheet');
function showMain(){app.dataset.view='main';ob.innerHTML='';renderMain();
  if(S.consent&&S.sumDue&&!showMain.asked){showMain.asked=true;const k=S.sumDue;delete S.sumDue;save();setTimeout(()=>openSummary(k,'auto'),800)}
  else if(!HOSTED&&S.consent&&testDay()>=7&&!S.survey&&!showMain.asked){showMain.asked=true;setTimeout(openSurvey,800)}}
function renderMain(pop){
  const tdd=testDay();document.querySelector('.bar .hi small').textContent=!HOSTED&&tdd<=7?`День ${tdd} з 7`:'';document.getElementById('meName').textContent='Моє коло';
  stage.dataset.style=S.style||'bat';
  document.getElementById('styleSw').innerHTML=STYLES.map(t=>`<button role="radio" aria-checked="${t.k===(S.style||'bat')}" class="${t.k===(S.style||'bat')?'on':''}" data-sty="${t.k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t.i}</svg>${t.l}</button>`).join('');
  stage.innerHTML=mapHTML(S.people,{labels:true,names:true,pop});
  const l=S.people.map(p=>({p,v:strength(p)})).filter(o=>o.v<60).sort((a,b)=>a.v-b.v);
  document.getElementById('shT').textContent='Потребують уваги';
  document.getElementById('shE').textContent=l.length?ppl(l.length):'усі в ритмі';
  document.getElementById('att').innerHTML=l.length?l.map(({p,v})=>{const st=status(v),d=last(p);
    return `<li><button data-open="${esc(p.id)}">${avH(p)}<span><b>${esc(p.name)}</b><small>${esc(RINGS[p.ring].n)} · ${d===null?'ще не було контакту':daysTxt(d)}</small></span><span class="pc" style="color:${st.c}">${v}%</span></button></li>`}).join('')
    :'<li class="empty">Усі зв\'язки міцні. Так тримати.</li>';
  renderWeekCard();
}
const abp=document.getElementById('abp');
document.getElementById('abBtn').onclick=e=>{e.stopPropagation();renderAB();abp.classList.toggle('on');menu.classList.remove('on')};
abp.onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-abk]');if(!b)return;S.ab[b.dataset.abk]=b.dataset.abv;const f=AB.find(x=>x.k===b.dataset.abk);if(f&&f.theme&&S.theme!==f.theme){S.theme=f.theme;applyTheme()}save();applyAB();renderAB();if(app.dataset.view==='main')renderMain();else{step=0;renderOb()}};
document.addEventListener('click',e=>{if(!abp.contains(e.target))abp.classList.remove('on')});
document.getElementById('styleSw').onclick=e=>{const b=e.target.closest('[data-sty]');if(!b)return;S.style=b.dataset.sty;save();track('style:'+S.style);renderMain()};
const menu=document.getElementById('menu');
document.getElementById('menuBtn').onclick=e=>{e.stopPropagation();abp.classList.remove('on');menu.classList.toggle('on')};
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.classList.remove('on')});
let obArm=0;
menu.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
  if(m==='ob'&&Date.now()-obArm>4000){obArm=Date.now();b.textContent='Натисни ще раз: кола буде замінено';return}
  menu.classList.remove('on');track('menu:'+m);menu.querySelector('[data-m=ob]').textContent='Пройти знайомство знову';
  if(m==='ob')startOb();else if(m==='auto'){S.people.forEach(p=>delete p.ang);save();renderMain();toast('Людей розставлено рівномірно')}
  else if(m==='export')exportData();else if(m==='import')document.getElementById('restore').click();else if(m==='sum')openSummary(null,'menu');else if(m==='fb')openFeedback();else if(m==='survey')openSurvey();else if(m==='dash')openDash()};
document.querySelector('#main .bar').addEventListener('click',e=>{if(e.target.closest('[data-fbopen]'))openFeedback()});
document.getElementById('att').onclick=e=>{const b=e.target.closest('[data-open]');if(b){track('profile-open:sheet');openP(b.dataset.open)}};

/* шторка */
let sh=null;
const hd=document.getElementById('handle');
const shMin=()=>{const o=sheet.classList.contains('open');if(!o)return sheet.getBoundingClientRect().height;sheet.classList.add('drag');sheet.classList.remove('open');const h=sheet.getBoundingClientRect().height;sheet.classList.add('open');return h};
hd.addEventListener('pointerdown',e=>{sh={y:e.clientY,ly:e.clientY,lt:performance.now(),v:0,h:sheet.getBoundingClientRect().height,min:shMin(),moved:false};sheet.classList.add('drag');hd.setPointerCapture(e.pointerId)});
hd.addEventListener('pointermove',e=>{if(!sh)return;const dy=e.clientY-sh.y;if(Math.abs(dy)>5)sh.moved=true;
  const now=performance.now();sh.v=(e.clientY-sh.ly)/Math.max(1,now-sh.lt);sh.ly=e.clientY;sh.lt=now;
  sheet.style.height=Math.max(sh.min,Math.min(app.clientHeight*.9,sh.h-dy))+'px'});
const shEnd=e=>{if(!sh)return;const s0=sh;sh=null;let open;
  if(!s0.moved)open=!sheet.classList.contains('open');
  else if(s0.v<-.35)open=true;else if(s0.v>.35)open=false;
  else open=sheet.getBoundingClientRect().height>(s0.min+app.clientHeight*openFrac())/2;
  sheet.classList.remove('drag');void sheet.offsetHeight;sheet.style.height='';sheet.classList.toggle('open',open);track('sheet-'+(s0.moved?'drag':'tap')+'-'+(open?'open':'close'))};
hd.addEventListener('pointerup',shEnd);hd.addEventListener('pointercancel',shEnd);

/* перетягування між колами */
let drag=null;
const toU=e=>{const b=stage.getBoundingClientRect();return{x:(e.clientX-b.left)/b.width*1000,y:(e.clientY-b.top)/b.height*1000}};
const ringAt=({x,y})=>{const d=Math.hypot(x-500,y-500);return d<244?0:d<372?1:2};
const fullFor=(r,p)=>r!==p.ring&&S.people.filter(x=>x.ring===r).length>=RINGS[r].max;
stage.addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c)return;drag={c,id:c.dataset.id,sx:e.clientX,sy:e.clientY,moved:false};c.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{
  if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8)return;
  drag.moved=true;drag.c.classList.add('drag');const u=toU(e);drag.c.style.left=u.x/10+'%';drag.c.style.top=u.y/10+'%';
  const r=ringAt(u),p=S.people.find(x=>x.id===drag.id),bad=RINGS[r].hard&&fullFor(r,p);
  const out=Math.hypot(u.x-500,u.y-500)>480,dz=document.getElementById('dropout'),hot=out&&overDrop(e);
  dz.classList.toggle('on',out);dz.classList.toggle('hot',hot);drag.c.classList.toggle('out',hot);
  stage.querySelectorAll('.zone').forEach(z=>{const on=!out&&+z.dataset.r===r;z.classList.toggle('hot',on&&!bad);z.classList.toggle('full',on&&bad)});
});
function overDrop(e){const b=document.getElementById('dropout').getBoundingClientRect();return e.clientX>b.left-16&&e.clientX<b.right+16&&e.clientY>b.top-16&&e.clientY<b.bottom+16}
function hideDrop(){document.getElementById('dropout').classList.remove('on','hot')}
stage.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;const wasOut=document.getElementById('dropout').classList.contains('on');hideDrop();if(!d.moved){track('profile-open:map');openP(d.id);return}
  const p=S.people.find(x=>x.id===d.id),u=toU(e),r=ringAt(u);
  if(wasOut&&overDrop(e)){const i=S.people.indexOf(p);S.people.splice(i,1);save();track('delete-person:drop');renderMain();
    toast(`${p.name.split(' ')[0]} — прибрано з кола`,()=>{S.people.splice(Math.min(i,S.people.length),0,p);save();track('undo-delete');renderMain()});return}
  if(wasOut){renderMain();return}
  if(r!==p.ring&&!moveTo(p,r)){renderMain();return}
  const l=S.people.filter(x=>x.ring===p.ring);
  l.forEach(x=>{if(typeof x.ang!=='number'&&x!==p&&typeof lastAng[x.id]==='number')x.ang=lastAng[x.id]});
  p.ang=norm(Math.atan2(u.y-500,u.x-500)*180/Math.PI);
  const ang=placeRing(l,p.ring,p.id);l.forEach(x=>x.ang=ang[x.id]);save();track('drag-place');renderMain()});
stage.addEventListener('pointercancel',()=>{drag=null;hideDrop();renderMain()});
function moveTo(p,r){
  const c=S.people.filter(x=>x.ring===r).length;
  if(c>=RINGS[r].max&&RINGS[r].hard){toast(`У «${RINGS[r].n}» вже ${RINGS[r].max}. Спершу когось пересади.`);return false}
  p.ring=r;save();track('ring-move');toast(c>=RINGS[r].max?`У «${RINGS[r].n}» уже ${c+1} — можливо, варто зосередитись.`:`${p.name.split(' ')[0]} → ${RINGS[r].n}`);return true;
}
document.getElementById('fab').onclick=()=>{
  const r=[2,1,0].find(i=>S.people.filter(x=>x.ring===i).length<RINGS[i].max)??2;
  const p={id:'n'+Date.now(),name:'Нова людина',role:'',tag:'friend',ring:r,hue:Math.floor(Math.random()*360),notes:'',photo:'',ix:[]};
  S.people.push(p);save();track('add-person');renderMain(p.id);openP(p.id);setTimeout(()=>{const i=prof.querySelector('#pName');i?.focus();i?.select()},350)};

/* ---------- Профіль ---------- */
const prof=document.getElementById('prof');
let cur=null,delArm=false;
function openP(id){cur=S.people.find(p=>p.id===id);if(!cur)return;delArm=false;renderP();prof.scrollTop=0;prof.classList.add('open');sheet.classList.remove('open')}
function closeP(){prof.classList.remove('open');cur=null;renderMain()}
function knowHTML(p){const f=p.facts||{},rows=QB.filter(q=>f[q.k]&&factTxt(q,f[q.k]));
  return rows.length?`<ul class="know">${rows.map(q=>`<li><span>${esc({interests:'Захоплення',now:'Зараз у житті',bday:'День народження',food:'Любить',joy:'Порадує',dream:'Мріє',together:'Разом',avoid:'Уникати'}[q.k])}</span><b><button data-fk="${q.k}">${esc(factTxt(q,f[q.k]))}</button></b></li>`).join('')}</ul>`
    :`<p class="hint" style="text-align:left;margin:0">Поки нічого — 3 короткі питання, і буде з чого почати розмову</p>`}
function renderP(){
  const p=cur,v=strength(p),st=status(v),l=last(p),R=RINGS[p.ring],late=l===null||l>R.rh;
  const rh=l===null?'Контактів ще не було — саме час написати.':late?`Час вийти на зв'язок: ритм кола «${R.n}» — раз на ${R.rt}, а минуло ${l} дн.`:`У ритмі. Наступний контакт — протягом ${R.rh-l} дн.`;
  const ix=[...p.ix].sort((a,b)=>b.d.localeCompare(a.d));
  prof.innerHTML=`<div class="ph"><button class="back" id="pBack" aria-label="Назад">←</button><span>${esc(R.n)}</span><span style="width:44px"></span></div>
  <div class="pid"><span class="rg" id="pPh" style="--p:${v};--c:${st.c}" title="Змінити фото">${avH(p)}</span>
    <input id="pName" value="${esc(p.name)}" aria-label="Ім'я"><input id="pRole" class="role" value="${esc(p.role)}" placeholder="Хто ця людина для тебе" aria-label="Роль">
    <div class="st" style="color:${st.c}">${st.l} · ${v}%</div></div>
  <div class="cact">${['msg','call'].map(t=>`<button data-c="${t}">${IC[t]}${t==='msg'?'Написати':'Подзвонити'}</button>`).join('')}</div>
  ${p.ix.length?'':`<div class="seed"><b>Коли ви востаннє спілкувались?</b><div>${Object.entries(REC).map(([k,r])=>`<button class="rbtn r-${k}" data-seed="${k}"><i></i><span><b>${r.l}</b><small>${r.d}</small></span></button>`).join('')}</div></div>`}
  <div class="q4">${Object.entries(TYPES).map(([k,t])=>`<button data-q="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${t.i}</svg>${t.l}</button>`).join('')}</div>
  <p class="rhythm ${late?'late':''}">${esc(rh)}</p>
  <div class="meter"><i style="width:${v}%;background:${st.c}"></i></div>
  <details class="more"><summary>Записати з датою або нотаткою</summary>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
      <label class="pf"><span>Що було</span><select id="dT">${Object.entries(TYPES).map(([k,t])=>`<option value="${k}">${t.l}</option>`).join('')}</select></label>
      <label class="pf"><span>Коли</span><input type="date" id="dD" value="${today()}" max="${today()}"></label></div>
    <label class="pf"><span>Нотатка</span><input id="dN" placeholder="Про що говорили"></label>
    <button class="cta" id="dSave" style="margin-bottom:14px">Записати</button></details>
  <div class="ps"><h3>Коло</h3><div class="seg">${RINGS.map((r,i)=>`<button data-ring="${i}" class="${i===p.ring?'on':''}">${r.n}<small>${S.people.filter(x=>x.ring===i).length}/${r.max}</small></button>`).join('')}</div>
    <h3>Хто це</h3><div class="tags">${Object.entries(TAGS).map(([k,t])=>`<button data-tag="${k}" class="${k===p.tag?'on':''}">${t}</button>`).join('')}</div>
    <h3>Що я знаю</h3>${knowHTML(p)}
    <div class="kbtn"><button class="ghost" id="pQuiz">${Object.keys(p.facts||{}).length?'Доповнити · 3 питання':'Розповісти · 3 питання'}</button><button class="ghost" id="pIdeas">Ідеї для розмови й подарунку</button></div>
    <div class="ideas" id="pIdeaBox"></div>
    <h3>Контакти</h3><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><label class="pf"><span>Телефон</span><input id="pPhone" type="tel" inputmode="tel" placeholder="+380…" value="${esc(p.phone||'')}"></label><label class="pf"><span>Telegram</span><input id="pTg" placeholder="@нік" value="${esc(p.tg||'')}"></label></div>
    ${p.cname?`<p class="hint cl">Контакт у телефоні: <b>${esc(p.cname)}</b></p>`:''}
    ${CAN_PICK?`<button class="ghost wide" id="pPick">${p.cname?'Змінити контакт з телефона':'Вибрати з контактів телефона'}</button>`:''}
    <p class="hint cl">Без ніка Telegram відкриється за номером</p>
    <h3>Що важливо пам'ятати</h3><label class="pf"><textarea id="pNotes" placeholder="Інтереси, дати, про що запитати наступного разу">${esc(p.notes)}</textarea></label>
    <h3>Історія · ${p.ix.length}</h3><ul class="hist">${ix.length?ix.map(i=>`<li><div><b>${esc(TYPES[i.t]?.l||i.t)}</b>${i.n?`<p>${esc(i.n)}</p>`:''}</div><time>${fmt(i.d)}</time></li>`).join(''):'<li class="empty" style="display:block">Поки порожньо</li>'}</ul>
    <button class="del" id="pDel">${delArm?'Натисни ще раз, щоб видалити':'Прибрати з кола'}</button></div>`;
  const $=id=>prof.querySelector('#'+id);
  $('pBack').onclick=closeP;$('pPh').onclick=()=>document.getElementById('file').click();
  $('pName').oninput=e=>{p.name=e.target.value;save()};
  $('pRole').oninput=e=>{p.role=e.target.value;save()};
  $('pPhone').oninput=e=>{p.phone=e.target.value;if(p.cname){delete p.cname}save()};
  if($('pPick'))$('pPick').onclick=()=>pickContact(p,()=>{renderP();openPReturn()});$('pTg').oninput=e=>{p.tg=e.target.value;save()};
  prof.querySelectorAll('.cact [data-c]').forEach(b=>b.onclick=()=>openContact(p,b.dataset.c));
  $('pQuiz').onclick=()=>openQuiz(p);$('pIdeas').onclick=()=>showIdeas(p,$('pIdeaBox'));
  prof.querySelectorAll('[data-fk]').forEach(b=>b.onclick=()=>openQuiz(p,null,[b.dataset.fk]));
  let ne=false;$('pNotes').oninput=e=>{p.notes=e.target.value;save();if(!ne){ne=true;track('notes-edit')}};
  prof.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>logIx(p,b.dataset.q,today(),''));
  prof.querySelectorAll('[data-seed]').forEach(b=>b.onclick=()=>{p.ix=REC[b.dataset.seed].h.map(([t,a])=>({t,d:ago(a),n:''}));save();track('seed:'+b.dataset.seed);renderP();renderMain()});
  $('dSave').onclick=()=>{track('log-detail');logIx(p,$('dT').value,$('dD').value||today(),$('dN').value.trim())};
  prof.querySelectorAll('[data-ring]').forEach(b=>b.onclick=()=>{const r=+b.dataset.ring;if(r!==p.ring&&moveTo(p,r))renderP()});
  prof.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{p.tag=b.dataset.tag;save();track('tag:'+p.tag);renderP()});
  $('pDel').onclick=()=>{if(!delArm){delArm=true;renderP();return}S.people=S.people.filter(x=>x!==p);save();track('delete-person');closeP()};
}
function logIx(p,t,d,n){const it={t,d,n};p.ix.push(it);save();track('log:'+t);renderP();
  toast(`${TYPES[t].l==='Повідомл.'?'Повідомлення':TYPES[t].l} записано — зв'язок посилився`,()=>{p.ix=p.ix.filter(x=>x!==it);save();track('undo');if(cur===p)renderP();renderMain()})}
document.getElementById('file').onchange=e=>{
  const f=e.target.files[0];if(!f||!cur)return;const p=cur,img=new Image();
  img.onload=()=>{const c=document.createElement('canvas'),Z=200,m=Math.min(img.width,img.height);c.width=c.height=Z;
    c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,Z,Z);p.photo=c.toDataURL('image/jpeg',.82);URL.revokeObjectURL(img.src);save();track('photo');renderP()};
  img.src=URL.createObjectURL(f);e.target.value='';
};

/* ---------- Сповіщення ---------- */
let tt,undoFn=null;
const tB=document.getElementById('toastB');
tB.onclick=()=>{if(undoFn)undoFn();undoFn=null;document.getElementById('toast').classList.remove('on')};
function toast(m,undo){const t=document.getElementById('toast');document.getElementById('toastT').textContent=m;undoFn=undo||null;tB.hidden=!undo;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>{t.classList.remove('on');undoFn=null},undo?4500:2800)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur)closeP()});

document.getElementById('themeBtn').onclick=()=>{S.theme=S.theme==='light'?'dark':'light';save();applyTheme();track('theme:'+S.theme)};
/* ========== Тестовий тиждень: збереження в акаунті й анонімна статистика ========== */
const BUILD='test-2';
let DB=null,UID=null,OWNER=false,remoteReady=false,remoteSaveT=null,remoteSaving=false,remoteDirty=false,canWrite=true;
function queueRemote(){if(!DB||!UID||!remoteReady||!canWrite)return;remoteDirty=true;clearTimeout(remoteSaveT);remoteSaveT=setTimeout(flushRemote,1200)}
async function flushRemote(){if(remoteSaving||!remoteDirty||!DB)return;remoteSaving=true;remoteDirty=false;
  try{const c=JSON.parse(JSON.stringify(S));c.people=(c.people||[]).map(p=>({...p,photo:''}));await DB.doc(`data/users/${UID}/state`).set(c)}
  catch(e){if(e&&e.code==='invalid_argument'){canWrite=false;showLocalNote()}else remoteDirty=true}
  remoteSaving=false;if(remoteDirty)setTimeout(flushRemote,3000)}
function applyRemote(r){const photos={};(S.people||[]).forEach(p=>{if(p.photo)photos[p.id]=p.photo});
  S=JSON.parse(JSON.stringify(r));S.people=(S.people||[]).map(p=>({...p,photo:photos[p.id]||''}));
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  applyTheme();applyAB();
  if(!S.consent)showConsent();
  if(S.onboarded){if(app.dataset.view!=='main')showMain();else renderMain()}else if(app.dataset.view==='main')startOb()}
function showLocalNote(){if(HOSTED||showLocalNote.done)return;showLocalNote.done=true;toast('Дані зберігаються лише на цьому пристрої')}

/* ---------- статистика ---------- */
const TKEY='moie-kolo-test.tel';
let TEL={};try{TEL=JSON.parse(localStorage.getItem(TKEY))||{}}catch(e){}
const telDirty=new Set();let telSaving=false;
function tday(){const k=today();if(!TEL[k])TEL[k]={date:k,build:BUILD,ev:{},ctl:{},heat:{},dead:{},rage:{},sessions:[],ms:{},fb:[]};return TEL[k]}
function tsave(){if(HOSTED)return;try{localStorage.setItem(TKEY,JSON.stringify(TEL))}catch(e){}}
function track(name,n){const d=tday();d.ev[name]=(d.ev[name]||0)+(n===undefined?1:n);telDirty.add(d.date);tsave()}
function snapState(){const ps=S.people||[],v=ps.map(strength);
  return{onboarded:!!S.onboarded,rings:[0,1,2].map(r=>ps.filter(p=>p.ring===r).length),strong:v.filter(x=>x>=60).length,mid:v.filter(x=>x>=25&&x<60).length,weak:v.filter(x=>x<25).length,
    ix:ps.reduce((s,p)=>s+p.ix.length,0),style:S.style||'bat',theme:S.theme||'dark',names:!!S.names,manual:ps.filter(p=>typeof p.ang==='number').length,photos:ps.filter(p=>p.photo).length}}
function curScreen(){
  const cs=document.getElementById('consent');if(cs&&cs.classList.contains('on'))return 'consent';
  if(rsh.classList.contains('on'))return rsh.dataset.kind||'sheet';
  if(dash.classList.contains('open'))return 'dashboard';
  if(prof.classList.contains('open'))return 'profile';
  if(app.dataset.view==='ob')return 'ob'+(step+1);
  if(abp.classList.contains('on'))return 'ab';
  if(menu.classList.contains('on'))return 'menu';
  return sheet.classList.contains('open')?'main+sheet':'main'}
function ctlKey(el){if(el.id)return '#'+el.id;
  for(const a of ['q','sty','m','seed','rec','tag','ring','tab','abv','fbm','sv','sc','ptag'])if(el.dataset&&el.dataset[a]!==undefined)return a+':'+el.dataset[a];
  if(el.dataset&&el.dataset.open)return 'open-person';if(el.classList.contains('card'))return 'person';if(el.classList.contains('slot'))return 'slot';
  return typeof el.className==='string'&&el.className?el.className.split(' ')[0]:el.tagName.toLowerCase()}
let lastTaps=[];
app.addEventListener('pointerdown',e=>{
  const r=app.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||x>1||y<0||y>1)return;
  const scr=curScreen(),d=tday(),cell=Math.min(19,Math.floor(x*20))+'_'+Math.min(39,Math.floor(y*40));
  (d.heat[scr]=d.heat[scr]||{})[cell]=(d.heat[scr][cell]||0)+1;
  const el=e.target.closest('button,a,input,textarea,select,label,.card,[data-open],.handle,.slot,summary');
  const key=scr+' › '+(el?ctlKey(el):'порожнє місце');
  d.ctl[key]=(d.ctl[key]||0)+1;
  if(!el)(d.dead[scr]=d.dead[scr]||{})[cell]=(d.dead[scr][cell]||0)+1;
  const now=performance.now();lastTaps=lastTaps.filter(t=>now-t.t<900&&Math.hypot(t.x-e.clientX,t.y-e.clientY)<40);lastTaps.push({t:now,x:e.clientX,y:e.clientY});
  if(lastTaps.length>=3){d.rage[key]=(d.rage[key]||0)+1;lastTaps=[]}
  telDirty.add(d.date);tsave()},true);
let sesStart=Date.now(),sesOpen=true;
setInterval(()=>{if(document.visibilityState==='visible'){const d=tday(),s=curScreen();d.ms[s]=(d.ms[s]||0)+5000;telDirty.add(d.date)}},5000);
function endSession(){if(!sesOpen)return;sesOpen=false;const sec=Math.round((Date.now()-sesStart)/1000);if(sec>2){const d=tday(),t=new Date(sesStart);
  d.sessions.push({at:String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'),sec});telDirty.add(d.date);tsave()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){endSession();flushTel()}else{sesStart=Date.now();sesOpen=true;track('app-resume')}});
window.addEventListener('pagehide',()=>{endSession();flushTel()});
async function flushTel(){if(!DB||!UID||telSaving||!telDirty.size||!canWrite)return;telSaving=true;const dates=[...telDirty];telDirty.clear();
  for(const k of dates){const d=TEL[k];if(!d)continue;d.snap=snapState();
    try{await DB.doc(`telemetry/${UID}/days/${k}`).set(JSON.parse(JSON.stringify(d)))}catch(e){if(e&&e.code==='invalid_argument'){canWrite=false;break}telDirty.add(k)}}
  telSaving=false}
setInterval(flushTel,30000);
function addMaps(a,b){for(const k in b){const v=b[k];if(v&&typeof v==='object'&&!Array.isArray(v)){a[k]=a[k]||{};addMaps(a[k],v)}else if(typeof v==='number')a[k]=(a[k]||0)+v}}
async function telInit(){
  const prf=DB.doc(`telemetry/${UID}`);
  try{const ps=await prf.get();const old=ps.exists?ps.data():{};
    await prf.set({...old,startedAt:old.startedAt||S.consent||Date.now(),lastSeen:Date.now(),build:BUILD,screen:`${innerWidth}x${innerHeight}`,
      touch:matchMedia('(pointer: coarse)').matches,dark:matchMedia('(prefers-color-scheme: dark)').matches,ua:navigator.userAgent.slice(0,140)})}catch(e){if(e&&e.code==='invalid_argument')canWrite=false}
  const k=today();
  try{const s=await DB.doc(`telemetry/${UID}/days/${k}`).get();
    if(s.exists&&!s.metadata.fromCache){const sv=s.data(),loc=tday();
      if(!loc.merged){const m=JSON.parse(JSON.stringify(sv));addMaps(m.ev=m.ev||{},loc.ev);addMaps(m.ctl=m.ctl||{},loc.ctl);addMaps(m.heat=m.heat||{},loc.heat);addMaps(m.dead=m.dead||{},loc.dead);addMaps(m.rage=m.rage||{},loc.rage);addMaps(m.ms=m.ms||{},loc.ms);
        m.sessions=[...(m.sessions||[]),...loc.sessions];m.fb=[...(m.fb||[]),...loc.fb];m.merged=true;TEL[k]=m;tsave()}}}catch(e){}
  tday().merged=true;telDirty.add(k);flushTel()}
(async()=>{
  if(typeof claude==='undefined'||!claude.use){showLocalNote();return}
  const db=await claude.use('db');const user=await claude.use('user');if(!db||!user){showLocalNote();return}
  let id=null;try{id=await user.id()}catch(e){}if(!id){showLocalNote();return}
  DB=db;UID=id;try{OWNER=!!(await user.isOwner())}catch(e){}
  if(OWNER)document.getElementById('menuDash').hidden=false;
  try{const w=await user.can('data.write');if(w===false)canWrite=false}catch(e){}
  const ref=db.doc(`data/users/${id}/state`);let done=false;
  const tm=setTimeout(()=>{if(!done)toast('Не вдається з\'єднатися — зміни збережено на пристрої')},10000);
  const un=ref.onSnapshot(snap=>{if(done||snap.metadata.fromCache)return;done=true;clearTimeout(tm);un();remoteReady=true;
      if(snap.exists){const r=snap.data();if((r.savedAt||0)>=(S.savedAt||0))applyRemote(r);else queueRemote()}else if(S.onboarded||S.consent)queueRemote();
      if(!canWrite)showLocalNote();telInit()},
    err=>{clearTimeout(tm);showLocalNote()});
})();

/* ---------- згода, день тесту, відгук, опитування ---------- */
function showConsent(){const c=document.getElementById('consent');c.classList.add('on')}
document.getElementById('consentGo').onclick=()=>{S.consent=Date.now();save();document.getElementById('consent').classList.remove('on');track('consent');
  if(DB&&UID&&canWrite)DB.doc(`telemetry/${UID}`).get().then(s=>{const o=s.exists?s.data():{};if(!o.startedAt)return DB.doc(`telemetry/${UID}`).set({...o,startedAt:S.consent})}).catch(()=>{})};
const testDay=()=>{if(!S.consent)return 1;const a=new Date(S.consent);a.setHours(0,0,0,0);const n=new Date();n.setHours(0,0,0,0);return Math.round((n-a)/864e5)+1};
function openFeedback(){const from=curScreen();rsh.dataset.kind='feedback';let mood='';
  rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><b>Що скажеш?</b><p>Пиши будь-що: що незручно, що сподобалось, чого бракує. Це побачить автор тесту.</p>
    <div class="tagrow">${[['good','Подобається'],['meh','Так собі'],['bad','Незручно']].map(([k,l])=>`<button data-fbm="${k}">${l}</button>`).join('')}</div>
    <textarea class="fbt" id="fbText" rows="4" placeholder="Наприклад: не зрозумів, як змінити коло"></textarea>
    <button class="cta" id="fbSend" style="margin-top:10px">Надіслати</button><button class="link" data-x>Скасувати</button></div>`;
  rsh.classList.add('on');
  rsh.onclick=e=>{const m=e.target.closest('[data-fbm]');if(m){mood=m.dataset.fbm;rsh.querySelectorAll('[data-fbm]').forEach(b=>b.classList.toggle('on',b===m));return}
    if(e.target.closest('#fbSend')){const t=rsh.querySelector('#fbText').value.trim();if(!t&&!mood){toast('Обери оцінку або напиши кілька слів');return}
      const d=tday(),n=new Date();d.fb.push({at:String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'),screen:from,mood,text:t.slice(0,2000)});
      telDirty.add(d.date);tsave();track('feedback');flushTel();rsh.classList.remove('on');toast('Дякую! Відгук збережено');return}
    if(e.target.closest('[data-x]'))rsh.classList.remove('on')}}
const SURVEY_USEFUL=['Мапа кіл','Вигляд зв\'язків','Потребують уваги','Швидкий запис','Підказка ритму','Знайомство'];
function openSurvey(){rsh.dataset.kind='survey';const a={help:0,useful:[],would:'',hard:''};
  const draw=()=>{rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc tall"><b>Підсумок тижня</b><p>4 короткі питання — вони найважливіші для покращення.</p>
    <div class="sq"><span>1. Наскільки застосунок допоміг не забувати про важливих людей?</span><div class="scale">${[1,2,3,4,5].map(n=>`<button data-sv="help:${n}" class="${a.help===n?'on':''}">${n}</button>`).join('')}</div><small class="scl"><i>зовсім ні</i><i>дуже</i></small></div>
    <div class="sq"><span>2. Що було найкориснішим?</span><div class="tagrow wrap">${SURVEY_USEFUL.map(u=>`<button data-sv="useful:${esc(u)}" class="${a.useful.includes(u)?'on':''}">${esc(u)}</button>`).join('')}</div></div>
    <div class="sq"><span>3. Що заважало або чого бракувало?</span><textarea class="fbt" id="svHard" rows="3">${esc(a.hard)}</textarea></div>
    <div class="sq"><span>4. Чи користувався б далі?</span><div class="tagrow">${['Так','Можливо','Ні'].map(w=>`<button data-sv="would:${w}" class="${a.would===w?'on':''}">${w}</button>`).join('')}</div></div>
    <button class="cta" id="svSend">Надіслати</button><button class="link" data-x>Пізніше</button></div>`};
  draw();rsh.classList.add('on');
  rsh.onclick=e=>{const b=e.target.closest('[data-sv]');if(b){a.hard=rsh.querySelector('#svHard').value;const[k,v]=b.dataset.sv.split(/:(.*)/s);
      if(k==='help')a.help=+v;else if(k==='would')a.would=v;else{const i=a.useful.indexOf(v);i<0?a.useful.push(v):a.useful.splice(i,1)}draw();return}
    if(e.target.closest('#svSend')){a.hard=rsh.querySelector('#svHard').value.trim().slice(0,2000);if(!a.help){toast('Відповідай хоча б на перше питання');return}
      S.survey=true;save();track('survey');
      if(DB&&UID&&canWrite)DB.doc(`telemetry/${UID}`).get().then(s=>DB.doc(`telemetry/${UID}`).set({...(s.exists?s.data():{}),survey:{...a,day:testDay(),at:Date.now()}})).catch(()=>{});
      rsh.classList.remove('on');toast('Дякую за тест!');return}
    if(e.target.closest('[data-x]'))rsh.classList.remove('on')}}

/* ---------- аналітика для власника ---------- */
const dash=document.getElementById('dash');let DASH=[],dashScr='';
const FEAT={'app-open':'Відкриття застосунку','app-resume':'Повернення в застосунок','consent':'Прийняли умови тесту','ob-complete':'Завершили знайомство','ob-add':'Знайомство: додано людину',
  'ob-nav:btn':'Знайомство: кнопка «Далі»','ob-nav:tap':'Знайомство: дотик ліворуч/праворуч','ob-nav:swipe':'Знайомство: свайп','ob-pause':'Знайомство: пауза утриманням',
  'log:meet':'Запис: зустріч','log:act':'Запис: справа','log:call':'Запис: дзвінок','log:msg':'Запис: повідомлення','log-detail':'Запис з датою/нотаткою','undo':'Скасування запису','delete-person:drop':'Прибрано перетягуванням','undo-delete':'Скасування прибирання',
  'profile-open:map':'Профіль з мапи','profile-open:sheet':'Профіль зі шторки','ring-move':'Переміщення в інше коло','drag-place':'Ручне розміщення на мапі',
  'sheet-tap-open':'Шторка: відкрито дотиком','sheet-drag-open':'Шторка: відкрито пальцем','sheet-tap-close':'Шторка: закрито дотиком','sheet-drag-close':'Шторка: закрито пальцем',
  'style:syn':'Вигляд: синапси','style:thread':'Вигляд: нитка','style:bat':'Вигляд: заряд','theme:light':'Тема: світла','theme:dark':'Тема: темна','names:on':'Імена: увімкнено','names:off':'Імена: вимкнено',
  'add-person':'Нова людина (+)','delete-person':'Видалення людини','photo':'Завантаження фото','notes-edit':'Редагування нотаток','feedback':'Відгук','survey':'Опитування',
  'menu:auto':'Розставити автоматично','menu:ob':'Знайомство знову','menu:fb':'Відгук з меню','menu:survey':'Опитування з меню','menu:dash':'Аналітика'};
const featL=k=>FEAT[k]||(k.startsWith('seed:')?'Нова людина: '+(REC[k.slice(5)]?.l||k):k.startsWith('tag:')?'Мітка: '+(TAGS[k.slice(4)]||k):k.startsWith('ob-view:')?'Знайомство: слайд '+k.slice(8):k.startsWith('ob-rec:')?'Знайомство: «'+(REC[k.slice(7)]?.l||k)+'»':k.startsWith('ob-style:')?'Знайомство: вигляд '+k.slice(9):k);
async function openDash(){dash.innerHTML='<div class="ph"><button class="back" id="dBack" aria-label="Назад">←</button><span>Аналітика тесту</span><span style="width:44px"></span></div><p class="empty">Завантажую…</p>';
  dash.classList.add('open');dash.scrollTop=0;dash.querySelector('#dBack').onclick=()=>dash.classList.remove('open');
  try{await flushTel();const ps=await DB.collection('telemetry').get();const parts=[];
    for(const d of ps.docs){const days=await DB.collection(`telemetry/${d.id}/days`).get();parts.push({id:d.id,p:d.data()||{},days:days.docs.map(x=>x.data()).filter(Boolean)})}
    parts.sort((a,b)=>(a.p.startedAt||0)-(b.p.startedAt||0));let n=0;parts.forEach(x=>x.label=x.id===UID?'Ти':'Учасник '+(++n));DASH=parts;renderDash()}
  catch(e){dash.querySelector('.empty').textContent='Не вдалося завантажити дані. Спробуй пізніше.'}}
function sumOf(o,f){let s=0;for(const k in o)if(!f||f(k))s+=o[k];return s}
function renderDash(){const P=DASH;
  const all={ev:{},ctl:{},heat:{},dead:{},rage:{},ms:{}};const fbs=[];
  P.forEach(x=>x.days.forEach(d=>{['ev','ctl','heat','dead','rage','ms'].forEach(k=>addMaps(all[k],d[k]||{}));(d.fb||[]).forEach(f=>fbs.push({...f,who:x.label,date:d.date}))}));
  const sess=P.reduce((s,x)=>s+x.days.reduce((a,d)=>a+(d.sessions||[]).length,0),0),mins=Math.round(sumOf(all.ms)/60000),logs=sumOf(all.ev,k=>k.startsWith('log:'));
  const pcard=x=>{const st=x.p.startedAt?new Date(x.p.startedAt):null;st&&st.setHours(0,0,0,0);
    const cols=Array.from({length:7},(_,i)=>{if(!st)return{l:0,s:0};const t=new Date(st);t.setDate(t.getDate()+i);const d=x.days.find(y=>y.date===ds(t));return{l:d?sumOf(d.ev||{},k=>k.startsWith('log:')):0,s:d?(d.sessions||[]).length:0,on:!!d}});
    const mx=Math.max(1,...cols.map(c=>c.l));const last=x.days.map(d=>d.snap).filter(Boolean).pop()||{};
    const ss=x.days.reduce((a,d)=>a+(d.sessions||[]).length,0),mm=Math.round(x.days.reduce((a,d)=>a+sumOf(d.ms||{}),0)/60000);
    return `<div class="dcard"><div class="dh"><b>${esc(x.label)}</b><small>${x.days.length} дн. активності · ${ss} сесій · ${mm} хв</small></div>
      <div class="bars7">${cols.map((c,i)=>`<div><i style="height:${c.on?Math.max(6,c.l/mx*100):3}%;${c.on?'':'opacity:.25'}"></i><span>${c.l||''}</span><small>Д${i+1}</small></div>`).join('')}</div>
      <p class="dmeta">Записів взаємодій по днях · у колах ${(last.rings||[0,0,0]).join(' / ')} · міцних ${last.strong??'—'}, слабшають ${last.mid??'—'}, під загрозою ${last.weak??'—'} · вигляд «${esc(STYLES.find(s=>s.k===last.style)?.l||'—')}» · тема ${last.theme==='light'?'світла':'темна'}${x.p.survey?' · опитування ✓':''}</p></div>`};
  const top=(o,n,lab,keep)=>{let a=Object.entries(o);if(!keep)a=a.sort((x,y)=>y[1]-x[1]);a=a.slice(0,n),mx=Math.max(1,...a.map(z=>z[1]));
    return a.length?a.map(([k,v])=>`<div class="frow"><span>${esc(lab?lab(k):k)}</span><i style="width:${v/mx*100}%"></i><b>${v}</b></div>`).join(''):'<p class="empty">Поки немає даних</p>'};
  const scrs=Object.keys(all.heat).sort((a,b)=>sumOf(all.heat[b])-sumOf(all.heat[a]));if(!scrs.includes(dashScr))dashScr=scrs[0]||'';
  const unused=Object.keys(FEAT).filter(k=>!all.ev[k]&&!['menu:dash','consent'].includes(k));
  const svs=P.filter(x=>x.p.survey);
  dash.innerHTML=`<div class="ph"><button class="back" id="dBack" aria-label="Назад">←</button><span>Аналітика тесту</span><button class="ib" id="dCopy" title="Скопіювати дані">⧉</button></div>
  <div class="kpis"><div><b>${P.length}</b><small>учасників</small></div><div><b>${sess}</b><small>сесій</small></div><div><b>${mins}</b><small>хвилин</small></div><div><b>${logs}</b><small>записів</small></div></div>
  <h3 class="dt">Учасники</h3>${P.map(pcard).join('')||'<p class="empty">Ще ніхто не почав</p>'}
  <h3 class="dt">Теплова карта дотиків</h3><div class="tagrow wrap">${scrs.map(s=>`<button data-sc="${esc(s)}" class="${s===dashScr?'on':''}">${esc(SCRN[s]||s)}</button>`).join('')}</div>
  <div class="heatw"><canvas id="heat" width="440" height="880"></canvas><p class="dmeta">Червоне — куди натискали; сині крапки — дотики в місця, де нічого не відбувається (люди чекали реакції).</p></div>
  <h3 class="dt">Що натискали найчастіше</h3>${top(Object.fromEntries(Object.entries(all.ctl).filter(([k])=>k.startsWith(dashScr+' › ')).map(([k,v])=>[k.split(' › ')[1],v])),12)}
  <h3 class="dt">Функції</h3>${top(all.ev,30,featL)}
  ${unused.length?`<p class="dmeta"><b>Жодного разу не використали:</b> ${unused.map(k=>esc(featL(k))).join(', ')}</p>`:''}
  <h3 class="dt">Час на екранах</h3>${top(Object.fromEntries(Object.entries(all.ms).map(([k,v])=>[k,Math.round(v/60000*10)/10])),12,k=>SCRN[k]||k).replace(/<b>([\d.]+)<\/b>/g,'<b>$1 хв</b>')}
  <h3 class="dt">Роздратовані дотики</h3><p class="dmeta">3+ швидкі дотики в одне місце — ознака, що щось не працює як очікували.</p>${top(all.rage,10)}
  <h3 class="dt">Знайомство: воронка</h3>${top(Object.fromEntries([1,2,3,4,5].map(i=>['Слайд '+i,all.ev['ob-view:'+i]||0]).concat([['Завершили',all.ev['ob-complete']||0]])),10,null,true)}
  <h3 class="dt">Відгуки · ${fbs.length}</h3>${fbs.map(f=>`<div class="fbi"><small>${esc(f.who)} · ${esc(f.date)} ${esc(f.at||'')} · ${esc(SCRN[f.screen]||f.screen||'')}${f.mood?` · <em class="m-${esc(f.mood)}">${{good:'подобається',meh:'так собі',bad:'незручно'}[f.mood]||''}</em>`:''}</small><p>${esc(f.text||'—')}</p></div>`).join('')||'<p class="empty">Поки немає</p>'}
  <h3 class="dt">Опитування · ${svs.length}</h3>${svs.map(x=>{const s=x.p.survey;return `<div class="fbi"><small>${esc(x.label)} · день ${s.day||'?'}</small><p>Допомогло: <b>${s.help}/5</b> · Далі: <b>${esc(s.would||'—')}</b><br>Корисне: ${esc((s.useful||[]).join(', ')||'—')}<br>Заважало: ${esc(s.hard||'—')}</p></div>`}).join('')||'<p class="empty">Поки немає</p>'}
  <p class="dmeta" style="margin-top:18px">Імена людей і нотатки учасників сюди не потрапляють.</p>`;
  dash.querySelector('#dBack').onclick=()=>dash.classList.remove('open');
  dash.querySelector('#dCopy').onclick=()=>{navigator.clipboard.writeText(JSON.stringify(DASH.map(x=>({label:x.label,profile:{...x.p,ua:undefined},days:x.days})),null,1)).then(()=>toast('Дані скопійовано — можна вставити в чат з Claude')).catch(()=>toast('Не вдалося скопіювати'))};
  dash.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{dashScr=b.dataset.sc;renderDash()});
  drawHeat(all.heat[dashScr]||{},all.dead[dashScr]||{})}
const SCRN={main:'Мапа','main+sheet':'Мапа + шторка',profile:'Профіль',menu:'Меню',ob1:'Знайомство 1',ob2:'Знайомство 2',ob3:'Знайомство 3',ob4:'Знайомство 4',ob5:'Знайомство 5','add-person':'Нова людина',feedback:'Відгук',survey:'Опитування',consent:'Умови тесту',dashboard:'Аналітика',ab:'A/B',sheet:'Шторка'};
function drawHeat(h,dd){const c=dash.querySelector('#heat');if(!c)return;const g=c.getContext('2d'),W=c.width,H=c.height,cw=W/20,ch=H/40;
  const cs=getComputedStyle(document.documentElement);g.fillStyle=cs.getPropertyValue('--bg2').trim()||'#131b21';g.fillRect(0,0,W,H);
  g.strokeStyle=cs.getPropertyValue('--line').trim()||'#24323b';g.lineWidth=1;for(let i=1;i<10;i++){g.beginPath();g.moveTo(0,H*i/10);g.lineTo(W,H*i/10);g.stroke()}
  const mx=Math.max(1,...Object.values(h));
  for(const k in h){const[x,y]=k.split('_').map(Number),v=h[k]/mx,cx=(x+.5)*cw,cy=(y+.5)*ch,r=cw*1.9;
    const gr=g.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,`rgba(255,${Math.round(200-150*v)},40,${.25+.6*v})`);gr.addColorStop(1,'rgba(255,80,40,0)');g.fillStyle=gr;g.fillRect(cx-r,cy-r,r*2,r*2)}
  g.fillStyle='rgba(80,150,255,.9)';for(const k in dd){const[x,y]=k.split('_').map(Number);g.beginPath();g.arc((x+.5)*cw,(y+.5)*ch,Math.min(10,3+dd[k]),0,7);g.fill()}}

/* ========== Людина тижня · питання про людину · ідеї · підсумок тижня ========== */
const firstN=p=>String(p.name||'').trim().split(/\s+/)[0]||'ця людина';
const parseD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(s,n)=>{const x=parseD(s);x.setDate(x.getDate()+n);return ds(x)};
const ddiff=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const weekKey=()=>{const x=new Date();x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return ds(x)};
const strengthAt=(p,date)=>{const tau=p.tag==='family'?120:60;return Math.min(100,Math.round(p.ix.filter(i=>i.d<=date).reduce((s,i)=>s+(TYPES[i.t]?.w||0)*Math.exp(-ddiff(i.d,date)/tau),0)))};
const IC={msg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  call:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'};
Object.assign(SCRN,{week:'Людина тижня',contact:'Зв\'язатися',quiz:'Питання про людину',summary:'Підсумок тижня'});
Object.assign(FEAT,{'week-open':'Відкрили «Людину тижня»','week-swap':'Обрали іншу людину тижня','contact-open:msg':'Кнопка «Написати»','contact-open:call':'Кнопка «Подзвонити»',
  'contact:tg':'Зв\'язок через Telegram','contact:viber':'Зв\'язок через Viber','contact:wa':'Зв\'язок через WhatsApp','contact:sms':'Зв\'язок через SMS','contact:tel':'Дзвінок з телефону','contact:viber-call':'Дзвінок у Viber','contact:other':'«Вже зв\'язався іншим способом»',
  'contact-save':'Збережено контакт','contact-pick':'Вибрано з контактів телефона','quiz-start':'Почали питання про людину','quiz-answer':'Відповідь про людину','quiz-skip':'«Не знаю» в питаннях','quiz-done':'Завершили питання про людину',
  'ideas:ai':'Ідеї від Claude','ideas:rule':'Ідеї без Claude','summary:auto':'Підсумок тижня (сам)','summary:menu':'Підсумок тижня (з меню)','week-done':'Людина тижня: все зроблено'});

/* ---- Людина тижня: одна людина на тиждень, кому найбільше бракує уваги ---- */
function pickWeek(skip=[]){const c=S.people.filter(p=>!skip.includes(p.id));if(!c.length)return null;
  const sc=p=>{const l=last(p);return (l===null?400:l)/RINGS[p.ring].rh*[1.5,1.2,1][p.ring]+(Object.keys(p.facts||{}).length<3?.15:0)};
  return c.sort((a,b)=>sc(b)-sc(a))[0].id}
function ensureWeek(){const k=weekKey();
  if(!S.week||S.week.k!==k){const prev=S.week;S.weekLog=S.weekLog||{};
    if(prev&&prev.k){S.weekLog[prev.k]={id:prev.id,contact:!!prev.contact,quiz:!!prev.quiz};S.sumDue=prev.k}
    else if(S.consent&&S.consent<parseD(k).getTime()){const pk=addD(k,-7);if(S.people.some(p=>p.ix.some(i=>i.d>=pk&&i.d<k)))S.sumDue=pk}
    S.week={k,id:pickWeek(),skip:[],contact:false,quiz:false};save()}
  if(S.week.id&&!S.people.some(p=>p.id===S.week.id)){S.week.id=pickWeek(S.week.skip);save()}
  if(!S.week.id&&S.people.length){S.week.id=pickWeek(S.week.skip);save()}
  return S.week}
const weekP=()=>{const w=ensureWeek();return S.people.find(p=>p.id===w.id)||null};
function weekWhy(p){const l=last(p),R=RINGS[p.ring];return l===null?'ви ще не спілкувались':l>R.rh?`не спілкувались ${l} дн.`:'варто підтримати зв\'язок'}
function renderWeekCard(){const el=document.getElementById('wk');const p=S.people.length?weekP():null;if(!p){el.hidden=true;return}el.hidden=false;
  const w=S.week,done=w.contact&&w.quiz;
  el.innerHTML=`${avH(p)}<span><small>Людина тижня</small><b>${esc(firstN(p))}</b></span><em class="${done?'ok':''}">${done?'✓ готово':w.contact?'✓ на зв\'язку':esc(weekWhy(p))}</em>`}
function openWeek(){const p=weekP();if(!p)return;rsh.dataset.kind='week';track('week-open');const w=S.week;
  rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc tall wks"><span class="rav">${avH(p)}</span><b>${esc(p.name)}</b><p>Людина тижня · ${esc(weekWhy(p))}</p>
    <div class="cact">${['msg','call'].map(t=>`<button data-c="${t}">${IC[t]}${t==='msg'?'Написати':'Подзвонити'}</button>`).join('')}</div>
    <button class="rbtn wq ${w.quiz?'done':''}" data-w="quiz"><i></i><span><b>${w.quiz?'Ти вже розповів':'Розкажи більше · 3 питання'}</b><small>${w.quiz?'Можна доповнити будь-коли в профілі':'Щоб потім легко знайти тему для розмови чи подарунок'}</small></span></button>
    <button class="rbtn wi" data-w="ideas"><i></i><span><b>Про що поговорити й що подарувати</b><small>Ідеї з того, що ти знаєш</small></span></button>
    <div class="ideas" id="wIdeas"></div>
    <button class="link" data-w="swap">Обрати іншу людину</button></div>`;
  rsh.classList.add('on');
  rsh.onclick=e=>{const c=e.target.closest('[data-c]');if(c){openContact(p,c.dataset.c,openWeek);return}
    const b=e.target.closest('[data-w]');if(b){const a=b.dataset.w;
      if(a==='quiz')openQuiz(p,openWeek);
      else if(a==='ideas')showIdeas(p,rsh.querySelector('#wIdeas'));
      else if(a==='swap'){w.skip.push(p.id);if(w.skip.length>=S.people.length)w.skip=[p.id];w.id=pickWeek(w.skip);w.contact=false;w.quiz=false;save();track('week-swap');renderWeekCard();openWeek()}
      return}
    if(e.target.closest('[data-x]')){rsh.classList.remove('on');renderWeekCard()}}}

/* ---- Написати / Подзвонити: відкриває месенджер і сам записує контакт ---- */
const phN=s=>String(s||'').replace(/[^\d+]/g,'');
const tgN=s=>String(s||'').trim().replace(/^@/,'').replace(/^https?:\/\/t\.me\//,'').replace(/[^\w]/g,'');
function contactWays(p,t){const ph=phN(p.phone),tg=tgN(p.tg),o=[];
  if(t==='msg'){if(tg||ph)o.push(['tg','Telegram',tg?`https://t.me/${tg}`:`https://t.me/${ph.startsWith('+')?ph:'+'+ph}`]);
    if(ph){o.push(['viber','Viber',`viber://chat?number=${encodeURIComponent(ph.startsWith('+')?ph:'+'+ph)}`]);o.push(['wa','WhatsApp',`https://wa.me/${ph.replace(/\D/g,'')}`]);o.push(['sms','SMS',`sms:${ph}`])}}
  else if(ph){o.push(['tel','Телефон',`tel:${ph}`]);o.push(['viber-call','Viber',`viber://call?number=${encodeURIComponent(ph.startsWith('+')?ph:'+'+ph)}`])}
  const pv=p.via&&p.via[t];if(pv)o.sort((a,b)=>(b[0]===pv)-(a[0]===pv));return o}
function openContact(p,t,back){rsh.dataset.kind='contact';track('contact-open:'+t);let edit=false;
  const draw=()=>{const o=contactWays(p,t),need=!o.length||edit;
    rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><span class="rav">${avH(p)}</span><b>${esc(p.name)}</b>
      ${need?`<p>${o.length?'Зміни контакти':'Додай контакт — далі все в один дотик'}</p>
        ${CAN_PICK?'<button class="ghost wide" data-pick>Вибрати з контактів телефона</button>':''}
        <label class="pf"><span>Телефон</span><input id="cPh" type="tel" inputmode="tel" placeholder="+380…" value="${esc(p.phone||'')}"></label>
        ${t==='msg'?`<label class="pf"><span>Telegram</span><input id="cTg" placeholder="@нік" value="${esc(p.tg||'')}"></label>`:''}
        <button class="cta" id="cSave">Зберегти</button>`
      :`<p>${t==='msg'?'Де написати?':'Як подзвонити?'} Контакт запишеться сам</p><div class="ways">${o.map(([k,l,u])=>`<a href="${esc(u)}" target="${HOSTED&&!u.startsWith('http')?'_self':'_blank'}" rel="noopener" data-via="${k}">${l}</a>`).join('')}</div>
        <button class="link" data-other>Вже зв'язався іншим способом</button><button class="link" data-edit>Змінити контакти</button>`}
      <button class="link" data-x>Назад</button></div>`};
  draw();rsh.classList.add('on');
  rsh.onclick=e=>{const a=e.target.closest('[data-via]');if(a){contactDone(p,t,a.dataset.via,true);return}
    if(e.target.closest('[data-other]')){contactDone(p,t,'other',false);return}
    if(e.target.closest('[data-edit]')){edit=true;draw();return}
    if(e.target.closest('[data-pick]')){pickContact(p,()=>openContact(p,t,back));return}
    if(e.target.closest('#cSave')){const ph=rsh.querySelector('#cPh').value.trim(),tg=rsh.querySelector('#cTg')?.value.trim();
      if(!phN(ph)&&!tgN(tg??p.tg)){toast('Впиши телефон або нік у Telegram');return}
      p.phone=ph;if(tg!==undefined)p.tg=tg;save();track('contact-save');edit=false;draw();return}
    if(e.target.closest('[data-x]')){if(back)back();else rsh.classList.remove('on')}}}
/* ---- Зв'язок з контактом телефонної книги (Contact Picker: Android Chrome) ---- */
const CAN_PICK='contacts' in navigator&&'ContactsManager' in window;
function openPReturn(){if(rsh.dataset.kind==='pick')rsh.classList.remove('on')}
async function pickContact(p,done){let r=null;
  try{r=(await navigator.contacts.select(['name','tel'],{multiple:false}))?.[0]}catch(e){toast('Не вдалося відкрити контакти');return}
  if(!r)return;const tels=[...new Set((r.tel||[]).map(x=>String(x).trim()).filter(Boolean))];
  if(!tels.length){toast('У цьому контакті немає номера');return}
  const apply=tel=>{p.phone=tel;p.cname=(r.name||[])[0]||'';save();track('contact-pick');toast(`Пов'язано з контактом${p.cname?' «'+p.cname+'»':''}`);done()};
  if(tels.length===1){apply(tels[0]);return}
  rsh.dataset.kind='pick';rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><b>${esc((r.name||[])[0]||'Контакт')}</b><p>Який номер?</p><div class="ways">${tels.map((t,i)=>`<button data-tel="${i}">${esc(t)}</button>`).join('')}</div><button class="link" data-x>Скасувати</button></div>`;
  rsh.classList.add('on');rsh.onclick=e=>{const b=e.target.closest('[data-tel]');if(b){rsh.classList.remove('on');apply(tels[+b.dataset.tel]);return}if(e.target.closest('[data-x]'))rsh.classList.remove('on')}}
let pendingToast=null;
function contactDone(p,t,via,away){const it={t,d:today(),n:'',via};p.ix.push(it);p.via=p.via||{};if(via!=='other')p.via[t]=via;
  const w=ensureWeek();if(w.id===p.id){w.contact=true;if(w.quiz)track('week-done')}
  save();track('contact:'+via);rsh.classList.remove('on');
  const show=()=>{toast(`${t==='msg'?'Повідомлення':'Дзвінок'} записано — зв'язок посилився`,()=>{p.ix=p.ix.filter(x=>x!==it);if(w.id===p.id)w.contact=p.ix.some(x=>x.d>=w.k&&x.via);save();track('undo');if(cur===p)renderP();renderMain()});};
  if(cur===p)renderP();renderMain();
  if(away){pendingToast=show;setTimeout(()=>{if(pendingToast&&document.visibilityState==='visible'){pendingToast=null;show()}},1500)}else show()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&pendingToast){const f=pendingToast;pendingToast=null;setTimeout(f,400)}});

/* ---- Коротке опитування про людину: 3 питання за раз ---- */
const QB=[
  {k:'interests',q:n=>`Чим ${n} захоплюється?`,chips:['Спорт','Музика','Кіно й серіали','Книги','Подорожі','Кулінарія','Ігри','Технології','Мистецтво','Природа й походи','Авто','Мода'],ph:'Або впиши своє'},
  {k:'now',q:n=>'Що зараз відбувається в житті?',chips:['Нова робота','Навчання','Переїзд','Стосунки','Діти','Ремонт','Здоров\'я','Важкий період','Свято попереду'],ph:'Наприклад: готується до марафону'},
  {k:'bday',q:n=>'Коли день народження?',date:true},
  {k:'food',q:n=>`Що ${n} любить їсти чи пити?`,chips:['Кава','Чай','Солодке','Вино','Пиво','Піца','Суші','Здорова їжа','Любить готувати'],ph:'Улюблене місце чи страва'},
  {k:'joy',q:n=>'Що б точно порадувало?',chips:['Враження','Корисна річ','Щось смачне','Книга','Квитки на подію','Час разом','Зроблене своїми руками'],ph:'Конкретна ідея, якщо є'},
  {k:'dream',q:n=>`Про що ${n} мріє чи що планує?`,chips:['Подорож','Свій бізнес','Житло','Навчитися нового','Спортивна ціль','Сім\'я'],ph:'Що саме'},
  {k:'together',q:n=>`Як ${n} любить проводити час разом?`,chips:['Кава й розмови','Активно','Вдома','Вечірки','Прогулянки','Онлайн','Ігри']},
  {k:'avoid',q:n=>'Яких тем краще уникати?',chips:['Політика','Робота','Гроші','Стосунки','Здоров\'я','Родина'],ph:'Інше'}];
const MONTHS=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const factTxt=(q,f)=>q.date?(f.d?`${+f.d.slice(3)} ${MONTHS[+f.d.slice(0,2)-1]}`:''):[...(f.v||[]),f.t].filter(Boolean).join(', ');
function openQuiz(p,back,keys){p.facts=p.facts||{};
  const qs=keys?QB.filter(q=>keys.includes(q.k)):[...QB].sort((a,b)=>((p.facts[a.k]?.at)||'').localeCompare((p.facts[b.k]?.at)||'')||QB.indexOf(a)-QB.indexOf(b)).slice(0,3);
  let i=0,got=0;const n=firstN(p);rsh.dataset.kind='quiz';track('quiz-start');
  const cur0=()=>{const q=qs[i],f=p.facts[q.k]||{};return{v:[...(f.v||[])],t:f.t||'',d:f.d||''}};let a=cur0();
  const draw=()=>{if(i>=qs.length){rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><span class="rav">${avH(p)}</span><b>${got?'Записав':'Добре, іншим разом'}</b>
      <p>${got?'Тепер ти знаєш більше — це допоможе з темою для розмови чи подарунком.':'Питання повернуться наступного тижня.'}</p>
      ${got?'<button class="cta" data-qz="ideas">Підібрати ідеї</button>':''}<button class="link" data-x>Готово</button></div>`;return}
    const q=qs[i];
    rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc qz"><div class="qbar">${qs.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><span class="rav">${avH(p)}</span><small class="qn">${esc(p.name)}</small><b>${esc(q.q(n))}</b>
      ${q.date?`<div class="bd"><select id="qDay" aria-label="День"><option value="">День</option>${Array.from({length:31},(_,j)=>`<option ${+a.d.slice(3)===j+1?'selected':''}>${j+1}</option>`).join('')}</select>
        <select id="qMon" aria-label="Місяць"><option value="">Місяць</option>${MONTHS.map((m,j)=>`<option value="${j+1}" ${+a.d.slice(0,2)===j+1?'selected':''}>${m}</option>`).join('')}</select></div>`
      :`<div class="tagrow wrap">${q.chips.map(c=>`<button data-ch="${esc(c)}" class="${a.v.includes(c)?'on':''}">${esc(c)}</button>`).join('')}</div>
        ${q.ph?`<input class="qt" id="qText" placeholder="${esc(q.ph)}" value="${esc(a.t)}" maxlength="160">`:''}`}
      <button class="cta" data-qz="next">${i===qs.length-1?'Готово':'Далі'}</button><button class="link" data-qz="skip">Не знаю — далі</button></div>`};
  const keep=()=>{const t=rsh.querySelector('#qText');if(t)a.t=t.value.trim()};
  draw();rsh.classList.add('on');
  rsh.onclick=e=>{const ch=e.target.closest('[data-ch]');if(ch){keep();const v=ch.dataset.ch,j=a.v.indexOf(v);j<0?a.v.push(v):a.v.splice(j,1);draw();return}
    const b=e.target.closest('[data-qz]');
    if(b){const k=b.dataset.qz;
      if(k==='ideas'){showIdeasSheet(p,back);return}
      if(k==='next'){keep();const q=qs[i];
        if(q.date){const d=rsh.querySelector('#qDay').value,m=rsh.querySelector('#qMon').value;a.d=d&&m?String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):''}
        const has=q.date?!!a.d:(a.v.length||a.t);
        if(has){p.facts[q.k]=q.date?{d:a.d,at:today()}:{v:a.v,t:a.t,at:today()};got++;track('quiz-answer')}else track('quiz-skip')}
      else track('quiz-skip');
      i++;if(i<qs.length)a=cur0();else if(got){const w=ensureWeek();if(w.id===p.id){w.quiz=true;if(w.contact)track('week-done')}delete p.ideas;track('quiz-done')}
      save();draw();if(i>=qs.length&&cur===p)renderP();return}
    if(e.target.closest('[data-x]')){if(i>=qs.length&&back)back();else{rsh.classList.remove('on');renderWeekCard()}}}}

/* ---- Ідеї: про що поговорити й що подарувати ---- */
const GIFT={'Спорт':'Аксесуар для улюбленого спорту','Музика':'Квитки на концерт','Кіно й серіали':'Похід у кіно разом','Книги':'Книга від улюбленого автора','Подорожі':'Органайзер для подорожей','Кулінарія':'Майстер-клас з кулінарії',
  'Ігри':'Настільна гра для компанії','Технології':'Корисний гаджет','Мистецтво':'Квитки на виставку','Природа й походи':'Термочашка або ліхтарик','Авто':'Набір для догляду за авто','Мода':'Сертифікат в улюблений магазин',
  'Кава':'Пачка хорошої кави','Чай':'Набір чаю','Солодке':'Смаколики ручної роботи','Вино':'Пляшка хорошого вина','Враження':'Сертифікат на враження','Книга':'Книга, яку ти сам радиш','Квитки на подію':'Квитки на подію, яку обере','Час разом':'Спільний день без телефонів','Зроблене своїми руками':'Щось, зроблене тобою'};
function ruleIdeas(p){const f=p.facts||{},n=firstN(p),T=[],G=[];
  (f.now?.v||[]).forEach(x=>T.push(`Як там ${x.toLowerCase()}?`));if(f.now?.t)T.push(`Запитай, як там: ${f.now.t}`);
  if(f.dream?.v?.length||f.dream?.t)T.push(`Як просувається ${f.dream.t||f.dream.v[0].toLowerCase()}?`);
  (f.interests?.v||[]).slice(0,2).forEach(x=>T.push(`Що нового в темі «${x}»?`));if(f.together?.v?.[0])T.push(`Запропонуй: ${f.together.v[0].toLowerCase()}`);
  [...(f.joy?.v||[]),...(f.interests?.v||[]),...(f.food?.v||[])].forEach(x=>{if(GIFT[x])G.push(GIFT[x])});if(f.joy?.t)G.unshift(f.joy.t);
  if(!T.length)T.push('Запитай, що зараз найбільше займає думки','Згадайте спільний момент, який обом подобається');if(!G.length)G.push('Спершу дізнайся, чим людина зараз захоплюється');
  return{topics:[...new Set(T)].slice(0,3),gifts:[...new Set(G)].slice(0,3),opener:`Привіт, ${n}! Згадав про тебе — як ти?`}}
let SAMPLE=null;const getSample=()=>{if(SAMPLE)return SAMPLE;SAMPLE=(typeof claude!=='undefined'&&claude.use)?Promise.race([claude.use('sample').catch(()=>null),new Promise(r=>setTimeout(()=>r(null),8000))]):Promise.resolve(null);return SAMPLE};
async function makeIdeas(p){const sm=await getSample();const f=p.facts||{};
  if(sm&&sm.json){const known=QB.map(q=>f[q.k]?`${q.q(firstN(p))} — ${factTxt(q,f[q.k])}`:'').filter(Boolean).join('\n');
    const recent=[...p.ix].sort((a,b)=>b.d.localeCompare(a.d)).slice(0,5).map(i=>`${i.d}: ${TYPES[i.t]?.l||i.t}${i.n?' — '+i.n:''}`).join('\n');
    const prompt=`Ти допомагаєш людині підтримувати близькі стосунки. Дай короткі, теплі, конкретні ідеї українською мовою.
Людина: ${firstN(p)}. Хто це: ${TAGS[p.tag]||'друг'}${p.role?', '+p.role:''}. Коло: ${RINGS[p.ring].n}. Днів від останнього контакту: ${last(p)??'невідомо'}. Сьогодні: ${today()}.
Що відомо:
${known||'(майже нічого)'}
Нотатки: ${p.notes||'(немає)'}
Останні взаємодії:
${recent||'(немає)'}
Поверни лише JSON: {"topics":[3 теми для розмови, до 12 слів кожна],"gifts":[3 ідеї подарунку, до 10 слів кожна],"opener":"перше повідомлення, яке можна надіслати, до 20 слів, звертання на ти"}.`;
    try{const v=await sm.json(prompt,{modelTier:'default'});if(v&&Array.isArray(v.topics)&&Array.isArray(v.gifts)){track('ideas:ai');return{topics:v.topics.slice(0,3).map(String),gifts:v.gifts.slice(0,3).map(String),opener:String(v.opener||''),ai:true}}}catch(e){}}
  track('ideas:rule');return{...ruleIdeas(p),ai:false}}
function ideasHTML(p,x){const bd=p.facts?.bday?.d;let bt='';if(bd){const y=new Date().getFullYear();let d=`${y}-${bd}`;if(d<today())d=`${y+1}-${bd}`;const n=ddiff(today(),d);if(n<=30)bt=`<p class="bdy">🎂 День народження ${n===0?'сьогодні':`через ${n} дн.`}</p>`}
  return `${bt}<h4>Про що поговорити</h4><ul>${x.topics.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><h4>Що подарувати</h4><ul>${x.gifts.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    ${x.opener?`<h4>Можна написати так</h4><p class="op">${esc(x.opener)}</p>`:''}<button class="link" data-reidea>Інші ідеї</button>${Object.keys(p.facts||{}).length<2?`<p class="hint">Що більше ти розкажеш, то точніші ідеї</p>`:''}`}
async function showIdeas(p,el,force){if(!el)return;
  if(p.ideas&&!force&&ddiff(p.ideas.at,today())<7){el.innerHTML=ideasHTML(p,p.ideas);bindRe();return}
  el.innerHTML='<p class="hint">Підбираю ідеї…</p>';const x=await makeIdeas(p);p.ideas={...x,at:today()};save();if(el.isConnected){el.innerHTML=ideasHTML(p,p.ideas);bindRe()}
  function bindRe(){const b=el.querySelector('[data-reidea]');if(b)b.onclick=e=>{e.stopPropagation();showIdeas(p,el,true)}}}
function showIdeasSheet(p,back){rsh.dataset.kind='week';rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc tall"><span class="rav">${avH(p)}</span><b>${esc(p.name)}</b><p>Ідеї для розмови й подарунку</p><div class="ideas" id="sIdeas"></div><button class="cta" data-x>Готово</button></div>`;
  rsh.classList.add('on');showIdeas(p,rsh.querySelector('#sIdeas'));rsh.onclick=e=>{if(e.target.closest('[data-x]')){if(back)back();else rsh.classList.remove('on')}}}

/* ---- Підсумок тижня ---- */
function weekStats(k){const end=addD(k,6),now=today()<end?today():end,pre=addD(k,-1);const ix=[],who=new Set();let up=0,down=0;
  S.people.forEach(p=>{p.ix.forEach(i=>{if(i.d>=k&&i.d<=end){ix.push(i);who.add(p.id)}});const a=strengthAt(p,pre),b=strengthAt(p,now);if(b-a>=5)up++;if(a>=25&&b<25)down++});
  const strong=S.people.filter(p=>strengthAt(p,now)>=60).length,risk=S.people.filter(p=>strengthAt(p,now)<25).length;
  const by={};ix.forEach(i=>by[i.t]=(by[i.t]||0)+1);return{k,end,ix:ix.length,who:[...who],up,down,strong,risk,by}}
function openSummary(k,src){const cw=weekKey();k=k||cw;const s=weekStats(k),cur=k===cw;rsh.dataset.kind='summary';track('summary:'+src);
  const wl=k===S.week?.k?S.week:(S.weekLog||{})[k],wp=wl&&S.people.find(p=>p.id===wl.id);
  const msg=s.ix===0?(cur?'Ще є час — почни з однієї людини.':'Тиждень без контактів — буває. Почни з однієї людини.'):s.ix<=3?'Гарний початок. Кілька дотиків уже тримають зв\'язки живими.':'Сильний тиждень — твої люди відчувають, що ти поруч.';
  const nx=cur?null:weekP();
  rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc tall sum"><small class="rng">${fmt(k)} – ${fmt(s.end)}</small><b>${cur?'Цей тиждень':'Твій тиждень'}</b><p>${msg}</p>
    <div class="k3"><div><b>${s.ix}</b><small>${plural(s.ix,'взаємодія','взаємодії','взаємодій')}</small></div><div><b>${s.who.length}</b><small>${plural(s.who.length,'людина','людини','людей')}</small></div><div><b class="g">${s.up}</b><small>${plural(s.up,'зв\'язок посилився','зв\'язки посилились','зв\'язків посилились')}</small></div></div>
    ${s.who.length?`<div class="savs">${s.who.slice(0,8).map(id=>{const p=S.people.find(x=>x.id===id);return p?avH(p):''}).join('')}</div>`:''}
    <ul class="srows">${wp?`<li><span>Людина тижня · ${esc(firstN(wp))}</span><b class="${wl.contact?'g':''}">${wl.contact?'✓ на зв\'язку':'без контакту'}</b></li>`:''}
      <li><span>Міцних зв'язків</span><b>${s.strong} з ${S.people.length}</b></li><li><span>Під загрозою</span><b class="${s.risk?'r':''}">${s.risk}</b></li>
      ${s.down?`<li><span>Ослабли за тиждень</span><b class="r">${s.down}</b></li>`:''}</ul>
    ${nx?`<p class="nx">Цього тижня — ${esc(firstN(nx))}</p>`:''}
    <button class="cta" data-x>${nx?'Почати тиждень':'Добре'}</button></div>`;
  rsh.classList.add('on');rsh.onclick=e=>{if(e.target.closest('[data-x]')){rsh.classList.remove('on');renderWeekCard()}}}
document.getElementById('wk').onclick=openWeek;

/* ---- Резервна копія: усі дані в один файл і назад ---- */
async function exportData(){const name=`moie-kolo-${today()}.json`,blob=new Blob([JSON.stringify(S,null,1)],{type:'application/json'});
  const f=new File([blob],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Моє коло — копія'});toast('Копію збережено');return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast('Копію збережено у завантаження')}
document.getElementById('restore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());if(!d||!Array.isArray(d.people))throw 0;
    rsh.dataset.kind='restore';rsh.innerHTML=`<div class="rsb" data-x></div><div class="rsc"><b>Відновити з копії?</b><p>У копії ${ppl(d.people.length)}. Те, що зараз у застосунку, буде замінено.</p><button class="cta" id="rsGo">Відновити</button><button class="link" data-x>Скасувати</button></div>`;
    rsh.classList.add('on');rsh.onclick=ev=>{if(ev.target.closest('#rsGo')){rsh.classList.remove('on');S=d;if(HOSTED&&!S.consent)S.consent=Date.now();save();applyTheme();if(S.onboarded)showMain();else startOb();toast(`Відновлено: ${ppl(S.people.length)}`);return}
      if(ev.target.closest('[data-x]'))rsh.classList.remove('on')}}
  catch(err){toast('Це не схоже на файл копії «Моє коло»')}};

applyTheme();applyAB();
if(S.onboarded)showMain();else startOb();

if(!S.consent)showConsent();track('app-open');
if(HOSTED&&'serviceWorker' in navigator&&location.protocol.startsWith('http')){
  /* Оновлення: при кожному поверненні в застосунок перевіряємо, чи є нова версія; якщо є — перезавантажуємось один раз */
  const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW&&!reloaded){reloaded=true;location.reload()}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})})}
}
