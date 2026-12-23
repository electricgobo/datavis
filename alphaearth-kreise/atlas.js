// Deutschland, die 16 Bundesländer und alle Kreise als Atlas mit Zoom, nach Lage oder nach Ähnlichkeit sortiert (atlas.html, atlas.html#bayern, atlas.html#09162). Textspalte links, Karte rechts; Rahmen, Gradnetz, Maßstab und Städte nur über den Knopf.
// Skala deutschlandweit. Daten aus build_area.py, Layout nach klassischen Atlanten und 300.000 Km/s (Barcelona).

// ---- Werte zum Spielen ----
let KARTE_FARBIG = true;    // Punkt berühren: Karte in der Farbe des Punkts (true) oder grau (false); Taste M wechselt
const DAUER = 3000;         // Millisekunden für den Durchlauf durch die 64 Dimensionen
const TEMPO = [.12,1.7,1.1];  // sein Tempo am Anfang, am Gipfel und am Ende (im Verhältnis zueinander)
const SCHWARZ = 500;        // so lange bleibt die Karte nach dem Laden schwarz, bevor er beginnt, in Millisekunden
const GIPFEL = .65;         // wann er am schnellsten ist, 0 bis 1
const WEITE = 3;            // so viele Dimensionen fließen im Durchlauf ineinander; größer = weicher
const BLENDE = 110;         // Trägheit der Überblendungen, in Millisekunden
const FOLGEN = 120;         // so träge gehen die Punkte von einem Kreis zum nächsten, in Millisekunden
const UMZUG = 800;          // so lange wandert ein Kreis an seinen neuen Platz, in Millisekunden
const STAFFEL = 350;        // so viel später startet der letzte Kreis, in Millisekunden
const ZOOM = 1000;          // so lange dauert die Fahrt zwischen Deutschland, Bundesland und Kreis, in Millisekunden
const VORAB = 0;            // wie weit die Karte schon beim Berühren heranfährt: 1 = bis zur Stufe nach dem Klick, 0 = gar nicht (ruhiger: Ziele bleiben unter der Maus liegen)
const VORTEMPO = 125;       // Trägheit dabei, in Millisekunden; kleiner = schneller
const WARTEN = 130;         // so lange muss die Maus auf einem Gebiet ruhig werden, bevor die Fahrt beginnt, in Millisekunden
const ORTE_LAND = 34;       // höchstens so viele Ortsnamen im Bundesland
const ORTE_KREIS = 60;      // und im Kreis, beim Hineinzoomen entsprechend mehr; gezeigt wird nur, was ohne Überlappen passt
const WEITER = false;       // im Kreis noch weiter hineinzoomen und verschieben (Mausrad, zwei Finger, Doppelklick, + und −); false = der Kreis ist die letzte Stufe
const NAH = 2;              // falls WEITER: im Kreis weiter hineinzoomen, bis ein Bildpunkt der Karte so viele Bildschirmpunkte breit ist (mindestens doppelt so groß)
const NACHZUG = 70;         // Trägheit dabei, in Millisekunden
const ZIEHEN = 55;          // beim Verschieben folgt die Karte der Hand so träge, in Millisekunden; 0 = klebt am Zeiger
const GLEITEN = 220;        // nach dem Loslassen gleitet sie so lange aus, in Millisekunden
const LISTE = 30;           // so viele ähnlichste Kreise nennt die Liste, wenn im sortierten Deutschland ein Kreis gewählt ist
const MESSRING = 10;        // Radius des Rings am abgelesenen Ort im Kreis, in Pixeln
const VORFUEHREN = 7000;    // rührt niemand etwas an, sortiert sich die Karte nach so vielen Millisekunden einmal von selbst; 0 = nie
const WINKEN = 6000;        // so oft macht das Sortier-Zeichen bis zum ersten Klick auf sich aufmerksam, in Millisekunden
const SCHILD = 1200;        // so lange steht der Name an der Maus, bevor er ausblendet, in Millisekunden
const KANTE = 1.6;          // scharfe schwarze Kante um den berührten oder angesteuerten Kreis, in Pixeln; gleicht die Unschärfe beim Heranfahren aus
const EILE = 0.7;           // schneller als so viele Pixel je Millisekunde gilt als Durchqueren, dann fährt nichts heran
const NACHKLANG = 450;      // beim Hinausfahren bleibt das verlassene Gebiet so lange nach der Ankunft farbig, der Rest grau, in Millisekunden
// Welche Kreise eine feine Karte in 20 Metern haben, steht in kreise20/liste.js (FEIN, schreibt build_fine.py); Taste F zeigt zum Vergleich die 80-Meter-Karte
const LUPE = 2.2;           // so stark dürfen kleine Kreise im Ähnlichkeitsfeld höchstens vergrößert werden
const DUNKEL = 0.45;        // Helligkeit der übrigen Kreise, wenn einer berührt oder gewählt ist (auf der Karte werden sie auch grau)

{
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),dv=$('d'),dg=dv.getContext('2d');
// Alles, was zum gezeigten Gebiet gehört; setze() tauscht es aus
let GEBIET=null,ORDNER='',T=0,F=[],KR=[],LA=[],ALLE=false,pfade=[],kasten=[],B={},BREIT=1,HOCH=1,nachbar=null,landVon=[],an=[],da=[],woher=[],wohin=[],spaet=[],sicht=[];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,klemm=t=>Math.max(0,Math.min(1,t));
const rgb=(c,h=1)=>`rgb(${c.map(v=>Math.round(v*h)).join()})`,misch=(c,a,h)=>rgb(c.map(v=>185+(v-185)*a),h);
// Geladene Gebiete: e.B hält die Bilder. Karte und Farbe kommen vor dem Zoom, der Bogen mit den Dimensionen danach
const BL={},skript=u=>new Promise((ok,no)=>{const x=document.createElement('script');x.onload=()=>{ok();x.remove()};x.onerror=no;x.src=u;document.head.append(x)});
const eintrag=n=>BL[n]??={B:{},tex:{},lauf:{}};
const istKreis=n=>/^\d/.test(n);  // Kreise heißen nach ihrem Schlüssel, Länder nach ihrem Namen
// Handys haben wenig Speicher: Karten kleiner entpacken und die Ebenen verlassener Gebiete freigeben, sonst lädt Safari die Seite neu
const HANDY=Math.min(screen.width,screen.height)<600,HANDYBILD=1200;
// Als ImageBitmap, sonst entpackt der Browser das Bild erst beim ersten Zeichnen und die Bewegung hakt
const fertig=async(n,u,bild)=>{const e=eintrag(n),b=e.B,i=await(HANDY&&u!=='bogen'&&bild.naturalWidth>HANDYBILD?createImageBitmap(bild,{resizeWidth:HANDYBILD,resizeHeight:Math.round(HANDYBILD*bild.naturalHeight/bild.naturalWidth),resizeQuality:'high'}).catch(()=>createImageBitmap(bild)):createImageBitmap(bild));if(e.B!==b)return i.close();if(gpu()&&u!=='bogen')e.tex[u]??=GL.laden(i);e.B[u]=i;mal()};
const hol=(n,u)=>{const e=eintrag(n);if(istKreis(n))return u==='karte'?null:e.lauf[u]??=(async()=>{const i=new Image;i.src=GEBIETE[n].bilder[u];await i.decode();await fertig(n,u,i)})();return e.lauf[u]??=new Promise((ok,no)=>{const x=document.createElement('script');x.onerror=no;
  x.onload=()=>{x.remove();const i=new Image;i.src=IMAGES[u];delete IMAGES[u];i.decode().then(()=>fertig(n,u,i)).then(ok,no)};x.src=`${n}/${u}.js`;document.head.append(x)}).catch(f=>{delete e.lauf[u];throw f})};
const lade=async n=>{if(istKreis(n)){if(!window.GEBIETE[n])await(eintrag(n).daten??=skript(`kreise/${n}.js`).catch(f=>{delete BL[n].daten;throw f}));return hol(n,'farbe')}
  const d=window.GEBIETE?.[n]?0:eintrag(n).daten??=skript(n+'/daten.js').catch(f=>{delete BL[n].daten;throw f});await Promise.all([d,hol(n,'karte'),hol(n,'farbe')])};

let W=0,H=0,K={},P={},R={},DW=0,DH=0,letzt=0,geplant=false,dim=null,lauf=null;
// wahl: angeklickte Dimensionen, bleiben beim Fahren stehen; dim: die gerade berührte. Auf der Karte mischen sich ihre Farben wie Licht
const wahl=new Set,aktiv=()=>dim==null?wahl:new Set([...wahl,dim]),teil=n=>Math.max(1,n)**-.35;  // teil: je mehr Farben, desto schwächer jede, sonst wird alles weiß
let satt=0;const KRAFT=.8; // KRAFT: beim Mischen kräftigere Farben und mehr Kontrast, 0 bis 1; satt blendet das ein
let landU=-1;                                           // Bundesland unter dem Zeiger
let unter=-1,fest=-1;                                  // Kreis unter dem Zeiger, festgehaltener Kreis
const gew=Array(65).fill(0);gew[64]=1;                 // Gewicht jeder Dimension im Bild; 64 = ganze Karte
const werte=new Float32Array(64);let grau=0,feinA=0,feinAn=true,ortW=null,rahmen=0,nahtA=0,zeigR=false,haltR=false,schatten=0,ton=KARTE_FARBIG?1:0;
// Ordnung: 'lage' = Landkarte, 'aehnlich' = Feld. Jeder Kreis hat Mittelpunkt x, y und Vergrößerung f gegenüber der Karte
// z steht in der Reihenfolge von AlphaEarth, die Punkte sind nach Farbe geordnet (OA in build_area.py): PUNKT[j] ist der Punkt zur Dimension j
const PUNKT=[50,7,16,29,53,30,43,39,6,56,34,21,52,20,22,44,15,55,23,19,48,25,24,51,11,45,41,4,8,28,61,54,17,35,2,1,0,57,62,31,46,3,33,10,42,47,9,27,13,12,14,60,36,40,26,38,32,49,37,5,18,58,59,63];
let ordnung='lage',zug=1e9,feld=0,plaetze=[],rang=null,listeVon='';  // zug: Millisekunden seit Umzugsbeginn; feld: 0 = Karte, 1 = Feld
const ordne=sofort=>{nahtA=0;kamAus();const n=KR.length,[sp,ze]=GEBIET.feld,quer=R.w>R.h*.9,S=quer?sp:ze,Z=quer?ze:sp,b=(R.w-24)/S,h=(R.h-24)/Z;
  // mit festgehaltenem Kreis: Reihenfolge nach Ähnlichkeit zu ihm, zeilenweise ab links oben; sind Punkte angeklickt, zählen nur diese. Sonst das berechnete Feld (immer alle 64)
  rang=ordnung==='aehnlich'&&fest>=0?(d=>{const o=d.map((_,i)=>i).sort((p,q)=>p===fest?-1:q===fest?1:d[p]-d[q]),a=[];o.forEach((k,i)=>a[k]=i);return a})(KR.map(k=>Math.hypot(...k.z.map((v,j)=>!wahl.size||wahl.has(PUNKT[j])?v-KR[fest].z[j]:0)))):null;
  {const s=rang?[ORDNER,fest,...[...wahl].sort((a,b)=>a-b)].join():ORDNER+',-1';if(s!==listeVon){listeVon=s;register();passe()}}
  plaetze=KR.map((_,i)=>{let c,z;if(rang){c=rang[i]%S;z=Math.floor(rang[i]/S)}else{const q=GEBIET.platz[i];c=q%sp;z=Math.floor(q/sp);if(!quer)[c,z]=[z,c]}return{x:R.x+12+c*b,y:R.y+12+z*h,b,h}});
  KR.forEach((_,i)=>{const [u,v,l,o]=kasten[i],w=wohin[i];Object.assign(woher[i],da[i]);
    if(ordnung==='lage')Object.assign(w,{x:K.x+(u+l/2)*K.s,y:K.y+(v+o/2)*K.s,f:1});
    else{const p=plaetze[i],lu=Math.min(14,b*.13);Object.assign(w,{x:p.x+b/2,y:p.y+h/2,f:Math.min(LUPE,(b-lu)/(l*K.s),(h-lu)/(o*K.s))})}
    spaet[i]=(rang?rang[i]:GEBIET.platz[i])/n*STAFFEL});
  if(sofort||still){zug=1e9;feld=ordnung==='lage'?0:1;KR.forEach((_,i)=>Object.assign(da[i],wohin[i]))}else zug=0;mal()};
