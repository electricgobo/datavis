// Values to play with
const ADAPT=.72;   // how far the eye adapts to the lamp. 1 = every white lamp looks neutral
const PINS=3;       // how many spots can be pinned
const SOFT=45;     // Broad: how far a pull spreads to both sides, in nm
const ROUND=99;     // rounded corners of the bars, in px. 99 = as round as possible
const GLIDE=90;     // pointing at a picture: how long the bars take to follow, in ms. 0 = at once
const GLARE=.75;   // strongly coloured light is dimmed until white paper reaches only this level, so it does not burn out
const FADE=.1;    // below this peak height the picture fades to black. Above it, brightness is evened out
const SEEN=.08;    // light weaker than this for the eye (sum of the curve times its sensitivity) darkens the picture, for example only deep red
const LEAST=.01;   // after any change by hand, bars lower than this part of the highest become zero: they can hardly be seen
const FIRST='LEDB3';// lamp at the start: D65, A, LEDV2, LEDB3, LEDB2, MIX or FL4
const MIX=[[450,22,.55],[525,35,.6],[590,20,.6],[630,20,.8]]; // LED RGBA: peak nm, width nm, strength

const TOUCH=matchMedia('(pointer:coarse)'),SMALL=matchMedia('(max-width:760px),(max-height:520px)');
const words=t=>TOUCH.matches?t.replace(/Point at/g,'Touch').replace(/Click/g,'Tap').replace(/click/g,'tap'):t;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),minus=t=>String(t).replace('-','−');
const norm=(s,p=.88)=>{const m=Math.max(...s);return s.map(v=>v/m*p)};
const STARTS={D65:'Daylight D65',A:'Incandescent',LEDV2:'LED High-CRI',LEDB3:'LED 4000 K',LEDB2:'LED 3000 K',MIX:'LED RGBA',FL4:'Fluorescent'};
const curveOf=k=>k==='A'?norm(planck(2855.5)):norm(CIE.lamps[k]);
let slide=false,slice=null; // slice: number of the bar that is shown alone
let S={base:[],start:FIRST},mode='',pic='painting',cmp=false,split=.5,M=null,past=[];
const light=()=>[...S.base];
const copy=()=>({base:[...S.base],start:S.start});
function keep(){past.push(copy());if(past.length>60)past.shift();$('undo').disabled=false}

