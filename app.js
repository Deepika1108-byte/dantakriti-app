// DantAKriti prototype. Measurements: simple in-browser segmentation (see measure.js).
// Gold-standard dimensions (mm) from the project's MEASUREMENTS sheet: [crown length, MD crown, MD cervix, BL crown, BL cervix, root length, cervical curve mesial, distal]. Maxillary 1st/2nd molar roots: the longer (lingual) root.
const TEETH={
 'Maxillary':{'Central incisor':[10.5,8.5,7,7,6,13,3.5,2.5],'Lateral incisor':[9,6.5,5,6,5,13,3,2],'Canine':[10,7.5,5.5,8,7,17,2.5,1.5],'First premolar':[8.5,7,5,9,8,14,1,0],'Second premolar':[8.5,7,5,9,8,14,1,0],'First molar':[7.5,10,8,11,10,13,1,0],'Second molar':[7,9,7,11,10,12,1,0],'Third molar':[6.5,8.5,6.5,10,9.5,11,1,0]},
 'Mandibular':{'Lateral incisor':[9.5,5.5,4,6.5,5.8,14,3,2],'Central incisor':[9.5,5,3.5,6,5.3,12.5,3,2],'Canine':[11,7,5.5,7.5,7,16,2.5,1],'First premolar':[8.5,7,5,7.5,6.5,14,1,0],'Second premolar':[8,7,5,8,7,14.5,1,0],'First molar':[7.5,11,9,10.5,9,14,1,0],'Second molar':[7,10.5,8,10,9,13,1,0],'Third molar':[7,10,7.5,9.5,9,11,1,0]}};
const toothName=k=>{const [a,b]=k.split('|');return a+' '+b.toLowerCase()};
function refFor(k,view){const [a,b]=k.split('|');const t=TEETH[a][b];return view=='MD'?{len:t[0],w:t[1],cerv:t[2],root:t[5],cm:t[6],cd:t[7]}:{len:t[0],w:t[3],cerv:t[4],root:t[5],cm:t[6],cd:t[7]}}
const MODULES=[
 {t:'Module 1',d:'Introduction to tooth morphology',pdf:'pdf/module1-tooth-morphology.pdf',pdfName:'Tooth Morphology, Chapter 12 (slides)'},
 {t:'Module 2',d:'Maxillary & mandibular incisors',pdf:'pdf/module2-incisors.pdf',pdfName:'Incisors (slides)'},
 {t:'Module 3',d:'Canines',pdf:'pdf/module3-maxillary-canine.pdf',pdfName:'Maxillary canine (lecture notes)'},
 {t:'Module 4',d:'Premolars — incl. mandibular 2nd premolar',pdf:'pdf/module4-mandibular-second-premolar.pdf',pdfName:'Mandibular second premolar (slides)'},
 {t:'Module 5',d:'Molars',pdf:'pdf/module5-molars.pdf',pdfName:'Morphology of permanent molars (Chapter 5)'}];
