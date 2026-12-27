// Values to play with
const HELL=2.05;   // brightness of the lit wall
const LAMPE=.36;   // lamp radius, as a share of the shorter side
const FIT=.92;     // size of the animals in the lamp's spot. 1 = the biggest ones just touch its edge
const VOGEL=.62;   // size of the bird, compared with the other two
const RAND=16;     // free space around each animal, in pixels
const DRAG=.09;    // how far the lamp lags behind the pointer, in seconds. 0 = no drag
const ROAM=18;     // autorun until someone steps in: seconds for the lamp to cross the wall and back. 0 = no autorun
const SCENE=3.4;   // autorun: seconds per lamp on the whole wall
const SLICE=.17;   // autorun: seconds per slice of light. 0 = no slices, only the roaming lamp
const WALL=3.2;    // seconds the whole wall stays lit after a lamp button
const CURVE=.5;    // height of the lamp's curve behind the bars. 1 = same scale as the bars
const BARS=.12;    // how gently the bars under the pointer change, in seconds. 0 = jump
const WIGGLE=3;    // wiggle of an animal each time the lamp finds it, in degrees. 0 = none
const BLEND=140;   // fade between slices, in milliseconds. 0 = hard switch

/*CORE*/
const M3=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);
function weights(D,lamp,obs){const s=D.lamps[lamp],c=D['obs'+obs];let k=0;for(let i=0;i<81;i++)k+=c[1][i]*s[i];return c.map(x=>x.map((v,i)=>v*s[i]/k))}
const XYZ=(r,w)=>w.map(c=>c.reduce((t,v,i)=>t+v*r[i],0));
const white=w=>w.map(c=>c.reduce((t,v)=>t+v,0));
function Lab(x,n){const f=x.map((v,i)=>{const t=v/n[i];return t>216/24389?Math.cbrt(t):(24389/27*t+16)/116});return[116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2])]}
function dE00(p,q){const R=Math.PI/180,[L1,a1,b1]=p,[L2,a2,b2]=q,C=(Math.hypot(a1,b1)+Math.hypot(a2,b2))/2,G=.5*(1-Math.sqrt(C**7/(C**7+25**7))),A1=a1*(1+G),A2=a2*(1+G),c1=Math.hypot(A1,b1),c2=Math.hypot(A2,b2),
h=(b,a)=>b||a?(Math.atan2(b,a)/R+360)%360:0,h1=h(b1,A1),h2=h(b2,A2),z=c1*c2===0;let d=z?0:h2-h1;if(d>180)d-=360;if(d<-180)d+=360;
const dH=2*Math.sqrt(c1*c2)*Math.sin(d/2*R),Lm=(L1+L2)/2,Cm=(c1+c2)/2;let H=h1+h2;if(!z)H=Math.abs(h1-h2)<=180?H/2:H<360?(H+360)/2:(H-360)/2;
const T=1-.17*Math.cos((H-30)*R)+.24*Math.cos(2*H*R)+.32*Math.cos((3*H+6)*R)-.2*Math.cos((4*H-63)*R),l=(Lm-50)**2,SL=1+.015*l/Math.sqrt(20+l),SC=1+.045*Cm,SH=1+.015*Cm*T,RT=-2*Math.sqrt(Cm**7/(Cm**7+25**7))*Math.sin(60*Math.exp(-(((H-275)/25)**2))*R),x=(L2-L1)/SL,y=(c2-c1)/SC,w=dH/SH;
return Math.sqrt(Math.max(0,x*x+y*y+w*w+RT*y*w))}
const BR=[[.8951,.2664,-.1614],[-.7502,1.7135,.0367],[.0389,-.0685,1.0296]],BI=[[.9869929,-.1470543,.1599627],[.4323053,.5183603,.0492912],[-.0085287,.0400428,.9684867]],D6=[.95047,1,1.08883],
SR=[[3.2404542,-1.5371385,-.4985314],[-.969266,1.8760108,.041556],[.0556434,-.2040259,1.0572252]],SI=[[.4124564,.3575761,.1804375],[.2126729,.7151522,.072175],[.0193339,.119192,.9503041]];
function screen(x,n,adapt){const t=adapt?D6:D6.map((v,i)=>.45*v+.55*n[i]),cat=v=>{const s=M3(BR,n),d=M3(BR,t);return M3(BI,M3(BR,v).map((c,i)=>c*d[i]/s[i]))};
const m=Math.max(1,...M3(SR,cat(n))),lin=M3(SR,cat(x)).map(v=>v/m),clip=lin.some(v=>v<-.002||v>1.002),
rgb=lin.map(v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))});return{rgb,clip,hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')}}
const unscreen=rgb=>Lab(M3(SI,rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})),D6);
/*END*/
{
const $=i=>document.getElementById(i),LED='LED-BH1',RGB='LED-RGB1',BIRNE='A',TAG='D65',ALLE=[RGB,LED,BIRNE],EIN={[LED]:'100',[RGB]:'010',[BIRNE]:'001'};
// Farbe eines Anstrichs unter einer Lampe, aus dem Spektrum gerechnet. gew: wie weit sich das Auge angepasst hat
const wt={},wn={};for(const l of[TAG,...ALLE]){wt[l]=weights(DATA,l,10);wn[l]=white(wt[l])}
function farbe(ink,l,hell){const x=XYZ(typeof ink==='string'?DATA.inks[ink]:ink,wt[l]).map(v=>v/wn[l][1]),n=wn[l].map(v=>v/wn[l][1]),ziel=D6.map((v,i)=>.72*v+.28*n[i]);
const s=M3(BR,n),t=M3(BR,ziel),y=M3(BI,M3(BR,x).map((c,i)=>c*t[i]/s[i]));
return'#'+M3(SR,y).map(v=>{v=Math.min(1,Math.max(0,v*hell));return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')}).join('')}
const pal={...Object.fromEntries(ALLE.map(l=>[l,{0:farbe('000',l,HELL),r:farbe(EIN[l],l,HELL)}])),[TAG]:{0:farbe('000',TAG,HELL)}},dunkel=farbe('000',TAG,.3);

/* ---- Motive, gezeichnet auf 400 × 700 ---- */
const P=d=>new Path2D(d),TAU=Math.PI*2;
/* Zwei Motive: eine Figur, ein Grund, viel Leere darüber */
const kreis=(g,x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const strich=(g,d,b,f)=>{g.strokeStyle=f;g.lineWidth=b;g.lineCap=g.lineJoin='round';g.stroke(P(d))};
// Band mit weichem Auslauf entlang einer kubischen Kurve
const band=(g,a,b,c,d,r0,r1,f)=>{for(let i=0;i<=160;i++){const t=i/160,u=1-t,p=k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k];kreis(g,p(0),p(1),r0+(r1-r0)*t,f)}};
const zug=(g,a,b,c,d,r,f)=>band(g,a,b,c,d,r,1.5,f);
const kopfT=(g,p,s)=>{const R=p.r,G=p[0]; // Kopf: ein weicher Umriss wie der Krakenkopf, Punktaugen
kreis(g,-60,-62,27*s,R);kreis(g,62,-60,27*s,R);g.fillStyle=R;g.fill(P('M-96 6C-98 -52 -58 -86 2 -86C62 -86 100 -50 98 8C96 62 56 92 0 92C-56 92 -94 60 -96 6Z'));
kreis(g,-18,12,4.4,G);kreis(g,20,12,4.4,G);g.fillStyle=G;g.fill(P('M-9 32C-4 29 6 29 11 32C9 39 4 42 1 42C-2 42 -7 39 -9 32Z'));
zug(g,[1,-92],[2,-70],[2,-56],[1,-34],8,G);zug(g,[-30,-88],[-26,-70],[-24,-58],[-15,-44],7,G);zug(g,[32,-88],[28,-70],[26,-58],[17,-44],7,G);
for(const t of[-1,1]){zug(g,[t*102,-18],[t*84,-18],[t*70,-12],[t*54,-2],8,G);zug(g,[t*104,18],[t*86,14],[t*72,16],[t*54,24],8,G);zug(g,[t*92,54],[t*76,44],[t*66,42],[t*50,44],7,G)}};

function tiger(g,p){band(g,[120,420],[-20,330],[96,250],[34,140],20,9,p.r);g.fillStyle=p[0];for(const[x,y,w]of[[41,160,-.35],[56,206,-.12],[52,254,.35]]){g.save();g.translate(x,y);g.rotate(w);g.fillRect(-30,-5,60,10);g.restore()}
g.save();g.translate(272,206);g.rotate(-.12);g.scale(1.66,1.66);g.save();g.scale(1.07,1.07);kopfT(g,{r:p[0],0:p[0]},1);g.restore();kopfT(g,p,1);g.restore()}
function krake(g,p){const R=p.r,G=p[0];
// Arme schwingen alle in eine Richtung
for(const[b,c,d,r]of[[[250,150],[300,250],[392,150],23],[[230,210],[300,310],[420,226],24],[[190,250],[250,370],[366,300],24],[[140,260],[150,380],[270,352],23],[[90,240],[60,330],[130,372],21]])band(g,[112,150],b,c,d,r,4,R);
g.fillStyle=R;g.fill(P('M-20 60C10 -14 104 -34 152 24C186 66 178 126 150 172C122 206 74 204 50 176C20 150 -40 120 -20 60Z'));
kreis(g,104,142,5.5,G);kreis(g,140,130,5.5,G)}

// Vogel, japanisch schlicht: ein praller runder Umriss, langer Schwanz, zwei Punktaugen, winziger Schnabel, ein Einschnitt als Flügel
function vogel(g,p){const R=p.r,G=p[0];
band(g,[62,26],[122,20],[158,-14],[186,-70],27,13,R);
band(g,[-22,96],[-22,112],[-24,122],[-30,134],8,7,R);band(g,[22,96],[22,112],[20,122],[14,134],8,7,R);
g.fillStyle=R;g.fill(P('M-20 -108C38 -112 78 -76 94 -26C116 40 78 110 0 110C-78 110 -122 62 -114 -8C-108 -66 -70 -105 -20 -108Z'));
zug(g,[106,82],[76,84],[42,70],[22,30],14,G);
kreis(g,-74,-30,9,G);kreis(g,-4,-36,9,G);
g.fillStyle=G;g.fill(P('M-52 -23C-46 -28 -36 -29 -30 -25C-31 -15 -36 -9 -41 -5C-47 -9 -52 -15 -52 -23Z'))}

/* ---- Wand und Lampe ---- */
const c=$('c'),g=c.getContext('2d');let lage=null,bild={},karte={},W=0,H=0,q=1;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let S={l:RGB,led:RGB,x:.7,y:.6,voll:false,beruehrt:false,gesehen:[]},rad=0,zellen={},lauf=0;
// Kasten je Tier [links, oben, rechts, unten] in Zeichenmaßen. Bei jedem Start neue Stelle, Größe und Blickrichtung, immer ganz sichtbar
const KASTEN={[LED]:[-24,-10,423,375],[RGB]:[25,50,434,358],[BIRNE]:[-117,-111,201,142]},TIER={[LED]:krake,[RGB]:tiger,[BIRNE]:vogel},KREIS={[LED]:237,[RGB]:236,[BIRNE]:166};let wurf=null; // KREIS: Radius des kleinsten Kreises um jedes Tier, damit es in den Lichtkreis passt
const platz=(l,z)=>{const[a,b,u,v]=KASTEN[l],m=Math.min(z.s*FIT*R0()/KREIS[l],(W-2*RAND)/(u-a),(H-2*RAND)/(v-b)),bw=(u-a)*m,bh=(v-b)*m,li=RAND+z.u*(W-2*RAND-bw),ob=RAND+z.v*(H-2*RAND-bh);return{m,sx:z.f?-1:1,x:z.f?li+u*m:li-a*m,y:ob-b*m,li,ob,bw,bh}};
const punkt=(l,px,py)=>{const o=lage[l];return[(o.x+o.sx*px*o.m)/W,(o.y+py*o.m)/H]};
function wuerfeln(){const z=()=>({u:Math.random(),v:Math.random(),s:.84+.16*Math.random(),f:Math.random()<.5}),paar=(a,b)=>Math.max(0,Math.min(a.li+a.bw,b.li+b.bw)-Math.max(a.li,b.li))*Math.max(0,Math.min(a.ob+a.bh,b.ob+b.bh)-Math.max(a.ob,b.ob));
const eng=w=>{const[a,b,c]=ALLE.map(l=>platz(l,w[l]));return paar(a,b)+paar(a,c)+paar(b,c)};
wurf=[...Array(24)].map(()=>{const w=Object.fromEntries(ALLE.map(l=>[l,z()]));w[BIRNE].s*=VOGEL;return[eng(w),w]}).sort((a,b)=>a[0]-b[0])[Math.floor(Math.random()*3)][1]}
// Ein Tier zeichnen: ins Wandbild und in die Karte der Anstriche
function motiv(l,dreh){const o=lage[l];for(const[e,f]of[[bild[l],pal[l]],...(dreh===undefined?[[karte[l],{0:'#000',r:'#fff'}]]:[])]){const x=e.getContext('2d',{willReadFrequently:e===karte[l]});x.setTransform(1,0,0,1,0,0);x.fillStyle=f[0];x.fillRect(0,0,e.width,e.height);x.setTransform(o.sx*o.m*q,0,0,o.m*q,o.x*q,o.y*q);if(dreh){const[a,b,u,v]=KASTEN[l];x.translate((a+u)/2,(b+v)/2);x.rotate(dreh);x.translate(-(a+u)/2,-(b+v)/2)}TIER[l](x,f)}}
// Gefunden: das Tier wackelt kurz und steht dann wieder genau wie gezeichnet
let wackelt='';
function wackeln(l){if(still||WIGGLE<=0||wackelt===l)return;wackelt=l;const t0=performance.now(),f=()=>{const k=Math.min(1,(performance.now()-t0)/700);motiv(l,k<1?WIGGLE*Math.PI/180*Math.sin(k*2*TAU)*(1-k)**1.5*1.25:0);zeichne();if(k<1)requestAnimationFrame(f);else if(wackelt===l)wackelt=''};requestAnimationFrame(f)}
function bauen(){const r=c.getBoundingClientRect();if(!r.width||!r.height)return;q=Math.min(2.5,devicePixelRatio||1);W=r.width;H=r.height;c.width=W*q;c.height=H*q;if(!wurf)wuerfeln();
lage=Object.fromEntries(ALLE.map(l=>[l,platz(l,wurf[l])]));
const neu=()=>{const e=document.createElement('canvas');e.width=c.width;e.height=c.height;return e};bild[TAG]=neu();{const x=bild[TAG].getContext('2d');x.fillStyle=pal[TAG][0];x.fillRect(0,0,c.width,c.height)}
for(const l of ALLE){bild[l]=neu();karte[l]=neu();motiv(l)}if(!S.beruehrt)ort();ziele();masken();raster();zeichne();fach(true)}
// Ruhelage: Augen und Streifen des Tigers. Von dort wandert die Lampe über die ganze Wand, bis jemand eingreift
let reise=0,reiseT=0;
const ort=()=>{const[a,b]=punkt(RGB,237,239);if(still||ROAM<=0){S.x=a;S.y=b;return}const w=reise/ROAM*TAU,k=Math.min(1,reise/4),e=k*k*(3-2*k);S.x=a+(.5+.34*Math.cos(w)-a)*e;S.y=b+(.5+.26*Math.sin(w*1.62+.6)-b)*e};
// Selbstlauf als kleine Geschichte, bis jemand eingreift:
// 0 Lampe sucht, 1 bis 3 dieselbe Wand unter jeder Lampe, 4 Tageslicht und die Pointe, 5 Scheiben, 6 wieder gemischt
let phase=0,pt=0,runde=0;
const wechsel=l=>{blende();S.l=l;if(l!==TAG)S.led=l;wiegen();text();zeichne()},folge=i=>ALLE[(runde+i)%ALLE.length];
function treiben(t){if(S.beruehrt||still||ROAM<=0)return;const dt=Math.min(.05,Math.max(0,(t-(reiseT||t))/1000));reiseT=t;pt+=dt;lupe();
const weiter=p=>{phase=p;pt=0};
if(lage){if(phase===0){reise+=dt;ort();zeichne();if(pt>ROAM*.36){weiter(1);licht(true)}}
else if(phase<3){if(pt>SCENE){weiter(phase+1);wechsel(folge(phase-1))}}
else if(phase===3){if(pt>SCENE){weiter(4);wechsel(TAG)}}
else if(phase===4){if(pt>SCENE*2){if(SLICE>0)weiter(5);else neu0()}}
else if(phase===5){const i=Math.floor(pt/SLICE);if(i<N)vorschau(i);else{weiter(6);mischen()}}
else if(pt>SCENE*1.6&&!misch)neu0()}
requestAnimationFrame(treiben)}
function neu0(){phase=0;pt=0;runde++;ruhe=-1;S.l=S.led=folge(0);wiegen();licht(false)}
function uebernehmen(){if(S.beruehrt)return;S.beruehrt=true;$('satz').setAttribute('aria-live','polite');const lief=phase>0||S.voll;if(lief)blende();if(S.l===TAG)S.l=S.led;cancelAnimationFrame(lauf28);cancelAnimationFrame(lauf);wahl=fest=ruhe=-1;misch=null;S.voll=false;rad=0;licht28=LICHT[S.l].map(z=>[...z]);raster();text();zeichne()}
const R0=()=>Math.max(92,Math.min(W,H)*LAMPE);
// Kurze Blende: das letzte Bild liegt obenauf und verschwindet
const alt=document.createElement('canvas');let blendeT=-1e9,laufB=0;
function blende(){if(still||BLEND<=0||!W)return;alt.width=c.width;alt.height=c.height;alt.getContext('2d').drawImage(c,0,0);blendeT=performance.now();cancelAnimationFrame(laufB);const f=()=>{zeichne();if(performance.now()-blendeT<BLEND)laufB=requestAnimationFrame(f)};laufB=requestAnimationFrame(f)}
function zeichne(){if(!W)return;malen();const k=(performance.now()-blendeT)/BLEND;if(k<1&&alt.width===c.width&&alt.height===c.height){g.setTransform(1,0,0,1,0,0);g.globalAlpha=(1-k)**2;g.drawImage(alt,0,0);g.globalAlpha=1}}
function malen(){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle=dunkel;g.fillRect(0,0,c.width,c.height);
const x=S.x*W*q,y=S.y*H*q,r=Math.max(1,(rad||R0())*q);if(wahl>=0||misch){male(g,gross,misch?misch.farben:zelle(wahl),c.width,c.height);return}g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();g.drawImage(bild[S.l],0,0);g.restore();}
/* ---- Licht von dieser Stelle. Lampe mal Reflexion, 400 bis 680 nm in 10-nm-Balken ---- */
// Farbton der Wellenlänge, in OKLab gedämpft: Zuordnung bleibt, Neonwirkung entfällt
const OK1=[[.4122,.5363,.0515],[.2119,.6807,.1074],[.0883,.2817,.63]],OK2=[[.2105,.7936,-.0041],[1.978,-2.4286,.4506],[.0259,.7828,-.8087]],KO2=[[1,.3963,.2158],[1,-.1056,-.0639],[1,-.0895,-1.2915]],KO1=[[4.0767,-3.3077,.231],[-1.2684,2.6098,-.3413],[-.0042,-.7034,1.7076]];
const wl=i=>{const r=M3(SR,DATA.obs10.map(c=>c[i])),m=Math.max(...r),[,a,b]=M3(OK2,M3(OK1,r.map(v=>Math.max(0,v/m))).map(Math.cbrt)),c=Math.hypot(a,b),L=.56+.2*Math.min(1,DATA.obs10[1][i]+.25);
return'rgb('+M3(KO1,M3(KO2,[L,a/c*.125,b/c*.125]).map(v=>v**3)).map(v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))})+')'};
const N=28,TON=[...Array(N)].map((_,i)=>wl(4+2*i).match(/\d+/g).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})),INK=['000','100','010','001','110','101','011','111'];
// Licht je Anstrich und Wellenlänge: Lampe mal Reflexion. Je Lampe eine einzige Skala für alle 28 Bilder
const roh=l=>[...Array(N)].map((_,i)=>INK.map(k=>[4,5].reduce((t,o)=>t+DATA.inks[k][o+2*i]*DATA.lamps[l][o+2*i],0)));
const LICHT=Object.fromEntries([TAG,...ALLE].map(l=>{const a=roh(l),m=Math.max(...a.flat());return[l,a.map(z=>z.map(v=>v/m))]}));
// Das Licht der Lampe selbst als weiche Fläche aus den 5-nm-Werten, mal CURVE. Bei 1 dieselbe Skala wie die Balken: so hoch wäre ein Balken, wenn der Anstrich alles zurückwerfen würde. HOCH: alles passt ins Bild
const STROM=Object.fromEntries([TAG,...ALLE].map(l=>{const m=Math.max(...roh(l).flat());return[l,[...Array(2*N)].map((_,k)=>2*DATA.lamps[l][4+k]/m)]})),HOCH=Object.fromEntries(Object.entries(STROM).map(([l,a])=>[l,Math.max(1,...a)]));
const enc=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*Math.min(1,v)**(1/2.4)-.055)),TONMAX=TON.map(t=>Math.max(...t));
const ton=(i,v)=>`rgb(${TON[i].map(t=>enc(t/TONMAX[i]*.86*v))})`;
let licht28=LICHT[S.l].map(z=>[...z]),wahl=-1,fest=-1,ruhe=-1,misch=null,gross=[],klein=[],sch=document.createElement('canvas'),lauf28=0;
const zelle=i=>licht28[i].map(v=>ton(i,v));
/* Masken in der Reihenfolge von INK: Krake, Tiger, Vogel, dann ihre Überschneidungen */
function masken(){const macht=(w,h)=>{const neu=()=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e},[k,t,o]=[LED,RGB,BIRNE].map(l=>{const e=neu(),x=e.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(karte[l],0,0,w,h);const d=x.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i];d.data[i]=d.data[i+1]=d.data[i+2]=255}x.putImageData(d,0,0);return e}),und=(...m)=>{const e=neu(),x=e.getContext('2d');m.forEach((n,i)=>{x.globalCompositeOperation=i?'destination-in':'source-over';x.drawImage(n,0,0)});return e};return[k,t,o,und(k,t),und(k,o),und(t,o),und(k,t,o)]};
gross=macht(c.width,c.height);klein=macht(240,Math.max(1,Math.round(240*H/W)));
// leere Überschneidungen nicht mitzeichnen
klein.forEach((k,i)=>{const p=k.getContext('2d').getImageData(0,0,k.width,k.height).data;for(let n=3;n<p.length;n+=4)if(p[n])return;klein[i]=gross[i]=null})}
function male(x,m,f,w,h){x.setTransform(1,0,0,1,0,0);x.fillStyle=f[0];x.fillRect(0,0,w,h);if(sch.width!==w||sch.height!==h){sch.width=w;sch.height=h}const y=sch.getContext('2d');m.forEach((k,i)=>{if(!k)return;y.globalCompositeOperation='source-over';y.clearRect(0,0,w,h);y.drawImage(k,0,0);y.globalCompositeOperation='source-in';y.fillStyle=f[i+1];y.fillRect(0,0,w,h);x.drawImage(sch,0,0)})}