const ort=i=>[P.x+((i>>2)+.5)*P.z,P.y+(i%4+.5)*P.z];
const groesse=(c,x)=>{const r=c.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1);c.width=r.width*q;c.height=r.height*q;x.setTransform(q,0,0,q,0,0);return[r.width,r.height]};
// Register erst enger setzen, dann weglassen, wenn die Spalte zu niedrig ist
const passe=()=>{const r=$('register'),a=r.parentNode,zu=()=>a.scrollHeight>a.clientHeight+1;r.classList.remove('eng','vier','weg');if(zu())r.classList.add('eng');if(zu())r.classList.add('vier');if(zu())r.classList.add('weg')};
const mass=()=>{if(!GEBIET)return;zoom=null;const vor=[W,H].join(),bleib={...nah};passe();[W,H]=groesse(cv,g);[DW,DH]=groesse(dv,dg);if(!W||!DW)return;
  const z=Math.min(DW/16,DH/4);P={z,x:0,y:(DH-4*z)/2};
  kamAus();einpassen();ordne(true);if(bleib.z>1&&KR.length<2&&vor===[W,H].join()){nah=bleib;direkt=true;mal()}};
// Karte in den Rahmen setzen, auf ganze Bildpunkte gerundet, damit ruhende Kreise scharf bleiben
// Rechts neben der Karte bleibt Platz für das Zeichen (Handy: darüber); der einzelne Kreis hat keins und nutzt alles
const einpassen=()=>{const allein=KR.length<3,neben=!allein&&W>620?88:0,oben=62;R={x:20,y:oben,w:W-40-neben,h:H-oben-50};const q=cv.width/W,s=Math.round(Math.min((R.w-20)/BREIT,(R.h-20)/HOCH)*q)/q;K={s,x:Math.round((R.x+R.w/2-s/2)*q)/q,y:Math.round((R.y+R.h/2-s/2)*q)/q};netz();masken()};
const kiste=k=>{let a=9,b=9,c=-9,d=-9;for(const m of k.pfad.matchAll(/([\d.]+) ([\d.]+)/g)){a=Math.min(a,+m[1]);c=Math.max(c,+m[1]);b=Math.min(b,+m[2]);d=Math.max(d,+m[2])}return[a,b,c-a,d-b]};
const setze=n=>{kamAus();feinA=0;ORDNER=n;GEBIET=GEBIETE[n];const e=eintrag(n);B=e.B;KR=GEBIET.kreise;LA=GEBIET.laender;ALLE=LA.length>0;F=GEBIET.farben;if(T!==GEBIET.zelle)h.width=h.height=T=GEBIET.zelle;
  pfade=e.pfade??=KR.map(k=>new Path2D(k.pfad));kasten=e.kasten??=KR.map(kiste);nachbar=new Path2D(GEBIET.nachbarn);landVon=[];LA.forEach((l,i)=>l.kreise.forEach(k=>landVon[k]=i));
  const u=(f,p)=>kasten.reduce((a,k)=>Math[f](a,p(k)),f==='min'?9:-9);BREIT=u('max',k=>k[0]+k[2])-u('min',k=>k[0]);HOCH=u('max',k=>k[1]+k[3])-u('min',k=>k[1]); // Umriss, damit die Karte den Rahmen füllt
  const o=()=>KR.map(()=>({x:0,y:0,f:1}));da=o();woher=o();wohin=o();an=KR.map(()=>0);spaet=KR.map(()=>0);sicht=KR.map(()=>1);kurz_.clear();gezeigt=null;unter=landU=fest=-1;dim=null;rang=null;listeVon=n+',-1';
  ortW=null;document.title='alphaearth-kreise: '+GEBIET.titel;$('schalter').classList.toggle('aus',KR.length<3);zeichen();$('naeher').hidden=!WEITER||KR.length>1;griffe.clear();register();
  if(HANDY)for(const x in BL)if(x!==n&&BL[x].B.bogen){BL[x].B.bogen.close();delete BL[x].B.bogen;delete BL[x].lauf.bogen;BL[x].w=null}
  for(const x in BL)if(x!==n&&x!=='deutschland'&&x!==landVonKreis(n)){for(const t of Object.values(BL[x].tex))GL.frei(t);for(const i of Object.values(BL[x].B))i.close();BL[x].B={};BL[x].w=null;BL[x].tex={};BL[x].lauf={}}}; // Bilder anderer Länder freigeben

// Geografische Koordinaten nach UTM 32 (Transversale Mercator, GRS80), dann auf den Bildschirm
const utm=(lo,la)=>{const r=Math.PI/180,e=.00669438,n=6378137/Math.sqrt(1-e*Math.sin(la*r)**2),t=Math.tan(la*r)**2,c=e/(1-e)*Math.cos(la*r)**2,a=(lo-9)*r*Math.cos(la*r),p=la*r;
  const m=6378137*((1-e/4-3*e*e/64)*p-(3*e/8+3*e*e/32)*Math.sin(2*p)+15*e*e/256*Math.sin(4*p));
  return[500000+.9996*n*(a+(1-t+c)*a**3/6),.9996*(m+n*Math.tan(p)*(a*a/2+(5-t+9*c)*a**4/24))]};
const schirm=(lo,la)=>{const [x,y]=utm(lo,la),[cx,cy,m]=GEBIET.geo;return[K.x+((x-cx)/m+.5)*K.s,K.y+((cy-y)/m+.5)*K.s]};
// Gradnetz, Nachbarländer, Rahmen und Maßstab liegen fertig auf zwei eigenen Flächen: unter und über der Karte
const grund=document.createElement('canvas'),rand=document.createElement('canvas'),bl=document.createElement('canvas'),naht=document.createElement('canvas'),m=bl.getContext('2d');
// bl: die fertige Karte ohne Umgebung. Jeder Kreis hat einen festen Platz ax, ay auf einem Bogen; maske hält dort seine Form
let MK=[],AT={},schnitt='';const maske=document.createElement('canvas'),sb=document.createElement('canvas');
const masken=()=>{const q=cv.width/W,s=Math.round(K.s*q);blNah=false;bl.width=bl.height=s;m.setTransform(q,0,0,q,-K.x*q,-K.y*q);
  MK=kasten.map(([u,v,l,o])=>({x:Math.floor(u*s),y:Math.floor(v*s),b:Math.ceil(l*s)+2,h:Math.ceil(o*s)+2}));
  const br=Math.max(...MK.map(k=>k.b),Math.round(s*1.2));let x=0,y=0,zeile=0;for(const k of MK){if(x+k.b>br){x=0;y+=zeile+1;zeile=0}k.ax=x;k.ay=y;x+=k.b+1;zeile=Math.max(zeile,k.h)}
  maske.width=br;maske.height=y+zeile;const a=maske.getContext('2d');MK.forEach((k,i)=>{a.setTransform(s,0,0,s,k.ax-k.x,k.ay-k.y);a.fill(pfade[i],'evenodd')});AT={};schnitt='';if(gpu())maskeT=GL.laden(maske,maskeT)};