// ---------- picture: WebGL adds up brightness times seven components ----------
const cv=$('c'),gl=cv.getContext('webgl2',{alpha:false,antialias:false});let prog,U={},TEX={};
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,`#version 300 es
uniform vec4 to,from;out vec2 t;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);t=from.xy+p*from.zw;vec2 q=to.xy+p*to.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1);}`));
gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;uniform sampler2D T[8];uniform vec3 A[8],B[8];uniform float cut;in vec2 t;out vec4 o;
void main(){float m=texture(T[0],t).r;float c[8];c[0]=1.;c[1]=texture(T[1],t).r;c[2]=texture(T[2],t).r;c[3]=texture(T[3],t).r;c[4]=texture(T[4],t).r;c[5]=texture(T[5],t).r;c[6]=texture(T[6],t).r;c[7]=texture(T[7],t).r;
vec3 s=vec3(0);bool mine=gl_FragCoord.x<cut;for(int i=0;i<8;i++)s+=c[i]*(mine?A[i]:B[i]);s=clamp(s*m*m,0.,1.);o=vec4(mix(12.92*s,1.055*pow(s,vec3(1./2.4))-.055,step(.0031308,s)),1);}`));
gl.linkProgram(prog);gl.useProgram(prog);for(const n of['to','from','A','B','cut','T'])U[n]=gl.getUniformLocation(prog,n);gl.uniform1iv(U.T,[0,1,2,3,4,5,6,7]);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)}
const IDLE=gl?'Drag in the chart to draw bars or delete them. Point at the picture for the spectrum of a spot, click to pin it.':'This browser cannot show the photographs (WebGL 2 is missing). Everything else works.';
function load(n){if(!gl||TEX[n]||!PICS[n])return;TEX[n]={ready:false};Promise.all(PICS[n].img.map(u=>{const i=new Image;i.src=u;return i.decode().then(()=>i)})).then(L=>{TEX[n].t=L.map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t});TEX[n].ready=true;ask();setTimeout(()=>{TEX[n].px=L.map(i=>{const k=document.createElement('canvas');k.width=i.naturalWidth;k.height=i.naturalHeight;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);const d=g.getImageData(0,0,k.width,k.height).data,o=new Uint8Array(k.width*k.height);for(let j=0;j<o.length;j++)o[j]=d[4*j];return{w:k.width,h:k.height,o}})},60)})}
const calm=(m,W,duv)=>Math.min(1,(GLARE+(1.25-GLARE)*Math.exp(-((duv/.035)**2)))/Math.max(...M3(m,W)));
// Colour of brightness and components under a light, as linear sRGB
function columns(s,duv,P,level=1){if(V.grey){const f=P.gain*P.top*level,b=P.base.map(b=>b[slice]*f);return new Float32Array([b[0]+P.lo.reduce((t,l,i)=>t+l*b[i+1],0),...P.lo.map((l,i)=>b[i+1]*(P.hi[i]-l))].flatMap(v=>[v,v,v]))}const w=CIE.obs2.map(c=>dot(c,s)),W=w.map(v=>v/w[1]),m=toScreen(W,duv,ADAPT),q=P.base.map(b=>M3(m,CIE.obs2.map(c=>{let t=0;for(let i=0;i<N;i++)t+=c[i]*s[i]*b[i];return t/w[1]}))),k=P.gain*P.top*level*calm(m,W,duv);
 const z=q[0].map((v,j)=>v+P.lo.reduce((t,l,i)=>t+l*q[i+1][j],0));return new Float32Array([z,...P.lo.map((l,i)=>q[i+1].map(v=>v*(P.hi[i]-l)))].flat().map(v=>v*k))}
// Arrange the single photographs in rows, as large as possible for this window. A tile is x, y, width, height in the sheet and an optional enlargement
function arrange(P,w,h){const T=P.tiles.map(([x,y,a,b,z=1])=>[x,y,a*z,b*z]),n=T.length,gap=26;let best=null;for(let b=0;b<1<<(n-1);b++){const rows=[[0]];for(let i=1;i<n;i++)b>>(i-1)&1?rows.push([i]):rows[rows.length-1].push(i);
 const rw=rows.map(r=>r.reduce((t,i)=>t+T[i][2],0)+gap*(r.length-1)),rh=rows.map(r=>Math.max(...r.map(i=>T[i][3]))),H=rh.reduce((t,v)=>t+v,0)+gap*(rows.length-1),k=Math.min(w/Math.max(...rw),h/H);if(!best||k>best.k)best={k,rows,rw,rh,H}}
 const{k,rows,rw,rh,H}=best,out=[];let y=(h-H*k)/2;rows.forEach((r,j)=>{const free=pic==='fruit'?(w-rw[j]*k)/(r.length+1):0;let x=pic==='fruit'?free:(w-rw[j]*k)/2;for(const i of r){const t=T[i];out.push([x,y+(rh[j]-t[3])*k/2,t[2]*k,t[3]*k,i]);x+=(t[2]+gap)*k+free}y+=(rh[j]+gap)*k});return out}
// The two lights the pictures are shown in: yours and the reference. With a slice, both show in grey how much of that wavelength comes back, true in proportion to each other
let V=null;function views(){if(slice!==null&&(M.dark||!(M.s[slice]>.002)))slice=null;if(slice===null)return V={s:M.s,duv:M.duv,k:M.level,ref:M.ref,rduv:0,rk:M.level};
 const O=CIE.obs2[1],one=WLS.map((_,i)=>i===slice?1:0),q=M.ref[slice]/dot(M.ref,O)*dot(M.s,O)/M.s[slice],m=Math.max(1,q);V={grey:true,s:one,duv:1,k:1/m,ref:one,rduv:1,rk:q/m}}
function paint(){if(!gl||!PICS[pic])return;const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);if(!TEX[pic]?.ready)return;const P=PICS[pic];TEX[pic].t.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
 gl.uniform3fv(U.A,columns(V.s,V.duv,P,V.k));gl.uniform3fv(U.B,columns(V.ref,V.rduv,P,V.rk));gl.uniform1f(U.cut,cmp?split*cv.width:1e6);
 placed=arrange(P,w,h);for(const[x,y,a,b,i]of placed){const t=P.tiles[i];gl.uniform4f(U.to,x/w,y/h,a/w,b/h);gl.uniform4f(U.from,t[0]/P.size[0],t[1]/P.size[1],t[2]/P.size[0],t[3]/P.size[1]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}

// Spectrum of the point under the pointer, rebuilt from the stored picture. Mean of 3 x 3 pixels; null outside the objects
let placed=[],point=null,field=null;
const NAMES={dragonFruit:'Dragon fruit',redPepper:'Red pepper',orange:'Orange',greenapple:'Green apple',eggplant:'Aubergine',tomato:'Tomato',lemon:'Lemon',lime:'Lime',radish:'Radish',raspberry:'Raspberry',peach:'Peach',kiwi:'Kiwi',girl:'Painting'};
function reflect(vx,vy){const P=PICS[pic],px=TEX[pic]?.px;if(!px)return null;for(const[x,y,a,b,i]of placed){if(vx<x||vy<y||vx>=x+a||vy>=y+b)continue;const t=P.tiles[i],cx=t[0]+(vx-x)/a*t[2],cy=t[1]+(vy-y)/b*t[3],
 at=p=>{const kx=p.w/P.size[0],ky=p.h/P.size[1];let s=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const X=clamp(cx+u,t[0],t[0]+t[2]-1),Y=clamp(cy+v,t[1],t[1]+t[3]-1);s+=p.o[clamp(Math.floor(Y*ky),0,p.h-1)*p.w+clamp(Math.floor(X*kx),0,p.w-1)]}return s/9/255},
 m=at(px[0]);if(m<.03)return null;const q=P.lo.map((l,j)=>l+at(px[j+1])*(P.hi[j]-l)),k=m*m*P.top;return{name:NAMES[P.names[i]],i,fx:(vx-x)/a,fy:(vy-y)/b,r:WLS.map((_,w)=>Math.max(0,k*(P.base[0][w]+q.reduce((s,v,j)=>s+v*P.base[j+1][w],0))))}}return null}
// The bars glide to the spectrum of the new spot instead of jumping
let soft=null,gliding=0,last=0;const still=matchMedia('(prefers-reduced-motion:reduce)');
function follow(){if(!gliding){last=performance.now();gliding=requestAnimationFrame(glide)}drawBack()}
function drawBack(){soft.forEach((v,i)=>bar(back[i],Math.min(TOP,M.s[i]*Math.min(1,v))))}
function glide(t){gliding=0;if(!point||!soft)return;const k=still.matches||!GLIDE?1:1-Math.exp(-Math.max(0,t-last)/GLIDE);last=t;let far=0;soft=soft.map((v,i)=>{const d=point.r[i]-v;far=Math.max(far,Math.abs(d));return v+d*k});if(far<.002)soft=[...point.r];else gliding=requestAnimationFrame(glide);drawBack()}
let where=null,asking=0;const probe=e=>{const r=cv.getBoundingClientRect();where=e?[e.clientX-r.left,e.clientY-r.top]:null;field=e&&e.target.closest('[data-n]');if(!asking)asking=requestAnimationFrame(()=>{asking=0;overlay()})};
$('view').onpointermove=$('view').onpointerdown=e=>{if(!slide)probe(e)};$('view').onpointerleave=e=>{if(e.pointerType==='mouse')probe(null)};
// After a touch the spot stays in the chart until the page is scrolled or something else is touched
const release=()=>{where=field=null;overlay(true)};$('view').addEventListener('pointercancel',release);addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&!e.target.closest('#view,#bars'))release()});
// Score of the spot under the pointer, as on the pins. Nothing for coloured light or no light
const spotScore=()=>M.dark||M.edge||Math.abs(M.duv)>.05?'':`, this spot scores ${Math.round(spots(M.s,M.T,[point.r])[0])} of 100${M.off>TOL?', but the light is too far from white':''}`;
// Short gaps, as between two fruits, are bridged so the chart does not flash
let gap=0;function overlay(end){const now=field?sample(field.dataset.n):pic!=='samples'&&where&&reflect(...where);if(!now&&point&&!end){if(!gap)gap=setTimeout(()=>{gap=0;overlay(true)},160);return}clearTimeout(gap);gap=0;point=now;$('plot').classList.toggle('probing',!!point);const pinned=point&&!field&&document.querySelector('.pin:hover');$('hint').textContent=words(pinned?`Pin on ${point.name.toLowerCase()}. Swatch: your light, then the reference. Score out of 100. Click to remove.`:point?`${point.name}${field?'':spotScore()}. Bars: light coming back. Dotted line: light sent.${!field&&TOUCH.matches&&PINNED[pic]?.length>=PINS?' Tap a pin to remove it.':''}`:'');$('hint').hidden=!point;$('say').hidden=!!point;$('sharename').hidden=!point;$('refname').hidden=!!point||$('plot').querySelector('.ref').style.display==='none';if(!point){soft=null;return}
 soft=soft||Array(N).fill(1);follow();
 // the dotted line is the light that is sent, as in 261227_metamerism
 $('sharename').textContent='Your light';$('sharename').style.top=`max(20px,${Math.min(...M.s.slice(-12).map(Yv))*100}%)`;
 $('share').setAttribute('d','M'+M.s.map((v,i)=>`${i+.5} ${Yv(Math.min(v,TOP)).toFixed(4)}`).join('L'))}

// ---------- pins: spots of the picture that stay marked ----------
const PINNED={fruit:[],painting:[]};
$('view').onclick=e=>{const pins=PINNED[pic];if(!pins||e.target.closest('#split'))return;const b=e.target.closest('.pin');if(b){pins.splice([...$('pins').children].indexOf(b),1);if(TOUCH.matches)release();say('');ask();return}
 const r=cv.getBoundingClientRect(),p=reflect(e.clientX-r.left,e.clientY-r.top);if(!p)return;if(pins.length>=PINS){if(TOUCH.matches)return;where=null;overlay();return say(`${PINS} pins are the limit. Click a pin to remove it.`)}pins.push(p);say('');ask()};
function showPins(){const box=$('pins'),pins=PINNED[pic]||[];box.hidden=!PINNED[pic];while(box.children.length>pins.length)box.lastChild.remove();while(box.children.length<pins.length){const b=document.createElement('button');b.className='pin';b.innerHTML='<i></i><span><s></s><b></b></span>';box.append(b)}if(box.hidden||!pins.length)return;
 const white=!M.dark&&!M.edge&&Math.abs(M.duv)<=.05,v=white?spots(M.s,M.T,pins.map(p=>p.r)):[],W=cv.clientWidth;
 pins.forEach((p,j)=>{const t=PICS[pic]&&placed.find(q=>q[4]===p.i),b=box.children[j];if(!t)return;const x=t[0]+p.fx*t[2],n=white?Math.round(v[j]):'–',r=p.r.map(v=>v*PICS[pic].gain),mine=M.dark?'#000':V.grey?greyOf(r,V.k):patch(r,V.s,V.duv,V.k),ref=M.dark?'#000':V.grey?greyOf(r,V.rk):patch(r,V.ref,V.rduv,V.rk);b.style.left=x+'px';b.style.top=t[1]+p.fy*t[3]+'px';b.classList.toggle('flip',x>W-110);
  b.querySelector('s').style.background=`linear-gradient(90deg,${mine} 47%,#000 47%,#000 53%,${ref} 53%)`;b.querySelector('b').textContent=n;b.style.setProperty('--fade',white&&M.off>TOL?.5:1);b.setAttribute('aria-label',`Pin on ${p.name.toLowerCase()}, score ${n}. Press to remove.`)})}

// ---------- the samples behind Ra and Rf ----------
const SHADES=['light greyish red','dark greyish yellow','strong yellow green','moderate yellowish green','light bluish green','light blue','light violet','light reddish purple','strong red','strong yellow','strong green','strong blue','light skin','leaf green'];
const cells=(k,a,b)=>Array.from({length:b-a},(_,i)=>`<div data-n="${k}${a+i}"><i></i>${k==='R'?`<span>R${a+i+1} <b></b></span>`:''}</div>`).join('');
$('ces').innerHTML=cells('S',0,99);$('ra').innerHTML=cells('R',0,8);$('rx').innerHTML=cells('R',8,14);
const FIELDS=[...$('samples').querySelectorAll('[data-n]')];
$('bars').firstChild.innerHTML=CIE.tcs.map((_,i)=>(i===8?'<i></i>':'')+`<div data-n="R${i}"><s></s></div>`).join('');
const BARS=[...$('bars').querySelectorAll('[data-n]')];
$('bars').onpointermove=$('bars').onpointerdown=e=>{field=e.target.closest('[data-n]');overlay()};$('bars').onpointerleave=()=>{field=null;overlay()};
// One bar per test colour: 42 px are 100 points, negative scores hang below the line
function scores(){const ok=!M.dark&&!M.edge&&Math.abs(M.duv)<=.05,far=M.off>TOL;$('bars').style.opacity=far&&ok?.45:1;BARS.forEach((d,i)=>{const v=M.R[i],s=d.firstChild,h=ok?v>=0?Math.min(42,v*.42):Math.min(11,-v*.11):0;s.style.height=h+'px';s.style.top=v>=0?42-h+'px':'43px';s.style.borderRadius=v>=0?`${ROUND}px ${ROUND}px 0 0`:`0 0 ${ROUND}px ${ROUND}px`;s.style.background=patch(CIE.tcs[i],M.ref,0)})}
const score=n=>{const i=+n.slice(1),v=n[0]==='R'?M.R[i]:M.each[i];return M.dark||M.edge||Math.abs(M.duv)>.05?'–':minus(Math.round(v)||0)};
const sample=n=>{const i=+n.slice(1),ra=n[0]==='R';return{name:`${ra?`R${i+1}, ${SHADES[i]}`:`Sample ${i+1} of 99`}, scores ${score(n)}`,r:(ra?CIE.tcs:CIE.ces)[i]}};
function samples(){const o=$('view').getBoundingClientRect(),line=o.left+split*o.width;$('legend').textContent=cmp?`Left of the line: your light. Right: reference${M.dark?'':', '+refName()}.`:'All samples under your light.';const far=M.dark||M.edge||M.off>TOL;for(const d of FIELDS){const n=d.dataset.n,r=(n[0]==='R'?CIE.tcs:CIE.ces)[+n.slice(1)],a=M.dark?'#000':V.grey?greyOf(r,V.rk):patch(r,V.ref,V.rduv,V.rk),b=M.dark?'#000':V.grey?greyOf(r,V.k):patch(r,V.s,V.duv,V.k);let p=100;if(cmp){const q=d.firstChild.getBoundingClientRect();p=clamp((line-q.left)/q.width*100,0,100)}d.firstChild.style.background=p>=100?b:p<=0?a:`linear-gradient(90deg,${b} ${p}%,${a} ${p}%)`;d.colours=[b,a,p/100];const t=d.querySelector('b');if(t){t.textContent=score(n);t.style.opacity=far?.45:1}}}

// ---------- chart ----------
// Colour of a wavelength: its true OKLab hue (not clipped to the screen first), muted chroma, darker where the eye is less sensitive
const O1=[[.4122,.5363,.0515],[.2119,.6807,.1074],[.0883,.2817,.63]],O2=[[.2105,.7936,-.0041],[1.978,-2.4286,.4506],[.0259,.7828,-.8087]],O3=[[1,.3963,.2158],[1,-.1056,-.0639],[1,-.0895,-1.2915]],O4=[[4.0767,-3.3077,.231],[-1.2684,2.6098,-.3413],[-.0042,-.7034,1.7076]];
const tone=i=>{i=clamp(i,4,64);const r=M3(RGBM,CIE.obs10.map(c=>c[i])),m=Math.max(...r),[,a,b]=M3(O2,M3(O1,r.map(v=>v/m)).map(Math.cbrt)),c=Math.hypot(a,b),L=.4+.36*Math.min(1,CIE.obs10[1][i])**.45;return'rgb('+M3(O4,M3(O3,[L,a/c*.125,b/c*.125]).map(v=>v**3)).map(v=>Math.round(255*gam(v)))+')'};
let TOP=1.06;const X=w=>(w-377.5)/5,Yv=v=>1-v/TOP;
$('plot').innerHTML=WLS.map((_,i)=>`<rect x="${i+.07}" width=".86" fill="${tone(i)}"/>`).join('')+'<g id="back">'+WLS.map((_,i)=>`<rect x="${i+.07}" width=".86" fill="${tone(i)}"/>`).join('')+'</g><path class="ref"/><path id="share"/>';
const bars=[...$('plot').querySelectorAll('rect')].slice(0,N),back=[...$('back').children];
$('axis').innerHTML=[400,450,500,550,600,650,700,750,780].map(w=>`<span style="left:${w===780?100:X(w)/81*100}%">${w===780?'nm →':w}</span>`).join('');
// A bar with rounded top corners. It reaches below the edge of the drawing, so the foot stays straight
let corner=[0,0];const bar=(r,v)=>{const y=Yv(v),on=v>1e-4;r.setAttribute('y',y);r.setAttribute('height',on?1-y+2*corner[1]:0);r.setAttribute('rx',corner[0]);r.setAttribute('ry',corner[1])};
function chart(){TOP=Math.max(1.06,Math.max(...M.s)*1.03);{const w=($('chart').clientWidth||810)/81,r=Math.min(ROUND,.43*w);corner=[r/w,r/($('chart').clientHeight||160)]}M.s.forEach((v,i)=>{bar(bars[i],Math.min(v,TOP))});
 const k=dot(M.s,CIE.obs2[1])/dot(M.ref,CIE.obs2[1]);$('plot').querySelector('.ref').style.display=M.dark||M.edge||Math.abs(M.duv)>.05?'none':'';$('plot').querySelector('.ref').setAttribute('d','M'+M.ref.map((v,i)=>`${i+.5} ${Yv(v*k).toFixed(4)}`).join('L'));
 $('refname').style.top=`max(20px,${Math.min(...M.ref.slice(-13).map(v=>Yv(v*k)))*100}%)`;}
const spot=e=>{const r=$('chart').getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width*81*5+377.5,380,780),clamp((1-(e.clientY-r.top)/r.height)*TOP,0,1)]};
const own=()=>{S.start='';slice=null};
// Fine sets exactly the bars under the pointer. Broad grabs the curve where you press and moves a wide, soft part of it: upwards adds light, downwards scales it, so the shape stays
let stroke=null;
function pull(w,v){S.base[clamp(Math.round((w-380)/5),0,N-1)]=v<.02?0:v}
function bend(by){const k=stroke,c=k.base[clamp(Math.round((k.w-380)/5),0,N-1)],g=WLS.map(x=>Math.exp(-.5*((x-k.w)/SOFT)**2)),up=Math.min(by,Math.max(0,1-c)),part=Math.max(0,1+by/Math.max(c,.2));
 S.base=k.base.map((b,j)=>by>=0?b+Math.min(up*g[j],Math.max(0,1-b)):b*(1-(1-part)*g[j]));trim()}
