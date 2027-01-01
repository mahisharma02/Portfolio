'use strict';
(()=>{
const canvas=document.getElementById('scene'),stage=document.getElementById('stage'),fallback=document.getElementById('fallback');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
if(!gl){fallback.hidden=false;return}
try {
const vs=`
attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;attribute float aId;attribute float aEmit;attribute float aMaterial;
uniform mat4 uVP;uniform mat4 uLightVP;
varying vec3 vPos;varying vec3 vNormal;varying vec3 vColor;varying vec4 vLight;varying vec3 vProps;
void main(){gl_Position=uVP*vec4(aPos,1.0);vPos=aPos;vNormal=aNormal;vColor=aColor;vLight=uLightVP*vec4(aPos,1.0);vProps=vec3(aId,aEmit,aMaterial);}
`;
const fs=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float uPass;uniform float uDay;uniform float uHover;uniform sampler2D uShadow;uniform float uShadows;uniform vec3 uEye;uniform float uShadowRes;
varying vec3 vPos;varying vec3 vNormal;varying vec3 vColor;varying vec4 vLight;varying vec3 vProps;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float unpackDepth(vec4 c){return c.r+c.g/255.0;}
float shadow(vec3 n,vec3 light){if(uShadows<.5)return 1.;vec3 q=vLight.xyz/vLight.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z<0.||q.z>1.)return 1.;float bias=max(.0024*(1.-dot(n,light)),.0015);float val=0.;float stepSize=2.8/uShadowRes;for(int i=-1;i<=1;i++){for(int j=-1;j<=1;j++){float d=unpackDepth(texture2D(uShadow,q.xy+vec2(float(i),float(j))*stepSize));val+=(q.z-bias<=d)?1.:0.;}}return .28+.72*val/9.;}
void main(){
 if(uPass>2.5){vec3 nn=normalize(vNormal);float d=clamp((length(uEye-vPos)-12.)/24.,.035,.985);float selected=step(.5,uHover)*(1.-step(.5,abs(vProps.x-uHover)));gl_FragColor=vec4(nn*.5+.5,d*.48+.5*selected);return;}
 if(uPass>1.5){float d=min(gl_FragCoord.z,.9999);vec2 enc=fract(d*vec2(1.,255.));enc.x-=enc.y/255.;gl_FragColor=vec4(enc,0.,1.);return;}
 if(uPass>.5){gl_FragColor=vec4(vProps.x/255.,0.,0.,1.);return;}
 vec3 n=normalize(vNormal),light=normalize(vec3(.48,.91,.66)),view=normalize(uEye-vPos);
 float emit=vProps.y,mat=vProps.z;
 vec3 col=vColor;
 if(mat>.5&&mat<1.5){
   vec2 uv=abs(n.y)>.6?vPos.xz:abs(n.z)>.6?vPos.xy:vPos.zy;
   float g=sin(uv.y*79.+4.*noise(uv*vec2(2.,9.))+1.8*sin(uv.x*4.));
   float grain=.95+.038*g+.065*(noise(uv*vec2(6.,95.))-.5);
   col*=grain;
 }else if(mat>1.5&&mat<2.5){
   vec2 uv=abs(n.y)>.6?vPos.xz:vPos.xy;
   float weave=sin(uv.x*290.)*sin(uv.y*290.);
   col*=.96+.032*weave+.06*noise(uv*87.);
 }else if(mat>2.5&&mat<3.5){
   col*=.97+.06*noise(vPos.xy*85.+vPos.z*19.);
 }else if(mat>3.5&&mat<4.5){col*=.98+.035*noise(vPos.xz*130.);}
 // Foliage visible through the window is made entirely from mathematical noise.
 if(mat>4.5&&mat<5.5){
   vec2 uv=vPos.xy*vec2(13.,16.);
   float leaf=noise(uv)+.57*noise(uv*2.7)+.21*noise(uv*6.4);
   vec3 green=mix(vec3(.26,.39,.19),vec3(.72,.80,.42),smoothstep(.35,1.16,leaf));
   float sunlit=smoothstep(1.05,1.36,leaf);
   green=mix(green,vec3(.91,.88,.65),sunlit*.56);
   float skyPatch=smoothstep(3.53,4.12,vPos.y)*(1.-smoothstep(.28,.63,noise(uv*.22)));
   green=mix(green,vec3(.78,.83,.82),skyPatch*.73);
   gl_FragColor=vec4(green,1.);return;
 }
 // The holographic globe has an original, abstract procedural land pattern.
 if(mat>5.5){
   vec3 rel=normalize(vPos-vec3(-2.74,1.51,.80));
   float longitude=atan(rel.z,rel.x),lat=asin(rel.y);
   vec2 uv=vec2(longitude,lat)*3.;
   float forms=noise(uv)+.37*noise(uv*3.);
   vec3 planet=mix(vec3(.12,.26,.37),vec3(.65,.68,.48),smoothstep(.64,.76,forms));
   float rim=pow(1.-max(dot(n,view),0.),2.2);
   float diffuse=.45+.55*max(dot(n,light),0.);
   float spec=pow(max(dot(n,normalize(light+view)),0.),48.)*.18;
   gl_FragColor=vec4(clamp(planet*diffuse+vec3(spec)+rim*vec3(.035,.045,.05),0.,1.),1.);return;
 }
 // sRGB-to-linear conversion preserves the warm walnut and blush-mauve materials.
 vec3 base=pow(max(col,vec3(0.)),vec3(2.2));
 float sh=shadow(n,light),sun=max(dot(n,light),0.);
 float hemi=.72+.20*max(n.y,0.);
 vec3 sky=mix(vec3(.97,.94,.92),vec3(.99,.98,.96),uDay);
 vec3 warm=mix(vec3(1.,.83,.64),vec3(1.,.94,.82),uDay);
 float contact=1.-.11*exp(-max(vPos.y,0.)*2.1);
 if(vPos.y<.15&&n.y>.65){
   vec2 p=vPos.xz;
   float underDesk=exp(-dot((p-vec2(.8,-2.2))/vec2(2.0,.82),(p-vec2(.8,-2.2))/vec2(2.0,.82))*1.8);
   float underShelf=exp(-dot((p-vec2(-3.05,-2.65))/vec2(.88,.55),(p-vec2(-3.05,-2.65))/vec2(.88,.55))*1.3);
   float underChair=exp(-dot((p-vec2(.55,-.70))/vec2(.66,.66),(p-vec2(.55,-.70))/vec2(.66,.66))*2.1);
   float underTable=exp(-dot((p-vec2(2.73,1.36))/vec2(.98,.72),(p-vec2(2.73,1.36))/vec2(.98,.72))*1.5);
   float underContact=exp(-dot((p-vec2(-2.57,2.38))/.61,(p-vec2(-2.57,2.38))/.61)*1.7);
   float underGlobe=exp(-dot((p-vec2(-2.74,.8))/.81,(p-vec2(-2.74,.8))/.81)*2.4);
   float edges=exp(-max(0.,vPos.x+4.42)*6.)+exp(-max(0.,vPos.z+3.60)*6.);
   contact*=1.-clamp(.20*underDesk+.27*underShelf+.23*underChair+.20*underTable+.22*underContact+.27*underGlobe+.12*edges,0.,.40);
 }
 // Actual soft violet falloff from the skirting LEDs and vertical accent strips.
 float leftLED=exp(-6.0*abs(vPos.x+4.35))*exp(-1.5*abs(vPos.y-.27));
 float backLED=exp(-6.0*abs(vPos.z+3.49))*exp(-1.5*abs(vPos.y-.27));
 float leftEdge=exp(-4.0*length(vec2(vPos.x+4.35,vPos.z-3.58)));
 float rightEdge=exp(-4.0*length(vec2(vPos.x-4.30,vPos.z+3.48)));
 float purple=clamp(leftLED+backLED+leftEdge*.68+rightEdge*.82,0.,1.3);
 // Warm lamp light on adjacent surfaces, including the floor lamp and desk.
 vec3 floorLamp=vec3(-3.90,2.27,1.78)-vPos;
 float floorDist=length(floorLamp);
 float floorLight=(.17+.83*max(dot(n,normalize(floorLamp)),0.))/(.63+1.45*floorDist*floorDist);
 vec3 deskLamp=vec3(2.22,2.58,-2.62)-vPos;
 float deskDist=length(deskLamp);
 float deskLight=(.14+.86*max(dot(n,normalize(deskLamp)),0.))/(.67+2.2*deskDist*deskDist);
 vec3 globe=vec3(-2.74,1.51,.80)-vPos;
 float globeL=(.15+.85*max(dot(n,normalize(globe)),0.))/(1.+2.0*dot(globe,globe));
 // Project the six window panes onto upward-facing floor/rug surfaces.
 float travel=(vPos.z+3.44);
 vec2 wp=vec2(vPos.x-travel*.24,vPos.y+travel*.64);
 float aperture=smoothstep(-1.73,-1.63,wp.x)*(1.-smoothstep(.64,.75,wp.x))*smoothstep(2.71,2.79,wp.y)*(1.-smoothstep(4.07,4.17,wp.y));
 float frameX=smoothstep(.028,.075,abs(wp.x+.55));
 float frameY=smoothstep(.025,.068,abs(wp.y-3.42));
 float pane=aperture*frameX*frameY*smoothstep(.3,.8,travel)*max(n.y,0.)*(1.-smoothstep(1.5,1.64,vPos.y));
 float patch=pane*(.82+.18*noise(vPos.xz*7.));
 float specular=pow(max(dot(n,normalize(light+view)),0.),mat>3.5?42.:mat<1.5?22.:12.)*(mat>3.5?.10:mat<1.5?.074:.022)*sh;
 vec3 lit=base*(hemi*sky+sun*sh*.97*warm+.19)*contact;
 lit+=base*(floorLight*vec3(1.52,1.00,.49)+deskLight*vec3(1.12,.78,.44)+globeL*vec3(.02,.03,.06))*(1.-uDay*.40);
 // Colored indirect light is visible even on otherwise neutral plaster and wood.
 lit+=purple*vec3(.095,.032,.145)*(1.-uDay*.83);
 lit+=base*patch*vec3(1.04,.78,.44)*(1.+uDay*.21);
 lit+=specular*warm;
 vec3 outCol=pow(max(lit,vec3(0.)),vec3(1./2.2));
 outCol=mix(outCol,col*(1.04+.10*emit),clamp(emit,0.,1.));
 float luminance=dot(outCol,vec3(.2126,.7152,.0722));
 outCol=mix(vec3(luminance),outCol,1.12);
 gl_FragColor=vec4(clamp(outCol,0.,1.),1.);
 }
`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
let verts=[];const hex=c=>{let h=c.replace('#','');if(h.length===3)h=[...h].map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
const woodColors=new Set(['#aa815c','#a17a57','#b68b61','#b28a64','#a7805e','#b38c66','#846144','#67503c','#876648','#8f7257','#a98057','#c39b70','#ae8661','#a5815f','#c39568','#c08d5d','#674d3a','#836246','#be9a72']);
const clothColors=new Set(['#77756e','#a9a49b','#bab5a9','#a8a297','#c1bbaf','#302d32','#484347','#343037','#5b5356','#6d6467','#302d32','#484347','#5b5356','#f0d8b3','#d8bda0','#a9a49b','#73657e']);
const plasterColors=new Set(['#a49a92','#c5b6a8','#a69b91','#9e8c83','#b4a59b','#b9a69c','#827673']);
function material(col,em){if(col==="#829641")return 5;if(col==="#43216d")return 6;if(em>.15)return 0;if(woodColors.has(col))return 1;if(clothColors.has(col))return 2;if(plasterColors.has(col))return 3;return 4}
function tri(a,b,c,color,id=0,em=0,normal=null){let n=normal||norm(cross(sub(b,a),sub(c,a))),cl=typeof color==='string'?hex(color):color,m=material(color,em);for(const p of[a,b,c])verts.push(...p,...n,...cl,id,em,m)}
function smoothTri(a,b,c,na,nb,nc,color,id=0,em=0){let cl=typeof color==='string'?hex(color):color,m=material(color,em);for(const [p,n] of [[a,na],[b,nb],[c,nc]])verts.push(...p,...n,...cl,id,em,m)}
function quad(a,b,c,d,col,id=0,em=0){const n=norm(cross(sub(b,a),sub(c,a)));tri(a,b,c,col,id,em,n);tri(a,c,d,col,id,em,n)}
function rotate(p,t){let co=Math.cos(t),si=Math.sin(t);return [p[0]*co+p[2]*si,p[1],-p[0]*si+p[2]*co]}
function transform(p,pos,rot=0){return add(rotate(p,rot),pos)}
function rawBox(x,y,z,w,h,d,col,id=0,rot=0,em=0){const p=[x,y,z],a=w/2,b=h/2,c=d/2;const points=[[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]].map(v=>transform(v,p,rot));for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(...f.map(i=>points[i]),col,id,em)}
function box(x,y,z,w,h,d,col,id=0,rot=0,em=0){
 // Soften exposed furniture and hardware edges using real chamfered geometry.
 let size=Math.min(w,h,d);if(size<.065||em>.3||id===0&&plasterColors.has(col)){rawBox(x,y,z,w,h,d,col,id,rot,em);return}
 const center=[x,y,z],a=[w/2,h/2,d/2],b=Math.min(.035,size*.18),q=a.map(n=>n-b);
 function face(ps){const local=ps.map(v=>transform(v,center,rot));let n=cross(sub(local[1],local[0]),sub(local[2],local[0])),c=local.reduce((sum,v)=>add(sum,v),[0,0,0]).map(v=>v/local.length);if(dot(n,sub(c,center))<0)local.reverse();if(local.length===3)tri(...local,col,id,em);else quad(...local,col,id,em);}
 for(let ax=0;ax<3;ax++){const [u,v]=[0,1,2].filter(j=>j!==ax);for(let sign of[-1,1]){let pts=[];for(const [su,sv] of[[-1,-1],[1,-1],[1,1],[-1,1]]){let p=[0,0,0];p[ax]=sign*a[ax];p[u]=su*q[u];p[v]=sv*q[v];pts.push(p)}face(pts)}}
 for(let ax=0;ax<3;ax++){const[u,v]=[0,1,2].filter(j=>j!==ax);for(let su of[-1,1])for(let sv of[-1,1]){let pts=[];for(const [end,side] of[[-1,0],[1,0],[1,1],[-1,1]]){let p=[0,0,0];p[ax]=end*q[ax];p[u]=su*(side===0?a[u]:q[u]);p[v]=sv*(side===0?q[v]:a[v]);pts.push(p)}face(pts)}}
 for(let sx of[-1,1])for(let sy of[-1,1])for(let sz of[-1,1]){let sign=[sx,sy,sz];face([0,1,2].map(ax=>sign.map((d,i)=>d*(i===ax?a[i]:q[i]))))}
}
function cyl(x,y,z,r1,r2,h,col,id=0,segments=28,em=0){let top=y+h/2,bot=y-h/2;for(let i=0;i<segments;i++){let a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;let p=[x+r1*Math.cos(a),bot,z+r1*Math.sin(a)],q=[x+r1*Math.cos(b),bot,z+r1*Math.sin(b)],r=[x+r2*Math.cos(b),top,z+r2*Math.sin(b)],s=[x+r2*Math.cos(a),top,z+r2*Math.sin(a)],na=norm([Math.cos(a),(r1-r2)/h,Math.sin(a)]),nb=norm([Math.cos(b),(r1-r2)/h,Math.sin(b)]);smoothTri(p,s,r,na,na,nb,col,id,em);smoothTri(p,r,q,na,nb,nb,col,id,em);tri([x,top,z],r,s,col,id,em,[0,1,0]);tri([x,bot,z],p,q,col,id,em,[0,-1,0]);}}
function sphere(x,y,z,rx,ry,rz,col,id=0,em=0,ns=24,nt=14){const pt=(a,b)=>{let u=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return [[x+rx*u[0],y+ry*u[1],z+rz*u[2]],norm([u[0]/rx,u[1]/ry,u[2]/rz])]};for(let t=0;t<nt;t++)for(let s=0;s<ns;s++){let a=s*2*Math.PI/ns,b=(s+1)*2*Math.PI/ns,p=t*Math.PI/nt,q=(t+1)*Math.PI/nt;let [A,na]=pt(a,p),[B,nb]=pt(b,p),[C,nc]=pt(b,q),[D,nd]=pt(a,q);smoothTri(A,B,C,na,nb,nc,col,id,em);smoothTri(A,C,D,na,nc,nd,col,id,em)}}
function beam(a,b,width,col,id=0,depth=width,em=0){const dir=norm(sub(b,a)),axis=Math.abs(dir[1])>.93?[1,0,0]:[0,1,0],u=mul(norm(cross(dir,axis)),width/2),v=mul(norm(cross(dir,u)),depth/2);let p=[add(add(a,u),v),add(sub(a,u),v),sub(sub(a,u),v),sub(add(a,u),v)],q=p.map(x=>add(x,sub(b,a)));for(let i=0;i<4;i++)quad(p[i],p[(i+1)%4],q[(i+1)%4],q[i],col,id,em);quad(p[3],p[2],p[1],p[0],col,id,em);quad(q[0],q[1],q[2],q[3],col,id,em)}
function ring(cx,cy,cz,rx,ry,axis,col,id=0,th=.035,em=0){let pts=[];for(let i=0;i<=48;i++){let t=i*2*Math.PI/48, a=rx*Math.cos(t), b=ry*Math.sin(t);pts.push(axis==='y'?[cx+a,cy,cz+b]:axis==='x'?[cx,cy+a,cz+b]:[cx+a,cy+b,cz]);}for(let i=0;i<48;i++)beam(pts[i],pts[i+1],th,col,id,th,em);}
function shade(x,z,rx,rz){}
// Solid miniature architectural cutaway: oak planks, painted walls and walnut edges.
box(0,-.29,0,9.4,.44,7.8,'#3c322b');box(0,-.085,0,9.18,.17,7.58,'#67503c');box(0,.012,0,9.02,.034,7.42,'#846144');
const plankColors=['#aa815c','#a17a57','#b68b61','#b28a64','#a7805e','#b38c66','#ae8661'];
for(let row=0;row<17;row++){let z=-3.49+row*.435;let offset=(row%3)*.69;let x=-4.5,part=0;while(x<4.49){let length=part===0?1.0+offset:2.08+((row*7+part*3)%4)*.13;length=Math.min(length,4.5-x);rawBox(x+length/2,.037,z,length-.018,.022,.416,plankColors[(row*3+part*2)%plankColors.length]);x+=length;part++;}}
box(0,2.33,-3.74,9.2,4.65,.20,'#827673');box(-4.55,2.32,-.05,.20,4.64,7.4,'#a49a92');
box(0,4.67,-3.74,9.24,.10,.25,'#c5b6a8');box(-4.55,4.67,-.03,.25,.10,7.49,'#a69b91');
box(0,.20,-3.58,9.1,.22,.09,'#b4a59b');box(-4.40,.20,-.03,.10,.22,7.3,'#b4a59b');
box(0,2.36,-3.605,8.8,4.25,.018,'#9e8c83');box(-4.42,2.36,-.01,.020,4.25,7.07,'#a69b91');
for(let i=0;i<11;i++)box(4.18-i*.10,2.3,-3.54,.064,4.19,.075,'#674d3a');
// Greenery beyond a warm afternoon window, generated in the fragment shader.
box(-.55,3.42,-3.53,2.65,1.6,.10,'#674734');rawBox(-.55,3.42,-3.455,2.44,1.39,.035,'#829641');
for(const x of [-1.86,.76])box(x,3.42,-3.39,.09,1.62,.12,'#e0d5c8');for(const y of [2.63,4.22])box(-.55,y,-3.39,2.70,.09,.12,'#e0d5c8');box(-.55,3.42,-3.39,.07,1.58,.09,'#b6a99d');box(-.55,3.42,-3.39,2.53,.06,.09,'#b6a99d');box(-.55,2.57,-3.35,2.82,.10,.30,'#d8c7ba');
// Physical LED strips: visible emissive cores and purple casings along the studio walls.
rawBox(-4.345,.30,-.01,.034,.086,7.09,'#5d5362');rawBox(-4.321,.302,-.01,.022,.040,7.05,'#c7a3e4',0,0,.6);
rawBox(0,.30,-3.495,8.85,.085,.033,'#5d5362');rawBox(0,.302,-3.471,8.80,.040,.024,'#c7a3e4',0,0,.6);
rawBox(-4.35,2.36,3.55,.085,4.12,.08,'#5d5362');rawBox(-4.307,2.36,3.55,.027,4.08,.043,'#b995d6',0,0,.6);
rawBox(4.29,2.36,-3.51,.10,4.12,.08,'#5d5362');rawBox(4.27,2.36,-3.459,.046,4.08,.024,'#b995d6',0,0,.6);
// Decorative warm LED wall light.
box(1.06,4.17,-3.51,2.58,.045,.055,'#d1b2dd',0,0,.52);box(1.06,4.23,-3.52,2.6,.08,.06,'#71616f');
// Bookshelf on the left rear.
shade(-3.05,-2.60,1.25,.62);const shelfID=2;
box(-3.05,1.67,-2.91,1.85,3.14,.18,'#674d3a',shelfID);
for(const x of [-3.96,-2.14])box(x,1.69,-2.56,.13,3.16,.86,'#876648',shelfID);
for(const y of [.18,1.19,2.18,3.25])box(-3.05,y,-2.57,1.93,.13,.92,'#ae8661',shelfID);
const bookColors=['#ad5659','#d7ab7a','#3e6383','#d9a344','#477d75','#664b87','#3c526a','#bc7a57'];
for(let level=0;level<3;level++){let y=[.26,1.27,2.26][level],x=-3.84;for(let j=0;j<8;j++){let w=.15+(j%3)*.028,h=.49+((j*5+level*3)%7)*.048;box(x+w/2,y+h/2,-2.38,w-.01,h,.48,bookColors[(j+level*2)%bookColors.length],shelfID);box(x+w/2,y+h*.83,-2.124,w*.73,.03,.012,'#ede2ee',shelfID);box(x+w/2,y+.11,-2.124,w*.65,.022,.012,'#51415f',shelfID);x+=w+.045;}}
box(-3.78,3.35,-2.55,.19,.15,.30,'#e2bfa4',shelfID);box(-3.52,3.37,-2.55,.24,.18,.30,'#a386bf',shelfID);box(-3.26,3.40,-2.55,.26,.24,.30,'#ccb4e3',shelfID);
// Plants and pots.
function leaf(base,end,w,col,id){
 const dir=norm(sub(end,base)),u=norm(cross(dir,[0,1,0]));
 const p=(t,s)=>{let c=add(base,mul(sub(end,base),t));let width=w*Math.pow(Math.sin(t*Math.PI),.9);let bend=Math.sin(t*Math.PI)*w*.27;return add(add(c,mul(u,width*s)),[0,bend*(1-Math.abs(s)*.55),0])};
 for(let i=0;i<6;i++){let a=i/6,b=(i+1)/6;for(let side of [-1,1]){let A=p(a,0),B=p(a,side),C=p(b,side),D=p(b,0);if(side<0){quad(A,B,C,D,col,id);quad(D,C,B,A,col,id)}else{quad(A,D,C,B,col,id);quad(B,C,D,A,col,id)}}}
}
function plant(x,z,y=.10,size=1,id=0){cyl(x,y+.23*size,z,.21*size,.32*size,.46*size,'#ddd4bb',id);cyl(x,y+.47*size,z,.32*size,.32*size,.055*size,'#beb19a',id);cyl(x,y+.48*size,z,.26*size,.26*size,.025*size,'#51403b',id);for(let j=0;j<13;j++){let a=j*2.39,dx=Math.cos(a)*(.25+(j%3)*.14)*size,dz=Math.sin(a)*(.25+(j%3)*.14)*size,h=(.28+(j%5)*.115)*size;let base=[x,y+.48*size,z],joint=[x+dx*.36,y+.50*size+h*.60,z+dz*.36],end=[x+dx,y+.55*size+h,z+dz];beam(base,joint,.022*size,'#597633',id);leaf(joint,end,.13*size,['#427128','#6f9b30','#94b83e','#326321'][j%4],id)}}
plant(-2.48,-2.57,3.32,.58,shelfID);
plant(3.96,-2.91,.08,1.35);
// Climbing greenery adds deep green and gold highlights to the slatted wall.
plant(3.98,-3.08,4.16,.46);
for(let i=0;i<15;i++){let yy=4.38-i*.19;let xx=4.03+.13*Math.sin(i*.9),zz=-3.30+.07*Math.cos(i*.8);let base=[xx,yy,zz];if(i<14)beam(base,[4.03+.13*Math.sin((i+1)*.9),yy-.19,-3.30+.07*Math.cos((i+1)*.8)],.032,'#466929');leaf(base,[xx-.21,yy-.10,zz+.14],.11,['#6d9634','#87b13b','#4d7826'][i%3],0);leaf(base,[xx+.14,yy-.15,zz+.12],.09,'#759b32',0);}
sphere(-3.37,3.47,-2.58,.13,.15,.13,'#ffcf77',shelfID,.90,24,14);
// Achievement frames, on back wall.
// Achievement frames, on back wall.
const exp=3; function wallFrame(x,y,w,h){box(x,y,-3.47,w,h,.12,'#543831',exp);box(x,y,-3.397,w-.12,h-.12,.034,'#e8d2b2',exp);box(x,y,-3.374,w-.21,h-.21,.017,'#f6e7ce',exp);box(x,y+h*.22,-3.359,w*.48,.048,.009,'#846494',exp);for(let i=0;i<4;i++)box(x,y+h*.03-i*.09,-3.357,w*(i===3?.34:.58),.022,.010,'#a295a5',exp);cyl(x+w*.23,y-h*.30,-3.35,.08,.08,.05,'#b7956a',exp)}
wallFrame(2.35,3.65,1.00,1.14);wallFrame(3.51,3.65,.96,1.14);wallFrame(2.35,2.50,1.00,.84);box(3.49,2.52,-3.43,1.0,.78,.10,'#533b35',exp);box(3.49,2.52,-3.36,.86,.64,.04,'#b59896',exp);box(3.49,2.52,-3.336,.58,.16,.015,'#e7d8e9',exp);
// Main desk.
shade(.83,-2.08,2.15,1.05);const projects=1;
for(const x of [-1.28,2.94]){for(const z of [-2.91,-1.55])box(x,.72,z,.12,1.35,.12,'#312b2d',projects);box(x,.32,-2.23,.12,.13,1.45,'#312b2d',projects)}
box(.83,1.40,-2.24,4.58,.18,1.62,'#a5815f',projects);box(.83,1.507,-2.24,4.6,.065,1.63,'#c39b70',projects);box(.83,1.25,-2.88,4.2,.12,.10,'#674d3a',projects);
// Drawer pedestal.
box(2.39,.72,-2.28,.87,1.27,1.35,'#836246',projects);for(let i=0;i<3;i++){box(2.39,.38+i*.35,-1.583,.75,.30,.07,'#a98057',projects);box(2.39,.43+i*.35,-1.53,.25,.04,.05,'#564653',projects)}
function monitor(x,y,z,w,h,rot=0,variant=0){let id=projects;const local=(a,b,c)=>transform([a,b,c],[x,y,z],rot);const B=(a,b,c,ww,hh,dd,color,em=0)=>{let p=local(a,b,c);box(...p,ww,hh,dd,color,id,rot,em)};B(0,-h/2-.19,-.04,.16,.43,.14,'#33333c');B(0,-h/2-.40,.01,.60,.06,.42,'#46434b');B(0,0,0,w,h,.13,'#292832');B(0,0,.074,w-.11,h-.12,.027,'#161824',.25);B(0,h/2-.12,.096,w-.15,.09,.01,'#343a43',.45);for(let i=0;i<3;i++)B(-w/2+.17+i*.10,h/2-.12,.106,.055,.04,.008,['#e9a1b7','#f0c29d','#a6dfc8'][i],.65);if(variant===0){for(let i=0;i<7;i++){const ww=[.62,.38,.72,.45,.56,.29,.66][i]*w*.72;B(-w/2+.20+(i%3)*.10+ww/2,h/2-.25-i*.115,.103,ww,.043,.009,['#d0a6ff','#84ebcc','#fbd28c','#a3c1ff'][i%4],.72)}B(w/2-.20,-.18,.106,.17,.64,.008,'#2d3542',.45)}else{B(-w*.22,.02,.101,w*.39,h*.57,.010,'#34404b',.5);for(let j=0;j<4;j++){let hh=.13+j*.08;B(w*.05+j*.095,-.26+hh/2,.104,.06,hh,.010,['#c695ff','#7ae6b6','#a48aff','#ffc589'][j],.85)}B(w*.23,.29,.105,w*.38,.07,.01,'#aab6ef',.6)}B(0,-h/2+.045,.091,.09,.02,.009,'#d2b3f5',.8)}
monitor(-.38,2.58,-2.82,1.59,1.04,-.04,0);monitor(1.31,2.51,-2.76,1.55,.94,-.16,1);
// Keyboard and mouse, desk stationery.
box(.22,1.588,-1.90,1.43,.06,.49,'#33313d',projects);for(let i=0;i<4;i++)for(let j=0;j<12;j++)box(-.44+j*.11,1.63,-2.08+i*.112,.084,.027,.087,['#c4c3bf','#aaa9a6','#d5d3cf'][(i+j)%3],projects);box(1.34,1.61,-1.92,.46,.045,.56,'#302d32',projects);sphere(1.34,1.68,-1.94,.15,.075,.24,'#f0d8b3',projects);box(1.34,1.738,-1.96,.025,.012,.12,'#71617d',projects);
box(-1.04,1.59,-1.78,.25,.045,.30,'#e2c8e4',projects);cyl(-1.06,1.75,-1.78,.12,.15,.25,'#d0bda5',projects);cyl(-1.06,1.885,-1.78,.13,.13,.025,'#69564b',projects);
ring(-.91,1.75,-1.78,.08,.10,'z','#c9b9a5',projects,.03);
// Articulated lamp on desk.
const lamp=0;cyl(2.45,1.62,-2.81,.24,.23,.09,'#544b48',lamp);beam([2.45,1.65,-2.81],[2.56,2.22,-2.91],.065,'#756b64');beam([2.56,2.22,-2.91],[2.22,2.70,-2.62],.065,'#756b64');cyl(2.22,2.69,-2.62,.32,.17,.20,'#b8a49c',lamp,32,.35);cyl(2.22,2.58,-2.62,.29,.29,.026,'#fbe3bd',lamp,32,1);
// Office chair with wheeled base and backrest.
shade(.66,-.55,.75,.76);cyl(.55,.28,-.70,.10,.10,.42,'#28242b');for(let i=0;i<5;i++){let a=i*Math.PI*2/5,dx=Math.cos(a)*.60,dz=Math.sin(a)*.60;beam([.55,.23,-.70],[.55+dx,.14,-.70+dz],.10,'#413638');sphere(.55+dx,.095,-.70+dz,.10,.095,.10,'#342d44')}
cyl(.55,.60,-.70,.11,.11,.39,'#373035');box(.55,.83,-.70,.94,.19,.87,'#302d32');box(.55,.95,-.70,.84,.10,.75,'#484347');box(.55,1.47,-.27,.83,.92,.14,'#343037');box(.55,1.48,-.172,.74,.82,.08,'#5b5356');box(.55,1.59,-.115,.66,.09,.03,'#6d6467');for(const x of [.04,1.06]){beam([x,.91,-.65],[x,1.16,-.64],.07,'#36333c');box(x,1.18,-.64,.14,.08,.55,'#302d32')}
// Ergonomic chair: framed mesh and adjustable lumbar support.
for(let i=0;i<12;i++)rawBox(.55,1.15+i*.057,-.073,.58,.022,.018,'#343a3d');
for(let i=0;i<13;i++)rawBox(.27+i*.047,1.48,-.065,.012,.69,.018,'#454b4c');
box(.55,1.23,-.052,.59,.12,.04,'#383e40');
box(.55,1.96,-.19,.53,.12,.19,'#343a3d');
for(let i=0;i<5;i++){let a=i*Math.PI*2/5,xx=.55+Math.cos(a)*.60,zz=-.70+Math.sin(a)*.60;cyl(xx,.08,zz,.079,.079,.045,'#171b1e',0,18); }
beam([.79,1.61,-2.13],[.85,1.59,-2.40],.015,'#282d30',projects);
beam([.85,1.59,-2.40],[1.0,1.55,-2.97],.015,'#282d30',projects);
// Rug in foreground, layered border and stitched stripes.
box(.26,.056,1.66,4.52,.027,2.64,'#77756e');box(.26,.072,1.66,4.26,.014,2.39,'#a9a49b');box(.26,.083,1.66,3.92,.009,2.08,'#bab5a9');for(let x=-1.6;x<2.1;x+=.16){box(x,.065,.27,.04,.012,.18,'#c1bbaf');box(x,.065,3.05,.04,.012,.18,'#c1bbaf')}
// Real globe on a walnut side pedestal with a satin brass meridian.
const demo=4;
cyl(-2.74,.20,.80,.70,.70,.21,'#594331',demo);
cyl(-2.74,.43,.80,.47,.48,.26,'#795c43',demo);
cyl(-2.74,.63,.80,.63,.63,.14,'#ac8260',demo);
cyl(-2.74,.75,.80,.36,.33,.10,'#594b3b',demo);
cyl(-2.74,.86,.80,.14,.12,.19,'#b39a6a',demo);
sphere(-2.74,1.51,.80,.60,.60,.60,'#43216d',demo,0,40,24);
ring(-2.74,1.51,.80,.665,.665,'z','#b89b67',demo,.038,0);
ring(-2.74,1.51,.80,.607,.607,'y','#9b9575',demo,.007,0);
for(let latitude of [-.3,.3])ring(-2.74,1.51+latitude,.80,Math.sqrt(.605*.605-latitude*latitude),Math.sqrt(.605*.605-latitude*latitude),'y','#8b8e73',demo,.007,0);
sphere(-2.74,2.17,.80,.055,.055,.055,'#c2a772',demo,0,14,8);
sphere(-2.74,.86,.80,.067,.067,.067,'#b39a6a',demo,0,14,8);
// Whiteboard on side wall: rotated to face inward.
const roadmap=6;
box(-4.31,2.82,.34,.15,1.66,2.52,'#6d665e',roadmap);box(-4.219,2.83,.34,.04,1.46,2.31,'#f1eee7',roadmap);
for(let i=0;i<3;i++){let z=-.40+i*.65;box(-4.188,3.12,z,.025,.25,.44,['#e5b456','#7cc698','#e3819a'][i],roadmap);for(let j=0;j<2;j++)box(-4.17,3.16-j*.09,z,.012,.025,.30,'#70627f',roadmap)}
for(let i=0;i<3;i++){let z=-.42+i*.65;box(-4.185,2.55,z,.03,.25,.39,'#b5cad4',roadmap);box(-4.164,2.55,z,.012,.034,.25,'#76668d',roadmap)}beam([-4.16,2.99,-.40],[-4.16,2.69,-.40],.022,'#85739f',roadmap);beam([-4.16,2.99,.25],[-4.16,2.69,.25],.022,'#85739f',roadmap);beam([-4.16,2.99,.9],[-4.16,2.69,.9],.022,'#85739f',roadmap);beam([-4.16,2.55,-.2],[-4.16,2.55,.04],.022,'#85739f',roadmap);
box(-4.17,1.99,.34,.22,.08,2.12,'#a7a8a5',roadmap);box(-4.04,2.06,.88,.05,.05,.31,'#73588e',roadmap);box(-4.04,2.06,.45,.05,.05,.23,'#91b4af',roadmap);
// Dedicated laptop table; all visible surfaces open the Coding section.
const coding=5,contact=7;
shade(2.74,1.40,1.25,1.0);for(const x of [1.82,3.63])for(const z of [.67,2.04])box(x,.45,z,.12,.88,.12,'#312b2d',coding);box(2.73,.91,1.36,2.18,.16,1.67,'#836246',coding);box(2.73,1.00,1.36,2.20,.045,1.69,'#be9a72',coding);
// Laptop base and hinged screen; screen faces +z.
box(2.73,1.08,1.36,1.31,.075,.89,'#6a6975',coding,-.12);box(2.73,1.129,1.36,1.27,.026,.85,'#bab9bf',coding,-.12);for(let i=0;i<4;i++)for(let j=0;j<10;j++){let p=transform([-.50+j*.108,.02,-.32+i*.105],[2.73,1.145,1.36],-.12);box(...p,.080,.025,.072,'#45444f',coding,-.12)}box(2.73,1.152,1.62,.43,.012,.22,'#8b8996',coding,-.12);box(2.69,1.52,.92,1.32,.82,.085,'#33323d',coding,-.12);box(2.69,1.53,.981,1.19,.69,.024,'#141825',coding,-.12,.4);for(let i=0;i<5;i++){for(let j=0;j<10;j++){let p=transform([-.46+j*.095,.18-i*.088,.02],[2.69,1.52,1.00],-.12);box(...p,.065,.06,.008,['#45bcbd','#82efb6','#657cdf','#c7a1ff'][(i*11+j*3)%4],coding,-.12,.45)}}box(2.69,1.81,1.00,.35,.037,.012,'#b7a9e2',coding,-.12,.65);
// Coffee table joinery.
for(const x of [1.75,3.71])rawBox(x,.94,1.36,.045,.095,1.59,'#795b40',coding);
rawBox(2.73,.94,2.16,2.10,.095,.045,'#7f6045',coding);
// Independent round contact side table, in the open area in front of the globe.
// The table and telephone share the Contact ID so the entire station responds to hover.
const contactTableX=-2.57,contactTableZ=2.38;
for(let i=0;i<3;i++){const a=.40+i*Math.PI*2/3,dx=Math.cos(a),dz=Math.sin(a);
 beam([contactTableX+dx*.31,.91,contactTableZ+dz*.31],[contactTableX+dx*.47,.08,contactTableZ+dz*.47],.105,'#393134',contact);
}
cyl(contactTableX,.900,contactTableZ,.49,.49,.075,'#795b40',contact,36);
cyl(contactTableX,.960,contactTableZ,.60,.60,.115,'#987049',contact,48);
cyl(contactTableX,1.022,contactTableZ,.585,.585,.018,'#be9a72',contact,48);
const telCenter=[contactTableX,1.035,contactTableZ],telAngle=.40;
function telPoint(p){return transform(p,telCenter,telAngle)}
function telBox(x,y,z,w,h,d,color){box(...telPoint([x,y,z]),w,h,d,color,contact,telAngle)}
function telSphere(x,y,z,rx,ry,rz,color){sphere(...telPoint([x,y,z]),rx,ry,rz,color,contact,0,20,10)}
telBox(0,.053,0,.80,.104,.61,'#243a37');
telBox(0,.101,0,.77,.034,.58,'#b69358');
// Tapered dark-green Bakelite housing, sloping down towards the front.
const phoneBottom=[[-.367,.111,-.271],[.367,.111,-.271],[.367,.111,.271],[-.367,.111,.271]];
const phoneTop=[[-.315,.265,-.235],[.315,.265,-.235],[.315,.148,.235],[-.315,.148,.235]];
const phonePoints=[...phoneBottom,...phoneTop].map(telPoint);
function telFace(i,col){const p=i.map(k=>phonePoints[k]);quad(...p,col,contact)}
telFace([0,4,5,1],'#2b6556');telFace([1,5,6,2],'#356e5d');telFace([2,6,7,3],'#39776a');telFace([3,7,4,0],'#2c6053');telFace([4,7,6,5],'#3d7967');
// Brass-rimmed ivory rotary dial; physical disks sit on the angled front face.
const dialSlope=.249,dialY=.184,dialZ=.091;
function dialP(x,z,above){return telPoint([x,dialY-dialSlope*(z-dialZ)+above,z])}
function dialDisk(cx,cz,r,above,col){const c=dialP(cx,cz,above);for(let i=0;i<40;i++){const a=i*2*Math.PI/40,b=(i+1)*2*Math.PI/40;tri(c,dialP(cx+r*Math.cos(b),cz+r*Math.sin(b),above),dialP(cx+r*Math.cos(a),cz+r*Math.sin(a),above),col,contact)}}
function dialRing(ro,ri,above,col){for(let i=0;i<40;i++){const a=i*2*Math.PI/40,b=(i+1)*2*Math.PI/40;const d=(r,t)=>dialP(r*Math.cos(t),dialZ+r*Math.sin(t),above);quad(d(ro,a),d(ri,a),d(ri,b),d(ro,b),col,contact)}}
dialRing(.218,.199,.027,'#263b36');dialRing(.199,.182,.027,'#d4b577');
dialDisk(0,dialZ,.182,.027,'#f2e1bc');
for(let i=0;i<10;i++){const a=i*2*Math.PI/10;dialDisk(.127*Math.cos(a),dialZ+.127*Math.sin(a),.039,.045,'#354b43')}
dialRing(.065,.049,.045,'#ad8952');dialDisk(0,dialZ,.049,.045,'#e9d8b8');
// Cradle and curved receiver, with bulbous earpieces and a smooth center grip.
for(const x of [-.25,.25])telBox(x,.293,-.197,.115,.088,.125,'#275447');
for(let i=0;i<=14;i++){const x=-.30+i*.60/14,t=x/.30;telSphere(x,.355+.044*(1-t*t),-.191,.070,.049,.063,'#265b4e')}
for(const x of [-.305,.305]){
 telSphere(x,.340,-.184,.109,.077,.117,'#2b6455');
 telSphere(x,.310,-.180,.102,.037,.103,'#243d35');
}
// Fine dark coiled cord stays tucked along the side of the telephone.
for(let i=0;i<18;i++){const t=i*2*Math.PI/4,u=(i+1)*2*Math.PI/4;
 const a=telPoint([.368+.018*Math.cos(t),.115+.015*Math.sin(t),-.13+i*.017]);
 const b=telPoint([.368+.018*Math.cos(u),.115+.015*Math.sin(u),-.13+(i+1)*.017]);
 beam(a,b,.012,'#253631',contact)
}
// Decorative plant and books on the floor in front left.
plant(-3.66,2.72,.08,1.22);
box(-3.45,.16,3.25,.55,.23,.35,'#947cac');box(-3.45,.30,3.25,.50,.08,.31,'#e0bbd1');
// Raised art on wall + lighting accent.
box(-4.28,3.82,2.53,.13,.66,.72,'#806590');box(-4.196,3.82,2.53,.04,.52,.58,'#e0c7e3');sphere(-4.166,3.84,2.53,.014,.18,.18,'#9a78c3',0,.2,14,7);
box(0,-.29,3.92,3.4,.12,.035,'#908279',0,0,.08);

// Narrow blinds and soft curtain folds.
for(let i=0;i<13;i++){let x=-1.86+i*.20;rawBox(x,4.25,-3.29,.10,.055,.26,'#b9a9b4')}
for(let i=0;i<7;i++){let x=-2.03+i*.067;box(x,3.42,-3.23,.075,1.66,.18,['#d8bda0','#f0d8b3'][i%2]);let x2=.96+i*.067;box(x2,3.42,-3.23,.075,1.66,.18,['#f0d8b3','#d8bda0'][i%2]);}
beam([-2.15,4.33,-3.18],[1.47,4.33,-3.18],.055,'#5f515b');
// PC case with inset mesh front, cooling fans and illuminated power switch.
box(-.96,.46,-2.60,.50,.86,.63,'#292932',projects);box(-.96,.46,-2.265,.42,.73,.035,'#41414b',projects);
for(let i=0;i<9;i++)rawBox(-.96,.16+i*.054,-2.242,.33,.016,.015,'#25252d',projects);
for(let i=0;i<2;i++){let yy=.40+i*.29;ring(-.96,yy,-2.239,.15,.15,'z','#9b8ac1',projects,.016);for(let j=0;j<5;j++){let a=j*6.283/5;beam([-.96,yy,-2.23],[-.96+.10*Math.cos(a),yy+.10*Math.sin(a),-2.23],.015,'#5b5968',projects)}}
sphere(-.79,.84,-2.23,.025,.025,.014,'#a7e3d6',projects,1,12,6);
// Desk mat and an open notebook beside a ceramic cup.
rawBox(.34,1.547,-1.96,2.12,.011,.65,'#302d32',projects);
box(2.34,1.575,-1.75,.57,.055,.43,'#927a92',projects,.11);box(2.34,1.608,-1.75,.53,.025,.39,'#e5d8cb',projects,.11);
for(let i=0;i<5;i++){let a=transform([0,.01,-.14+i*.061],[2.34,1.629,-1.75],.11);rawBox(...a,.40,.005,.015,'#b5a6b2',projects,.11)}
beam([2.10,1.66,-1.57],[2.54,1.68,-1.96],.025,'#6d5c88',projects);
// Headphone stand and over-ear headphones, right end of main desk.
cyl(1.93,1.60,-2.85,.18,.18,.055,'#3c3543',projects);beam([1.93,1.62,-2.85],[1.93,2.16,-2.85],.055,'#54495c',projects);beam([1.79,2.16,-2.85],[2.08,2.16,-2.85],.05,'#54495c',projects);
for(let i=0;i<21;i++){let a=i*Math.PI/20,b=(i+1)*Math.PI/20;beam([1.93+.21*Math.cos(a),2.01+.27*Math.sin(a),-2.85],[1.93+.21*Math.cos(b),2.01+.27*Math.sin(b),-2.85],.058,'#514559',projects)}
for(const x of [1.72,2.14]){box(x,1.95,-2.85,.13,.25,.14,'#282832',projects);box(x,1.95,-2.75,.15,.24,.075,'#75677d',projects)}
// A compact floor lamp, soft linen shade and brass body.
cyl(-3.90,.105,1.78,.22,.24,.075,'#72655e');beam([-3.90,.14,1.78],[-3.90,2.38,1.78],.075,'#ac8250');
cyl(-3.90,2.48,1.78,.42,.27,.38,'#f8d89c',0,32,.43);cyl(-3.90,2.27,1.78,.37,.37,.022,'#ffdb8d',0,28,.74);

const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);const count=verts.length/12;
const sceneAttributes=[['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aId',1,9],['aEmit',1,10],['aMaterial',1,11]].map(([name,size,offset])=>[gl.getAttribLocation(program,name),size,offset]).filter(([loc])=>loc>=0);
function bindScene(){gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [loc,size,offset] of sceneAttributes){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,48,offset*4)}}
bindScene();
const un=name=>gl.getUniformLocation(program,name),vpLoc=un('uVP'),dayLoc=un('uDay'),passLoc=un('uPass'),lightLoc=un('uLightVP'),eyeLoc=un('uEye'),shadowLoc=un('uShadow'),enableShadowLoc=un('uShadows'),resLoc=un('uShadowRes'),hoverLoc=un('uHover');
gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.clearColor(0,0,0,0);
let yaw=.66,pitch=.34,zoom=1,w=1,h=1,day=0,focus=null,baseTarget=[0,1.05,-.08],target=[...baseTarget],goalTarget=[...baseTarget],goalZoom=1,goalYaw=.66,goalPitch=.34,vp=null,eye=[0,0,1],dirty=true,raf=null;
const ids=['','projects','skills','experience','demos','coding','systems','contact'];
const objectLabels=['','Projects','Skills','Experience','Lab demos','Coding','System design','Contact'];
const objectHint=document.getElementById('objectHint');
let hovered=0,hoverTimer=null,hoverPoint=null;
const focuses={projects:[.55,1.9,-2.3],skills:[-3.05,1.8,-2.5],experience:[2.9,3.0,-3.4],demos:[-2.7,1.3,.8],coding:[2.7,1.5,1.3],systems:[-4.0,2.7,.3],contact:[-2.57,1.15,2.38]};
function matrixMul(a,b){const out=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];out[c*4+r]=v;}return out}
function lookAt(eye,at){const z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
function ortho(r,t,near=1,far=50){return new Float32Array([1/r,0,0,0,0,1/t,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1])}
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov*.5);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
const lightVP=matrixMul(ortho(8.0,7.5,1,36),lookAt([8.64,17.38,11.88],[0,1,0]));
// A single static shadow depth pass is cached, then sampled with nine taps for soft shadows.
const shadowRes=Math.min(1536,gl.getParameter(gl.MAX_TEXTURE_SIZE)||1024),shadowTexture=gl.createTexture(),framebuffer=gl.createFramebuffer(),depthBuffer=gl.createRenderbuffer();
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,shadowRes,shadowRes,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowTexture,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,shadowRes,shadowRes);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer);const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
gl.uniformMatrix4fv(lightLoc,false,lightVP);gl.uniform1f(resLoc,shadowRes);gl.uniform1i(shadowLoc,0);
if(shadows){gl.bindTexture(gl.TEXTURE_2D,null);gl.viewport(0,0,shadowRes,shadowRes);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(passLoc,2);gl.uniformMatrix4fv(vpLoc,false,lightVP);gl.uniform1f(enableShadowLoc,0);gl.drawArrays(gl.TRIANGLES,0,count)}
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.clearColor(0,0,0,0);gl.uniform1f(enableShadowLoc,shadows?1:0);
const roomBounds=[];
for(const x of [-4.7,4.7])for(const z of [-3.95,3.95])roomBounds.push([x,-.51,z],[x,.08,z]);
for(const x of [-4.65,4.65])roomBounds.push([x,4.72,-3.85]);
roomBounds.push([-4.66,4.72,3.75],[-4.66,4.72,-3.75]);
function camera(){
 let aspect=w/h,dist=23;
 let direction=[Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)];
 let centerEye=add(baseTarget,mul(direction,dist)),basis=lookAt(centerEye,baseTarget);
 let need=0;
 for(const p of roomBounds){
  let x=basis[0]*p[0]+basis[4]*p[1]+basis[8]*p[2]+basis[12],y=basis[1]*p[0]+basis[5]*p[1]+basis[9]*p[2]+basis[13],z=-(basis[2]*p[0]+basis[6]*p[1]+basis[10]*p[2]+basis[14]);
  need=Math.max(need,Math.abs(x)*dist/(z*aspect),Math.abs(y)*dist/z);
 }
 // Leave enough view space for the title, controls and a comfortable border.
 let margin=aspect<.9?1.10:aspect<1.35?1.075:1.065;
 let half=need*margin/zoom,fov=2*Math.atan(half/dist);
 eye=add(target,mul(direction,dist));vp=matrixMul(perspective(fov,aspect,.5,55),lookAt(eye,target));
}
// Pencil compositor. Two live 3D buffers supply material colors, depth and normals.
// The visible paper grain, variable-width graphite contours and hatching are
// calculated from those buffers on the GPU; the original object-ID pass is unchanged.
const pencilVS=`attribute vec2 aScreen; varying vec2 uv;void main(){uv=aScreen*.5+.5;gl_Position=vec4(aScreen,0.,1.);}`;
const pencilFS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uColor,uGeometry;uniform vec2 uTexel;uniform float uDpr,uPaperDay,uHasHover;
varying vec2 uv;
float grey(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rnd(vec2 p){p=mod(p,vec2(149.,131.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);vec2 t=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),t.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.,1.)),t.x),t.y);}
// The upper half of the geometry alpha channel marks the hovered object.
float hoverMask(vec4 g){return step(.5,g.a);}
float geometryDepth(vec4 g){return (g.a-.5*hoverMask(g))/.48;}
float contour(vec4 c,vec4 d,vec4 a,vec4 b){
 float boundary=abs(c.a-d.a);
 float both=step(.01,min(c.a,d.a));
 float normalEdge=length(a.rgb-b.rgb);
 float depthEdge=abs(geometryDepth(a)-geometryDepth(b));
 float colorEdge=length(c.rgb-d.rgb);
 return max(boundary,max(smoothstep(.10,.52,normalEdge),max(smoothstep(.012,.062,depthEdge),smoothstep(.09,.45,colorEdge)*.77))*both);
}
float hatch(vec2 p,vec2 direction,float spacing,float width){
 float waviness=(grain(p*.095)-.5)*.62;
 float wave=abs(fract((dot(p,direction)+waviness)/spacing)-.5)*spacing;
 return (1.-smoothstep(width*.48,width+.38,wave))*(.42+.58*grain(p*vec2(.35,.65)));
}
void main(){
 vec4 c=texture2D(uColor,uv),g=texture2D(uGeometry,uv);
 vec2 p=gl_FragCoord.xy/max(uDpr,1.);
 float drift=(grain(p*.14)-.5)*.33;
 vec2 dx=vec2(uTexel.x*max(uDpr,1.)*(.85+drift),0.),dy=vec2(0.,uTexel.y*max(uDpr,1.)*(.85-drift));
 vec4 l=texture2D(uColor,uv-dx),r=texture2D(uColor,uv+dx),t=texture2D(uColor,uv+dy),b=texture2D(uColor,uv-dy);
 vec4 lg=texture2D(uGeometry,uv-dx),rg=texture2D(uGeometry,uv+dx),tg=texture2D(uGeometry,uv+dy),bg=texture2D(uGeometry,uv-dy);
 float edge=max(max(contour(c,l,g,lg),contour(c,r,g,rg)),max(contour(c,t,g,tg),contour(c,b,g,bg)));
 float silhouette=max(max(l.a,r.a),max(t.a,b.a));
 // Keep the highlight on the actual visible mesh, even as the camera moves.
 float selected=0.,boundary=0.,outside=0.;
 if(uHasHover>.5){
 selected=hoverMask(g);
 float nearSelected=max(max(hoverMask(lg),hoverMask(rg)),max(hoverMask(tg),hoverMask(bg)));
 float farSelected=max(max(hoverMask(texture2D(uGeometry,uv-dx*2.2)),hoverMask(texture2D(uGeometry,uv+dx*2.2))),max(hoverMask(texture2D(uGeometry,uv-dy*2.2)),hoverMask(texture2D(uGeometry,uv+dy*2.2))));
 boundary=max(max(abs(selected-hoverMask(lg)),abs(selected-hoverMask(rg))),max(abs(selected-hoverMask(tg)),abs(selected-hoverMask(bg))));
 outside=(1.-selected)*max(nearSelected,farSelected*.56);
 }
 vec3 hoverInk=mix(vec3(.29,.82,.77),vec3(.10,.39,.43),uPaperDay);
 if(c.a<.01){float a=max(silhouette*edge*.38,outside*.88);gl_FragColor=vec4(mix(vec3(.18,.16,.14),hoverInk,outside),a);return;}
 float lum=grey(c.rgb);
 float shade=clamp(1.-lum,0.,1.);
 float grit=grain(p*1.25),tooth=rnd(floor(p*1.7));
 vec3 paper=mix(vec3(.969,.945,.889),vec3(.989,.974,.936),uPaperDay);
 vec3 graphite=vec3(.20,.19,.17);
 // A full-color illustrated 3D finish, with only a faint colored-pencil wash.
 vec3 pigment=clamp(vec3(lum)+(c.rgb-vec3(lum))*1.36,0.,1.);
 vec3 wash=mix(pigment,paper,.12+.06*shade);
 float strokes=hatch(p,vec2(.68,.74),5.1,.51)*smoothstep(.17,.76,shade)*.13;
 strokes+=hatch(p,vec2(-.77,.64),6.4,.46)*smoothstep(.47,.92,shade)*.12;
 strokes+=hatch(p,vec2(.95,.31),3.6,.3)*smoothstep(.72,.96,shade)*.07;
 wash=mix(wash,graphite,clamp(strokes,0.,.26));
 wash-=vec3((grit-.5)*.017+(tooth-.5)*.012)*(.5+shade);
 // Vary carbon deposition along edges to avoid a sterile vector outline.
 float ink=edge*(.20+.16*grain(p*.72));
 wash=mix(wash,graphite,clamp(ink,0.,.38));
 // A light teal pencil wash and a slightly thicker ink contour mark interactivity.
 wash=mix(wash,vec3(.73,.91,.88),selected*.11);
 wash=mix(wash,hoverInk,clamp(max(boundary*.87,outside*.79),0.,.92));
 gl_FragColor=vec4(clamp(wash,0.,1.),c.a);
}`;
const pencilProgram=gl.createProgram();gl.attachShader(pencilProgram,shader(gl.VERTEX_SHADER,pencilVS));gl.attachShader(pencilProgram,shader(gl.FRAGMENT_SHADER,pencilFS));gl.linkProgram(pencilProgram);if(!gl.getProgramParameter(pencilProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pencilProgram));
const screenLoc=gl.getAttribLocation(pencilProgram,'aScreen'),screenBuffer=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const pencilUn={color:gl.getUniformLocation(pencilProgram,'uColor'),geometry:gl.getUniformLocation(pencilProgram,'uGeometry'),texel:gl.getUniformLocation(pencilProgram,'uTexel'),dpr:gl.getUniformLocation(pencilProgram,'uDpr'),day:gl.getUniformLocation(pencilProgram,'uPaperDay'),hover:gl.getUniformLocation(pencilProgram,'uHasHover')};
const pencilFbo=gl.createFramebuffer(),pencilColor=gl.createTexture(),pencilGeometry=gl.createTexture(),pencilDepth=gl.createRenderbuffer();
let pencilW=0,pencilH=0,pencilReady=false;
function preparePencil(){
 const cw=canvas.width,ch=canvas.height;
 if(cw===pencilW&&ch===pencilH)return pencilReady;
 pencilW=cw;pencilH=ch;pencilReady=false;
 if(cw>gl.getParameter(gl.MAX_TEXTURE_SIZE)||ch>gl.getParameter(gl.MAX_TEXTURE_SIZE))return false;
 gl.activeTexture(gl.TEXTURE1);
 for(const tex of [pencilColor,pencilGeometry]){gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cw,ch,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,pencilFbo);gl.bindRenderbuffer(gl.RENDERBUFFER,pencilDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,cw,ch);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,pencilDepth);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pencilColor,0);
 pencilReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);return pencilReady;
}
function render(picking=false){
 camera();bindScene();gl.enable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
 const usePencil=!picking&&preparePencil();
 gl.activeTexture(gl.TEXTURE0);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,usePencil?pencilFbo:null);
 if(usePencil)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pencilColor,0);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(vpLoc,false,vp);gl.uniform3fv(eyeLoc,eye);gl.uniform1f(dayLoc,day);gl.uniform1f(hoverLoc,hovered);gl.uniform1f(passLoc,picking?1:0);gl.drawArrays(gl.TRIANGLES,0,count);
 if(!usePencil)return;
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pencilGeometry,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(passLoc,3);gl.drawArrays(gl.TRIANGLES,0,count);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);for(const [loc] of sceneAttributes)gl.disableVertexAttribArray(loc);
 gl.useProgram(pencilProgram);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.enableVertexAttribArray(screenLoc);gl.vertexAttribPointer(screenLoc,2,gl.FLOAT,false,0,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pencilColor);gl.uniform1i(pencilUn.color,1);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pencilGeometry);gl.uniform1i(pencilUn.geometry,2);
 gl.uniform2f(pencilUn.texel,1/canvas.width,1/canvas.height);gl.uniform1f(pencilUn.dpr,canvas.width/w);gl.uniform1f(pencilUn.day,day);gl.uniform1f(pencilUn.hover,hovered?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.disableVertexAttribArray(screenLoc);
 // Avoid sampling a target texture during a subsequent framebuffer draw.
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
}
function resize(){let rect=stage.getBoundingClientRect();if(rect.width<1||rect.height<1)return;w=rect.width;h=rect.height;let dpr=Math.min(window.devicePixelRatio||1,1.75);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true;frame()}
function frame(){if(raf)return;raf=requestAnimationFrame(tick)}
function tick(){raf=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let a=reduced?1:.15;let diff=Math.abs(goalZoom-zoom)+Math.abs(goalYaw-yaw)+Math.abs(goalPitch-pitch)+Math.hypot(...sub(goalTarget,target));if(diff>.001){zoom+=(goalZoom-zoom)*a;yaw+=(goalYaw-yaw)*a;pitch+=(goalPitch-pitch)*a;target=target.map((x,i)=>x+(goalTarget[i]-x)*a);dirty=true;frame()}if(dirty){render();dirty=false}}
function setHover(id,e){
 hovered=ids[id]?id:0;canvas.style.cursor=hovered?'pointer':'grab';
 objectHint.hidden=!hovered;
 if(!hovered||!e)return;
 objectHint.textContent=objectLabels[hovered];
 const rect=stage.getBoundingClientRect(),tw=objectHint.offsetWidth,th=objectHint.offsetHeight;
 const x=e.clientX-rect.left,y=e.clientY-rect.top;
 objectHint.style.left=Math.max(8,Math.min(rect.width-tw-8,x+16))+'px';
 objectHint.style.top=Math.max(8,Math.min(rect.height-th-8,y+18))+'px';
}
function clearHover(){
 if(hoverTimer!==null)clearTimeout(hoverTimer);
 hoverTimer=null;hoverPoint=null;
 const hadHover=hovered;setHover(0);
 if(hadHover){dirty=true;frame()}
}
function pick(e,updateHover=false){
 let rect=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width),y=Math.floor((rect.bottom-e.clientY)*canvas.height/rect.height);
 if(x<0||y<0||x>=canvas.width||y>=canvas.height){if(updateHover)clearHover();return 0}
 render(true);const pixel=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 if(updateHover)setHover(pixel[0],e);
 render();return pixel[0]
}
function queueHover(e){
 hoverPoint={clientX:e.clientX,clientY:e.clientY};
 // Retain the last pointer point even if the mouse stops between sampling frames.
 if(hoverTimer!==null)return;
 hoverTimer=setTimeout(()=>{hoverTimer=null;if(hoverPoint&&!drag)pick(hoverPoint,true)},50);
}
let drag=null;
canvas.addEventListener('pointerdown',e=>{clearHover();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,beginX:e.clientX,beginY:e.clientY,moved:false};canvas.classList.add('dragging')});
canvas.addEventListener('pointermove',e=>{if(drag){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.beginX,e.clientY-drag.beginY)>4)drag.moved=true;if(drag.moved){goalYaw=Math.max(.13,Math.min(1.28,goalYaw-dx*.005));goalPitch=Math.max(.26,Math.min(.88,goalPitch+dy*.0045));drag.x=e.clientX;drag.y=e.clientY;dirty=true;frame()}}else if(e.pointerType==='mouse'||e.pointerType==='pen'){queueHover(e)}});
canvas.addEventListener('pointerleave',clearHover);
canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved){let v=pick(e);if(ids[v])window.openSection(ids[v])}drag=null;canvas.classList.remove('dragging')});canvas.addEventListener('pointercancel',()=>{clearHover();drag=null;canvas.classList.remove('dragging')});
canvas.addEventListener('wheel',e=>{e.preventDefault();clearHover();goalZoom=Math.max(.77,Math.min(1.85,goalZoom-e.deltaY*.0012));frame()},{passive:false});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();clearHover();if(e.key==='ArrowLeft')goalYaw=Math.min(1.28,goalYaw+.09);if(e.key==='ArrowRight')goalYaw=Math.max(.13,goalYaw-.09);if(e.key==='ArrowUp')goalPitch=Math.min(.88,goalPitch+.07);if(e.key==='ArrowDown')goalPitch=Math.max(.26,goalPitch-.07);if(e.key==='+')goalZoom=Math.min(1.85,goalZoom+.12);if(e.key==='-')goalZoom=Math.max(.77,goalZoom-.12);frame()}});
document.getElementById('zoomIn').onclick=()=>{clearHover();goalZoom=Math.min(1.85,goalZoom+.15);frame()};document.getElementById('zoomOut').onclick=()=>{clearHover();goalZoom=Math.max(.77,goalZoom-.15);frame()};document.getElementById('resetView').onclick=()=>{clearHover();goalZoom=1;goalYaw=.66;goalPitch=.34;goalTarget=[...baseTarget];frame()};
window.studioFocus=id=>{if(!focuses[id])return;clearHover();focus=id;goalTarget=focuses[id].map((x,i)=>baseTarget[i]*.50+x*.50);goalZoom=1.14;frame()};window.studioResetFocus=()=>{if(!focus)return;focus=null;goalTarget=[...baseTarget];goalZoom=1;frame()};window.studioLighting=value=>{day=value?1:0;dirty=true;frame()};window.studioResize=resize;
new ResizeObserver(resize).observe(stage);resize();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();clearHover();fallback.hidden=false});
} catch (error) { console.error('Studio renderer:',error);fallback.hidden=false; }
})();
