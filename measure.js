// In-browser port of the Gradio measurement step: segment -> make upright -> measure -> draw lines.
// Segmentation here is a simple colour-distance method (plain background assumed), not the U2-Net model.
const BLOCK_W_MM=13, MAXD=640;
function loadImage(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})}
function toRGB(img,maxd=MAXD){let s=Math.min(1,maxd/Math.max(img.naturalWidth,img.naturalHeight));const w0=Math.max(1,Math.round(img.naturalWidth*s)),h0=Math.max(1,Math.round(img.naturalHeight*s));
 const c=document.createElement('canvas');c.width=w0;c.height=h0;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w0,h0);const full=x.getImageData(0,0,w0,h0).data;
 // strip black letterbox bars (screenshots / video frames): rows or columns that are nearly black everywhere
 const rowDark=y=>{for(let xx=0;xx<w0;xx+=2){const i=(y*w0+xx)*4;if(Math.max(full[i],full[i+1],full[i+2])>=30)return false}return true};
 const colDark=xx=>{for(let y=0;y<h0;y+=2){const i=(y*w0+xx)*4;if(Math.max(full[i],full[i+1],full[i+2])>=30)return false}return true};
 let y0=0,y1=h0,x0=0,x1=w0;while(y0<y1-10&&rowDark(y0))y0++;while(y1>y0+10&&rowDark(y1-1))y1--;while(x0<x1-10&&colDark(x0))x0++;while(x1>x0+10&&colDark(x1-1))x1--;
 const w=x1-x0,h=y1-y0,d=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++){const so=((y+y0)*w0+x0)*4;d.set(full.subarray(so,so+w*4),y*w*4)}
 return {w,h,d}}
function med(a){a.sort((x,y)=>x-y);return a[a.length>>1]}
function segment(rgbImg){
 const {w,h,d}=rgbImg;
 let m=segmentChroma(rgbImg);
 const bad=mk=>{if(!mk)return true;let n=0,x0=w,x1=0,y0=h,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mk[y*w+x]){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return n/(w*h)>.4||((x1-x0)>.9*w&&(y1-y0)>.9*h)};
 if(bad(m)){ // fallback: yellow wax on a neutral background -> use yellowness (R+G)/2-B
  const dist=new Float32Array(w*h);let mx=0;for(let i=0;i<w*h;i++){const v=Math.max(0,(d[i*4]+d[i*4+1])/2-d[i*4+2]);dist[i]=v;if(v>mx)mx=v}
  if(mx>=25){const m2=maskFromDist(dist,mx,w,h);if(!bad(m2))m=m2}}
 return bad(m)?null:m}
function segmentChroma({w,h,d}){
 const R=[],G=[],B=[];const add=(x,y)=>{const i=(y*w+x)*4;R.push(d[i]);G.push(d[i+1]);B.push(d[i+2])};
 const t=Math.max(2,Math.round(Math.min(w,h)*.015));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<t||y<t||x>=w-t||y>=h-t)add(x,y);
 const bg=[med(R),med(G),med(B)],bb=bg[0]*bg[0]+bg[1]*bg[1]+bg[2]*bg[2]||1;
 const dist=new Float32Array(w*h);let mx=0;
 for(let i=0;i<w*h;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];const k=(r*bg[0]+g*bg[1]+b*bg[2])/bb; // shadows = scaled background -> ~0 residual
  const dr=r-k*bg[0],dg=g-k*bg[1],db=b-k*bg[2];const v=Math.sqrt(dr*dr+dg*dg+db*db);dist[i]=v;if(v>mx)mx=v}
 if(mx<12)return null;
 return maskFromDist(dist,mx,w,h)}
function maskFromDist(dist,mx,w,h){
 const hist=new Float64Array(256);for(let i=0;i<dist.length;i++)hist[Math.min(255,Math.floor(dist[i]/mx*255))]++;
 let tot=dist.length,sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let wb=0,sb=0,best=0,thr=0;
 for(let i=0;i<256;i++){wb+=hist[i];if(!wb)continue;const wf=tot-wb;if(!wf)break;sb+=i*hist[i];const m1=sb/wb,m2=(sum-sb)/wf,v=wb*wf*(m1-m2)*(m1-m2);if(v>best){best=v;thr=i}}
 let m=new Uint8Array(w*h);for(let i=0;i<m.length;i++)m[i]=dist[i]/mx*255>thr?1:0;
 m=morph(m,w,h,2,true);m=morph(m,w,h,2,false); // close then open
 m=largest(m,w,h);m=fillHoles(m,w,h);return m}