function trim(){const t=LEAST*Math.max(...S.base);S.base=S.base.map(b=>b<t?0:b)}
// Without a tool, pointing at a bar shows that slice alone in the pictures. The light stays untouched
function isolate(i){const lit=i!==null&&!M.dark&&M.s[i]>.002,n=lit?i:null;if(n===slice)return;slice=n;say(lit?`Only ${WLS[i]} nm, in grey: the brighter, the more comes back.${WLS[i]<425||WLS[i]>750?' The pictures are estimated here.':''}`:'');ask()}
const barAt=e=>clamp(Math.round((spot(e)[0]-380)/5),0,N-1);
// A mouse click in the chart picks up the tool used last, at first Broad, and starts at once. A finger without a tool only isolates
let tool='broad';$('chart').onpointerdown=e=>{if(e.button)return;$('chart').setPointerCapture(e.pointerId);if(!mode){if(e.pointerType!=='mouse'){isolate(barAt(e));return}mode=M.dark?'fine':tool;slice=null;say('')}
 document.activeElement?.blur();const[w,v]=spot(e);if(mode==='broad'){stroke={w,v,base:light(),kept:false};ask();return}keep();stroke={at:[w,v]};pull(w,v);own();ask()};
$('chart').onpointermove=e=>{if(!mode){isolate(barAt(e));return}if(!stroke)return;if(stroke.base){if(!stroke.kept){keep();stroke.kept=true}const v=(1-(e.clientY-$('chart').getBoundingClientRect().top)/$('chart').clientHeight)*TOP;bend(v-stroke.v);own();ask();return}const[w,v]=spot(e),[a,b]=stroke.at,n=Math.max(1,Math.ceil(Math.abs(w-a)/4));for(let i=1;i<=n;i++)pull(a+(w-a)*i/n,b+(v-b)*i/n);stroke.at=[w,v];ask()};
$('chart').onpointerup=$('chart').onpointercancel=e=>{if(!mode&&e.pointerType!=='mouse')isolate(null);if(stroke?.at){trim();ask()}stroke=null};
$('chart').addEventListener('pointerleave',()=>{if(!mode)isolate(null)});