function raster(){lupe()}
// Lampe wechseln: alle Bilder werden neu gewichtet
function wiegen(){cancelAnimationFrame(lauf28);const von=licht28.map(z=>[...z]),nach=LICHT[S.l],t0=performance.now(),f=t=>{const k=still?1:Math.min(1,Math.max(0,(t-t0)/600)),e=k*k*(3-2*k);licht28=von.map((z,i)=>z.map((v,j)=>v+(nach[i][j]-v)*e));raster();if(k<1)lauf28=requestAnimationFrame(f)};f(t0+(still?600:0));if(!still)lauf28=requestAnimationFrame(f)}
// Eine Wellenlänge zeigen, dann alle wieder zusammenmischen
// Zeigen mit der Maus: die Wand folgt, beim Verlassen kommt der alte Stand zurück
function vorschau(i){if(misch||i===wahl||i===ruhe)return;blende();ruhe=-1;wahl=i;cancelAnimationFrame(lauf28);licht28=LICHT[S.l].map(z=>[...z]);raster();zeichne();text()}
function vorbei(){ruhe=-1;if(misch||wahl===fest)return;blende();wahl=fest;raster();zeichne();text()}
function zeige(i){if(i!==wahl)blende();wahl=fest=i;misch=null;S.beruehrt=true;cancelAnimationFrame(lauf28);licht28=LICHT[S.l].map(z=>[...z]);lu.setAttribute('aria-valuenow',400+10*i);lu.setAttribute('aria-valuetext',400+10*i+' nanometres');raster();zeichne();text()}
const mix=(a,b,k)=>{const A=a.match(/[\d.]+/g).map(Number),B=[1,3,5].map(o=>parseInt(b.slice(o,o+2),16));return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*k))})`};
function mischen(){if(wahl<0)return;const w=wahl,start=zelle(w),t0=performance.now(),l=S.l;wahl=fest=-1;ruhe=w;S.voll=true;rad=9999;
const f=t=>{const k=still?1:Math.min(1,Math.max(0,(t-t0)/1500)),e=k*k*(3-2*k),a=w-e*(w+.99),b=w+e*(N-w),im=o=>{const i=(o-4)/2;return Math.max(0,Math.min(1,i-a+1))*Math.max(0,Math.min(1,b-i+1))};
if(k>=1||S.l!==l){misch=null;merke();if(S.beruehrt)gleichKlein(1500)}else misch={a,b,farben:INK.map((n,j)=>mix(start[j],farbe(DATA.inks[n].map((v,o)=>v*im(o)),l,HELL),Math.min(1,k*3)))};raster();zeichne();text();if(misch)lauf28=requestAnimationFrame(f)};lauf28=requestAnimationFrame(f)}
const trifftWand=e=>{const r=$('lupe').getBoundingClientRect();return Math.max(0,Math.min(N-1,Math.floor((e.clientX-r.left)/r.width*N)))};
// Die Balken in der Wand gehören nicht zur Wand: dort bewegt sich keine Lampe und wechselt kein Licht
for(const n of['pointermove','pointerdown','pointerup'])$('lupe').addEventListener(n,e=>e.stopPropagation());
let nochmal=-1;for(const[el,wo]of[[$('lupe'),trifftWand]]){
el.addEventListener('pointerdown',e=>{if(e.button>0)return;const i=wo(e);if(i<0)return;el.setPointerCapture(e.pointerId);nochmal=i===fest?i:-1;if(nochmal<0)zeige(i)});
el.addEventListener('pointermove',e=>{const i=wo(e);if(i<0)return;if(!e.buttons){if(e.pointerType==='mouse')vorschau(i);return}if(fest>=0&&i!==fest){nochmal=-1;zeige(i)}});
el.addEventListener('pointerup',()=>{if(nochmal>=0)mischen();nochmal=-1});
el.addEventListener('pointercancel',()=>nochmal=-1);
el.addEventListener('pointerleave',vorbei)}
$('lupe').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key==='Escape')&&wahl>=0){e.preventDefault();mischen();return}const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(!d)return;e.preventDefault();uebernehmen();zeige(wahl<0?(d>0?0:N-1):Math.max(0,Math.min(N-1,wahl+d)))});
// Eingreifen beendet den Selbstlauf, noch bevor die eigentliche Bedienung greift
$('spiel').addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY))uebernehmen()},true);$('spiel').addEventListener('pointerdown',uebernehmen,true);$('spiel').addEventListener('click',uebernehmen,true);
addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key!=='Shift')uebernehmen()},true);
addEventListener('keydown',e=>{if(e.key==='Escape')mischen()});
function anteil(l){const k=karte[l];if(!k)return 0;const x=Math.min(k.width-1,Math.floor(S.x*k.width)),y=Math.min(k.height-1,Math.floor(S.y*k.height));return k.getContext('2d').getImageData(x,y,1,1).data[0]/255}
let ziel={};const NX=30,NY=20;
function ziele(){for(const l of ALLE){const k=karte[l],d=k.getContext('2d').getImageData(0,0,k.width,k.height).data;ziel[l]=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(d[4*(Math.floor((j+.5)/NY*k.height)*k.width+Math.floor((i+.5)/NX*k.width))]>127)ziel[l].push([(i+.5)/NX,(j+.5)/NY])}}
// Jedes Mal, wenn der Lichtkreis ein Tier wiederfindet, wackelt es: drin merkt sich, welches gerade im Licht ist
let drin='';
function merke(){const l=S.l;if(!S.beruehrt||l===TAG||!ziel[l]?.length)return;
if(S.gesehen.includes(l)){const r=R0(),n=S.voll?1:ziel[l].filter(([x,y])=>Math.hypot((x-S.x)*W,(y-S.y)*H)<r).length/ziel[l].length;if(n<.75)drin='';else if(n>.85&&drin!==l){drin=l;wackeln(l)}return}
const z=zellen[l]??=new Set(),r=R0();ziel[l].forEach(([x,y],i)=>{if(S.voll||Math.hypot((x-S.x)*W,(y-S.y)*H)<r)z.add(i)});if(z.size>=ziel[l].length*.45){S.gesehen.push(l);if(S.gesehen.length===3)S.schluss=true;drin=l;text();wackeln(l)}}
const TIPP=matchMedia('(pointer:coarse)').matches?'tap':'click';
const NAME={[RGB]:'A tiger',[LED]:'An octopus',[BIRNE]:'A bird'},klein0=l=>NAME[l][0].toLowerCase()+NAME[l].slice(1);
// Einmal gebaut, danach nur umgeschaltet: sonst geht ein Tippen verloren, wenn der Text gerade wechselt
$('lampen').innerHTML=[[RGB,'RGB LED'],[LED,'White LED'],[BIRNE,'Incandescent'],[TAG,'Daylight']].map(([k,n])=>`<button data-l="${k}">${n}</button>`).join('');
function text(){const n=S.gesehen.length;let s;
if(!S.beruehrt&&phase>0)s=phase===1?NAME[S.l]+'. Now watch what another lamp does.':phase<4?'Same wall, another lamp: '+klein0(S.l)+'.':phase===4?'Daylight: the painting is invisible. Colours that match in one light can differ in another.':phase===5?'Why? In single slices of light the paints differ: '+(400+10*Math.max(0,wahl))+' nm.':'All slices together, in daylight: one colour again.';
else if(wahl>=0)s=INK.every(k=>DATA.inks[k][4+2*wahl]<.025&&DATA.inks[k][5+2*wahl]<.025)?'At '+(400+10*wahl)+' nm all paints swallow almost all light. Nothing to tell apart.':Math.max(...LICHT[S.l][wahl])<.04?'At '+(400+10*wahl)+' nm very little light comes back from the wall.':'One slice of the light, at '+(400+10*wahl)+' nm. The paints come apart.';
else if(misch)s='Adding all slices back together.';
else if(S.l===TAG&&S.beruehrt)s='Daylight: the painting is invisible, all paints look the same. '+TIPP[0].toUpperCase()+TIPP.slice(1)+' for the next lamp.';
else if(n===3&&S.schluss)s='Same wall, three warm white lamps, three animals. Why? Try the coloured bars.';
else if(!S.beruehrt)s='Someone is in this wall. Move the lamp to look, '+TIPP+' for the next lamp.';
else if(n===3)s=NAME[S.l]+', only under '+LICHTNAME[S.l]+'.';
else if(S.gesehen.includes(S.l))s=NAME[S.l]+', only under this lamp. '+(n===2?'One more needs another lamp.':'Two more need other lamps.');
else s='Someone is here. Keep looking'+(S.gewechselt?'.':', or '+TIPP+' for the next lamp.');
if(S.beruehrt&&fest>=0&&wahl===fest)s+=' '+TIPP[0].toUpperCase()+TIPP.slice(1)+' the bar again for all light.';
$('satz').textContent=s;$('neu').hidden=n<3;fach();
for(const b of $('lampen').children)b.setAttribute('aria-pressed',b.dataset.l===S.l)}
// Kleines Balkenbild in der Wand: das Licht, das genau unter dem Zeiger zurückkommt, ohne Zeiger unter der Lampe. Ein Balken zeigt die ganze Wand in dieser Scheibe, ein Klick hält sie fest. Im Tageslicht ändern sich die Balken, die Farbe nicht
const lu=$('lupe');lu.innerHTML=`<svg viewBox="0 0 ${N} 1" preserveAspectRatio="none"><defs><linearGradient id="regen" gradientUnits="userSpaceOnUse" x1="0" x2="${N}" y1="0" y2="0">${TON.map((_,i)=>`<stop offset="${(i+.5)/N}" stop-color="${ton(i,1)}"/>`).join('')}</linearGradient></defs><path class="schein"/>${TON.map((_,i)=>`<rect x="${i+.07}" width=".86" y="1" height="0" fill="${ton(i,1)}"/>`).join('')}<path class="strom"/></svg><i></i>`;
const lm=lu.querySelector('i'),ll=lu.querySelector('.strom'),lf=lu.querySelector('.schein'),lb=[...lu.querySelectorAll('rect')];let zeiger=null,lj=0,lw=null,ls=null,lT=0,lauft=false;
// Die Balken gleiten zum neuen Wert, statt zu springen
// Weiche Kurve durch alle Messwerte, ohne über sie hinauszuschießen (monotone kubische Interpolation)
function weich(v){const y=v.map(z=>1-z),n=y.length,h=.5,s=y.slice(1).map((z,i)=>(z-y[i])/h),m=y.map((_,i)=>i===0||i===n-1||s[i-1]*s[i]<=0?0:2*s[i-1]*s[i]/(s[i-1]+s[i])),f=z=>z.toFixed(4);
const rand=(a,b)=>Math.min(1,Math.max(0,a+(a-b)/2));
return`M0 ${f(rand(y[0],y[1]))}L.25 ${f(y[0])}`+y.slice(1).map((z,i)=>{const x=.25+i*h;return`C${f(x+h/3)} ${f(y[i]+m[i]*h/3)} ${f(x+2*h/3)} ${f(z-m[i+1]*h/3)} ${f(x+h)} ${f(z)}`}).join('')+`L${N} ${f(rand(y[n-1],y[n-2]))}`}
function lupeZug(t){const a=still||BARS<=0?1:1-Math.exp(-Math.min(.05,Math.max(0,(t-lT)/1000))/BARS),h=HOCH[S.l];lT=t;let rest=0;
const zu=(alt,ziel)=>ziel.map((z,i)=>{const v=alt?alt[i]+(z-alt[i])*a:z;rest=Math.max(rest,Math.abs(z-v));return v});
lw=zu(lw,licht28.map(z=>z[lj]/h));ls=zu(ls,STROM[S.l].map(v=>v/h*CURVE));
lb.forEach((b,i)=>{b.setAttribute('y',(1-lw[i]).toFixed(4));b.setAttribute('height',lw[i].toFixed(4));b.setAttribute('opacity',wahl<0||wahl===i?1:.3)});
{const d=weich(ls);ll.setAttribute('d',d);lf.setAttribute('d',d+`L${N} 1L0 1Z`)}lm.hidden=wahl<0;lm.style.left=wahl/N*100+'%';if(rest>.002)requestAnimationFrame(lupeZug);else lauft=false}
function lupe(){if(!lage||!karte[RGB])return;const p=zeiger||{x:S.x*W,y:S.y*H},X=Math.min(c.width-1,Math.max(0,Math.floor(p.x*q))),Y=Math.min(c.height-1,Math.max(0,Math.floor(p.y*q)));
lj=INK.indexOf([LED,RGB,BIRNE].map(l=>karte[l].getContext('2d').getImageData(X,Y,1,1).data[0]>127?1:0).join(''));
if(!lauft){lauft=true;lT=performance.now();requestAnimationFrame(lupeZug)}}
{const w=$('wand'),wo=e=>{const r=c.getBoundingClientRect();zeiger={x:e.clientX-r.left,y:e.clientY-r.top-(e.pointerType==='touch'?64:0)};lupe()};
w.addEventListener('pointermove',e=>{if(S.beruehrt)wo(e)});w.addEventListener('pointerdown',wo)}
// Aufklappteil Advanced: dieselbe Wand in allen 28 Scheiben und das Licht der vier Anstriche, unter der gewählten Lampe. Nur gezeichnet, wenn aufgeklappt
let fachStand='';$('vier').innerHTML=['Wall','Octopus','Tiger','Bird'].map((n,j)=>`<div><p><b></b>${n}</p><svg viewBox="0 0 ${N} 1" preserveAspectRatio="none" aria-hidden="true">${TON.map((_,i)=>`<rect x="${i+.07}" width=".86" fill="${ton(i,1)}"/>`).join('')}</svg></div>`).join('');
function fach(neu){const e=$('bilder');if(!$('advanced').open||!klein.length||!e.clientWidth||!neu&&fachStand===S.l)return;fachStand=S.l;const d=Math.min(2,devicePixelRatio||1),z=e.clientWidth>640?14:7,gap=3,cw=(e.clientWidth-gap*(z-1))/z,ch=cw*H/W,x=e.getContext('2d'),k=document.createElement('canvas');k.width=klein[0].width;k.height=klein[0].height;
e.style.height=(N/z*(ch+gap)-gap)+'px';e.width=e.clientWidth*d;e.height=(N/z*(ch+gap)-gap)*d;x.imageSmoothingQuality='high';
LICHT[S.l].forEach((f,i)=>{male(k.getContext('2d'),klein,f.map(v=>ton(i,v)),k.width,k.height);x.drawImage(k,i%z*(cw+gap)*d,Math.floor(i/z)*(ch+gap)*d,cw*d,ch*d)});
$('fachlampe').textContent=LICHTNAME[S.l];[...$('vier').children].forEach((v,j)=>{v.querySelector('b').style.background=farbe(INK[j],S.l,HELL);v.querySelectorAll('rect').forEach((b,i)=>{const y=LICHT[S.l][i][j];b.setAttribute('y',1-y);b.setAttribute('height',y)})})}
const LICHTNAME={[TAG]:'daylight',[RGB]:'the RGB LED',[LED]:'the white LED',[BIRNE]:'the incandescent bulb'};$('advanced').addEventListener('toggle',()=>fach(true));
function weite(ziel){cancelAnimationFrame(lauf);if(still){rad=ziel;return zeichne()}const s=rad||R0(),t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/700),e=1-(1-k)**3;rad=s+(ziel-s)*e;zeichne();if(k<1)lauf=requestAnimationFrame(f)};lauf=requestAnimationFrame(f)}
// Kurz die ganze Wand zeigen, dann wieder nur die Lampe
let kleinT=0;function gleichKlein(ms){clearTimeout(kleinT);kleinT=setTimeout(()=>{if(!S.voll||S.l===TAG||misch)return;S.voll=false;if(wahl>=0)rad=0;else licht(false)},ms)}
function licht(on){S.voll=on;weite(on?Math.hypot(W,H)*1.7:R0());merke();text()}
// Die Lampe hat Gewicht: sie gleitet dem Zeiger nach, statt an ihm zu kleben
let soll=null,folgt=false,folgtT=0;
function folgen(x,y){x=Math.min(1,Math.max(0,x));y=Math.min(1,Math.max(0,y));if(still||DRAG<=0){S.x=x;S.y=y;return}soll={x,y};if(!folgt){folgt=true;folgtT=performance.now();requestAnimationFrame(gleiten)}}
function gleiten(t){const k=1-Math.exp(-Math.min(.05,Math.max(0,(t-folgtT)/1000))/DRAG);folgtT=t;S.x+=(soll.x-S.x)*k;S.y+=(soll.y-S.y)*k;const da=Math.hypot((soll.x-S.x)*W,(soll.y-S.y)*H)<.4;if(da){S.x=soll.x;S.y=soll.y;soll=null}
if(wahl<0&&!misch){if(!S.voll)merke();zeichne()}if(da)folgt=false;else requestAnimationFrame(gleiten)}
function hin(e){if(misch)return;if(wahl>=0)return;const r=c.getBoundingClientRect(),f=e.pointerType==='touch'?64:0;folgen((e.clientX-r.left)/r.width,(e.clientY-r.top-f)/r.height);if(!S.beruehrt){S.beruehrt=true;text()}if(!S.voll)merke();if(S.l===TAG)text();zeichne()}
// Klick geht zur nächsten Lampe, der Lichtkreis bleibt (die Lampenknöpfe zeigen kurz die ganze Wand). Zuletzt Tageslicht, das die ganze Wand beleuchtet. Ziehen bewegt die Lampe
function lampe(l,ganz=true){blende();drin='';S.gewechselt=true;S.schluss=false;S.l=l;if(l!==TAG)S.led=l;S.beruehrt=true;misch=null;wahl=fest=-1;wiegen();clearTimeout(kleinT);licht(ganz);if(ganz&&l!==TAG)gleichKlein(WALL*1000)}
function schalten(){if(misch)return;const reihe=[...ALLE,TAG];const l=reihe[(reihe.indexOf(S.l)+1)%reihe.length];lampe(l,l===TAG)}
let griff=null;
$('wand').addEventListener('pointerdown',e=>{if(e.button>0)return;$('wand').setPointerCapture(e.pointerId);griff={x:e.clientX,y:e.clientY,t:performance.now(),zug:false}});
$('wand').addEventListener('pointermove',e=>{if(griff&&!griff.zug){if(Math.hypot(e.clientX-griff.x,e.clientY-griff.y)<(e.pointerType==='touch'?10:5))return;griff.zug=true}if(griff?.zug||e.pointerType==='mouse'&&!griff&&(e.movementX||e.movementY))hin(e)});
$('wand').addEventListener('pointerup',e=>{const g=griff;griff=null;if(!g||g.zug||performance.now()-g.t>700)return;if(!misch){const r=c.getBoundingClientRect();S.beruehrt=true;folgen((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}schalten()});
$('wand').addEventListener('pointercancel',()=>griff=null);
c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();schalten()}});
c.addEventListener('keydown',e=>{const d={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];if(!d)return;e.preventDefault();S.beruehrt=true;const von=soll||S;folgen(von.x+d[0],von.y+d[1]);merke();text();zeichne()});
// Neue Wand: Tiere neu verteilen und die Suche von vorn beginnen
$('neu').addEventListener('click',()=>{S.gesehen=[];zellen={};S.schluss=false;wahl=fest=-1;misch=null;clearTimeout(kleinT);if(S.l===TAG)S.l=S.led;blende();wuerfeln();licht28=LICHT[S.l].map(z=>[...z]);bauen();licht(false);c.focus({preventScroll:true})});
$('lampen').addEventListener('click',e=>{const l=e.target.closest('button')?.dataset.l;if(!l)return;lampe(l);text();zeichne();document.querySelector(`[data-l="${l}"]`).focus({preventScroll:true})});
/* ---- Erklärung ---- */
const F=INK;
$('felder').innerHTML=[[TAG,'Daylight'],[RGB,'RGB LED'],[LED,'White LED'],[BIRNE,'Incandescent']].map(([l,n])=>`<span>${n}<div role="img" aria-label="Eight colour fields: ${n}">${F.map(k=>`<i style="background:${farbe(k,l,HELL)}"></i>`).join('')}</div></span>`).join('');
const ab=(k,l)=>dE00(Lab(XYZ(DATA.inks['000'],wt[l]),wn[l]),Lab(XYZ(DATA.inks[k],wt[l]),wn[l])).toFixed(1);
$('de').textContent=`In numbers: wall and animals differ by ΔE ${ab('111',TAG)} in daylight. The tiger reaches ΔE ${ab('010',RGB)} under the RGB LED, the octopus ΔE ${ab('100',LED)} under the white LED and the bird ΔE ${ab('001',BIRNE)} under the incandescent bulb. 0 means calculated as identical.`;
/* ---- Für Fachleute: Tabelle und Kurven, alles aus data.js gerechnet ---- */
const NAMEN={'000':'Wall','100':'Octopus','010':'Tiger','001':'Bird','110':'Octopus, tiger','101':'Octopus, bird','011':'Tiger, bird','111':'All three'},LAMPEN=[[TAG,'D65'],[RGB,'LED-RGB1'],[LED,'LED-BH1'],[BIRNE,'A']];
$('werte').innerHTML='<thead><tr><th scope="col">Paint</th>'+LAMPEN.map(([,n])=>`<th scope="col">${n}</th>`).join('')+'</tr></thead><tbody>'+F.map(k=>`<tr><th scope="row">${NAMEN[k]}</th>`+LAMPEN.map(([l])=>`<td>${Lab(XYZ(DATA.inks[k],wt[l]),wn[l]).map(v=>v.toFixed(1)).join(' ').replace(' ',' <span>')}</span><b${+ab(k,l)?'':' class="null"'}>ΔE ${ab(k,l)}</b></td>`).join('')+'</tr>').join('')+'</tbody>';
const KURVEN=[...LAMPEN.map(([l,n])=>{const m=Math.max(...DATA.lamps[l]);return[n,DATA.lamps[l].map(v=>v/m)]}),...F.map(k=>[NAMEN[k],DATA.inks[k]])];
const flaeche=v=>v.map((y,i)=>`${i?'L':'M'}${i} ${(1-y).toFixed(4)}`).join('');
$('kurven').innerHTML=KURVEN.map(([n,v],i)=>`${i===0?'<p class="art">Lamps: power, each relative to its own peak</p>':i===4?'<p class="art">Paints: reflectance, every strip from 0 to 100 %</p>':''}<div class="kurve"><span>${n}</span><output></output><svg viewBox="0 0 80 1" preserveAspectRatio="none" aria-hidden="true"><path class="fl" d="${flaeche(v)}L80 1L0 1Z"/><path class="li" d="${flaeche(v)}"/></svg></div>`).join('')+'<i id="faden"></i>';
let stelle=36;const kv=$('kurven');
function ablesen(i){stelle=Math.min(80,Math.max(0,i));const n=380+5*stelle;$('faden').style.left=stelle/80*100+'%';$('nm').textContent=n+' nm';kv.querySelectorAll('output').forEach((o,j)=>o.textContent=(100*KURVEN[j][1][stelle]).toFixed(1)+' %');kv.setAttribute('aria-valuenow',n);kv.setAttribute('aria-valuetext',n+' nanometres. '+KURVEN.map(([n,v])=>n+' '+(100*v[stelle]).toFixed(1)+' %').join(', '))}
const stell=e=>{const r=kv.getBoundingClientRect();ablesen(Math.round((e.clientX-r.left)/r.width*80))};
kv.addEventListener('pointermove',stell);kv.addEventListener('pointerdown',stell);
kv.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(!d)return;e.preventDefault();ablesen(stelle+d)});
ablesen(stelle);
const ro=new ResizeObserver(()=>{const r=c.getBoundingClientRect();/* Bruchteile eines Pixels nicht neu bauen, sonst schaukeln sich Wand und kleine Bilder auf */if(W&&Math.abs(r.width-W)<1&&Math.abs(r.height-H)<1)return;if(S.voll)rad=9999;else rad=0;bauen()});ro.observe($('wand'));
const start=()=>{licht28=LICHT[S.l].map(z=>[...z]);text();bauen();requestAnimationFrame(treiben)};
start();
// S saves the wall as a PNG
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='s'||e.metaKey||e.ctrlKey||e.altKey)return;c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='metamerism.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})});
}
