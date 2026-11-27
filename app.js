// DantAKriti prototype. Measurements: simple in-browser segmentation (see measure.js).
const REF={MD:{len:8,w:7,cerv:5},BL:{len:8,w:8,cerv:7}}; // mm, mandibular 2nd premolar
const MODULES=[
 {t:'Module 1',d:'Introduction to tooth morphology & carving basics'},
 {t:'Module 2',d:'Maxillary & mandibular incisors'},
 {t:'Module 3',d:'Canines'},
 {t:'Module 4',d:'Premolars — incl. mandibular 2nd premolar'},
 {t:'Module 5',d:'Molars'}];
const $=s=>document.querySelector(s);
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let S={flip:false,view:'MD',photo:null,hash:0,res:null};
const screens={
home(){return `<h2>Welcome</h2>
<div class="card"><h3>Practise carving, get a score</h3><p>Carve the mandibular 2nd premolar in a 38 × 13 × 13 mm block, photograph it and receive a score out of 10.</p></div>
<button class="btn" data-go="practical">Submit a carving</button><button class="btn alt" data-go="learn">Open learning modules</button>

<div class="foot"><img src="img/bvdu.png" alt="Bharati Vidyapeeth"></div>`},
learn(){return `<h2>Learning modules</h2>`+MODULES.map(m=>`<div class="card"><h3>${m.t}</h3><p>${m.d}</p><p class="muted">PDF notes, question bank and video links will load here.</p></div>`).join('')},
practical(){return `<h2>Practical submission</h2>
<div class="card"><h3>1. View photographed</h3><div class="seg"><button data-v="MD" class="${S.view=='MD'?'on':''}">Facial view</button><button data-v="BL" class="${S.view=='BL'?'on':''}">Proximal view</button></div>
<div class="seg"><button id="flip" class="${S.flip?'on':''}">${S.view=='MD'?'Mesial on the right':'Buccal on the right'}</button></div>
<p class="muted" style="margin-top:-2px">Tap if the mesial (or buccal) side is on the RIGHT of your photo; default is left.</p><p>Reference: crown ${REF[S.view].len} mm · width ${REF[S.view].w} mm · cervix ${REF[S.view].cerv} mm</p></div>
<div class="card"><h3>2. Photo (one at a time)</h3>
${S.photo?`<img class="pv" src="${S.photo}">`:`<img class="pv" src="img/sample_block.jpg" style="opacity:.6"><p class="muted">Photo tips: plain even background, whole block at the bottom, carving upright, no shadow touching the block.</p>`}
<label class="btn alt" for="f">Take / choose photo</label><input id="f" type="file" accept="image/*" capture="environment">
</div>
<button class="btn" id="go" ${S.photo?'':'disabled style="opacity:.5"'}>${S.busy?'Measuring…':'Get score'}</button>${S.err?`<div class="card" style="margin-top:12px"><p style="color:#ff9bb8">${S.err}</p></div>`:''}`},
result(){const r=S.res;if(!r)return screens.practical();return `<h2>Result</h2>
<div class="card"><div class="score">${r.score.toFixed(1)}<small style="font-size:24px"> / 10</small></div><p style="text-align:center">${r.view=='MD'?'Facial':'Proximal'} view · score = 10 − error%/10, rounded to 0.5</p></div>
<div class="card"><img class="pv" style="background:#fff" src="${r.overlay}"><p class="muted">Red = top of wax block · green = max crown width · blue = width at cervix · yellow = crown length. M = mesial, D = distal, B = buccal (facial), L = lingual.</p></div>
<div class="card"><table><tr><th>Measure</th><th>Ref</th><th>Yours</th><th>Err</th></tr>${r.rows.map(x=>`<tr><td>${x[0]}</td><td>${x[1]} mm</td><td>${x[2]} mm</td><td>${x[3]}%</td></tr>`).join('')}</table></div>
<button class="btn" data-go="practical">Submit another</button>`},
perf(){const h=store.get('hist',[]);const avg=h.length?(h.reduce((a,b)=>a+b.score,0)/h.length).toFixed(1):'–';
return `<h2>Progress</h2><div class="card"><h3>${h.length} submissions · average ${avg}</h3></div>`+
(h.slice().reverse().map(x=>`<div class="card"><div class="row"><b>${x.score.toFixed(1)} / 10</b><span class="muted">${x.view=='MD'?'Facial':'Proximal'} · ${x.date}</span></div><div class="bar"><i style="width:${x.score*10}%"></i></div></div>`).join('')||'<p class="muted">No submissions yet.</p>')+
(h.length?'<button class="btn alt" id="clr">Clear history</button>':'')}
};
function go(v){S.cur=v;$('#app').innerHTML=screens[v]();document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.go==(v=='result'?'practical':v)));bind();scrollTo(0,0)}
function hashStr(s){let h=7;for(let i=0;i<s.length;i+=97)h=(h*31+s.charCodeAt(i))>>>0;return h}
function score(r,view){const ref=REF[view];
 const wl=view=='MD'?'M–D':'B–L';const rows=[['Crown length',ref.len,r.length],[wl+' max crown width',ref.w,r.maxw],[wl+' width at cervix',ref.cerv,r.cervix]].map(x=>[x[0],x[1],x[2].toFixed(1),(Math.abs(x[2]-x[1])/x[1]*100).toFixed(1)]);
 const err=rows.reduce((a,x)=>a+ +x[3],0)/3;return {score:Math.min(10,Math.max(0,Math.round((10-err/10)*2)/2)),rows,view}}
function bind(){
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
 const fl=$('#flip');if(fl)fl.onclick=()=>{S.flip=!S.flip;go('practical')};
 document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{S.view=b.dataset.v;go('practical')});
 const f=$('#f');if(f)f.onchange=e=>{const file=e.target.files[0];if(!file)return;const rd=new FileReader();rd.onload=()=>{S.photo=rd.result;S.err='';go('practical')};rd.readAsDataURL(file)};
 const g=$('#go');if(g)g.onclick=async()=>{if(!S.photo||S.busy)return;S.busy=true;S.err='';go('practical');
  try{const a=await analyse(S.photo,S.view,S.flip);S.busy=false;if(a.error){S.err=a.error;return go('practical')}
   S.res=Object.assign(score(a.r,S.view),{overlay:a.overlay});const h=store.get('hist',[]);h.push({score:S.res.score,view:S.view,date:new Date().toLocaleDateString()});store.set('hist',h);go('result')}
  catch(e){S.busy=false;S.err='Could not read this photo. Try another one.';go('practical')}};
 const c=$('#clr');if(c)c.onclick=()=>{store.set('hist',[]);go('perf')};
}
go('home');