// Pointer line with the wavelength on the axis, also while painting
const cross=e=>{const w=e?380+5*clamp(Math.round((spot(e)[0]-380)/5),0,N-1):0;$('cross').hidden=!e;$('cross').classList.toggle('touch',!!e&&e.pointerType!=='mouse');if(e){$('cross').style.left=X(w)/81*100+'%';$('cross').firstChild.textContent=w+' nm'};const at=X(w)/81*$('axis').clientWidth;for(const t of $('axis').children)t.style.color=e&&Math.abs(t.offsetLeft-(t===$('axis').lastChild?t.offsetWidth/2:0)-at)<44?'transparent':''};
$('chart').addEventListener('pointermove',cross);$('chart').addEventListener('pointerdown',cross);$('chart').addEventListener('pointerleave',()=>cross(null));$('chart').addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')cross(null)});

// ---------- buttons ----------
const START=()=>!gl?IDLE:TOUCH.matches?'Touch a bar to see that slice alone, or the picture to pin a spot. Choose Broad or Fine to change the light.':'Point at a bar to see that slice alone, or at the picture for a spectrum (click to pin it). Click and drag to change the light.';
const say=t=>{$('say').textContent=words(t||(!mode&&gl?START():mode==='broad'&&gl?IDLE.replace('Drag in the chart to draw bars or delete them.','Pull the curve up or down. “Balance” makes it white again.'):IDLE))};
function start(k){slice=null;S.start=k;if(k==='MIX'){S.base=WLS.map(w=>MIX.reduce((t,[c,b,a])=>t+a*Math.exp(-4*Math.LN2*((w-c)/b)**2),0));toWhite(4000)}else S.base=[...curveOf(k)];say('')}
// The colour has to hold with the bars that can be seen
function toWhite(T,b,c){const was=S,goal=typeof T==='number'?uv60(xyzOf(planck(T),CIE.obs2)):T;S=copy();let first=null;for(let n=0;n<4;n++){const g=lean(T,n?0:b,n?0:c);if(!g)break;first??=g;trim();const a=uv60(xyzOf(light(),CIE.obs2));if(Math.hypot(a[0]-goal[0],a[1]-goal[1])<.001)return first}S=was;return false}
function lean(T,b,c){const g=tilt(f=>S.base.map((v,i)=>v*f(WLS[i])),T,b,c);if(!g)return false;S.base=S.base.map((v,i)=>v*g(WLS[i]));const k=.9/Math.max(...S.base);S.base=S.base.map(v=>v*k);return g}
$('starts').innerHTML=Object.entries(STARTS).map(([k,n])=>`<button data-k="${k}"${k==='MIX'?' title="Red, green, blue and amber LEDs together"':''}>${n}</button>`).join('');$('starts').onclick=e=>{const k=e.target.dataset.k;if(k){keep();start(k);ask()}};
$('modes').onclick=e=>{const m=e.target.dataset.m;if(m){mode=mode===m?'':m;tool=m;slice=null;say(!mode?'':m==='fine'?'Draw single bars, pull them to the bottom to delete them. “Clear” starts from dark.':'Grab the curve anywhere and pull a wide, soft part of it up or down.');ask()}};
$('pics').innerHTML='<button data-p="painting">Painting</button><button data-p="fruit">Fruit</button><button data-p="samples">Samples</button><button id="cmp" title="Compare with the reference light">Compare</button>';
$('pics').onclick=e=>{const p=e.target.dataset.p;if(p){pic=p;load(p)}else if(e.target.id==='cmp')cmp=!cmp;ask()};
$('balance').onclick=()=>{keep();const T=clamp(M.T,2200,8000);if(toWhite(T)){own();say(`Now on the black-body curve at ${Math.round(T)} K.`)}else{past.pop();$('undo').disabled=!past.length;say('White is out of reach. Add light elsewhere in the spectrum.')}ask()};
$('nums').onclick=e=>{if(e.target.closest('button'))$('balance').click()};
$('clear').onclick=()=>{keep();S.base=Array(N).fill(0);own();mode='fine';say('Dark. Drag in the chart to draw light.');ask()};
const undo=()=>{if(!past.length)return;S=past.pop();slice=null;$('undo').disabled=!past.length;say('');ask()};$('undo').onclick=undo;
const toSplit=e=>{const r=$('view').getBoundingClientRect();split=clamp((e.clientX-r.left)/r.width,0,1);ask()};
$('split').onpointerdown=e=>{slide=true;$('split').setPointerCapture(e.pointerId)};$('split').onpointermove=e=>{if(slide)toSplit(e)};$('split').onpointerup=$('split').onpointercancel=()=>{slide=false};$('split').onkeydown=e=>{const d={ArrowLeft:-.02,ArrowRight:.02}[e.key];if(d){e.preventDefault();split=clamp(split+d,0,1);ask()}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='Escape'&&mode){mode='';say('');ask()}if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}else if(e.key.toLowerCase()==='s'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){picture()}});
// On a touch screen the picture goes to the share sheet, where it can be put into the photo library
function picture(share){if(pic!=='samples')paint();(pic==='samples'?sheet():cv).toBlob(b=>{const f=new File([b],'spectraldesign.png',{type:'image/png'});if(share&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')save(b,f.name)});else save(b,f.name)})}

// The spectrum as a file: two columns, highest value 1. Name with colour temperature and Ra if they apply
const table=()=>{const m=Math.max(...M.s);return'wavelength_nm,relative_power\n'+M.s.map((v,i)=>`${WLS[i]},${(v/m).toFixed(5)}`).join('\n')+'\n'};
const save=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)};
const fileName=()=>M.edge||Math.abs(M.duv)>.05?'spectrum.csv':`spectrum_${Math.round(M.T)}K${M.off>TOL?'':'_Ra'+Math.round(M.Ra)}.csv`;
// IES TM-27-14, the lighting industry's XML format for spectra
const spdx=()=>{const m=Math.max(...M.s);return`<?xml version="1.0" encoding="utf-8"?>
<IESTM2714 xmlns="iestm2714" version="1.0">
  <Header>
    <Description>${fileName().slice(0,-4)}, designed spectrum, calculated, not a measurement</Description>
    <DocumentCreator>Spectral Designer</DocumentCreator>
    <UniqueIdentifier>${self.crypto?.randomUUID?.()||Date.now()}</UniqueIdentifier>
    <DocumentCreationDate>${new Date().toISOString().slice(0,10)}</DocumentCreationDate>
    <Comments>Relative values, highest value 1, 380 to 780 nm in 5 nm steps.</Comments>
  </Header>
  <SpectralDistribution>
    <SpectralQuantity>relative</SpectralQuantity>
${M.s.map((v,i)=>`    <SpectralData wavelength="${WLS[i].toFixed(1)}">${(v/m).toFixed(5)}</SpectralData>`).join('\n')}
  </SpectralDistribution>
</IESTM2714>
`};
// Load a spectrum: TM-27 (.spdx) or a table with wavelength and power per line. Returns [[nm, power], ...] or throws a message for the reader
const NOT_LIGHT=/reflect|transmi|absorp|r-value|t-value/i;
function readXML(t){const d=new DOMParser().parseFromString(t,'application/xml');if(d.querySelector('parsererror'))throw'This file is damaged: its XML cannot be read.';const all=n=>[...d.getElementsByTagNameNS('*',n)],q=all('SpectralQuantity')[0]?.textContent.trim()||'';if(NOT_LIGHT.test(q))throw`This file describes a material (${q}), not a light.`;return all('SpectralData').map(e=>[parseFloat(e.getAttribute('wavelength')),parseFloat(e.textContent)])}
function readTable(t){const num=v=>/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v)?+v:NaN,rows=t.split(/\r\n|\n|\r/).map(l=>{l=l.replace(/"/g,'').trim();const c=/[;\t]/.test(l)?l.split(/\s*[;\t]\s*/).map(v=>v.replace(',','.')):/^\d+,\d+\s+[-+\d]/.test(l)?l.split(/\s+/).map(v=>v.replace(',','.')):l.includes(',')?l.split(/\s*,\s*/):l.split(/\s+/);return c.map(num)});
 // the longest block of lines whose wavelengths only rise, or only fall; headers and notes drop out
 let best=[];for(const sign of[1,-1]){let run=[];for(const p of rows){if(!(isFinite(p[0])&&isFinite(p[1]))){if(run.length>2){if(run.length>best.length)best=run;run=[]}continue}if(run.length&&sign*(p[0]-run.at(-1)[0])<=0)run=[];run.push(p);if(run.length>best.length)best=run}}
 // a running number in front of the wavelengths is skipped
 const inner=best.length>4&&best[0][0]<=1&&best.every((p,i)=>isFinite(p[2])&&(!i||p[1]>best[i-1][1]&&p[0]-best[i-1][0]===1))&&best[0][1]>=100&&best.at(-1)[1]<=3000;return best.map(p=>inner?p.slice(1):p)}
function toBars(p){const more=p.length&&p.every(q=>isFinite(q[2]));p=p.filter(([w,v])=>isFinite(w)&&isFinite(v)).sort((a,b)=>a[0]-b[0]);if(p.length&&p.at(-1)[0]<10)p=p.map(([w,v])=>[w*1000,v]); // micrometres
 if(p.filter(([w])=>w>=380&&w<=780).length<5)throw'No spectrum found. The file needs one wavelength in nm and one value per line, or the .spdx format.';
 p=p.map(([w,v])=>[w,Math.max(0,v)]);const lo=p[0][0],hi=p.at(-1)[0],steps=p.slice(1).map((q,i)=>q[0]-p[i][0]).sort((a,b)=>a-b),fine=steps[steps.length>>1]<4.5;
 const at=x=>{if(x<lo||x>hi)return 0;const j=Math.max(1,p.findIndex(q=>q[0]>=x)),[a,b]=[p[j-1],p[j]];return b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])};
 // finer than the bars: mean over the 5 nm of each bar, so narrow lines keep their energy
 const s=WLS.map(w=>{if(!fine||w<lo||w>hi)return at(w);let t=0,n=0;for(let k=0;k<50;k++){const x=w-2.45+k*.1;if(x>=lo&&x<=hi){t+=at(x);n++}}return n?t/n:at(w)});if(!(Math.max(...s)>0))throw'This file holds no light between 380 and 780 nm.';return{s,lo,hi,more}}
async function loadFile(f){if(!f)return;try{if(f.size>5e6)throw'This file is too large for a spectrum.';const b=new Uint8Array(await f.arrayBuffer()),t=new TextDecoder(b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':'utf-8').decode(b),{s,lo,hi,more}=toBars(t.trimStart()[0]==='<'?readXML(t):readTable(t));
 keep();S.base=norm(s);own();mode='';const n=f.name.length>40?f.name.slice(0,37)+'…':f.name;say(`Loaded ${n}.${lo>380||hi<780?` It covers ${Math.round(Math.max(lo,380))} to ${Math.round(Math.min(hi,780))} nm, the rest counts as dark.`:''}${more?' Only the first column of values is used.':''}`)}catch(e){say(typeof e==='string'?e:'This file cannot be read.')}ask()}
$('load').onclick=()=>$('file').click();$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])});
$('export').onclick=()=>{if(M.dark)return;const n=fileName().replace('.csv','.spdx');save(new Blob([spdx()],{type:'application/xml'}),n);say(`Saved as ${n}. `);const b=document.createElement('button');b.innerHTML='<u>Save as CSV table</u>';b.onclick=()=>{save(new Blob([table()],{type:'text/csv'}),fileName());say(`Saved as ${fileName()}.`)};$('say').append(b);
 if(TOUCH.matches&&(gl||pic==='samples')){const p=document.createElement('button');p.innerHTML='<u>Save the picture</u>';p.onclick=()=>picture(true);$('say').append(' ',p)}};