const schneide=(bild,c)=>{if(c.width!==maske.width||c.height!==maske.height){c.width=maske.width;c.height=maske.height}const x=c.getContext('2d'),f=(bild.naturalWidth||bild.width)/Math.round(K.s*cv.width/W);
  x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';for(const k of MK)x.drawImage(bild,k.x*f,k.y*f,k.b*f,k.h*f,k.ax,k.ay,k.b,k.h);x.globalCompositeOperation='destination-in';x.drawImage(maske,0,0);return c};
// Graue und farbige Kreise werden nur einmal ausgeschnitten und danach bloß verschoben; das hält die Bewegung flüssig
const blatt=u=>AT[u]??=B[u]?schneide(B[u],document.createElement('canvas')):undefined;
const setzeKreis=(x,quelle,i,a)=>{if(a<.004||!quelle)return;const q=cv.width/W,k=MK[i],d=da[i],[u,v,l,o]=kasten[i],s=K.s*d.f,X=d.x-(u+l/2)*s+k.x/q*d.f,Y=d.y-(v+o/2)*s+k.y/q*d.f,b=k.b/q*d.f,h=k.h/q*d.f;if(X>W||Y>H||X+b<0||Y+h<0)return;x.globalAlpha=a;x.drawImage(quelle,k.ax,k.ay,k.b,k.h,X,Y,b,h)};
const kreise=(x,wer)=>{const G=blatt('karte'),C=blatt('farbe');for(let i=0;i<KR.length;i++){if(wer&&!wer(i))continue;const c=Math.max(1-grau,an[i]),a=(1-schatten*(1-DUNKEL)*(1-an[i]))*sicht[i];setzeKreis(x,G,i,a*(1-c));setzeKreis(x,C,i,a*c)}};

// ---- Kreise auf der Grafikkarte ----
// Alle Kreise in einem einzigen Zeichenaufruf. Ohne WebGL2 (oder mit ?2d in der Adresse) zeichnet kreise() sie einzeln, das ist langsamer
const GL=(()=>{const c=$('u'),gl=location.search.includes('2d')?null:c.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)return null;
  const V=`#version 300 es
layout(location=0) in vec4 ziel;layout(location=1) in vec4 bild;layout(location=2) in vec4 form;layout(location=3) in vec2 ton;uniform vec2 gross;out vec2 a,b;out vec2 t;
void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=(ziel.xy+e*ziel.zw)/gross*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);a=bild.xy+e*bild.zw;b=form.xy+e*form.zw;t=ton;}`;
  const S=`#version 300 es
precision highp float;uniform sampler2D G,C,M;uniform int art;in vec2 a,b;in vec2 t;out vec4 o;
void main(){vec3 f=art==0?mix(texture(G,a,-.5).rgb,texture(C,a,-.5).rgb,t.y)*texture(M,b,-.5).a:art==1?texture(C,a).rgb*texture(M,b,-.5).a:texture(C,a).rgb;o=vec4(f*t.x,1);}`;
  const p=gl.createProgram();for(const [t,q] of[[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,S]]){const x=gl.createShader(t);gl.shaderSource(x,q);gl.compileShader(x);gl.attachShader(p,x)}gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(p));return null}
  gl.useProgram(p);const u=n=>gl.getUniformLocation(p,n),gross=u('gross'),art=u('art');['G','C','M'].forEach((n,i)=>gl.uniform1i(u(n),i));
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());[4,4,4,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,56,i*16);gl.vertexAttribDivisor(i,1)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const G={weg:false,laden(q,t,stufen=true){t??=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q);if(stufen)gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,stufen?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);return t},
    frei(t){gl.deleteTexture(t)},leer(){if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}gl.viewport(0,0,c.width,c.height);gl.uniform2f(gross,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)},
    malen(welche,daten,a,b,m){[a,b,m].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t||null)});gl.uniform1i(art,welche);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(daten),gl.STREAM_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,daten.length/14)}};
  c.addEventListener('webglcontextlost',()=>{G.weg=true;schnitt='';mal()});return G})();
let maskeT=null,blT=null,geistT=null;const gpu=()=>GL&&!GL.weg;
const kreiseGL=(aus,wer)=>{const e=eintrag(ORDNER),q=cv.width/W,gr=Math.round(K.s*q),mb=maske.width,mh=maske.height,o=[];if(!maskeT)return;
  for(let i=0;i<KR.length;i++){if(wer&&!wer(i))continue;const k=MK[i],d=da[i],[u,v,l,h]=kasten[i],s=K.s*d.f,f=d.f/q,a=(aus?1:1-schatten*(1-DUNKEL)*(1-an[i]))*sicht[i];if(a<.004)continue;
    o.push(d.x-(u+l/2)*s+k.x*f,d.y-(v+h/2)*s+k.y*f,k.b*f,k.h*f,k.x/gr,k.y/gr,k.b/gr,k.h/gr,k.ax/mb,k.ay/mh,k.b/mb,k.h/mh,a,Math.max(1-grau,an[i]))}
  if(o.length)GL.malen(aus?1:0,o,e.tex.karte,aus?blT:e.tex.farbe,maskeT)};

// ---- Zoom zwischen Deutschland und Bundesland ----
// blick(): Lage der UTM-Koordinaten auf dem Schirm. Beide Karten haben dieselbe Projektion, also passt die eine genau in die andere
// kam: Vorfahrt beim Berühren (z = Vergrößerung, x, y = Verschiebung). l und v sind Logarithmen, damit die Fahrt gleichmäßig wirkt
let kam={z:1,l:0,v:0,x:0,y:0},zeiger=null,seit=0,worauf='';const kamAus=()=>{kam={z:1,l:0,v:0,x:0,y:0};nah={z:1,x:0,y:0};worauf=''};
// Endstellung der Fahrt: das Gebiet füllt den Rahmen wie nach dem Klick
const ende=w=>{let a=9,b=9,c=-9,d=-9;for(const i of w){const [u,v,l,o]=kasten[i];a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u+l);d=Math.max(d,v+o)}
  const z=Math.max(1,Math.min((R.w-20)/((c-a)*K.s),(R.h-20)/((d-b)*K.s))**VORAB);return{z,x:R.x+R.w/2-(K.x+(a+c)/2*K.s)*z,y:R.y+R.h/2-(K.y+(b+d)/2*K.s)*z}};
const liegtIn=(w,x,y)=>{const u=((x-kam.x)/kam.z-K.x)/K.s,v=((y-kam.y)/kam.z-K.y)/K.s;g.save();g.setTransform(1,0,0,1,0,0);const j=w.some(i=>g.isPointInPath(pfade[i],u,v,'evenodd'));g.restore();return j};
// Ein Bild der Vorfahrt. Die Stelle unter der Maus bleibt fest; zur Mitte rückt die Karte nur, solange die Maus dabei im selben Gebiet bleibt. So springt die Auswahl nie von allein
const vorfahrt=(dt,t,w)=>{const wer=w.join();if(wer!==worauf){worauf=wer;seit=t}
  const los=w.length&&t-seit>=WARTEN,z1=w.length&&(los||kam.z>1)?ende(w):null,ziel=los?Math.log(z1.z):w.length?kam.v:0,f=1-Math.exp(-dt/VORTEMPO),alt=kam.z;if(!los&&w.length)return kam.v=kam.l,true;
  if(ziel===0&&alt===1&&kam.v===0)return false;
  kam.v+=(ziel-kam.v)*f;kam.l+=(kam.v-kam.l)*f;let z=Math.exp(kam.l),mehr=Math.abs(ziel-kam.l)>.002;
  if(ziel===0&&z<1.002){kamAus();worauf=wer;z=1;mehr=false}
  else if(!w.length){const n=(z-1)/(alt-1||1);kam.x*=n;kam.y*=n;kam.z=z}
  else{const q=zeiger||[z1.x+(R.x+R.w/2-z1.x),R.y+R.h/2];kam.x=q[0]-(q[0]-kam.x)*z/alt;kam.y=q[1]-(q[1]-kam.y)*z/alt;kam.z=z;
    const n=z1.z>1?Math.min(1,(z-1)/(z1.z-1)):1,x=kam.x,y=kam.y,dx=(z1.x*n-x)*f*1.6,dy=(z1.y*n-y)*f*1.6;if(Math.hypot(dx,dy)>.05){kam.x+=dx;kam.y+=dy;if(zeiger&&!liegtIn(w,...zeiger)){kam.x=x;kam.y=y}else mehr=true}}
  KR.forEach((_,i)=>{da[i].x=wohin[i].x*kam.z+kam.x;da[i].y=wohin[i].y*kam.z+kam.y;da[i].f=kam.z});return mehr};
// ---- Im Kreis weiter hinein ----
// nah: gewünschte Lage der Karte, kam läuft ihr nach. Weil z, x und y gleich schnell folgen, bleibt die Stelle unter Maus oder Fingern fest
let nah={z:1,x:0,y:0},direkt=false,traege=NACHZUG,netzAlt=false,blNah=false;
const nahMax=()=>Math.max(2,NAH*((feinAn&&B.fein||B.farbe)?.width||0)/K.s),imKreis=()=>GEBIET&&KR.length<2&&!zoom&&!laedt;
const nahRand=()=>{const [u,v,l,o]=kasten[0],f=(x,a,len,b,w)=>{const p=a*nah.z+x,g=len*nah.z;return g<=w?x+b+w/2-p-g/2:x+Math.min(0,b-p)+Math.max(0,b+w-p-g)};
  if(nah.z<1.001)nah={z:1,x:0,y:0};else{nah.x=f(nah.x,K.x+u*K.s,l*K.s,R.x+10,R.w-20);nah.y=f(nah.y,K.y+v*K.s,o*K.s,R.y+10,R.h-20)}mal()};
const naeher=(f,q=[R.x+R.w/2,R.y+R.h/2])=>{if(!WEITER||!imKreis())return;const z=Math.max(1,Math.min(nahMax(),nah.z*f)),n=z/nah.z;nah={z,x:q[0]-(q[0]-nah.x)*n,y:q[1]-(q[1]-nah.y)*n};lauf=null;traege=NACHZUG;nahRand()};
const nahGanz=()=>{nah={z:1,x:0,y:0};direkt=false;traege=NACHZUG;mal()};
const nahSchritt=dt=>{const d=Math.max(Math.abs(nah.x-kam.x),Math.abs(nah.y-kam.y),Math.abs(nah.z-kam.z)*400);if(!d)return false;
  const f=still||direkt||d<.2?1:1-Math.exp(-dt/traege);for(const a of['z','x','y'])kam[a]=f===1?nah[a]:kam[a]+(nah[a]-kam[a])*f;
  Object.assign(da[0],{x:wohin[0].x*kam.z+kam.x,y:wohin[0].y*kam.z+kam.y,f:kam.z});netzAlt=true;return f<1};