function morph(m,w,h,r,dilate){ // separable box dilate/erode
 const f=(src,hor)=>{const o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=dilate?0:1;for(let k=-r;k<=r;k++){const xx=hor?x+k:x,yy=hor?y:y+k;const p=(xx<0||yy<0||xx>=w||yy>=h)?0:src[yy*w+xx];if(dilate){if(p){v=1;break}}else if(!p){v=0;break}}o[y*w+x]=v}return o};
 return f(f(m,true),false)}
function largest(m,w,h){const lab=new Int32Array(w*h);let best=0,bi=0,n=0;const st=[];
 for(let i=0;i<m.length;i++)if(m[i]&&!lab[i]){n++;let c=0;st.push(i);lab[i]=n;while(st.length){const p=st.pop();c++;const x=p%w,y=(p/w)|0;
  for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&m[q]&&!lab[q]){lab[q]=n;st.push(q)}}
  if(c>best){best=c;bi=n}}
 const o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=lab[i]===bi?1:0;return o}
function fillHoles(m,w,h){const o=new Uint8Array(w*h).fill(1),st=[];const seed=p=>{if(!m[p]&&o[p]===1){o[p]=0;st.push(p)}};
 for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x)}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1)}
 while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&!m[q]&&o[q]===1){o[q]=0;st.push(q)}}
 return o}
function rotate(im,deg){const {w,h,m,d}=im;const D=Math.ceil(Math.hypot(w,h));const th=deg*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
 const om=new Uint8Array(D*D),od=new Uint8ClampedArray(D*D*3);
 for(let y=0;y<D;y++)for(let x=0;x<D;x++){const dx=x-D/2,dy=y-D/2;const sx=Math.round(c*dx+s*dy+w/2-.5),sy=Math.round(-s*dx+c*dy+h/2-.5);
  if(sx<0||sy<0||sx>=w||sy>=h)continue;const si=sy*w+sx;if(!m[si])continue;om[y*D+x]=1;od[(y*D+x)*3]=d[si*3];od[(y*D+x)*3+1]=d[si*3+1];od[(y*D+x)*3+2]=d[si*3+2]}
 return crop({w:D,h:D,m:om,d:od})}
function crop(im){const {w,h,m,d}=im;let x0=w,x1=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 const W=x1-x0+1,H=y1-y0+1,om=new Uint8Array(W*H),od=new Uint8ClampedArray(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const si=(y+y0)*w+x+x0;om[y*W+x]=m[si];od[(y*W+x)*3]=d[si*3];od[(y*W+x)*3+1]=d[si*3+1];od[(y*W+x)*3+2]=d[si*3+2]}
 return {w:W,h:H,m:om,d:od}}
function edges(im){const L=new Float64Array(im.h),Rr=new Float64Array(im.h);for(let y=0;y<im.h;y++){let a=-1,b=-1;for(let x=0;x<im.w;x++)if(im.m[y*im.w+x]){if(a<0)a=x;b=x}if(a>=0){L[y]=a;Rr[y]=b+1}}return [L,Rr]}
function upright(im0){ // long axis vertical, block at bottom
 let n=0,sx=0,sy=0;for(let y=0;y<im0.h;y++)for(let x=0;x<im0.w;x++)if(im0.m[y*im0.w+x]){n++;sx+=x;sy+=y}
 const mx=sx/n,my=sy/n;let cxx=0,cyy=0,cxy=0;for(let y=0;y<im0.h;y++)for(let x=0;x<im0.w;x++)if(im0.m[y*im0.w+x]){const dx=x-mx,dy=y-my;cxx+=dx*dx;cyy+=dy*dy;cxy+=dx*dy}
 const ang=.5*Math.atan2(2*cxy,cxx-cyy); // major axis direction
 let a=ang*180/Math.PI-90;a=((a+90)%180+180)%180-90;
 let out=[1,-1].map(s=>rotate(im0,s*a)).sort((p,q)=>p.w/p.h-q.w/q.h)[0];
 if(Math.abs(a)>60){const [L,Rr]=edges(out),wd=Array.from(L,(v,i)=>Rr[i]-v),k=Math.max(3,wd.length/7|0);
  const cv=x=>{const mu=x.reduce((s,v)=>s+v,0)/x.length;return Math.sqrt(x.reduce((s,v)=>s+(v-mu)**2,0)/x.length)/(mu+1e-6)};
  if(cv(wd.slice(0,k))<cv(wd.slice(-k)))out=flipV(out)}
 return out}