// The sample charts as an image, for saving
function sheet(){const o=$('view').getBoundingClientRect(),c=document.createElement('canvas'),g=c.getContext('2d'),d=2;c.width=o.width*d;c.height=o.height*d;g.scale(d,d);g.fillStyle='#000';g.fillRect(0,0,o.width,o.height);
 for(const f of FIELDS){const r=f.firstChild.getBoundingClientRect(),x=r.left-o.left,y=r.top-o.top;const[a,b,p]=f.colours;g.fillStyle=b;g.fillRect(x,y,r.width,r.height);g.fillStyle=a;g.fillRect(x,y,r.width*p,r.height)}
 g.fillStyle='#a3a3a3';g.textBaseline='top';g.font='12px Inter,sans-serif';for(const t of $('samples').querySelectorAll('h2,small,span')){const r=t.getBoundingClientRect();g.fillText(t.textContent,r.left-o.left,r.top-o.top+2)}return c}

// ---------- CIE 1976 colour diagram ----------
const uv76=X=>{const d=X[0]+15*X[1]+3*X[2];return[4e3*X[0]/d,-9e3*X[1]/d]},pt=p=>p.map(v=>v.toFixed(1)).join(' ');
{const E=WLS.map((_,i)=>uv76(CIE.obs2.map(c=>c[i]))),black=T=>uv76(xyzOf(planck(T),CIE.obs2)),K=Array.from({length:60},(_,i)=>black(1e6/(40+i*(900-40)/59)));
 $('cie').innerHTML=`<path d="M${pt(E[4])}L${pt(E[64])}" stroke="#5a5a5a" stroke-width="3"/>`+E.slice(4,64).map((p,i)=>`<path d="M${pt(p)}L${pt(E[i+5])}" stroke="${tone(i+4)}" stroke-width="8" stroke-linecap="round"/>`).join('')
 +[[460,-16,18,'end'],[480,-18,12,'end'],[520,-4,-18,'middle'],[560,8,-20,'middle'],[600,6,-20,'middle'],[700,0,-20,'middle']].map(([w,x,y,a])=>{const p=E[(w-380)/5];return`<text x="${p[0]+x}" y="${p[1]+y}" text-anchor="${a}">${w}</text>`}).join('')
 +`<path d="M${K.map(pt).join('L')}" fill="none" stroke="#a3a3a3" stroke-width="4"/>`
 +[[2700,'2700 K'],[6500,'6500 K']].map(([T,n])=>{const p=black(T);return`<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#a3a3a3"/><text x="${p[0]+16}" y="${p[1]+36}">${n}</text>`}).join('')+'<circle id="you" r="18" fill="#f2f2f2" stroke="#000" stroke-width="7"/>'}