let heim=null,sperre=null; // heim: verlassenes Gebiet leuchtet nach; sperre: Mausort nach einer Fahrt; hervorgehoben wird erst wieder, wenn sich die Maus bewegt
let zoom=null,wunsch='lage';const geist=document.createElement('canvas');
const blick=()=>{const [cx,cy,e]=GEBIET.geo,a=K.s/e,{z,x,y}=kam;return{a:a*z,ox:(K.x+K.s/2-cx*a)*z+x,oy:(K.y+K.s/2+cy*a)*z+y}};
const zeichen=()=>{const b=$('schalter'),lage=ordnung==='lage';b.dataset.o=ordnung;for(const w of $('ordnung').children){w.setAttribute('aria-pressed',w.dataset.w===ordnung);w.disabled=KR.length<3}b.setAttribute('aria-label',lage?'Kreise nach Ähnlichkeit sortieren':'Zurück zur Karte')};
const wechsle=n=>{const altO=ordnung,altS=new Set(KR.map(k=>k.ags)),rein=GEBIETE[n].kreise.length<KR.length&&GEBIETE[n].kreise.every(k=>altS.has(k.ags)),von=blick(),ruhig=altO==='lage'&&zug>1e8,alt=new Map(KR.map((k,i)=>[k.ags,{...da[i],px:K.s*da[i].f/GEBIET.geo[2]}]));
  const ziel=GEBIETE[n].kreise;ordnung=ziel.length<3?'lage':wunsch;const fahrt=ruhig&&ordnung==='lage',neu=new Set(ziel.map(k=>k.ags));
  // geist: was vom alten Blatt nur noch ausblendet
  geist.width=cv.width;geist.height=cv.height;{const x=geist.getContext('2d'),q=cv.width/W;x.setTransform(q,0,0,q,0,0);x.globalCompositeOperation='lighter';if(fahrt||altO==='aehnlich'){const wer=fahrt&&!rein?null:i=>!neu.has(KR[i].ags);if(gpu()){GL.leer();kreiseGL(false,wer);x.drawImage($('u'),0,0,W,H);geistT=GL.laden(geist,geistT)}else kreise(x,wer)}}
  lauf=null;gew.fill(0);gew[64]=1;setze(n);passe();einpassen();zeichen();grau=schatten=0;
  if(still)return ordne(true);
  const nach=blick(),[cx,cy,e]=GEBIET.geo,fremd=[];
  KR.forEach((k,i)=>{const o=alt.get(k.ags),[u,v,l,h]=kasten[i];if(fahrt)Object.assign(da[i],{x:von.ox+(cx+(u+l/2-.5)*e)*von.a,y:von.oy-(cy-(v+h/2-.5)*e)*von.a,f:von.a/nach.a});else if(o)Object.assign(da[i],{x:o.x,y:o.y,f:o.px/nach.a});else fremd[i]=true});
  ordne();KR.forEach((_,i)=>{if(fremd[i])Object.assign(woher[i],wohin[i]),Object.assign(da[i],wohin[i])});zoom={t:0,dauer:fahrt?Math.min(ZOOM,200+ZOOM*Math.min(1,Math.hypot(Math.log(nach.a/von.a),((nach.ox-von.ox)+(nach.a-von.a)*GEBIET.geo[0])/W,((nach.oy-von.oy)-(nach.a-von.a)*GEBIET.geo[1])/H)*.6)):ZOOM,von,nach,rein,fahrt,fremd};
  heim=null;sperre=zeiger&&[...zeiger];if(fahrt&&!rein){const h=new Set;KR.forEach((k,i)=>{if(altS.has(k.ags)&&altS.size<KR.length)h.add(i)});if(h.size){heim={h,rest:NACHKLANG};grau=schatten=1;h.forEach(i=>an[i]=1)}}mal()};
// Land zu einem Kreisschlüssel; Berlin und Hamburg sind Land und Kreis zugleich
const landVonKreis=n=>istKreis(n)?GEBIETE.deutschland.laender.find(l=>GEBIETE.deutschland.kreise[l.kreise[0]].ags.slice(0,2)===n.slice(0,2)).ordner:null;
const adresse=a=>{const l=landVonKreis(a);return GEBIETE.deutschland.laender.find(q=>q.ordner===l).kreise.length<2?l:a};
const wunschziel=()=>{const n=decodeURIComponent(location.hash.slice(1)),d=GEBIETE.deutschland;return d.laender.some(l=>l.ordner===n)?n:d.kreise.some(k=>k.ags===n)?adresse(n):'deutschland'};
let laedt=false;const geh=async()=>{const n=wunschziel();if(laedt||zoom||n===ORDNER)return;laedt=true;
  try{await lade(n);wechsle(n)}catch(f){console.error(f);history.replaceState(null,'','#'+ORDNER)}
  laedt=false;if(!zoom)ruhe()};
// nach der Fahrt: Dimensionen nachladen und prüfen, ob inzwischen ein anderes Ziel gewählt wurde
const ruhe=()=>{const n=ORDNER;hol(n,'bogen').then(()=>vorlesen(n)).catch(console.error);geh()};
// Feine Karte erst nach der Fahrt laden; auf der Grafikkarte ersetzt sie die grobe, damit das Hinausfahren scharf beginnt
const feinTex=()=>{const e=eintrag(ORDNER);if(gpu()&&B.fein&&e.tex.farbe)GL.laden(feinAn?B.fein:B.farbe,e.tex.farbe)};
const feiner=async n=>{const e=eintrag(n),b=e.B;if(!FEIN.includes(n)||b.fein)return;await skript(`kreise20/${n}.js`);const i=new Image;i.src=IMAGES.fein;delete IMAGES.fein;await i.decode();const f=await createImageBitmap(i);if(n!==ORDNER||zoom||e.B!==b)return f.close();b.fein=f;feinTex();mal()};
const ortsnamen=async n=>{if(ALLE)return;const l=KR[0].ags.slice(0,2);if(window.ORTE?.[l])return;await skript(`orte/${l}.js`);if(n===ORDNER&&!zoom){const a=nahtA;netz();nahtA=a;mal()}};
const vorlesen=n=>setTimeout(()=>{passe();ortsnamen(n).catch(console.error);feiner(n).catch(console.error);if(n===ORDNER&&!zoom&&KR.length<2)ablesen()},150); // damit die erste Berührung nicht stockt
const duenn=()=>Math.min(1,K.s/750); // auf kleinen Karten feinere Grenzen, sonst decken sie zu viel zu
const netz=()=>{nahtA=0;netzAlt=false;const q=cv.width/W,K1=K;if(KR.length<2)K={s:K.s*kam.z,x:K.x*kam.z+kam.x,y:K.y*kam.z+kam.y};for(const c of[grund,rand,naht]){c.width=cv.width;c.height=cv.height;c.getContext('2d').setTransform(q,0,0,q,0,0)}
  const a=grund.getContext('2d'),b=rand.getContext('2d'),r=R;
  a.save();a.beginPath();a.rect(r.x,r.y,r.w,r.h);a.clip();
  a.save();a.translate(K.x,K.y);a.scale(K.s,K.s);a.lineWidth=1/K.s;a.strokeStyle='#333';a.stroke(nachbar);a.restore();
  {const n=naht.getContext('2d');n.save();n.translate(K.x,K.y);n.scale(K.s,K.s);n.strokeStyle='#000';n.lineJoin='round';n.globalAlpha=ALLE?.35:.55;n.lineWidth=duenn()/K.s;if(KR.length>1)for(const p of pfade)n.stroke(p);if(ALLE){n.globalAlpha=1;n.lineWidth=1.6*duenn()/K.s;n.stroke(nachbar)}n.restore()}
  b.font='500 10px Inter,system-ui,sans-serif';b.fillStyle='#8a8a8a';b.textBaseline='middle';b.strokeStyle='#8a8a8a';b.lineWidth=1;
  const linie=(f,von,bis,text,senk)=>{const p=[];for(let i=0;i<=60;i++)p.push(f(von+(bis-von)*i/60));
    a.strokeStyle='#242424';a.lineWidth=1;a.beginPath();p.forEach((q,i)=>i?a.lineTo(...q):a.moveTo(...q));a.stroke();
    for(const kante of senk?[r.y,r.y+r.h]:[r.x,r.x+r.w]){const n=senk?1:0,i=p.findIndex((q,i)=>i&&(p[i-1][n]-kante)*(q[n]-kante)<=0);if(i<0)continue;
      const t=(kante-p[i-1][n])/(p[i][n]-p[i-1][n]),o=p[i-1][1-n]+t*(p[i][1-n]-p[i-1][1-n]),vorn=kante===(senk?r.y:r.x),s=vorn?-1:1;
      if(senk?o<r.x+12||o>r.x+r.w-12:o<r.y+12||o>r.y+r.h-12)continue;
      b.beginPath();if(senk){b.moveTo(o,kante);b.lineTo(o,kante+4*s)}else{b.moveTo(kante,o);b.lineTo(kante+4*s,o)}b.stroke();
      b.save();b.textAlign='center';if(senk)b.translate(o,kante+10*s);else{b.translate(kante+11*s,o);b.rotate(-Math.PI/2)}b.fillText(text,0,0);b.restore()}};
  // Abstand der Gradlinien in Minuten: so grob wie möglich, aber mindestens zwei Linien je Richtung
  const m_=GEBIET.geo[2]/K.s,weite=[r.w*m_/69500,r.h*m_/111250],[dl,db]=weite.map(w=>[60,30,20,10,5,2].find(v=>w*60/v>=2.3)??1),grad=v=>Math.floor(v/60)+'°'+(v%60?' '+v%60+'′':'');
  // im Kreis nur die Linien der Umgebung, dafür genau
  const [gx,gy,ge]=GEBIET.geo,lb=gy/111200,ll=9+(gx-5e5)/(111320*Math.cos(lb*Math.PI/180)),wl=r.w*ge/K1.s/69500*.65,wb=r.h*ge/K1.s/111250*.65,[l0,l1,b0,b1]=KR.length<2?[ll-wl,ll+wl,lb-wb,lb+wb]:[4,17,46,57];
  for(let i=Math.ceil(l0*60/dl)*dl;i<=l1*60;i+=dl)linie(t=>schirm(i/60,t),b0,b1,grad(i)+' O',true);for(let i=Math.ceil(b0*60/db)*db;i<=b1*60;i+=db)linie(t=>schirm(t,i/60),KR.length<2?l0:0,KR.length<2?l1:24,grad(i)+' N',false);
  a.translate(K.x,K.y);a.scale(K.s,K.s);a.fillStyle='#000';for(const p of pfade)a.fill(p,'evenodd');a.restore();
  // Orte: je tiefer, desto mehr. Deutschland nimmt staedte.js, Land und Kreis nehmen orte/ (build_orte.py). Wo es eng wird, gewinnt der größere
  b.lineJoin='round';const belegt=[[r.x,r.y+r.h-44,r.w*.3,40]],vl=KR[0].ags.slice(0,2),eins=KR.length<2,[cx,cy,e]=GEBIET.geo,f=K.s/e*10,luft=ALLE?0:eins?3:9;let zahl=0,rang_=0;
  const orte=ALLE?STAEDTE.filter(o=>o[3]<2).map(([n,la,lo])=>[n,...schirm(lo,la),1e6]):(eins?window.ORTE?.[vl]?.[KR[0].ags]??[]:Object.values(window.ORTE?.[vl]??{}).flat().filter(o=>o[4]).sort((p,q)=>q[3]-p[3])).map(([n,x,y,z])=>[n,K.x+K.s/2+(x-cx/10)*f,K.y+K.s/2-(y-cy/10)*f,z]);
  for(const [n,x,y,z] of orte){const platz=rang_++;if(zahl>=(ALLE?99:eins?ORTE_KREIS*kam.z:ORTE_LAND))break;if(x<r.x+12||x>r.x+r.w-12||y<r.y+12||y>r.y+r.h-12)continue;
    const gross=ALLE||(eins?platz<6:zahl<12),px=ALLE?11:gross?12:10.5,ho=px+3+luft;b.font=(gross?'500 ':'400 ')+px+'px Inter,system-ui,sans-serif';const br=b.measureText(n).width+12;
    const seite=[x-4,x-br+4].findIndex(u=>u>r.x&&u+br<r.x+r.w&&!belegt.some(([p,q,w,h])=>u-luft<p+w&&u+br+luft>p&&y-ho/2<q+h&&y+ho/2>q));if(seite<0)continue;
    belegt.push([seite?x-br+4:x-4,y-px/2-1.5,br,px+3]);zahl++;const s=seite?-1:1,p=gross?2.5:1.8;
    b.strokeStyle='#000';b.lineWidth=gross?4:3.5;b.beginPath();b.arc(x,y,p,0,7);b.stroke();b.fillStyle=gross?'#fff':'#e2e2e2';b.fill();b.textAlign=seite?'right':'left';b.strokeText(n,x+6*s,y);b.fillText(n,x+6*s,y)}
  b.font='500 10px Inter,system-ui,sans-serif';b.textAlign='left';b.fillStyle='#8a8a8a';(r.w>420?['ETRS89 / UTM Zone 32N (EPSG:25832)','Gradnetz: geografische Länge, Breite']:['ETRS89 / UTM Zone 32N','(EPSG:25832)']).forEach((z,i)=>b.fillText(z,r.x,r.y+r.h+27+13*i));b.lineWidth=1;b.strokeStyle='#8a8a8a';b.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);
  const km=K.s/GEBIET.geo[2]*1000,l=[100,50,20,10,5,2,1,.5,.2].find(v=>v*km<r.w*.22)||.1,x=r.x+16,y=r.y+r.h-20; // Maßstab, abwechselnd gefüllt
  b.fillStyle='#000';b.fillRect(x-1.5,y-1.5,l*km+3,7);for(let i=0;i<5;i++){b.fillStyle=i%2?'#000':'#cfcfcf';b.fillRect(x+i*l/5*km,y,l/5*km,4)}b.strokeStyle='#cfcfcf';b.strokeRect(x+.5,y+.5,l*km-1,3);b.strokeStyle='#000';b.lineWidth=3.5;
  b.fillStyle='#e2e2e2';b.textAlign='left';b.strokeText('0',x,y-8);b.fillText('0',x,y-8);b.textAlign='right';b.strokeText(String(l).replace('.',',')+' km',x+l*km,y-8);b.fillText(String(l).replace('.',',')+' km',x+l*km,y-8);K=K1};