function flipV(im){const {w,h,m,d}=im,om=new Uint8Array(w*h),od=new Uint8ClampedArray(w*h*3);for(let y=0;y<h;y++){const sy=h-1-y;om.set(m.subarray(sy*w,sy*w+w),y*w);od.set(d.subarray(sy*w*3,sy*w*3+w*3),y*w*3)}return {w,h,m:om,d:od}}
function smooth(a){const o=new Float64Array(a.length);for(let i=0;i<a.length;i++){let s=0;for(let k=-2;k<=2;k++)s+=a[Math.min(a.length-1,Math.max(0,i+k))];o[i]=s/5}return o}
function medianOf(a){return med(Array.from(a))}
function measureTooth(im){
 const H=im.h;let [L,R]=edges(im);L=smooth(L);R=smooth(R);const wd=Array.from(R,(v,i)=>v-L[i]);
 const b0=Math.floor(H*.86),b1=Math.floor(H*.94);if(b1<=b0)return null;
 const bl=medianOf(L.slice(b0,b1)),br=medianOf(R.slice(b0,b1)),bw=br-bl;if(bw<5)return null;
 const dev=.04,run=Math.max(3,Math.round(H*.012)),startRow=Math.floor(H*.95);
 const sideTop=(e,ref)=>{for(let r=startRow;r>run;r--){let all=true;for(let k=r-run;k<r;k++)if(Math.abs(e[k]-ref)<=dev*bw){all=false;break}if(all)return r}return null};
 const tops=[sideTop(L,bl),sideTop(R,br)].filter(t=>t!==null&&t>.06*H).sort((a,b)=>a-b);
 if(!tops.length)return null;const bt=tops[0];
 const lo=Math.floor(bt*.90),hi=Math.floor(bt*.97),start=Math.floor(.02*bt);
 let widest=start,wm=-1;for(let r=start;r<hi;r++)if(wd[r]>wm){wm=wd[r];widest=r}
 if(hi-lo<2||bt*BLOCK_W_MM/bw<3)return null;
 const k=BLOCK_W_MM/bw,cerv=hi>lo?medianOf(wd.slice(lo,hi)):NaN;
 return {block_top_row:bt,widest_row:widest,L,R,length:bt*k,maxw:wm*k,cervix:cerv*k,k,bt}}
function drawOverlay(im,r,view,flip){const hgt=600,s=hgt/im.h,pad=190,PL=30,W=Math.round(im.w*s)+PL+pad,Hh=hgt+20;
 const ends=view==='MD'?['M','D']:['B','L'];if(flip)ends.reverse();const wl=view==='MD'?'M–D':'B–L';
 const c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,Hh);
 const src=document.createElement('canvas');src.width=im.w;src.height=im.h;const sx=src.getContext('2d'),id=sx.createImageData(im.w,im.h);
 for(let i=0;i<im.w*im.h;i++){id.data[i*4]=im.d[i*3];id.data[i*4+1]=im.d[i*3+1];id.data[i*4+2]=im.d[i*3+2];id.data[i*4+3]=255}sx.putImageData(id,0,0);
 x.drawImage(src,PL,10,Math.round(im.w*s),hgt);
 const Y=v=>v*s+10,X=v=>v*s+PL,tx=W-pad+26;x.lineWidth=2;x.font='bold 15px sans-serif';
 const line=(x0,y0,x1,y1,col)=>{x.strokeStyle=col;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke()};
 line(PL,Y(r.bt),W-pad,Y(r.bt),'#e11');
 const wr=r.widest_row;line(X(r.L[wr]),Y(wr),X(r.R[wr]),Y(wr),'#0a0');
 const tag=(xx,yy,t,col)=>{x.fillStyle=col;x.font='bold 17px sans-serif';x.fillText(t,xx,yy+6)};
 tag(X(r.L[wr])-18,Y(wr),ends[0],'#080');tag(X(r.R[wr])+5,Y(wr),ends[1],'#080');
 const br=r.cervRow!=null?Math.round(r.cervRow):Math.floor(r.bt*.93);line(X(r.L[br]),Y(br),X(r.R[br]),Y(br),'#06c');tag(X(r.L[br])-18,Y(br),ends[0],'#06c');tag(X(r.R[br])+5,Y(br),ends[1],'#06c');x.font='bold 15px sans-serif';
 const rows=[...im.m.keys()],top=(()=>{for(let y=0;y<im.h;y++)for(let xx=0;xx<im.w;xx++)if(im.m[y*im.w+xx])return y;return 0})();
 const cx=X((r.L[wr]+r.R[wr])/2);line(cx,Y(top),cx,Y(r.bt),'#e8a800');
 const lab=[[Y(wr)+5,`${wl} max ${r.maxw.toFixed(1)} mm`,'#080'],[Y(br)+22,`${wl} cervix ${r.cervix.toFixed(1)} mm`,'#06c'],[Y((top+r.bt)/2),r.cervRow!=null?`Carved ${(r.bt*r.k).toFixed(1)} mm`:`Length ${r.length.toFixed(1)} mm`,'#b80'],[Y((r.bt+im.h)/2)-10,`Base left ${r.baseLeft.toFixed(1)} mm`,'#a33']].sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<lab.length;i++)lab[i][0]=Math.max(lab[i][0],lab[i-1][0]+24);
 for(const [y,t,col] of lab){x.fillStyle=col;x.fillText(t,tx,Math.min(y,Hh-8))}
 return c.toDataURL('image/jpeg',.9)}
