// Colour maths. A light is an array of 81 values, 380 to 780 nm in 5 nm steps. Needs data.js (CIE).
const N=81,WLS=Array.from({length:N},(_,i)=>380+5*i);
const dot=(a,b)=>{let t=0;for(let i=0;i<a.length;i++)t+=a[i]*b[i];return t};
const M3=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);
const xyzOf=(s,obs)=>obs.map(c=>dot(c,s));
const uv60=X=>{const d=X[0]+15*X[1]+3*X[2];return[4*X[0]/d,6*X[1]/d]};          // CIE 1960 u, v

// Reference lights: Planck radiator and CIE daylight
const planck=T=>WLS.map(w=>{const l=w*1e-9;return 1e-30/(l**5*(Math.exp(1.4388e-2/(l*T))-1))});
function daylight(T){const x=T<=7000?-4.607e9/T**3+2.9678e6/T**2+99.11/T+.244063:-2.0064e9/T**3+1.9018e6/T**2+247.48/T+.23704,y=-3*x*x+2.87*x-.275,
 d=.0241+.2562*x-.7341*y,r=v=>Math.round(v*1000)/1000,a=r((-1.3515-1.7703*x+5.9114*y)/d),b=r((.03-31.4424*x+30.0717*y)/d);return WLS.map((_,i)=>CIE.day[0][i]+a*CIE.day[1][i]+b*CIE.day[2][i])}

// Correlated colour temperature: the nearest point on the Planck curve in CIE 1960 u, v. Duv > 0 is above the curve (greenish)
const LOCUS=[];for(let m=20;m<=1000;m+=5){const T=1e6/m;LOCUS.push([m,...uv60(xyzOf(planck(T),CIE.obs2))])}      // 1000 to 50000 K, even in 1/T
function cct(s){const p=uv60(xyzOf(s,CIE.obs2)),dist=m=>{const q=uv60(xyzOf(planck(1e6/m),CIE.obs2));return Math.hypot(p[0]-q[0],p[1]-q[1])};
 let b=0,bd=9;LOCUS.forEach((q,i)=>{const d=Math.hypot(p[0]-q[1],p[1]-q[2]);if(d<bd){bd=d;b=i}});
 let lo=Math.max(20,LOCUS[b][0]-5),hi=Math.min(1000,LOCUS[b][0]+5);const g=(Math.sqrt(5)-1)/2;let c=hi-g*(hi-lo),e=lo+g*(hi-lo),fc=dist(c),fe=dist(e);
 for(let i=0;i<22;i++){if(fc<fe){hi=e;e=c;fe=fc;c=hi-g*(hi-lo);fc=dist(c)}else{lo=c;c=e;fc=fe;e=lo+g*(hi-lo);fe=dist(e)}}
 const m=(lo+hi)/2,T=1e6/m,q=uv60(xyzOf(planck(T),CIE.obs2)),d=dist(m);return{T,duv:p[1]>=q[1]?d:-d,uv:p,q,edge:T<1800||T>25000}}   // edge: orange, red or deep blue rather than white. CIE daylight is defined up to 25000 K

// Colour rendering index, CIE 13.3-1995: Ra (samples 1 to 8) and R1 to R14, 2 degree observer
function cri(s,T){const ref=T<5000?planck(T):daylight(T),O=CIE.obs2,
 one=l=>{const w=xyzOf(l,O),k=100/w[1];return{w:uv60(w),t:CIE.tcs.map(r=>{const X=O.map(c=>{let t=0;for(let i=0;i<N;i++)t+=c[i]*l[i]*r[i];return t*k});return[...uv60(X),X[1]]})}},
 a=one(s),b=one(ref),cd=(u,v)=>[(4-u-10*v)/v,(1.708*v+.404-1.481*u)/v],[ck,dk]=cd(...a.w),[cr,dr]=cd(...b.w),
 W=Y=>25*Math.cbrt(Y)-17,R=a.t.map((p,i)=>{const[c,d]=cd(p[0],p[1]),C=cr/ck*c,D=dr/(dk||1e-9)*d,n=16.518+1.481*C-D,u=(10.872+.404*C-4*D)/n,v=5.52/n,
  q=b.t[i],w1=W(p[2]),w2=W(q[2]),U=13*(w1*(u-b.w[0])-w2*(q[0]-b.w[0])),V=13*(w1*(v-b.w[1])-w2*(q[1]-b.w[1]));return 100-4.6*Math.hypot(w1-w2,U,V)});
 return{Ra:R.slice(0,8).reduce((t,v)=>t+v)/8,R,ref}}

