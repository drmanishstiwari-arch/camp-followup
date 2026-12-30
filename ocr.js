/* Reads a registration slip on the phone itself. The photo never leaves the phone for this step.
   Text models: PaddleOCR PP-OCRv4 (Apache 2.0). Files are fetched once, checked against a fixed fingerprint, then kept on the phone. */
const N='https://cdn.jsdelivr.net/npm/',FILES={
 ort:[N+'onnxruntime-web@1.31.1/dist/ort.wasm.bundle.min.mjs','6BIdAwCg9wGA2hDYLN3zCVAyr+OTK4s2qFUOqXyyOMHOmbTE+W9CyVIpApOKhHN8'],
 wasm:[N+'onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm','bQJgW/bZhNOlc9KU45Zu0dyd0EFfNpkOZjfHyH/90dkZQSBBGkFTsAJaabSyYA4Z'],
 det:[N+'@gutenye/ocr-models@1.4.2/assets/ch_PP-OCRv4_det_infer.onnx','OhRErVT6e+3CNz1BTZeAeIrChF1wlE9tuElao0v5TeKMLLM1gRs7L9jwrdBucpv3'],
 rec:[N+'@gutenye/ocr-models@1.4.2/assets/ch_PP-OCRv4_rec_infer.onnx','neSGC7sm4wq+Fvl0WDI86X0A3cqvxOyH4zQXAuGgRyt11E9uyPeBz44lB1hIS2jp']};
const CH="'208-7>:],13!|;H./*54(6)su[9SYFDAPT@%\"r=q?Jl&xzetb<Lwih+IBN^_M}~ZCoEf\\UapyngQOk$cvWRGdKXm`V#{j",IX=[1,25,26,27,28,29,31,32,33,34,93,94,166,401,402,425,466,487,488,631,632,721,933,965,1033,1034,1105,1109,1217,1218,1219,1220,1221,1310,1381,1529,1811,1822,1958,1989,2156,2456,2697,2710,2854,2993,3316,3332,3333,3463,3490,3506,3537,3538,3539,3573,3587,3588,3589,3626,3627,3639,4078,4128,4136,4244,4245,4381,4389,4428,4497,4544,4545,4546,4547,4548,4731,4741,4849,4885,4902,4922,5033,5127,5128,5171,5193,5200,5233,5335,5405,5461,5489,5493],SP=6624;
const get=async([u,h])=>{const o={integrity:'sha384-'+h,mode:'cors',credentials:'omit'};let c=null;try{c=await caches.open('slip-reader-1');const m=await c.match(u);if(m)return m.arrayBuffer()}catch{}
 const r=await fetch(u,o);if(!r.ok)throw Error('download');if(c)await c.put(u,r.clone()).catch(()=>{});return r.arrayBuffer()};
let boot=null;const start=()=>boot??=(async()=>{const [j,w,d,r]=await Promise.all([FILES.ort,FILES.wasm,FILES.det,FILES.rec].map(get));
 const ort=await import(URL.createObjectURL(new Blob([j],{type:'text/javascript'})));ort.env.wasm.wasmBinary=w;ort.env.wasm.numThreads=1;ort.env.logLevel='error';
 return{ort,det:await ort.InferenceSession.create(d),rec:await ort.InferenceSession.create(r)}})().catch(e=>{boot=null;throw e});