async function analyse(src,view,flip,opts={}){
 const img=await loadImage(src),rgb=toRGB(img),m=segment(rgb);if(!m)return {error:'No carving found in the photo. Use a plain, even background.'};
 const d=new Uint8ClampedArray(rgb.w*rgb.h*3);for(let i=0;i<rgb.w*rgb.h;i++){d[i*3]=rgb.d[i*4];d[i*3+1]=rgb.d[i*4+1];d[i*3+2]=rgb.d[i*4+2]}
 const up=upright(crop({w:rgb.w,h:rgb.h,m,d})),r=measureTooth(up);
 if(!r)return {error:'Could not find the wax block. Make sure the whole block is visible at the bottom of the photo, with no shadow touching it.'};
 r.baseLeft=(up.h-r.bt)*r.k;
 if(opts.root){const cr=opts.crownRef/r.k;if(cr>=r.bt-2)return {error:'The carved part is shorter than the crown length for this tooth. Check the stage, tooth and photo.'};
  const wd=Array.from(r.R,(v,i)=>v-r.L[i]);let w=Math.floor(.02*up.h)+1,wr=1,wm=-1;for(let i=1;i<cr;i++)if(wd[i]>wm){wm=wd[i];wr=i}
  r.widest_row=wr;r.maxw=wm*r.k;r.cervRow=cr;r.cervix=medianOf(wd.slice(Math.max(0,Math.floor(cr-w)),Math.min(wd.length,Math.ceil(cr+w))))*r.k;r.length=opts.crownRef;r.rootCarved=(r.bt-cr)*r.k}
 return {r,overlay:drawOverlay(up,r,view,flip)}}

// ---- Stages 1-2: measure the marked lines on the (uncarved) block -------------------------
function findMarks(im){
 const H=im.h,L=new Float64Array(H),Rr=new Float64Array(H),lum=new Float64Array(H);
 for(let y=0;y<H;y++){let a=-1,b=-1;for(let x=0;x<im.w;x++)if(im.m[y*im.w+x]){if(a<0)a=x;b=x}
  if(a<0){lum[y]=NaN;continue}const x0=Math.round(a+(b-a)*.2),x1=Math.round(b-(b-a)*.2);let sum=0,n=0;
  for(let x=x0;x<=x1;x++){const i=(y*im.w+x)*3;sum+=.3*im.d[i]+.59*im.d[i+1]+.11*im.d[i+2];n++}lum[y]=n?sum/n:NaN;L[y]=a;Rr[y]=b+1}
 const edge=Math.round(H*.06),w=Math.max(3,Math.round(H*.04)),dev=new Float64Array(H);
 for(let y=edge;y<H-edge;y++){let s=0,n=0;for(let k=-w;k<=w;k++){if(Math.abs(k)<2)continue;const v=lum[y+k];if(!isNaN(v)){s+=v;n++}}dev[y]=n?Math.abs(lum[y]-s/n):0}
 const sm=new Float64Array(H);for(let y=1;y<H-1;y++)sm[y]=(dev[y-1]+dev[y]*2+dev[y+1])/4;
 const med=medianOf(sm.slice(edge,H-edge)),thr=Math.max(1.2,med*3),peaks=[];
 for(let y=edge+1;y<H-edge-1;y++)if(sm[y]>thr&&sm[y]>=sm[y-1]&&sm[y]>=sm[y+1])peaks.push([y,sm[y]]);
 peaks.sort((a,b)=>b[1]-a[1]);const pick=[];for(const p of peaks){if(pick.every(q=>Math.abs(q[0]-p[0])>H*.04))pick.push(p);if(pick.length===8)break}
 if(pick.length<2)return null;return {cands:pick.map(p=>p[0]),L,R:Rr,H}}