// Colour fidelity Rf (CIE 224:2017, 99 samples) and gamut Rg (ANSI/IES TM-30), 10 degree observer, CAM02-UCS
const M02=[[.7328,.4296,-.1624],[-.7036,1.6975,.0061],[.003,.0136,.9834]],MHC=(()=>{const a=[1.096124,-.278869,.182745],b=[.454369,.473533,.072098],c=[-.009628,-.005698,1.015326],
 h=[[.38971,.68898,-.07868],[-.22981,1.1834,.04641],[0,0,1]],inv=[a,b,c];return h.map(r=>[0,1,2].map(j=>r[0]*inv[0][j]+r[1]*inv[1][j]+r[2]*inv[2][j]))})();
function cam(white){const LA=100,Yb=20,k=1/(5*LA+1),FL=.2*k**4*5*LA+.1*(1-k**4)**2*Math.cbrt(5*LA),n=Yb/white[1],Nbb=.725*(1/n)**.2,z=1.48+Math.sqrt(n),wr=M3(M02,white),
 f=X=>{const r=M3(M02,X).map((v,i)=>v*white[1]/wr[i]);return M3(MHC,r).map(v=>{const t=(FL*Math.abs(v)/100)**.42;return Math.sign(v)*400*t/(t+27.13)+.1})},
 aw=f(white),Aw=(2*aw[0]+aw[1]+aw[2]/20-.305)*Nbb;
 return X=>{const[R,G,B]=f(X),a=R-12*G/11+B/11,b=(R+G-2*B)/9,h=Math.atan2(b,a),e=.25*(Math.cos(h+2)+3.8),A=(2*R+G+B/20-.305)*Nbb,J=100*Math.max(A/Aw,0)**(.69*z),
  t=50000/13*Nbb*e*Math.hypot(a,b)/Math.max(R+G+21*B/20,.01),C=t**.9*Math.sqrt(J/100)*(1.64-.29**n)**.73,Mm=Math.log(1+.0228*C*FL**.25)/.0228;return[1.7*J/(1+.007*J),Mm*Math.cos(h),Mm*Math.sin(h)]}}
function refTM30(T){const O=CIE.obs10[1];if(T<=4000)return planck(T);if(T>=5000)return daylight(T);
 const p=planck(T),d=daylight(T),a=dot(p,O),b=dot(d,O),m=(T-4000)/1000;return p.map((v,i)=>(1-m)*v/a+m*d[i]/b)}
function rf(s,T){const O=CIE.obs10,one=l=>{const w=xyzOf(l,O),k=100/w[1],sl=O.map(c=>c.map((v,i)=>v*l[i]*k)),f=cam(w.map(v=>v*k));return CIE.ces.map(r=>f(sl.map(c=>dot(c,r))))},
 a=one(s),b=one(refTM30(T)),sc=d=>10*Math.log(Math.exp((100-6.73*d)/10)+1);let sum=0;const each=[],bin=Array.from({length:16},()=>[0,0,0,0,0]);
 a.forEach((p,i)=>{const q=b[i];const d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);sum+=d;each.push(sc(d));const h=(Math.atan2(q[2],q[1])+2*Math.PI)%(2*Math.PI),g=bin[Math.min(15,Math.floor(h/(Math.PI/8)))];g[0]++;g[1]+=p[1];g[2]+=p[2];g[3]+=q[1];g[4]+=q[2]});
 const t=[],r=[];bin.forEach(g=>{if(g[0]){t.push([g[1]/g[0],g[2]/g[0]]);r.push([g[3]/g[0],g[4]/g[0]])}});
 const area=P=>P.reduce((u,p,i)=>{const q=P[(i+1)%P.length];return u+p[0]*q[1]-q[0]*p[1]},0)/2;return{Rf:sc(sum/99),Rg:100*area(t)/area(r),t,r,each}}