async function lines({ort,det,rec},bmp){
 const k0=Math.min(1,1600/Math.max(bmp.width,bmp.height)),W=Math.round(bmp.width*k0),H=Math.round(bmp.height*k0),cv=new OffscreenCanvas(W,H),cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0,W,H);const px=cx.getImageData(0,0,W,H).data;
 // find the pieces of text
 const s=Math.min(1,960/Math.max(W,H)),w=Math.max(32,Math.round(W*s/32)*32),h=Math.max(32,Math.round(H*s/32)*32),c2=new OffscreenCanvas(w,h),x2=c2.getContext('2d');x2.imageSmoothingQuality='high';x2.drawImage(cv,0,0,w,h);const q=x2.getImageData(0,0,w,h).data,n=w*h,t=new Float32Array(3*n);
 for(let i=0;i<n;i++){t[i]=(q[i*4+2]/255-.485)/.229;t[n+i]=(q[i*4+1]/255-.456)/.224;t[2*n+i]=(q[i*4]/255-.406)/.225}
 const p=(await det.run({[det.inputNames[0]]:new ort.Tensor('float32',t,[1,3,h,w])}))[det.outputNames[0]].data,seen=new Uint8Array(n),stack=new Int32Array(n),B=[];
 for(let i=0;i<n;i++){if(seen[i]||p[i]<.3)continue;let top=0,cnt=0,sum=0;const X=[],Y=[];stack[top++]=i;seen[i]=1;
  while(top){const j=stack[--top],x=j%w,y=(j-x)/w;cnt++;sum+=p[j];X.push(x);Y.push(y);for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const a=x+dx,b=y+dy,m=b*w+a;if(a>=0&&b>=0&&a<w&&b<h&&!seen[m]&&p[m]>=.3){seen[m]=1;stack[top++]=m}}}
  if(cnt<12||sum/cnt<.5)continue;const mx=X.reduce((a,b)=>a+b)/cnt,my=Y.reduce((a,b)=>a+b)/cnt;let a=0,b=0,c=0;for(let j=0;j<cnt;j++){const u=X[j]-mx,v=Y[j]-my;a+=u*u;b+=v*v;c+=u*v}B.push({X,Y,mx,my,th:.5*Math.atan2(2*c,a-b)})}
 const size=(b,th)=>{const C=Math.cos(th),S=Math.sin(th);let a=1e9,z=-1e9,c=1e9,d=-1e9;for(let j=0;j<b.X.length;j++){const u=(b.X[j]-b.mx)*C+(b.Y[j]-b.my)*S,v=-(b.X[j]-b.mx)*S+(b.Y[j]-b.my)*C;if(u<a)a=u;if(u>z)z=u;if(v<c)c=v;if(v>d)d=v}return[a,z+1,c,d+1]};
 const long=B.filter(b=>{const e=size(b,b.th);return(e[1]-e[0])>4*(e[3]-e[2])&&Math.abs(b.th)<.7}).map(b=>b.th).sort((a,b)=>a-b),tilt=long.length?long[long.length>>1]:0,out=[];
 for(const b of B){const e0=size(b,b.th),th=(e0[1]-e0[0])>4*(e0[3]-e0[2])&&Math.abs(b.th-tilt)<.2?b.th:tilt,e=size(b,th),bw=e[1]-e[0],bh=e[3]-e[2];if(bw<bh*.8)continue;const g=bw*bh*1.7/(2*(bw+bh)),u0=e[0]-g,v0=e[2]-g,uw=bw+2*g,vh=bh+2*g,fx=W/w,fy=H/h;
  const RH=48,RW=Math.min(1600,Math.max(32,Math.ceil(RH*uw*fx/(vh*fy)))),r=new Float32Array(3*RH*RW),C=Math.cos(th),S=Math.sin(th),m=RH*RW;
  for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){const u=u0+(x+.5)/RW*uw,v=v0+(y+.5)/RH*vh,sx=Math.min(W-1.001,Math.max(0,(b.mx+u*C-v*S)*fx)),sy=Math.min(H-1.001,Math.max(0,(b.my+u*S+v*C)*fy)),ix=sx|0,iy=sy|0,ax=sx-ix,ay=sy-iy,o=(iy*W+ix)*4,l=W*4,z=y*RW+x;
   for(let c=0;c<3;c++){const k=2-c;r[c*m+z]=((px[o+k]*(1-ax)+px[o+4+k]*ax)*(1-ay)+(px[o+l+k]*(1-ax)+px[o+l+4+k]*ax)*ay)/127.5-1}}
  const R=(await rec.run({[rec.inputNames[0]]:new ort.Tensor('float32',r,[1,3,RH,RW])}))[rec.outputNames[0]],T=R.dims[1],V=R.dims[2],D=R.data;let last=-1;const cs=[];let sp=0;
  for(let i=0;i<T;i++){const o=i*V;let best=-1,bp=D[o];for(let j=0;j<IX.length;j++)if(D[o+IX[j]]>bp){bp=D[o+IX[j]];best=j}sp=Math.max(sp,D[o+SP]);if(best>=0){if(best!==last)cs.push({c:CH[best],p:bp,t:i,e:i,sp}),sp=0;else{const l=cs.at(-1);l.p=Math.max(l.p,bp);l.e=i;sp=0}}last=best}
  if(!cs.length)continue;const gap=cs.slice(1).map((c,i)=>c.t-cs[i].e),med=gap.slice().sort((a,b)=>a-b)[gap.length>>1]||1;cs.forEach((c,i)=>c.g=i?gap[i-1]:0);
  const CT=Math.cos(-tilt),ST=Math.sin(-tilt),X=b.mx*fx,Y=b.my*fy;out.push({cs,med,s:cs.map((c,i)=>(i&&(c.sp>.2||c.g>=Math.max(4,med*2))?' ':'')+c.c).join(''),x:X*CT-Y*ST-uw*fx/2,x2:X*CT-Y*ST+uw*fx/2,y:X*ST+Y*CT,h:vh*fy,ox:X,oy:Y,w:uw*fx,k:k0})}
 return out}