const h=document.createElement('canvas');const hg=h.getContext('2d');
const dimension=(i,a)=>{if(!B.bogen)return;hg.globalCompositeOperation='copy';hg.drawImage(B.bogen,i%8*T,(i>>3)*T,T,T,0,0,T,T);
  hg.globalCompositeOperation='multiply';if(satt>.004){hg.globalAlpha=satt;hg.drawImage(B.bogen,i%8*T,(i>>3)*T,T,T,0,0,T,T);hg.globalAlpha=1}
  const lo=Math.min(...F[i]),hi=Math.max(...F[i]),kraft=satt*KRAFT;hg.fillStyle=rgb(F[i].map(v=>{const w=v+((v-lo)/(hi-lo||1)*255-v)*kraft;return 225+(w-225)*ton}));hg.fillRect(0,0,T,T);m.globalAlpha=a;m.drawImage(h,K.x,K.y,K.s,K.s)};

let gezeigt=null;const namen=[];
const kurz_=new Map,kurzname=k=>{if(!kurz_.has(k))kurz_.set(k,kurzfuer(k));return kurz_.get(k)};
const kurzfuer=k=>(ALLE?KR:GEBIETE.deutschland.kreise.filter(q=>q.ags.slice(0,2)===k.ags.slice(0,2))).some(q=>q.ags!==k.ags&&q.kurz.split(' (')[0]===k.kurz)||/\(Oldb\)/.test(k.kurz)?(k.name.startsWith('Stadt')?k.kurz.split(' (')[0]+', Stadt':k.kurz+', Land'):k.kurz;
// erst: vom Öffnen der Seite bis zum ersten Durchlauf bleibt die Karte schwarz. Eine Berührung oder 4 Sekunden Warten auf die Ebenen zeigen sie sofort
let erst=!still;const erstEnde=()=>{if(erst&&lauf==null){erst=false;mal()}};setTimeout(erstEnde,4000);for(const x of['pointerdown','keydown'])addEventListener(x,erstEnde,{capture:true,passive:true});
// Weg des Durchlaufs, 0 bis 1: das Tempo geht weich von TEMPO[0] über TEMPO[1] zu TEMPO[2]
const schwung=u=>{const f=(x,a,b)=>a*x+(b-a)*(x/2-Math.sin(Math.PI*x)/2/Math.PI),[a,b,c]=TEMPO,g=GIPFEL,A=g*(a+b)/2;return(u<g?g*f(u/g,a,b):A+(1-g)*f((u-g)/(1-g),b,c))/(A+(1-g)*(b+c)/2)};
function bild(t){geplant=false;const dt=Math.min(50,t-letzt);letzt=t;let weiter=false,p=null;const e=still?1:1-Math.exp(-dt/BLENDE);
  const zu=(a,z)=>{const n=a+(z-a)*e;if(Math.abs(z-n)<.004)return z;weiter=true;return n};
  if(lauf!=null){p=t<lauf?(t-lauf)/35:74*schwung(Math.min(1,(t-lauf)/DAUER));weiter=true;if(p<0)gew.fill(0),gew[64]=erst?0:klemm(-p/8);
    else{erst=false;let e=klemm((p-24)/46);e=e*e*(3-2*e); // die Ebenen sammeln sich, ab der 24. blendet die fertige Karte ein: alle 64 zusammen wären fast weiß
      satt=klemm(p/6);for(let i=0;i<64;i++)gew[i]=klemm((p-i)/WEITE)*Math.max(1,Math.min(64,p))**-.75*(1-e);gew[64]=e}
    if(p>=73.999){lauf=p=null;gew.fill(0);gew[64]=1}
  }else{const a=B.bogen?aktiv():new Set,n=teil(a.size);satt=zu(satt,a.size>1?1:0);for(let i=0;i<65;i++)gew[i]=zu(gew[i],i===64?+(!a.size&&!erst):a.has(i)?n:0);if(erst)gew[64]=0}
  const k=p!=null?-1:unter>=0?unter:landU>=0?-1:fest,lg=p!=null||k>=0?-1:landU,mit=lg>=0?new Set(LA[lg].kreise):null;
  if(heim&&(k>=0||lg>=0||p!=null||ordnung!=='lage'||!zoom&&(heim.rest-=dt)<0))heim=null;if(heim)weiter=true;
  for(let i=0;i<an.length;i++){an[i]=zu(an[i],i===k||mit?.has(i)||heim?.h.has(i)?1:0)}
  grau=zu(grau,ordnung==='lage'&&(k>=0||lg>=0||heim)?1:0);ton=zu(ton,KARTE_FARBIG?1:0);
  const w=ortW?ortW.v:(k>=0?KR[k]:lg>=0?LA[lg]:GEBIET).werte,f=still?1:1-Math.exp(-dt/FOLGEN);for(let i=0;i<64;i++){const d=w[i]-werte[i];if(Math.abs(d)<.002)werte[i]=w[i];else{werte[i]+=d*f;weiter=true}}

  // Fahrt: alle Kreise gemeinsam, gleichmäßig im Maßstab. Sonst wandert jeder für sich
  let zt=1,zw=1;if(zoom){zoom.t+=dt;weiter=true;const t=klemm(zoom.t/zoom.dauer);zt=t<.5?4*t*t*t:1-(2-2*t)**3/2;const v=zoom.nach.a/zoom.von.a;zw=Math.abs(v-1)<.01?zt:(v**zt-1)/(v-1)}
  if(zug<1e8){zug+=dt;weiter=true;let fertig=true;for(let i=0;i<KR.length;i++){const t=klemm((zug-spaet[i])/UMZUG),w=zoom?.fahrt?zw:t<.5?4*t*t*t:1-(-2*t+2)**3/2;if(zoom?.fahrt?zoom.t<zoom.dauer:t<1)fertig=false;for(const a of['x','y','f'])da[i][a]=woher[i][a]+(wohin[i][a]-woher[i][a])*w}if(fertig)zug=1e9}
  if(zoom)for(let i=0;i<KR.length;i++)sicht[i]=zoom.fahrt?zoom.rein?1:zt:zoom.fremd[i]?zt:1;
  const zoomEnde=zoom&&zoom.t>=zoom.dauer&&zug>1e8;if(zoomEnde){zoom=null;sicht.fill(1)}
  feld=zu(feld,ordnung==='lage'?0:1);const ruht=ordnung==='lage'&&zug>1e8&&!zoom&&feld===0,raster=KR.length<2;
  if(ruht&&!still&&VORAB>0&&!raster){const frei=!sperre&&p==null&&dim==null&&!zeigR&&!haltR;if(vorfahrt(dt,t,!frei?[]:unter>=0?[unter]:landU>=0?LA[landU].kreise:[]))weiter=true}
  if(ruht&&raster){if(nahSchritt(dt))weiter=true;for(const [i,a] of[[0,nah.z<=1],[1,nah.z>=nahMax()*.999]])$('naeher').children[i].disabled=a}
  const nahe=ruht&&raster&&kam.z>1;
  const alsKarte=ruht&&(raster||!(kam.z!==1&&gpu())),dims=gew.some((v,i)=>i<64&&v>.004);
  rahmen=zu(rahmen,(zeigR||haltR)&&ordnung==='lage'&&!zoom?1:0);nahtA=ruht?zu(nahtA,1):0;
  // Karte in m: farbig; grau, was neben dem berührten Gebiet liegt
  schatten=zu(schatten,heim||lg>=0||k>=0&&(ordnung==='lage'||unter>=0&&unter!==fest)?1:0);const leise=1-schatten*(1-DUNKEL);if(alsKarte||dims){
  // Hineingezoomt hält bl nur den sichtbaren Ausschnitt, dafür in voller Schärfe
  {const q=cv.width/W,z=kam.z;if(nahe!==blNah){blNah=nahe;if(nahe){bl.width=cv.width;bl.height=cv.height}else bl.width=bl.height=Math.round(K.s*q)}
  if(nahe){m.setTransform(1,0,0,1,0,0);m.globalAlpha=1;m.globalCompositeOperation='copy';m.fillStyle='#000';m.fillRect(0,0,bl.width,bl.height);m.setTransform(q*z,0,0,q*z,kam.x*q,kam.y*q)}else m.setTransform(q,0,0,q,-K.x*q,-K.y*q)}
  m.globalAlpha=1;m.globalCompositeOperation='source-over';m.fillStyle='#000';m.fillRect(K.x,K.y,K.s,K.s);m.imageSmoothingQuality='high';m.globalCompositeOperation='lighter';
  if(gew[64]>.004)for(const [b,a] of [[B.karte,grau],[B.farbe,1-grau]])if(b&&a>.004){m.globalAlpha=gew[64]*leise*a;m.drawImage(b,K.x,K.y,K.s,K.s)}
  if(B.fein){feinA=zu(feinA,feinAn?1:0);if(feinA>.004&&gew[64]>.004){m.globalCompositeOperation='source-over';m.globalAlpha=feinA;if(gew[64]<1){m.filter=`brightness(${gew[64]})`}m.drawImage(B.fein,K.x,K.y,K.s,K.s);m.filter='none';m.globalCompositeOperation='lighter'}}
  for(let i=0;i<64;i++)if(gew[i]>.004)dimension(i,gew[i]*(1-schatten*(1-DUNKEL)*.6));
  m.globalCompositeOperation='source-over';
  for(let i=0;i<an.length;i++)if(an[i]>.004&&gew[64]>.004&&B.farbe){m.save();m.translate(K.x,K.y);m.scale(K.s,K.s);m.clip(pfade[i],'evenodd');m.globalAlpha=an[i]*gew[64];m.drawImage(B.farbe,0,0,1,1);m.restore()}}

  const G=!alsKarte&&gpu();g.globalAlpha=1;g.globalCompositeOperation='source-over';if(G)g.clearRect(0,0,W,H);else{g.fillStyle='#000';g.fillRect(0,0,W,H)}g.imageSmoothingQuality=zug<1e8||zoom?'low':'high';if(rahmen>0){if(netzAlt)netz();g.globalAlpha=rahmen;g.drawImage(grund,0,0,W,H);g.globalAlpha=1}
  if(alsKarte){g.globalCompositeOperation='lighter';if(nahe){const q=cv.width/W;g.drawImage(bl,R.x*q,R.y*q,R.w*q,R.h*q,R.x,R.y,R.w,R.h)}else g.drawImage(bl,K.x*kam.z+kam.x,K.y*kam.z+kam.y,K.s*kam.z,K.s*kam.z);g.globalCompositeOperation='source-over'}
  else{g.globalCompositeOperation='lighter';
    if(G)GL.leer();
    if(zoom&&zt<1){let s=1,x=0,y=0;if(zoom.fahrt){const {von:v,nach:n}=zoom;s=(v.a+(n.a-v.a)*zw)/v.a;x=v.ox+(n.ox-v.ox)*zw-v.ox*s;y=v.oy+(n.oy-v.oy)*zw-v.oy*s}
      if(G)GL.malen(2,[x,y,W*s,H*s,0,0,1,1,0,0,1,1,1-zt,0],null,geistT,maskeT);else{g.globalAlpha=1-zt;g.drawImage(geist,x,y,W*s,H*s)}}
    if(dims){const stand=[satt,...gew,...an,grau,schatten,ton,!!B.farbe,!!B.bogen].join();if(stand!==schnitt){schnitt=stand;if(G)blT=GL.laden(bl,blT,false);else schneide(bl,sb)}if(G)kreiseGL(true);else for(let i=0;i<KR.length;i++)setzeKreis(g,sb,i,sicht[i])}
    else if(G)kreiseGL(false);else kreise(g);
    g.globalCompositeOperation='source-over';g.globalAlpha=1;
}
  if(ruht&&nahtA>0&&kam.z<1.8){g.globalAlpha=nahtA*(1-(kam.z-1)/.8);g.drawImage(naht,kam.x,kam.y,W*kam.z,H*kam.z);g.globalAlpha=1}
  // Scharfe Kante: am berührten Kreis im Bundesland und am Kreis, in den oder aus dem gefahren wird
  if(ordnung==='lage'&&!ALLE){const eins=KR.length<2,wer=eins?(zoom?.fahrt?[0]:[]):KR.map((_,i)=>i).filter(i=>an[i]>.01);
    if(wer.length&&(!zoom||zoom.fahrt)){let {a,ox,oy}=blick();if(zoom){const {von:v,nach:n}=zoom;a=v.a+(n.a-v.a)*zw;ox=v.ox+(n.ox-v.ox)*zw;oy=v.oy+(n.oy-v.oy)*zw}
      const [cx,cy,e]=GEBIET.geo;g.save();g.translate(ox+(cx-e/2)*a,oy-(cy+e/2)*a);g.scale(e*a,e*a);g.strokeStyle='#000';g.lineJoin='round';g.lineWidth=KANTE*duenn()*(zoom?1.6:1)/(e*a);for(const i of wer){g.globalAlpha=eins?1-zt**4:an[i];g.stroke(pfade[i])}g.restore();g.globalAlpha=1}}
  const ox=ortW?(K.x+ortW.x*K.s)*kam.z+kam.x:0,oy=ortW?(K.y+ortW.y*K.s)*kam.z+kam.y:0;if(ortW&&alsKarte&&ox>R.x&&ox<R.x+R.w&&oy>R.y&&oy<R.y+R.h){g.globalAlpha=1;g.lineWidth=2;for(const [f,q] of[['#000',MESSRING+2],['#fff',MESSRING]]){g.strokeStyle=f;g.beginPath();g.arc(ox,oy,q,0,7);g.stroke()}}
  if(rahmen>0){g.globalAlpha=rahmen;g.drawImage(rand,0,0,W,H)}g.globalAlpha=1;dg.clearRect(0,0,DW,DH);
  for(let i=0;i<64;i++){const [x,y]=ort(i),offen=p==null?!erst:p>i,v=p==null?werte[i]:werte[i]*(1-(1-klemm((p-i)/9))**3),a=p!=null?1:klemm(gew[i]/teil(aktiv().size));
    dg.globalAlpha=p!=null?1:Math.max(.38,gew[64],a);dg.fillStyle=offen?misch(F[i],Math.max(gew[64],a),.45+.55*v):'#222';
    dg.beginPath();dg.arc(x,y,offen?(.10+.36*Math.sqrt(v))*P.z:P.z*.06,0,7);dg.fill();
    if(p==null&&(dim===i||wahl.has(i))){dg.globalAlpha=wahl.has(i)?1:.55;dg.strokeStyle='#fff';dg.lineWidth=1.5;dg.beginPath();dg.arc(x,y,P.z*.49,0,7);dg.stroke()}}
  g.globalAlpha=1;
  const l=p!=null?(p<0?null:Math.min(63,Math.floor(p))):dim,s=p==null&&wahl.size?`${aktiv().size} gewählt ×`:l==null?'64 Dimensionen':`${l+1} von 64`,n=(fest>=0?KR[fest]:{name:GEBIET.titel}).name;schild(); // Überschrift nur für das Gebiet oder den gewählten Kreis, der berührte steht am Zeiger
  const z=[k,ordnung,fest,lg,!!ortW,[...wahl].join('.')].join();if(z!==gezeigt){gezeigt=z;
    const kl=landVonKreis(ORDNER);$('sorte').textContent=ortW?`Werte an diesem Ort, Feld von ${Math.round(GEBIET.geo[2]/T/10)*10} Metern`:kl?GEBIETE.deutschland.laender.find(l=>l.ordner===kl).name:KR.length<2?'Bundesland und Stadt zugleich':lg>=0?LA[lg].name:ordnung==='lage'&&k>=0&&k!==fest?KR[k].name:ALLE&&ordnung==='lage'&&k<0?'':ALLE&&k>=0&&ordnung==='lage'?LA.find(l=>l.kreise.includes(k)).name:ordnung==='lage'?(k<0?KR.length+(KR.length<3?' kreisfreie Städte':' Kreise und kreisfreie Städte'):'in '+GEBIET.titel):fest<0?(k>=0?KR[k].name:'Ähnliche Kreise liegen beieinander'):k===fest?(wahl.size?`Ähnlichste zuerst, nach ${wahl.size===1?'1 Dimension':wahl.size+' Dimensionen'}`:'Ähnlichste zuerst, Zeile für Zeile'):rang&&k>=0?`Platz ${rang[k]+1} von ${KR.length}, ähnlich zu ${kurzname(KR[fest])}`:'';$('flaeche').textContent=(k>=0?KR[k]:lg>=0?LA[lg]:GEBIET).km2.toLocaleString('de-DE')+' km²';for(const b of namen)b.classList.toggle('an',b.dataset.n===(ALLE&&!rang?LA[lg>=0?lg:k>=0?landVon[k]:-1]?.ordner:k>=0?KR[k].ags:ORDNER));weg(-1,fest);$('netz').hidden=ordnung!=='lage'}
  if($('zahl').textContent!==s)$('zahl').textContent=s;$('zahl').disabled=!wahl.size;$('zahl').title=wahl.size?'Auswahl aufheben':'';$('zahl').style.color=l==null&&!wahl.size?'':'#fff';if($('name').textContent!==n){const h=$('name');h.textContent=n;h.style.fontSize='';if(h.scrollWidth>h.clientWidth)h.style.fontSize=parseFloat(getComputedStyle(h).fontSize)*h.clientWidth/h.scrollWidth*.99+'px'} // lange Namen kleiner statt umbrechen, sonst springt die Spalte
  if(weiter)mal();if(zoomEnde)setTimeout(ruhe)}