// Score of single reflectances, 0 to 100, with the formula Rf uses for each of its samples
function spots(s,T,list){const O=CIE.obs10,one=l=>{const w=xyzOf(l,O),k=100/w[1],f=cam(w.map(v=>v*k));return list.map(r=>f(O.map(c=>{let t=0;for(let i=0;i<N;i++)t+=c[i]*l[i]*r[i];return t*k})))},a=one(s),b=one(refTM30(T));
 return a.map((p,i)=>10*Math.log(Math.exp((100-6.73*Math.hypot(p[0]-b[i][0],p[1]-b[i][1],p[2]-b[i][2]))/10)+1))}

// Luminous efficacy of radiation in lumen per watt, counting only 380 to 780 nm
const ler=s=>683*dot(s,CIE.obs2[1])/(s.reduce((t,v)=>t+v,0)-(s[0]+s[80])/2);
function measure(s){const c=cct(s);return{...c,...cri(s,c.T),...rf(s,c.T),ler:ler(s)}}

// Screen colours
const BRAD=[[.8951,.2664,-.1614],[-.7502,1.7135,.0367],[.0389,-.0685,1.0296]],BINV=[[.9869929,-.1470543,.1599627],[.4323053,.5183603,.0492912],[-.0085287,.0400428,.9684867]],
 RGBM=[[3.2404542,-1.5371385,-.4985314],[-.969266,1.8760108,.041556],[.0556434,-.2040259,1.0572252]],D65W=[.95047,1,1.08883];
const mul=(a,b)=>a.map(r=>[0,1,2].map(j=>r[0]*b[0][j]+r[1]*b[1][j]+r[2]*b[2][j]));
// Matrix from XYZ (white has Y = 1) to linear sRGB. The eye adapts by "adapt", and less and less the further the light is from white
function toScreen(w,duv,adapt){const D=adapt*Math.exp(-((duv/.035)**2)),a=M3(BRAD,w),b=M3(BRAD,D65W),g=a.map((v,i)=>D*b[i]/Math.max(v,.02)+1-D);return mul(RGBM,mul(BINV,BRAD.map((r,i)=>r.map(v=>v*g[i]))))}
const gam=v=>{v=Math.min(1,Math.max(0,v));return v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055};

// Moves a light to a colour (goal = kelvin on the white curve, or [u, v] in CIE 1960) by a smooth tilt exp(b x + c x^2) over the wavelengths. make(factor) builds the light; returns the factor as a function of wavelength, or null
function tilt(make,to,b=0,c=0){const goal=Array.isArray(to)?to:uv60(xyzOf(planck(to),CIE.obs2)),f=(b,c)=>w=>{const x=(w-560)/100;return Math.exp(Math.max(-12,Math.min(12,b*x+c*x*x)))},at=(b,c)=>{const g=f(b,c),p=uv60(xyzOf(make(g),CIE.obs2));return[p[0]-goal[0],p[1]-goal[1]]};
 let e=at(b,c);for(let n=0;n<60&&Math.hypot(...e)>1e-6;n++){const h=1e-4,p=at(b+h,c),q=at(b,c+h),a11=(p[0]-e[0])/h,a21=(p[1]-e[1])/h,a12=(q[0]-e[0])/h,a22=(q[1]-e[1])/h,d=a11*a22-a12*a21;if(!(Math.abs(d)>1e-14))return null;
  let db=-(a22*e[0]-a12*e[1])/d,dc=-(a11*e[1]-a21*e[0])/d,k=Math.min(1,1/Math.hypot(db,dc)),ok=0;for(let j=0;j<14;j++){const r=at(b+k*db,c+k*dc);if(Math.hypot(...r)<Math.hypot(...e)){b+=k*db;c+=k*dc;e=r;ok=1;break}k/=2}if(!ok)break}
 return Math.hypot(...e)<2e-4?Object.assign(f(b,c),{b,c}):null}