const $=s=>document.querySelector(s);
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// Carving steps from "Textbook of Dental Anatomy, Physiology & Occlusion" (Rashmi G S), Chapter 24. Stage 0 = preliminary markings. [name, isRoot]
const R=(a,from)=>a.map((n,i)=>[n,i+1>=from]);
const STEPSETS={
 inc:R(['Triangular proximal form','Convex labial surface','Concavoconvex lingual surface','Trapezoid facial form','Lingual convergence of crown','Lingual fossa grooves','Finishing touches to crown','Conical root (labial & lingual views)','Conical root (proximal view)','Cervical line carving & finishing'],8),
 can:R(['Triangular proximal form','Convex labial surface','Concavoconvex lingual surface','Pentagonal facial form','Lingual convergence of crown','Lingual fossae carving','Finishing touches to crown','Long conical root (labial & lingual views)','Broad conical root (proximal view)','Cervical line carving & finishing'],8),
 mxpm1:R(['Reduce crown height lingually','Pentagonal buccal & lingual crown form','Lingual convergence of crown','Buccal & lingual contours','Buccal & lingual ridges','Occlusal carving','Conical root (buccal & lingual views)','Bifurcated root (proximal view)','Mesial marginal developmental groove','Cervical line carving & finishing'],7),
 mxpm2:R(['Reduce crown height lingually','Pentagonal buccal & lingual crown form','Lingual convergence of crown','Buccal & lingual contours','Buccal & lingual ridges','Occlusal carving','Conical root (buccal & lingual views)','Single root (proximal view)','Mesial marginal developmental groove','Cervical line carving & finishing'],7),
 mdpm1:R(['Rhomboidal proximal form','Crests of buccal & lingual contours','Pentagonal crown (buccal & lingual views)','Buccal & lingual ridges','Lingual convergence of crown','Occlusal carving','Conical root (buccal & lingual views)','Broad conical root (proximal view)','Cervical line carving & finishing'],7),
 mdpm2:R(['Rhomboid proximal crown form','Crests of buccal & lingual contours','Pentagonal crown (facial view)','Buccal & lingual ridges','Occlusal carving','Conical root (buccal & lingual views)','Conical root (proximal view)','Cervical line carving & finishing'],6),
 mxm1:R(['Crest of curvature on buccal surface','Rhomboidal occlusal form','Developmental grooves on occlusal surface','Divide occlusal table buccal/lingual','Four major cusps','Oblique ridge','Cusp of Carabelli & finishing the crown','Divide root: buccal & palatal halves','Two buccal roots','Cervical line marking & finishing'],8),
 mxm2:R(['Crest of curvature on buccal surface','Rhomboidal occlusal form','Developmental grooves on occlusal surface','Divide occlusal table buccal/lingual','Four major cusps','Oblique ridge (less prominent)','Finishing the crown (no cusp of Carabelli)','Divide root: buccal & palatal halves','Two buccal roots','Cervical line marking & finishing'],8),
 mdm1:R(['Crests of curvature (buccal, lingual, proximal)','Rhomboidal proximal form','Occlusal form: round line angles','Divide occlusal table buccal/lingual','Five portions for five cusps','Carve the five cusps','Finish crown: deepen grooves','Conical root (proximal view)','Bifurcated roots','Finish: round the line angles'],8),
 mdm2:R(['Crests of curvature (buccal, lingual, proximal)','Rhomboidal proximal form','Occlusal form: round line angles','Divide occlusal table buccal/lingual','Cusp portions (no distal cusp)','Carve the cusps','Finish crown: deepen grooves','Conical root (proximal view)','Bifurcated roots','Finish: round the line angles'],8),
 m3:R(['Crown carving','Root carving','Finishing'],2)};
const STEPMAP={'Maxillary|Central incisor':'inc','Maxillary|Lateral incisor':'inc','Mandibular|Central incisor':'inc','Mandibular|Lateral incisor':'inc','Maxillary|Canine':'can','Mandibular|Canine':'can','Maxillary|First premolar':'mxpm1','Maxillary|Second premolar':'mxpm2','Mandibular|First premolar':'mdpm1','Mandibular|Second premolar':'mdpm2','Maxillary|First molar':'mxm1','Maxillary|Second molar':'mxm2','Mandibular|First molar':'mdm1','Mandibular|Second molar':'mdm2','Maxillary|Third molar':'m3','Mandibular|Third molar':'m3'};
const stepsOf=k=>STEPSETS[STEPMAP[k]];
const rootFrom=k=>stepsOf(k).findIndex(x=>x[1])+1;
const stageLabel=(k,n)=>n==0?'Preliminary markings (crown, root, base)':'Step '+n+' – '+stepsOf(k)[n-1][0];
const ROOT_TOL=0.2, BASE_MIN=2; // root carved from the book's first root step; root target = tooth's own root length (+/-20%); some base must remain
function tip(k,n,view){const r=refFor(k,view),wl=view=='MD'?'mesio-distal (M–D)':'bucco-lingual (B–L)',tot=r.len+r.root,st=stepsOf(k);
 if(n==0)return `Divide the block into crown, root and base. Mark the total length (${tot} mm = crown ${r.len} + root ${r.root}) and the crown–root line ${r.len} mm from the top, and the midline on every face. Keep the base.`;
 const last=n==st.length,first=n==rootFrom(k);
 if(last)return `Final check: total ${tot} mm, crown ${r.len} mm, root ${r.root} mm, ${wl} ${r.w} mm, cervical line curve mesial ${r.cm} / distal ${r.cd} mm.`;
 if(first)return `Carve the root to ${r.root} mm, tapering from the ${r.cerv} mm cervix. Leave some base uncarved.`;
 if(st[n-1][1])return `Root step. Target root length ${r.root} mm. Leave some base uncarved.`;
 return `Crown targets: ${wl} ${r.w} mm at the crown, ${r.cerv} mm at the cervix; length ${r.len} mm. Do not cut into the lower part: the base must stay.`}