function mal(){if(GEBIET&&W&&!geplant){geplant=true;requestAnimationFrame(bild)}}
const start=()=>{dim=ortW=null;unter=-1;waehle(-1);if(!still)lauf=performance.now()+(erst?SCHWARZ:350);mal()};

// ---- Bedienung ----
// Eine Stufe hinaus: Knopf über der Überschrift, Klick ins Leere, Escape
const hoeher=()=>{if(!ALLE&&!zoom&&!laedt)location.hash=landVonKreis(ORDNER)??'deutschland'};$('hoch').onclick=hoeher;
// Weg oben links: Deutschland / Bundesland / Kreis; was gerade berührt oder festgehalten ist, führt eine Stufe tiefer
const weg=(l,k)=>{const d=GEBIETE.deutschland.laender,kreis=istKreis(ORDNER)?ORDNER:k>=0&&KR.length>1?KR[k].ags:null,land=ALLE?LA[l>=0?l:k>=0?landVon[k]:-1]:d.find(q=>q.ordner===(landVonKreis(ORDNER)??ORDNER)),tief=kreis&&land&&land.kreise.length>1;
  const [a,b,c]=$('weg').querySelectorAll('a'),setz=(x,t,h,da)=>{x.textContent=t;if(h)x.href='#'+h;else x.removeAttribute('href');x.toggleAttribute('aria-current',da)};
  $('hoch').hidden=ALLE;$('hoch').textContent='← '+(istKreis(ORDNER)?land.name:'Deutschland');setz(a,'Deutschland','deutschland',ALLE);setz(b,land?land.name:'Bundesland wählen',land?.ordner,!ALLE&&!istKreis(ORDNER));
  setz(c,tief?kurzname(GEBIETE.deutschland.kreise.find(q=>q.ags===kreis)):!ALLE&&KR.length>1?'Kreis wählen':'',tief?kreis:null,istKreis(ORDNER));c.previousElementSibling.hidden=!c.textContent};
