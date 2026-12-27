const $=id=>document.getElementById(id);
const peso=n=>'₱'+n.toLocaleString('en-PH'), today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fresh=()=>({target:60000,mode:'dark',accent:'gold',boxes:{},backup:''});
let S=fresh(),sel=0,filter='all',db,timer;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function toast(t){$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4000)}
function save(){const tx=db.transaction('s','readwrite');tx.objectStore('s').put(S,'state');tx.onabort=()=>toast('Not saved. Free up storage, then try again.')}
// keeps savings from the earlier checklist and calendar versions
function load(d){const x={...fresh(),...d,boxes:{...d?.boxes}};
 const add=(n,e)=>{n=Math.min(365,Math.max(1,n));let i=0;while(x.boxes[n]&&i++<365)n=n%365+1;x.boxes[n]=e};
 for(const [n,e] of Object.entries(d?.entries||{}))add(+n,{a:+n,d:e.d,note:e.note});
 for(const [k,e] of Object.entries(d?.days||{}))add(Math.round((Date.parse(k)-Date.parse('2027-01-01'))/864e5)+1,{a:e.a,d:k,note:e.note});
 delete x.entries;delete x.days;return x}
const sum=()=>Object.values(S.boxes).reduce((t,e)=>t+e.a,0);
// rising amounts: unchecked boxes share what is left of the target
function plan(){const step=Math.max(0,2*(S.target-365)/(365*364)),open=[];let all=0;
 for(let n=1;n<=365;n++)if(!S.boxes[n]){const w=1+(n-1)*step;open.push([n,w]);all+=w}
 const left=Math.max(0,S.target-sum()),out={};let run=0,prev=0;
 for(const [n,w] of open){run+=w;const c=Math.round(left*run/all);out[n]=c-prev;prev=c}return out}
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
const goals=[25,50,75,100];
function render(){const s=sum(),due=plan(),p=s/S.target*100,c=Object.keys(S.boxes).length;
 Object.assign(document.documentElement.dataset,{mode:S.mode,accent:S.accent});
 $('saved').textContent=peso(s);$('fill').style.width=Math.min(p,100)+'%';
 $('info').textContent=(Math.floor(p*10)/10)+'% of '+peso(S.target)+'. Remaining '+peso(Math.max(0,S.target-s))+'. '+c+'/365 checked.';
 $('badges').replaceChildren(...goals.map(g=>{const d=el('div',(p>=g?'🏆 ':'🔒 ')+g+'%');d.className=p>=g?'got':'';return d}));
 const q=+$('q').value;
 [...$('board').children].forEach((b,i)=>{const n=i+1,e=S.boxes[n];b.lastChild.textContent=e?'✓'+peso(e.a):due[n]?peso(due[n]):'–';b.className=e?'done':'';b.hidden=(q&&n!==q)||(filter==='done'&&!e)||(filter==='left'&&!!e)});
 const list=Object.entries(S.boxes).sort((a,b)=>b[1].d.localeCompare(a[1].d));
 $('history').replaceChildren(...list.map(([n,e])=>{const r=el('div','');r.className='row';const i=el('div','Box '+n+': '+peso(e.a));i.append(el('small',e.d+' '+e.note));const b=el('button','Edit');b.onclick=()=>open(+n);r.append(i,b);return r}));
 if(!list.length)$('history').textContent='No savings yet. Tap a box to start.';
 $('target').value=S.target;$('mode').value=S.mode;$('accent').value=S.accent;$('last').textContent='Last backup: '+(S.backup||'never')}
function open(n){sel=n;const e=S.boxes[n];$('dt').textContent='Box '+n;$('da').value=e?e.a:plan()[n]||'';$('dn').value=e?e.note:'';$('undo').hidden=!e;$('dlg').showModal()}
$('ok').onclick=()=>{const a=Number($('da').value);if(!Number.isInteger(a)||a<1||a>1e6){$('da').setCustomValidity('Enter a whole amount');$('da').reportValidity();return}
 const before=sum()/S.target*100,old=S.boxes[sel];S.boxes[sel]={a,d:old?old.d:today(),note:$('dn').value.trim()};save();render();$('dlg').close();
 const hit=goals.filter(g=>before<g&&sum()/S.target*100>=g).pop();toast(hit?'🎉 '+hit+'% milestone reached!':'Ayos! '+peso(a)+' saved')};
$('da').oninput=()=>$('da').setCustomValidity('');
$('no').onclick=()=>$('dlg').close();
$('undo').onclick=()=>{if(confirm('Undo box '+sel+'?')){delete S.boxes[sel];save();render();$('dlg').close()}};
$('pick').onclick=()=>{const m=+$('money').value,fit=Object.entries(plan()).filter(([,a])=>a>0&&a<=m).sort((a,b)=>b[1]-a[1]).slice(0,5);
 if(!fit.length){toast(m>0?'No unchecked box fits that amount yet.':'Enter how much you can save.');return}open(+fit[Math.floor(Math.random()*fit.length)][0])};
for(let n=1;n<=365;n++){const b=el('button',n);b.append(el('span',''));b.onclick=()=>open(n);$('board').append(b)}
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));render()});
$('q').oninput=render;
$('target').onchange=e=>{const v=Math.round(+e.target.value);if(v>=365&&v<=1e6){S.target=v;save()}else toast('Enter 365 to 1,000,000');render()};
for(const k of ['mode','accent'])$(k).onchange=e=>{S[k]=e.target.value;save();render()};
$('exp').onclick=async()=>{const name='ipon-backup-'+today()+'.json',file=new File([JSON.stringify({...S,backup:today()})],name,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});else{const a=el('a','');a.href=URL.createObjectURL(file);a.download=name;a.click()}
 S.backup=today();save();render()}catch(e){if(e.name!=='AbortError')toast('Export failed. Try again.')}};
$('imp').onchange=async e=>{try{const d=load(JSON.parse(await e.target.files[0].text()));
 if(!(d.target>=1&&Object.entries(d.boxes).every(([n,x])=>+n>=1&&+n<=365&&Number.isInteger(x.a)&&x.a>0&&typeof x.d==='string'&&typeof x.note==='string')))throw 0;
 if(confirm('Replace current progress with this backup?')){S=d;save();render();toast('Backup restored')}}catch{toast('That is not a valid Ipon backup.')}e.target.value=''};
$('reset').onclick=()=>{if(confirm('Delete all savings records? Export a backup first.')&&confirm('This cannot be undone. Reset now?')){S.boxes={};save();render()}};
(async()=>{try{const o=indexedDB.open('ipon2027',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');db=await req(o);S=load(await req(db.transaction('s').objectStore('s').get('state')));render();navigator.storage?.persist?.()}catch{document.body.textContent='Storage could not open. Close Private Browsing and reopen the app.'}})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>toast('Ready to use offline'));