let S={stage:0,tooth:'Mandibular|Second premolar',flip:false,view:'MD',photo:null,hash:0,res:null};
const screens={
home(){return `<h2>Welcome</h2>
<div class="card"><h3>Practise carving, get a score</h3><p>Carve your chosen tooth in a 38 × 13 × 13 mm block, photograph it and receive a score out of 10.</p></div>
<button class="btn" data-go="practical">Submit a carving</button><button class="btn alt" data-go="learn">Open learning modules</button>

<div class="foot"><img src="img/bvdu.png" alt="Bharati Vidyapeeth"></div>`},
learn(){return `<h2>Learning modules</h2>`+MODULES.map(m=>`<div class="card"><h3>${m.t}</h3><p>${m.d}</p>${m.pdf?`<a class="btn alt" href="${m.pdf}" target="_blank" rel="noopener">📄 ${m.pdfName} (PDF)</a>`:'<p class="muted">PDF notes, question bank and video links will load here.</p>'}</div>`).join('')},
practical(){return `<h2>Practical submission</h2>
<div class="card"><h3>1. Tooth carved</h3><select id="tooth">${Object.keys(TEETH).map(a=>`<optgroup label="${a}">${Object.keys(TEETH[a]).map(b=>`<option value="${a}|${b}" ${S.tooth==a+'|'+b?'selected':''}>${a} ${b.toLowerCase()}</option>`).join('')}</optgroup>`).join('')}</select></div>
<div class="card"><h3>2. Carving stage</h3><select id="stage">${[0,...stepsOf(S.tooth).map((_,i)=>i+1)].map(n=>`<option value="${n}" ${S.stage==n?'selected':''}>${n==0?stageLabel(S.tooth,0):stageLabel(S.tooth,n)}</option>`).join('')}</select><p class="muted" style="margin-top:8px">💡 ${tip(S.tooth,S.stage,S.view)}</p></div>
<div class="card"><h3>3. View photographed</h3><div class="seg"><button data-v="MD" class="${S.view=='MD'?'on':''}">Facial view</button><button data-v="BL" class="${S.view=='BL'?'on':''}">Proximal view</button></div>
<div class="seg"><button id="flip" class="${S.flip?'on':''}">${S.view=='MD'?'Mesial on the right':'Buccal on the right'}</button></div>
<p class="muted" style="margin-top:-2px">Tap if the mesial (or buccal) side is on the RIGHT of your photo; default is left.</p><p>Gold standard: crown ${refFor(S.tooth,S.view).len} mm · width ${refFor(S.tooth,S.view).w} mm · cervix ${refFor(S.tooth,S.view).cerv} mm</p></div>
<div class="card"><h3>4. Photo (one at a time)</h3>
${S.photo?`<img class="pv" src="${S.photo}">`:`<img class="pv" src="img/sample_block.jpg" style="opacity:.6"><p class="muted">Photo tips: plain even background, whole block at the bottom, carving upright, no shadow touching the block.</p>`}
<label class="btn alt" for="f">Take / choose photo</label><input id="f" type="file" accept="image/*" capture="environment">
</div>
<button class="btn" id="go" ${S.photo?'':'disabled style="opacity:.5"'}>${S.busy?'Measuring…':'Get score'}</button>${S.err?`<div class="card" style="margin-top:12px"><p style="color:#ff9bb8">${S.err}</p></div>`:''}`},
result(){const r=S.res;if(!r)return screens.practical();return `<h2>Result</h2>
<div class="card"><div class="score">${r.score.toFixed(1)}<small style="font-size:24px"> / 10</small></div><p style="text-align:center">${toothName(r.tooth)} · ${r.stage==0?'Markings':'Step '+r.stage} · ${r.view=='MD'?'Facial':'Proximal'} view · score = 10 − error%/10, rounded to 0.5</p></div>
<div class="card"><img class="pv" style="background:#fff" src="${r.overlay}"><div class="card"><table><tr><th>Check</th><th>Yours</th><th></th></tr>${r.checks.map(c=>`<tr><td>${c[0]}</td><td>${c[1]}</td><td>${c[2]?'✅':'⚠️'}</td></tr>`).join('')}</table></div>
<p class="muted">${r.marks?'Yellow = top of block · blue = crown–root mark · green = total length mark · red = bottom of block.':''}</p><p class="muted" ${r.marks?'hidden':''}>Red = top of wax block · green = max crown width · blue = width at cervix · yellow = crown length. M = mesial, D = distal, B = buccal (facial), L = lingual.</p></div>
<div class="card"><table><tr><th>Measure</th><th>Ref</th><th>Yours</th><th>Err</th></tr>${r.rows.map(x=>`<tr><td>${x[0]}</td><td>${x[1]} mm</td><td>${x[2]} mm</td><td>${x[3]}%</td></tr>`).join('')}</table></div>
<button class="btn" data-go="practical">Submit another</button>`},
perf(){const h=store.get('hist',[]);const avg=h.length?(h.reduce((a,b)=>a+b.score,0)/h.length).toFixed(1):'–';
return `<h2>Progress</h2><div class="card"><h3>${h.length} submissions · average ${avg}</h3></div>`+
(h.slice().reverse().map(x=>`<div class="card"><div class="row"><b>${x.score.toFixed(1)} / 10</b><span class="muted">${x.tooth?toothName(x.tooth)+' · ':''}${x.stage!=null?(x.stage==0?'Markings':'Step '+x.stage)+' · ':''}${x.view=='MD'?'Facial':'Proximal'} · ${x.date}</span></div><div class="bar"><i style="width:${x.score*10}%"></i></div></div>`).join('')||'<p class="muted">No submissions yet.</p>')+
(h.length?'<button class="btn alt" id="clr">Clear history</button>':'')}
};
function go(v,back){if(!back&&v!==S.cur&&S.cur){(S.stack=S.stack||[]).push(S.cur);try{history.pushState({n:S.stack.length},'')}catch(e){}}S.cur=v;const bk=document.getElementById('back');if(bk)bk.hidden=!(S.stack&&S.stack.length);$('#app').innerHTML=screens[v]();document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.go==(v=='result'?'practical':v)));bind();scrollTo(0,0)}
function hashStr(s){let h=7;for(let i=0;i<s.length;i+=97)h=(h*31+s.charCodeAt(i))>>>0;return h}
function score(r,view,root){const ref=refFor(S.tooth,view),wl=view=='MD'?'M–D':'B–L';
 let rows=[[wl+' max crown width',ref.w,r.maxw],[wl+' width at cervix',ref.cerv,r.cervix]];if(!root)rows.unshift(['Crown length',ref.len,r.length]);
 rows=rows.map(x=>[x[0],x[1],x[2].toFixed(1),(Math.abs(x[2]-x[1])/x[1]*100).toFixed(1)]);
 const err=rows.reduce((a,x)=>a+ +x[3],0)/rows.length;
 const checks=[['Root base left (some must remain, ≥ '+BASE_MIN+' mm)',r.baseLeft.toFixed(1)+' mm',r.baseLeft>=BASE_MIN]];
 if(root)checks.unshift(['Root carved (target '+ref.root+' mm ±'+Math.round(ROOT_TOL*100)+'%)',r.rootCarved.toFixed(1)+' mm',Math.abs(r.rootCarved-ref.root)<=ROOT_TOL*ref.root]);
 return {score:Math.min(10,Math.max(0,Math.round((10-err/10)*2)/2)),rows,checks,view,tooth:S.tooth}}