let vorab=0;const vorladen=n=>{clearTimeout(vorab);if(n)vorab=setTimeout(()=>lade(n).catch(()=>{}),180)}; // beim Verweilen schon laden
const zeigLand=l=>{if(l===landU)return;landU=l;vorladen(l>=0&&LA[l].ordner);mal()};
const zeigKreis=k=>{if(k===unter)return;unter=k;if(!ALLE&&ordnung==='lage')vorladen(k>=0&&adresse(KR[k].ags));mal()};
// Einzelner Kreis: die 64 Werte am berührten Ort, abgelesen aus dem Bogen der Graukarten
const ablesen=()=>{const e=eintrag(ORDNER);if(e.w||!B.bogen)return e.w;const c=document.createElement('canvas');c.width=c.height=T*8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(B.bogen,0,0);const d=x.getImageData(0,0,T*8,T*8).data;e.w=new Uint8Array(T*T*64);for(let i=0;i<e.w.length;i++)e.w[i]=d[i*4];return e.w};
const zeigOrt=(x,y)=>{const w=ablesen(),u=((x-kam.x)/kam.z-K.x)/K.s,v=((y-kam.y)/kam.z-K.y)/K.s,a=Math.floor(u*T),b=Math.floor(v*T);ortW=null;if(w&&!zoom&&a>=0&&b>=0&&a<T&&b<T){const o=Array.from({length:64},(_,i)=>w[((i>>3)*T+b)*T*8+(i%8)*T+a]/255);if(o.reduce((p,q)=>p+q)/64>.12)ortW={x:u,y:v,v:o.map(q=>klemm((q-.2)/.75))}}mal()};

function waehle(k){landU=-1;if(k===fest)return mal();fest=k;if(ordnung==='aehnlich')ordne();else mal()}
const schalte=o=>{if(zoom||laedt)return;if(o===ordnung){if(o==='aehnlich'&&fest>=0)waehle(-1);return}wunsch=o;lauf=null;ordnung=o;unter=-1;if(o==='lage')fest=-1;zeichen();if(GEBIET)ordne()};
// Bis zum ersten Klick rücken die Punkte ab und zu kurz an, damit man den Umschalter nicht übersieht
const winken=still?0:setInterval(()=>{if(ordnung!=='lage'||zoom||document.hidden)return;const c=$('schalter').classList;c.add('wink');setTimeout(()=>c.remove('wink'),1100)},WINKEN);
// Einmal von selbst sortieren, wenn niemand etwas tut. Jede Mausbewegung verschiebt es; wer klickt, tippt oder rollt, wird nicht mehr gestört
let ruhig=VORFUEHREN&&!still?VORFUEHREN:0;const selbst=()=>{if(ruhig)ruhig=0};for(const x of['pointerdown','keydown','wheel','hashchange'])addEventListener(x,selbst,{capture:true,passive:true});
addEventListener('pointermove',()=>{if(ruhig)ruhig=VORFUEHREN},{passive:true}); // Mausbewegung: von vorn zählen
const vorfuehren=()=>{const t=setInterval(()=>{if(dim!=null||wahl.size||zeigR||haltR||KR.length<3||ordnung!=='lage')ruhig=0;if(!ruhig)return clearInterval(t);if(document.hidden||zoom||laedt)return;ruhig=Math.max(1,ruhig-100);if(ruhig<=1){clearInterval(t);clearInterval(winken);
  const c=$('schalter').classList;c.remove('wink');c.add('vor');setTimeout(()=>{if(!ruhig||zoom||ordnung!=='lage')return c.remove('vor');ruhig=0;schalte('aehnlich');setTimeout(()=>c.remove('vor'),2300)},750)}},100)}; // erst das Zeichen, dann die Karte
for(const w of $('ordnung').children)w.onclick=()=>{clearInterval(winken);schalte(w.dataset.w)};
$('schalter').onclick=()=>{clearInterval(winken);$('schalter').classList.remove('wink','vor');$('schalter').classList.add('frisch');schalte(ordnung==='lage'?'aehnlich':'lage')};$('schalter').onpointerleave=()=>$('schalter').classList.remove('frisch'); // frisch: nach dem Klick ganz sortiert, die Vorschau kommt erst beim nächsten Berühren
const pos=e=>{const r=e.currentTarget.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const punkt=(x,y)=>Math.max(0,Math.min(15,Math.floor((x-P.x)/P.z)))*4+Math.max(0,Math.min(3,Math.floor((y-P.y)/P.z)));
const treffer=(x,y)=>{if(ordnung==='lage'){x=(x-kam.x)/kam.z;y=(y-kam.y)/kam.z}if(!GEBIET||zoom||zug<1e8)return-1;if(ordnung==='aehnlich')return plaetze.findIndex(p=>x>=p.x&&x<p.x+p.b&&y>=p.y&&y<p.y+p.h);g.save();g.setTransform(1,0,0,1,0,0);const u=(x-K.x)/K.s,v=(y-K.y)/K.s,k=pfade.findIndex((p,i)=>u>=kasten[i][0]&&v>=kasten[i][1]&&u<=kasten[i][0]+kasten[i][2]&&v<=kasten[i][1]+kasten[i][3]&&g.isPointInPath(p,(x-K.x)/K.s,(y-K.y)/K.s,'evenodd'));g.restore();return k}; // Umrisse liegen in 0..1
const finger=e=>e.pointerType==='touch';let zieht=false,tipp=0;
// Karte: schweben wählt, klicken hält fest; Finger: tippen oder ziehen
// Im einzelnen Kreis: Mausrad, zwei Finger, Doppelklick oder + und − zoomen; hineingezoomt verschiebt Ziehen die Karte. Schweben oder Tippen liest die Werte am Ort
const griffe=new Map;let bewegt=false,anfang=[0,0],schub=[0,0],wann=0;
const nahAb=e=>{lauf=dim=null;schub=[0,0];if(traege===GLEITEN)nah={z:kam.z,x:kam.x,y:kam.y}; // Anfassen hält das Gleiten an
  const q=pos(e);if(!griffe.size){bewegt=false;anfang=q}else bewegt=true;griffe.set(e.pointerId,q);cv.setPointerCapture(e.pointerId);if(griffe.size<2)zeigOrt(...q);mal()};
const nahZug=e=>{const q=pos(e),alt=griffe.get(e.pointerId);if(!alt){if(lauf==null&&!finger(e))zeigOrt(...q);if(!finger(e))cv.style.cursor=nah.z>1?'grab':treffer(...q)<0?'zoom-out':'crosshair';return}
  if(!bewegt&&Math.hypot(q[0]-anfang[0],q[1]-anfang[1])<5)return;bewegt=true;if(!imKreis())return;
  if(griffe.size===2){const b=[...griffe].find(([i])=>i!==e.pointerId)[1],weit=p=>Math.max(20,Math.hypot(p[0]-b[0],p[1]-b[1])),mi=[(alt[0]+b[0])/2,(alt[1]+b[1])/2];ortW=null;naeher(weit(q)/weit(alt),mi);if(nah.z>1){nah.x+=(q[0]-alt[0])/2;nah.y+=(q[1]-alt[1])/2;nahRand()}traege=ZIEHEN||1;schub=[0,0]}
  else if(nah.z>1){const dx=q[0]-alt[0],dy=q[1]-alt[1],t=Math.max(1,e.timeStamp-wann),a=Math.min(1,t/40);wann=e.timeStamp;schub=[schub[0]+(dx/t-schub[0])*a,schub[1]+(dy/t-schub[1])*a];nah.x+=dx;nah.y+=dy;direkt=false;traege=ZIEHEN||1;cv.style.cursor='grabbing';nahRand()}else zeigOrt(...q);griffe.set(e.pointerId,q)};
const nahAuf=e=>{if(!griffe.delete(e.pointerId)||griffe.size)return;direkt=false;if(!finger(e))cv.style.cursor=nah.z>1?'grab':'crosshair';if(bewegt&&nah.z>1&&e.timeStamp-wann<60&&Math.hypot(...schub)>.05){nah.x+=schub[0]*GLEITEN;nah.y+=schub[1]*GLEITEN;traege=GLEITEN;nahRand()}if(bewegt||e.type==='pointercancel'||!imKreis())return;const q=pos(e),t=performance.now();
  if(WEITER&&t-tipp<350){tipp=0;return nah.z>=nahMax()*.95?nahGanz():naeher(2,q)}tipp=t;if(treffer(...q)<0){tipp=0;nah.z>1?nahGanz():hoeher()}};
for(const x of['pointerup','pointercancel'])cv.addEventListener(x,nahAuf);
cv.addEventListener('wheel',e=>{if(!WEITER||!imKreis()||nah.z<=1&&e.deltaY>0&&!e.ctrlKey)return;e.preventDefault();direkt=false;const d=Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode===1?16:1)));naeher(Math.exp(-d*(e.ctrlKey?.012:.003)),pos(e))},{passive:false});
{const [a,b]=$('naeher').children;a.onclick=()=>{direkt=false;naeher(1/1.6)};b.onclick=()=>{direkt=false;naeher(1.6)}}
// Finger: erst das Loslassen an derselben Stelle zählt als Tippen. Senkrechtes Wischen rollt die Seite, zwei Finger zusammen führen eine Stufe hinaus, auseinander hinein
let finger1=null,kneif=0;const hinein=k=>{tipp=0;if(ALLE&&ordnung==='lage'){zeigLand(landVon[k]);location.hash=LA[landVon[k]].ordner}else location.hash=ALLE?KR[k].ags:adresse(KR[k].ags)};
const weite=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
cv.addEventListener('touchstart',e=>{if(e.touches.length===2){finger1=null;kneif=weite(e);e.preventDefault()}},{passive:false});
cv.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;if(e.cancelable)e.preventDefault();if(!kneif||!GEBIET||zoom||laedt)return;const f=weite(e)/kneif;if(f<.75){kneif=0;ortW=null;hoeher()}
  else if(f>1.35){kneif=0;if(KR.length<2||ordnung!=='lage')return;const r=cv.getBoundingClientRect(),k=treffer((e.touches[0].clientX+e.touches[1].clientX)/2-r.left,(e.touches[0].clientY+e.touches[1].clientY)/2-r.top);if(k>=0)hinein(k)}},{passive:false});