async function analyseMarks(src,view,flip,opts){opts=opts||{};
 const img=await loadImage(src),rgb=toRGB(img,1400),m=segment(rgb);if(!m)return {error:'No block found in the photo. Use a plain, even background.'};
 const d=new Uint8ClampedArray(rgb.w*rgb.h*3);for(let i=0;i<rgb.w*rgb.h;i++){d[i*3]=rgb.d[i*4];d[i*3+1]=rgb.d[i*4+1];d[i*3+2]=rgb.d[i*4+2]}
 let up=upright(crop({w:rgb.w,h:rgb.h,m,d}));
 // block width -> scale
 const [L0,R0]=edges(up);const widths=Array.from(R0,(v,i)=>v-L0[i]).filter(v=>v>0);const bw=medianOf(widths);if(bw<5)return {error:'Could not read the block. Try another photo.'};
 const k=BLOCK_W_MM/bw;const f=findMarks(up);if(!f)return {error:'Could not find the two marked lines on the block. Mark them clearly and photograph the block face-on in even light.'};
 // candidate lines -> pick the pair (and block orientation) closest to the expected crown-root and total-length positions
 const e1=opts.crownRef,e2=opts.crownRef+opts.rootRef;let best=null;
 for(const flip of [false,true]){const pos=f.cands.map(r=>(flip?up.h-r:r)*k);for(const a of pos)for(const b2 of pos){if(b2<=a+1)continue;const c=Math.abs(a-e1)/e1+Math.abs(b2-e2)/e2;if(!best||c<best.c)best={c,a,b2,flip}}}
 if(!best)return {error:'Could not find the two marked lines on the block.'};
 if(best.flip)up=flipV(up);const rows=[best.a/k,best.b2/k];
 const crownMark=rows[0]*k,totalMark=rows[1]*k,blockLen=up.h*k;
 return {marks:{crownMark,totalMark,blockLen,rows,H:up.h},overlay:drawMarks(up,rows,k,view,flip,{crownMark,totalMark,blockLen})}}
function drawMarks(im,rows,k,view,flip,v){const hgt=600,s=hgt/im.h,pad=200,PL=30,W=Math.round(im.w*s)+PL+pad,Hh=hgt+20;
 const c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,Hh);
 const src=document.createElement('canvas');src.width=im.w;src.height=im.h;const sx=src.getContext('2d'),id=sx.createImageData(im.w,im.h);
 for(let i=0;i<im.w*im.h;i++){id.data[i*4]=im.d[i*3];id.data[i*4+1]=im.d[i*3+1];id.data[i*4+2]=im.d[i*3+2];id.data[i*4+3]=255}sx.putImageData(id,0,0);
 x.drawImage(src,PL,10,Math.round(im.w*s),hgt);const Y=t=>t*s+10;x.lineWidth=2;x.font='bold 15px sans-serif';
 const mk=(y,col,t)=>{x.strokeStyle=col;x.beginPath();x.moveTo(PL,Y(y));x.lineTo(W-pad,Y(y));x.stroke();x.fillStyle=col;x.fillText(t,W-pad+8,Y(y)+5)};
 mk(0,'#e8a800','Top of block (incisal end)');mk(rows[0],'#06c',`Crown–root mark ${v.crownMark.toFixed(1)} mm`);mk(rows[1],'#080',`Total length mark ${v.totalMark.toFixed(1)} mm`);mk(im.h-1,'#e11',`Block length ${v.blockLen.toFixed(1)} mm`);
 return c.toDataURL('image/jpeg',.9)}