function place(){const p=uv76(xyzOf(M.s,CIE.obs2));$('you').setAttribute('cx',p[0]);$('you').setAttribute('cy',p[1]);$('you').style.display=M.dark?'none':''}
// Dragging in the diagram moves the light there: the whole spectrum tilts smoothly. Near the white curve it snaps on
const WHITE=Array.from({length:336},(_,i)=>uv76(xyzOf(planck(1e6/(50+i*1.5)),CIE.obs2))),SNAP=13;let tug=null;
const grab=()=>({from:copy(),at:uv76(xyzOf(M.s,CIE.obs2)),b:0,c:0,kept:false});
const note=t=>{$('cienote').textContent=t};
function goTo(p){const near=WHITE.reduce((m,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return d<m[0]?[d,q]:m},[SNAP,null])[1],goal=near||p;let done=false;
 for(const t of[1,.6,.3,.1]){const q=[0,1].map(i=>tug.at[i]+(goal[i]-tug.at[i])*t),now=S;S={...tug.from,base:[...tug.from.base]};const g=toWhite([q[0]/1e3,-q[1]/1500],tug.b,tug.c);
  if(g){if(!tug.kept){past.push(tug.from);if(past.length>60)past.shift();$('undo').disabled=false;tug.kept=true}Object.assign(tug,{at:q,b:g.b,c:g.c});own();done=t===1;note(!done?'This spectrum reaches no further in that direction.':near?'On the black-body curve.':'The whole spectrum tilts to reach this colour.');ask();return}S=now}
 note('This spectrum reaches no further in that direction.')}