function bind(){
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
 const sg=$('#stage');if(sg)sg.onchange=()=>{S.stage=+sg.value;go('practical')};
 const th=$('#tooth');if(th)th.onchange=()=>{S.tooth=th.value;if(S.stage>stepsOf(S.tooth).length)S.stage=stepsOf(S.tooth).length;go('practical')};
 const fl=$('#flip');if(fl)fl.onclick=()=>{S.flip=!S.flip;go('practical')};
 document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{S.view=b.dataset.v;go('practical')});
 const f=$('#f');if(f)f.onchange=e=>{const file=e.target.files[0];if(!file)return;const rd=new FileReader();rd.onload=()=>{S.photo=rd.result;S.err='';go('practical')};rd.readAsDataURL(file)};
 const g=$('#go');if(g)g.onclick=async()=>{if(!S.photo||S.busy)return;S.busy=true;S.err='';go('practical');
  try{if(S.stage==0){const rf=refFor(S.tooth,S.view);try{const a=await analyseMarks(S.photo,S.view,S.flip,{crownRef:rf.len,rootRef:rf.root});S.busy=false;if(a.error){S.err=a.error;return go('practical')}
   const rows=[['Crown–root mark (from top)',rf.len,a.marks.crownMark],['Total length mark (crown + root)',rf.len+rf.root,a.marks.totalMark]].map(x=>[x[0],x[1],x[2].toFixed(1),(Math.abs(x[2]-x[1])/x[1]*100).toFixed(1)]);
   const err=rows.reduce((q,x)=>q+ +x[3],0)/rows.length;S.res={score:Math.min(10,Math.max(0,Math.round((10-err/10)*2)/2)),rows,checks:[['Block length (38 mm block)',a.marks.blockLen.toFixed(1)+' mm',Math.abs(a.marks.blockLen-38)<=4]],view:S.view,tooth:S.tooth,stage:S.stage,overlay:a.overlay,marks:true};
   const h=store.get('hist',[]);h.push({score:S.res.score,view:S.view,tooth:S.tooth,stage:S.stage,date:new Date().toLocaleDateString()});store.set('hist',h);return go('result')}catch(e){S.busy=false;S.err='Could not read this photo. Try another one.';return go('practical')}}
  const root=S.stage>=rootFrom(S.tooth),a=await analyse(S.photo,S.view,S.flip,{root,crownRef:refFor(S.tooth,S.view).len});S.busy=false;if(a.error){S.err=a.error;return go('practical')}
   S.res=Object.assign(score(a.r,S.view,S.stage>=rootFrom(S.tooth)),{stage:S.stage},{overlay:a.overlay});const h=store.get('hist',[]);h.push({score:S.res.score,view:S.view,stage:S.stage,tooth:S.tooth,date:new Date().toLocaleDateString()});store.set('hist',h);go('result')}
  catch(e){S.busy=false;S.err='Could not read this photo. Try another one.';go('practical')}};
 const c=$('#clr');if(c)c.onclick=()=>{store.set('hist',[]);go('perf')};
}
function goBack(){if(S.stack&&S.stack.length){S.busy=false;go(S.stack.pop(),true)}}
window.addEventListener('popstate',goBack);
const bkb=document.getElementById('back');if(bkb)bkb.onclick=()=>{if(S.stack&&S.stack.length){try{history.back()}catch(e){goBack()}}};
go('home');