// Only details that are clearly on the slip are returned. Anything doubtful stays empty.
function pick(L){const o={name:'',phone:'',alt:'',age:'',sex:'',regn:''},join=b=>b.s.replace(/ /g,''),find=r=>L.find(b=>r.test(join(b)));
 const sexL=find(/^Sex\/?Age/i),regL=find(/^Reg[nm]?\.?D(ate?|t)/i),dmgV=find(/^DMG-?[A-Z]/),con=find(/^Contact/i)||find(/No\(s\)|^Phone|^Mobile/i),row=(a,b)=>Math.abs(a.y-b.y)<Math.max(a.h,b.h)*1.1;
 const tt=L.find(b=>/^(Mrs?|Ms|Smt|Shri|Sri|Miss|Master|Baby|Kum|Md)[.,: ]/i.test(b.s)||/^(Mrs?|Smt)\.?[A-Z]{4}/.test(b.s))||L.filter(b=>dmgV&&/^[A-Z][A-Za-z. ]{4,}$/.test(b.s)&&Math.abs(b.x-dmgV.x)<b.h*1.5&&b.y<dmgV.y-b.h*.4&&dmgV.y-b.y<b.h*4)[0];
 if(tt){const part=L.filter(b=>b===tt||(b.x>tt.x-tt.h*.8&&(!sexL||b.x<sexL.x-tt.h*.3)&&b.y>tt.y-tt.h*.6&&b.y<(dmgV&&dmgV.y>tt.y?dmgV.y-tt.h*.45:tt.y+tt.h*.5)&&/^[A-Z.' ]{2,}$/.test(b.s)));
  const rows=[];part.sort((a,b)=>a.y-b.y).forEach(b=>{const r=rows.find(r=>Math.abs(r[0].y-b.y)<b.h*.45);r?r.push(b):rows.push([b])});
  let s=rows.map(r=>r.sort((a,b)=>a.x-b.x).map(b=>b.s).join(' ')).join(' ').replace(/\s+/g,' ').trim();s=s.replace(/^S[Il1i]?m[Il1i]?t[.,: ]+/i,'Smt. ').replace(/\bSK(?=[A-Z]{4})/,'SK ').replace(/^(Mrs|Mr|Ms|Smt|Shri|Sri|Miss|Master|Baby|Kum)[.,:]? ?/i,(m,a)=>a[0].toUpperCase()+a.slice(1).toLowerCase()+'. ');if(/^[A-Za-z.' ]{4,80}$/.test(s))o.name=s}
 let ag=null;for(const b of L){ag=/(Female|Male)[^\dA-Za-z]?(\d{1,3}) ?y/i.exec(join(b));if(ag)break}
 if(!ag){const b=L.find(b=>/^(Female|Male)/i.test(b.s));if(b)o.sex=/^F/i.test(b.s)?'Female':'Male'}else{o.sex=/^f/i.test(ag[1])?'Female':'Male';let n=+ag[2];if(n>115&&ag[2][0]==='1')n=+ag[2].slice(1);if(n>0&&n<116)o.age=n+' yrs'}
 const valid=(d,m,y)=>{const t=new Date(Date.UTC(+y,m-1,+d)),v=+m<13&&t.getUTCDate()===+d?t.toISOString().slice(0,10):'';return v&&v<=new Date(Date.now()+198e5).toISOString().slice(0,10)&&v>'2000'?v:''};
 if(regL){const c=L.map(b=>[b,/^:?(\d{2})\/(\d{2})\/(20\d{2})$/.exec(join(b))]).filter(([b,m])=>m&&b.x>regL.x&&row(b,regL)).sort((a,b)=>Math.abs(a[0].y-regL.y)-Math.abs(b[0].y-regL.y))[0],i=/Date:?(\d{2})\/(\d{2})\/(20\d{2})/i.exec(join(regL)),m=i||c?.[1];if(m)o.regn=valid(m[1],m[2],m[3])}
 // phone numbers: every digit must be read with confidence, otherwise the box is left for the caller
 const nums=[];let weak=false;const near=con?L.filter(b=>b===con||(b.x>con.x&&row(b,con))):[],cand=near.some(b=>/\d{8}/.test(join(b)))?near:L;
 for(const b of cand.sort((a,b)=>a.x-b.x)){let run=[];const end=()=>{if(run.length===10||run.length===20||(run.length===12&&run[0].c==='9'&&run[1].c==='1')||(run.length===11&&run[0].c==='0')){const r=run.length===20?[run.slice(0,10),run.slice(10)]:[run.slice(-10)];for(const d of r){const v=d.map(c=>c.c).join('');if(!/^[6-9]/.test(v))continue;if(Math.min(...d.map(c=>c.p))<.8){weak=true;nums.push('')}else nums.push(v)}}else if(run.length>7)weak=true;run=[]};
  for(const c of b.cs){if(/\d/.test(c.c))run.push(c);else end()}end()}
 o.phone=nums[0]||'';o.alt=nums[1]&&nums[1]!==nums[0]?nums[1]:'';return{o,weak,near:near.length?near:null}}
// A close-up of the contact line, so the caller can compare every digit
async function strip(bmp,near){const b=near.filter(b=>/\d{5}/.test(b.s));if(!b.length)return null;const k=b[0].k,x0=Math.max(0,Math.min(...b.map(b=>b.ox-b.w/2-b.h))),x1=Math.min(bmp.width*k,Math.max(...b.map(b=>b.ox+b.w/2+b.h))),y0=Math.min(...b.map(b=>b.oy-b.h*.8)),y1=Math.max(...b.map(b=>b.oy+b.h*.8)),W=Math.round(x1-x0),H=Math.round(y1-y0),z=900/W,c=new OffscreenCanvas(900,Math.round(H*z));c.getContext('2d').drawImage(bmp,x0/k,y0/k,W/k,H/k,0,0,c.width,c.height);return c.convertToBlob({type:'image/jpeg',quality:.8})}
onmessage=async e=>{const{id,blob,warm,fetch:only,debug}=e.data;try{if(only){for(const k in FILES)await get(FILES[k]);return}const m=await start();if(warm)return postMessage({id,ok:true});const bmp=await createImageBitmap(blob),L=await lines(m,bmp),{o,weak,near}=pick(L);postMessage({id,ok:true,o,weak,strip:near?await strip(bmp,near).catch(()=>null):null,raw:debug?L:undefined})}catch(x){postMessage({id,ok:false,error:String(x&&x.message||x)})}};