cv.addEventListener('pointerup',e=>{const a=finger1;finger1=null;if(finger(e)&&a?.id===e.pointerId&&KR.length>1&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<10&&e.timeStamp-a.t<700)druecken(e)});
cv.addEventListener('pointercancel',()=>{finger1=null;if(ortW){ortW=null;mal()}});
cv.addEventListener('pointerdown',e=>{if(!GEBIET||zoom||laedt)return;if(KR.length<2)return nahAb(e);if(finger(e))finger1=e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}:null;else druecken(e)});
const druecken=e=>{if(!GEBIET||zoom||laedt)return;const k=treffer(...pos(e)),t=performance.now();if(!finger(e)&&t-tipp<350){tipp=0;return start()}tipp=t;if(lauf!=null){lauf=null;return mal()}
  dim=null;if(ALLE&&ordnung==='lage'){if(k>=0)hinein(k);else waehle(-1);return} // Deutschland: ins Bundesland fahren
  if(k<0){tipp=0;if(fest>=0)waehle(-1);else hoeher();return} // ins Leere: eine Stufe hinaus
  if(k>=0&&(ordnung==='lage'||k===fest))return hinein(k); // in den Kreis fahren; im Feld mit dem zweiten Klick
  waehle(k);mal()};let zuletzt=0;
cv.addEventListener('pointermove',e=>{if(KR.length<2)return nahZug(e);{const n=finger(e)?null:pos(e),t=e.timeStamp;if(n&&zeiger&&kam.z===1&&Math.hypot(n[0]-zeiger[0],n[1]-zeiger[1])>EILE*Math.max(1,t-zuletzt))seit=performance.now();zuletzt=t;zeiger=n;if(sperre&&n&&Math.hypot(n[0]-sperre[0],n[1]-sperre[1])>24)sperre=null}const k=treffer(...pos(e));if(!finger(e))cv.style.cursor=k>=0?(ordnung==='lage'||k===fest?'zoom-in':'pointer'):ALLE&&fest<0?'default':'zoom-out';if(finger(e)||sperre)return;if(lauf!=null)return;if(ALLE&&ordnung==='lage')zeigLand(k>=0?landVon[k]:-1);else zeigKreis(k)});
// Name am Zeiger: erscheint kurz, wenn die Maus ein neues Gebiet berührt, und blendet wieder aus; rechts und unten weicht er zur anderen Seite aus.
let schildVon='',schildZeit=0;
function schild(){const t=$('tipp');
  const da=zeiger&&(unter>=0||landU>=0)&&!zoom&&zug>1e8&&lauf==null,wer=da?ORDNER+unter+','+landU+ordnung:'';
  if(wer!==schildVon){schildVon=wer;clearTimeout(schildZeit);t.classList.toggle('an',!!da);if(da){schildZeit=setTimeout(()=>t.classList.remove('an'),SCHILD);
    const l=unter<0&&LA[landU],a=l?[l.name,l.kreise.length>1?l.kreise.length+(l.kreise.length<3?' kreisfreie Städte':' Kreise'):'Stadtstaat']:[KR[unter].name,[ALLE&&LA[landVon[unter]].name,rang&&unter!==fest&&'Platz '+(rang[unter]+1)].filter(Boolean).join(' · ')];[...t.children].forEach((e,i)=>e.textContent=a[i])}}
  if(!da)return;const [x,y]=zeiger,b=t.offsetWidth,h=t.offsetHeight;t.style.transform=`translate(${Math.round(x+18+b>W?Math.max(0,x-b-12):x+18)}px,${Math.round(y+20+h>H?y-h-12:y+20)}px)`}
cv.addEventListener('pointermove',schild);
cv.addEventListener('pointerleave',e=>{unter=-1;zeiger=sperre=null;if(!finger(e))ortW=null;clearTimeout(vorab);zeigLand(-1);mal()});
// Punkte: schweben oder ziehen zeigt eine Dimension, klicken oder tippen hält sie fest; mehrere mischen sich
dv.addEventListener('pointerdown',e=>{ortW=null;zieht=true;dv.setPointerCapture(e.pointerId);lauf=null;dim=punkt(...pos(e));druck=dim;mal()});
dv.addEventListener('pointercancel',()=>{druck=dim=null;mal()}); // die Seite rollt
let druck=null;const klick=i=>{wahl.has(i)?wahl.delete(i):wahl.add(i);neuOrdnen()},neuOrdnen=()=>{if(rang&&fest>=0&&!zoom&&!laedt)ordne();else mal()};
dv.addEventListener('pointerup',e=>{if(druck!=null&&punkt(...pos(e))===druck){klick(druck);if(finger(e))dim=null}druck=null;mal()});
$('zahl').onclick=()=>{wahl.clear();dim=null;neuOrdnen()};
dv.addEventListener('pointermove',e=>{if(finger(e)&&!zieht||lauf!=null)return;dim=punkt(...pos(e));mal()});
dv.addEventListener('pointerleave',e=>{if(!finger(e)&&!zieht){dim=null;mal()}});
for(const x of['pointerup','pointercancel'])addEventListener(x,()=>{zieht=false});
dv.addEventListener('keydown',e=>{const s={ArrowRight:4,ArrowLeft:-4,ArrowDown:1,ArrowUp:-1}[e.key];if(s){e.preventDefault();lauf=null;dim=dim==null?0:Math.max(0,Math.min(63,dim+s));mal()}else if(e.key===' '&&dim!=null){e.preventDefault();klick(dim)}else if(e.key==='Enter')start()});
// Register: in Deutschland die Bundesländer, sonst die Kreise nach Namen
const register=()=>{const R_=$('register');R_.replaceChildren();R_.scrollTop=0;namen.length=0;R_.classList.toggle('laender',ALLE&&!rang);
// Sortiert und ein Kreis gewählt: er selbst als Nummer 1, dann die ähnlichsten; ein Klick macht den Namen zum neuen Ausgangspunkt, auf Nummer 1 führt er in den Kreis
if(rang){unter=-1;KR.map((k,i)=>[k,i]).sort((a,b)=>rang[a[1]]-rang[b[1]]).slice(0,LISTE).forEach(([k,i])=>{const b=document.createElement('button'),z=document.createElement('i');namen.push(b);b.dataset.n=k.ags;b.type='button';b.title=k.name;z.textContent=rang[i]+1;b.append(z,kurzname(k));
  b.onpointerenter=e=>{if(!finger(e)&&lauf==null&&!zoom&&zug>1e8)zeigKreis(i)};b.onpointerleave=()=>zeigKreis(-1);b.onclick=()=>{if(zoom||laedt)return;lauf=null;dim=null;if(i===fest)location.hash=ALLE?k.ags:adresse(k.ags);else waehle(i)};R_.append(b)})}
else if(ALLE)LA.map((l,i)=>[l,i]).sort((a,b)=>a[0].name.localeCompare(b[0].name,'de')).forEach(([l,i])=>{const b=document.createElement('button');namen.push(b);b.dataset.n=l.ordner;b.type='button';b.textContent=l.name;
  b.onpointerenter=e=>{if(!finger(e)&&lauf==null&&!zoom)zeigLand(i)};b.onpointerleave=()=>zeigLand(-1);b.onclick=()=>{location.hash=l.ordner};R_.append(b)});
else{const da=new Map(KR.map((k,i)=>[k.ags,i])),v=KR[0].ags.slice(0,2);GEBIETE.deutschland.kreise.filter(k=>k.ags.slice(0,2)===v).sort((a,b)=>a.kurz.localeCompare(b.kurz,'de')).forEach(k=>{const b=document.createElement('button');namen.push(b);b.dataset.n=k.ags;b.type='button';b.title=k.name;b.textContent=kurzname(k);const i=()=>KR.length>1?da.get(k.ags):-1;
  b.onpointerenter=e=>{if(!finger(e)&&lauf==null&&!zoom)zeigKreis(i())};b.onpointerleave=()=>zeigKreis(-1);b.onclick=()=>{lauf=null;dim=null;if(ordnung==='aehnlich'&&i()!==fest)waehle(i());else location.hash=adresse(k.ags)};R_.append(b)})}};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const t=e.key.toLowerCase();
  if(!GEBIET)return;if(t==='escape'){const frei=fest<0&&dim==null&&lauf==null&&!wahl.size;lauf=dim=ortW=null;wahl.clear();if(frei&&nah.z>1)nahGanz();else if(frei&&!ALLE)hoeher();else waehle(-1)}
  if(t==='f'&&B.fein){feinAn=!feinAn;feinTex();mal()}
  if(WEITER&&'+=-0'.includes(t)&&imKreis()){direkt=false;t==='0'?nahGanz():naeher(t==='-'?1/1.6:1.6)}
  if(t==='m'){KARTE_FARBIG=!KARTE_FARBIG;mal()}
  if(t==='s'){const q=cv.width/W,c=document.createElement('canvas'),x=c.getContext('2d'),b=Math.max(DW,300);c.width=(b+W+60)*q;c.height=(H+40)*q;x.scale(q,q);x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#fff';x.fillRect(20,20,b,4);x.font='500 34px Inter,sans-serif';x.fillText($('name').textContent,20,64,b);x.drawImage(dv,20,90,DW,DH);bild(performance.now());if(gpu())x.drawImage($('u'),b+40,20,W,H);x.drawImage(cv,b+40,20,W,H);
    x.fillStyle='#8a8a8a';x.font='10px Inter,sans-serif';['The AlphaEarth Foundations Satellite Embedding dataset is','produced by Google and Google DeepMind (CC BY 4.0, 2025, bearbeitet).','Grenzen und Ortsnamen: © BKG (2026) dl-de/by-2-0, bearbeitet.'].forEach((l,i)=>x.fillText(l,20,H-10+i*14,b));
    c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`alphaearth-kreise-${ORDNER}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})}});
// Knopf für Rahmen, Koordinaten, Maßstab und Städte: Maus schwebt darüber, Finger oder Tastatur schalten um
{const b=$('netz'),z=(a,c)=>{zeigR=a;haltR=c;b.setAttribute('aria-pressed',a||c);mal()};b.onpointerenter=e=>{if(!finger(e))z(true,haltR)};b.onpointerleave=e=>{if(!finger(e))z(false,haltR)};b.onclick=()=>z(zeigR,!haltR)}
addEventListener('hashchange',geh);
// Start: Deutschland immer laden, denn es kennt die Länder; dann das Gebiet aus der Adresse
(async()=>{await skript('deutschland/daten.js');const n=wunschziel();const l=lade(n);if(!window.GEBIETE[n])await l;setze(n);werte.set(GEBIET.werte);
  const ro=new ResizeObserver(mass);ro.observe(cv.parentNode);ro.observe(document.body);ro.observe(dv.parentNode);document.fonts?.ready.then(()=>W&&mass());
  await l;await hol(n,'bogen');vorlesen(n);if(ORDNER===n&&!zoom)start();vorfuehren();geh()})().catch(f=>{console.error(f);erst=false;mal()});
}
