const $=id=>document.getElementById(id), TOTAL=66795;
const peso=n=>'₱'+n.toLocaleString('en-PH');
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fresh=()=>({target:60000,mode:'dark',accent:'gold',entries:{},backup:''});
let S=fresh(),filter='all',sel=0,db,timer;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function toast(t){$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',3500)}
function save(){const tx=db.transaction('s','readwrite');tx.objectStore('s').put(S,'state');
 tx.onabort=()=>toast('Not saved. Free up storage, then try again.')}
const sum=()=>Object.keys(S.entries).reduce((a,n)=>a+ +n,0);
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function render(){
 const s=sum(),c=Object.keys(S.entries).length,p=s/S.target*100;
 Object.assign(document.documentElement.dataset,{mode:S.mode,accent:S.accent});
 $('saved').textContent=peso(s);$('fill').style.width=Math.min(p,100)+'%';
 $('pct').textContent=s>=S.target?'🎉 Target reached!':(Math.floor(p*10)/10)+'% of target';
 const now=today(),from=now<'2027-01-01'?'2027-01-01':now,days=Math.max(0,(Date.parse('2027-12-31')-Date.parse(from))/864e5+1),day=days?Math.ceil(Math.max(0,S.target-s)/days):0,when=now<'2027-01-01'?' from Jan 1':'';
 $('stats').replaceChildren(...[['Save per day'+when,days?peso(day):'Ended'],['Save per week'+when,days?peso(Math.min(day*7,Math.max(0,S.target-s))):'Ended'],['Target',peso(S.target)],['Remaining',peso(Math.max(0,S.target-s))],['Completed',c+'/365'],['Numbers left',365-c],['Unchecked value',peso(TOTAL-s)]].map(([k,v])=>{const d=el('div',k);d.append(el('b',v));return d}));
 const q=+$('q').value;
 for(const b of $('board').children){const n=+b.textContent,done=n in S.entries;
  b.className=(done?'done':'')+(n===sel?' sel':'');b.setAttribute('aria-pressed',done);
  b.hidden=(q&&n!==q)||(filter==='done'&&!done)||(filter==='left'&&done)}
 const list=Object.entries(S.entries).sort((a,b)=>b[1].d.localeCompare(a[1].d)||b[1].t-a[1].t);
 $('history').replaceChildren(...list.map(([n,e])=>{const r=el('div','');r.className='row';const i=el('div','Number '+n+': '+peso(+n));i.append(el('small',e.d+(e.note?' · '+e.note:'')));const b=el('button','Edit');b.onclick=()=>open(+n);r.append(i,b);return r}));
 if(!list.length)$('history').textContent='No savings yet. Tap any box to start.';
 $('target').value=S.target;$('mode').value=S.mode;$('accent').value=S.accent;
 $('last').textContent='Last backup: '+(S.backup||'never')}
function open(n){sel=n;const e=S.entries[n];$('dt').textContent=(e?'Edit ':'Save ')+peso(n);$('dd').value=e?e.d:today();$('dn').value=e?e.note:'';$('ok').textContent=e?'Save changes':'Mark saved';$('undo').hidden=!e;$('dd').parentElement.hidden=!e;render();$('dlg').showModal()}
$('dlg').onclose=()=>{sel=0;render()};
$('no').onclick=()=>$('dlg').close();
$('ok').onclick=()=>{const old=S.entries[sel];S.entries[sel]={d:$('dd').value||today(),note:$('dn').value.trim(),t:old?old.t:Date.now()};save();toast(old?'Changes saved':'Ayos! '+peso(sel)+' added');$('dlg').close()};
$('undo').onclick=()=>{if(confirm('Undo number '+sel+'?')){delete S.entries[sel];save();$('dlg').close()}};
for(let n=1;n<=365;n++){const b=el('button',n);b.onclick=()=>open(n);$('board').append(b)}
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));render()});
$('q').oninput=render;
$('target').onchange=e=>{const v=Math.round(+e.target.value);if(v>=1&&v<=TOTAL){S.target=v;save()}else toast('Enter 1 to 66,795');render()};
for(const k of ['mode','accent'])$(k).onchange=e=>{S[k]=e.target.value;save();render()};
$('exp').onclick=async()=>{const name='ipon-backup-'+today()+'.json',file=new File([JSON.stringify({...S,backup:today()})],name,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});
 else{const a=el('a','');a.href=URL.createObjectURL(file);a.download=name;a.click()}
 S.backup=today();save();render()}catch(e){if(e.name!=='AbortError')toast('Export failed. Try again.')}};
$('imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
 const good=d.target>=1&&d.target<=TOTAL&&d.entries&&Object.entries(d.entries).every(([n,x])=>String(+n)===n&&Number.isInteger(+n)&&+n>=1&&+n<=365&&/^\d{4}-\d\d-\d\d$/.test(x.d)&&typeof x.note==='string');
 if(!good)throw 0;
 if(confirm('Replace current progress with this backup?')){S={...fresh(),...d};save();render();toast('Backup restored')}
 }catch{toast('That is not a valid Ipon backup.')}e.target.value=''};
$('reset').onclick=()=>{if(confirm('Delete all saved numbers and history? Export a backup first.')&&confirm('This cannot be undone. Reset now?')){S.entries={};save();render()}};
(async()=>{try{const o=indexedDB.open('ipon2027',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');db=await req(o);
 S={...fresh(),...await req(db.transaction('s').objectStore('s').get('state'))};render();
 navigator.storage?.persist?.()}catch{document.body.textContent='Storage could not open. Close Private Browsing and reopen the app.'}})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>toast('Ready to use offline'));