const inMap=e=>{const m=$('cie').getScreenCTM().inverse();return[e.clientX*m.a+m.e,e.clientY*m.d+m.f]};
const atDot=e=>{const r=$('you').getBoundingClientRect();return Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<36};
$('cie').addEventListener('touchstart',e=>{if(!M.dark&&e.touches.length===1&&atDot(e.touches[0]))e.preventDefault()},{passive:false});
$('cie').onpointerdown=e=>{if(e.button||e.pointerType!=='mouse'&&!M.dark&&!atDot(e))return;if(M.dark)return note('No light yet. Draw some first.');$('cie').setPointerCapture(e.pointerId);tug=grab();goTo(inMap(e))};
$('cie').onpointermove=e=>{if(tug)goTo(inMap(e))};$('cie').onpointerup=$('cie').onpointercancel=()=>{tug=null};
$('cie').onmousedown=e=>e.preventDefault();$('cie').onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||M.dark)return;e.preventDefault();tug=grab();const k=e.shiftKey?20:SNAP+1;goTo([tug.at[0]+d[0]*k,tug.at[1]+d[1]*k]);tug=null}

// ---------- figures ----------
const greyOf=(r,q)=>{const v=Math.round(255*gam(r[slice]*q));return`rgb(${v},${v},${v})`};
const patch=(r,s,duv,q=1)=>{const w=CIE.obs2.map(c=>dot(c,s)),W=w.map(v=>v/w[1]),m=toScreen(W,duv,ADAPT),k=q*calm(m,W,duv);return'rgb('+M3(m,CIE.obs2.map(c=>{let t=0;for(let i=0;i<N;i++)t+=c[i]*s[i]*r[i];return t/w[1]})).map(v=>Math.round(255*gam(v*k)))+')'};
const TOL=.0054;
function figures(){const dark=M.dark,white=Math.abs(M.duv)<=.05&&!M.edge&&!dark,far=dark||!white||M.off>TOL,f=(v,d=0)=>dark?'–':minus(+v.toFixed(d)===0?(0).toFixed(d):v.toFixed(d)),g=v=>white?f(v):'–';
 // the line under Ra: why it counts or not, and the way back
 const why=dark?'No light yet.':far?`${!white?'Coloured light has no Ra.':`Too ${M.duv>0?'greenish':'pinkish'} for Ra to count.`} <button>Balance to white</button>`:'Compared with '+refName();
 $('nums').innerHTML=[['Colour rendering CRI (Ra)',g(M.Ra),1,1],['Colour temperature CCT',white?f(M.T)+' K':'–',0,0],['Strong red R9',g(M.R[8]),1,0],['Fidelity Rf',g(M.Rf),1,0],['Gamut Rg',g(M.Rg),1,0],['Distance to black body Duv',f(M.duv,4),0,0],['Luminous efficacy LER',f(M.ler)+' lm/W',0,0]].map(([n,v,q,b])=>`<dt>${n}</dt><dd class="${b?'big':''}${q&&far?' off':''}">${v}</dd>`+(b?`<dd class="why">${why}</dd>`:'')).join('');$('balance').classList.toggle('call',far&&!dark);$('mini').innerHTML=`<b class="${far?'off':''}">${g(M.Ra)}</b>Ra, ${white?f(M.T)+' K':'– K'}`;
 const P=M.r.map((r,i)=>{const l=Math.hypot(...r),t=M.t[i];return[r[0]/l,r[1]/l,t[0]/l,t[1]/l]});
 $('cvg').innerHTML='<defs><marker id="tip" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#f2f2f2"/></marker></defs><circle r="1" fill="none" stroke="#8a8a8a" stroke-width=".008"/>'+(!white?'':P.map(p=>{const h=Math.atan2(p[1],p[0]),c=M3(O4,M3(O3,[.72,.09*Math.cos(h),.09*Math.sin(h)]).map(v=>v**3)).map(v=>Math.round(255*gam(v)));return`<circle cx="${p[0]*1.36}" cy="${-p[1]*1.36}" r=".035" fill="rgb(${c})"/><path d="M${p[0]} ${-p[1]}L${p[2]} ${-p[3]}" stroke="#f2f2f2" stroke-width=".016" ${Math.hypot(p[0]-p[2],p[1]-p[3])>.03?'marker-end="url(#tip)"':''}/>`}).join(''))}
const refName=()=>M.T<5000?`black body, ${Math.round(M.T)} K`:`CIE daylight, ${Math.round(M.T)} K`;
function weigh(){const s=light(),peak=Math.max(...s),dark=peak<.004;const m=measure(dark?planck(4000):s),a=m.uv,b=uv60(xyzOf(m.ref,CIE.obs2));return{...m,s:dark?s.map(()=>1e-9):s,dark,level:dark?0:Math.min(1,peak/FADE)*Math.min(1,dot(s,CIE.obs2[1])/SEEN),off:Math.hypot(a[0]-b[0],a[1]-b[1])}}
function show(){M=weigh();views();$('plot').classList.toggle('sliced',slice!==null);bars.forEach((b,i)=>b.classList.toggle('on',i===slice));chart();figures();place();scores();
 for(const b of $('starts').children)b.setAttribute('aria-pressed',b.dataset.k===S.start);for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.m===mode);$('chart').classList.toggle('look',!mode);$('chart').style.cursor=mode==='broad'?'ns-resize':mode?'':'default';for(const b of $('pics').children)b.setAttribute('aria-pressed',b.id==='cmp'?cmp:b.dataset.p===pic);
 const chart99=pic==='samples';$('samples').hidden=!chart99;$('view').classList.toggle('fields',chart99);cv.hidden=chart99;if(chart99)samples();$('split').hidden=!cmp;$('tagA').hidden=$('tagB').hidden=!cmp||chart99;$('balance').disabled=M.dark||(!M.edge&&Math.min(Math.abs(M.duv),M.off)<.002);$('split').style.left=split*100+'%';$('split').setAttribute('aria-valuenow',Math.round(split*100));$('tagA').textContent=M.dark?'Reference: none':SMALL.matches?(M.edge||Math.abs(M.duv)>.05?'Nearest match':'Reference'):(M.edge||Math.abs(M.duv)>.05?'Nearest match: ':'Reference: ')+refName();$('clear').disabled=$('export').disabled=M.dark;paint();showPins();overlay()}
let asked=0;function ask(){if(!asked)asked=requestAnimationFrame(()=>{asked=0;show()})}
$('checked').innerHTML=['D65','A','LEDV2','LEDB3','LEDB2','FL4'].map(k=>{const m=measure(curveOf(k));return`<tr><th scope="row">${{D65:'Daylight D65',A:'Incandescent, illuminant A',LEDB3:'LED 4000 K, CIE LED-B3',LEDB2:'LED 3000 K, CIE LED-B2',LEDV2:'LED High-CRI, CIE LED-V2',FL4:'Fluorescent, CIE FL4'}[k]}</th>${[m.T.toFixed(0),m.duv.toFixed(4).replace('-0.0000','0.0000'),m.Ra.toFixed(1),m.R[8].toFixed(1),m.Rf.toFixed(1),m.Rg.toFixed(1),m.ler.toFixed(0)].map(v=>`<td>${minus(v)}</td>`).join('')}</tr>`}).join('');
// On small screens Load and Save stand below the message line, and the chosen lamp is scrolled into view
const fit=()=>{(SMALL.matches?$('right'):$('tools')).append($('files'));const b=$('starts').querySelector('[aria-pressed=true]');if(b)$('starts').scrollLeft=b.offsetLeft-($('starts').clientWidth-b.offsetWidth)/2};
start(FIRST);load(pic);new ResizeObserver(ask).observe($('view'));show();fit();SMALL.addEventListener('change',fit);
