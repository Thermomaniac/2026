import { shineGlsl } from "./shine.ts";

/**
 * Every shape is seen through one camera, so storm, pieces and labels always agree.
 * Light is worked out in "studio" space: the world after the camera's turn. The set turns, the lamps stay.
 */
export const camera = `
uniform vec3 aim;            // yaw, elevation, distance
uniform vec2 target;         // point the camera looks at
uniform vec4 view;           // scale xy, offset xy
vec3 studio(vec3 p){
  float c=cos(aim.x), s=sin(aim.x);
  p.xy-=target;
  return vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s);
}
vec3 tilt(vec3 p){ float c=cos(aim.y), s=sin(aim.y); return vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); }
vec3 untilt(vec3 p){ float c=cos(aim.y), s=sin(aim.y); return vec3(p.x, p.y*c+p.z*s, p.z*c-p.y*s); }
vec4 place(vec3 v){
  float w=1.-v.z/aim.z;
  return vec4(v.x*view.x+view.z*w, v.y*view.y+view.w*w, 1.0408*w-.1633, w);
}`;

/** The lamps: a chalk key from the upper left, a magenta rake from the right. */
export const KEY = [-0.52, 0.72, 0.46] as const;
export const lamps = `
const vec3 KEY=vec3(-.5199,.7199,.4599);
const vec3 RAKE=vec3(.8944,.1789,.4099);`;

/** The storm as the full picture sees it: colour with coverage, and how far away it is. */
const veil = `
uniform sampler2D stormColor, stormDepth;
uniform vec2 screen;
uniform float stormy;
vec4 veil(float z, out float over){
  vec2 uv=gl_FragCoord.xy/screen;
  vec4 c=texture(stormColor,uv);
  float at=texture(stormDepth,uv).r/max(c.a,.01)*8.-4.;
  over=smoothstep(-.16,.2,at-z);
  return c*over;
}`;

const light = `
uniform highp sampler2DShadow shade;
uniform highp sampler2D shadeRaw;
uniform vec4 lit;            // centre of the lit part of the set, half its width
const vec3 LX=vec3(.6626,0.,.7490), LY=vec3(.5392,.6940,-.4770);
float dither(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
/** Shadows that are sharp where things touch and soft further away. */
float shadow(vec3 p,float bias){
  vec3 q=p-lit.xyz, s=vec3(dot(q,LX),dot(q,LY),0.)/lit.w*.5+.5;
  if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998)))) return 1.;
  s.z=.5-dot(q,KEY)/12.-bias/12.;
  float turn=dither(gl_FragCoord.xy)*6.2832, near=0., seen=0.;
  for(int i=0;i<6;i++){
    float a=float(i)*2.39996+turn, r=sqrt((float(i)+.5)/6.)*.11/lit.w;
    float d=texture(shadeRaw,s.xy+vec2(cos(a),sin(a))*r).r;
    if(d<s.z){ near+=d; seen+=1.; }
  }
  if(seen<.5) return 1.;
  float wide=clamp((s.z-near/seen)*12.*.16,.006,.12)/lit.w*.5, sum=0.;
  for(int i=0;i<TAPS;i++){
    float a=float(i)*2.39996+turn, r=sqrt((float(i)+.5)/float(TAPS))*wide;
    sum+=texture(shade,vec3(s.xy+vec2(cos(a),sin(a))*r,s.z));
  }
  // Light from the room fills shadows that fall a long way.
  return mix(1.,sum/float(TAPS),1./(1.+max(s.z-near/seen,0.)*12.*.3));
}`;

/** One triangle over the whole picture. */
export const wallVertex = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,.9999,1.); }`;

/* ---------- Pieces ---------- */

/** One outline for coins, tiles and slabs: a rounded rectangle whose corners can close into a circle. */
export const outline = `
layout(location=0) in vec2 around;    // direction from the centre
layout(location=1) in vec4 asCoin;    // scale, share of the bevel cut away, height, angle of the surface
layout(location=2) in vec4 asTile;
layout(location=3) in vec4 spot;      // x y z, half width
layout(location=4) in vec4 shape;     // half depth, thickness, corner radius, coin or tile
layout(location=5) in vec4 turned;    // tilt, tilt direction, spin, chance
layout(location=6) in vec4 tone;      // colour, glow
vec3 tip(vec3 p){
  float c=cos(turned.z), s=sin(turned.z);
  p=vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s);
  c=cos(turned.y); s=sin(turned.y);
  float ct=cos(turned.x), st=sin(turned.x);
  vec3 q=vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s);
  q=vec3(q.x*ct-q.y*st, q.x*st+q.y*ct, q.z);
  return vec3(q.x*c-q.z*s, q.y, q.z*c+q.x*s);
}
void build(out vec3 p,out vec3 n,out vec2 flat_){
  float half_=shape.y*.5, r=min(spot.w,shape.x);
  vec4 f=mix(asTile,asCoin,shape.w); f.z=asCoin.z;
  float bevel=mix(min(shape.y*.42,min(r,.11)*.17),min(shape.y*.2,r*.07),shape.w);
  vec2 inner=max(vec2(spot.w,shape.x)-shape.z,0.);
  vec2 edge=(sign(around)*inner+around*(shape.z-bevel*f.y))*f.x;
  // Heights: up to 1 is a share of the thickness, 2 to 3 is down the bevel, 5 is the floor of the recess.
  float up=abs(f.z), sunk=half_-min(half_*.4,r*.075)*shape.w;
  float lift=sign(f.z)*(up<=1.001 ? up*half_ : up<3.001 ? half_-bevel*(up-2.) : sunk);
  p=vec3(edge.x,lift,edge.y);
  n=vec3(around.x*cos(f.w),sin(f.w),around.y*cos(f.w));
  flat_=edge/r;
}`;

export const pieceVertex = `#version 300 es
precision highp float;
${camera}${outline}
out vec3 vAt, vN, vEye;
out vec2 vFlat;
out float vRise, vZ, vUp;
flat out vec3 vX, vY, vTone;
flat out vec4 vInfo;                  // coin, thickness over radius, chance, glow
void main(){
  vec3 p,n; build(p,n,vFlat);
  vUp=1.; vN=n; vRise=p.y/max(shape.y*.5,1e-4);
  vec3 zero=studio(vec3(target,0.));
  vX=studio(tip(vec3(1,0,0))+vec3(target,0.))-zero; vY=studio(tip(vec3(0,1,0))+vec3(target,0.))-zero;
  vAt=studio(tip(p)+spot.xyz);
  vEye=untilt(vec3(0,0,aim.z))-vAt;
  vTone=tone.rgb; vInfo=vec4(shape.w,shape.y/max(spot.w,1e-4),turned.w,tone.a);
  vec3 v=tilt(vAt); vZ=v.z;
  gl_Position=spot.w<1e-4 ? vec4(2.,2.,2.,1.) : place(v);
}`;

/** The same shapes seen from the key lamp, for the shadow map. */
const fromLamp = `
uniform vec4 lit;
const vec3 LX=vec3(.6626,0.,.7490), LY=vec3(.5392,.6940,-.4770), KEY=vec3(-.5199,.7199,.4599);
vec4 lamp(vec3 p){ vec3 q=p-lit.xyz; return vec4(dot(q,LX)/lit.w, dot(q,LY)/lit.w, -dot(q,KEY)/6., 1.); }`;
export const pieceShadowVertex = `#version 300 es
precision highp float;
${camera}${outline}${fromLamp}
void main(){ vec3 p,n; vec2 f; build(p,n,f); gl_Position=spot.w<1e-4 ? vec4(2.,2.,2.,1.) : lamp(studio(tip(p)+spot.xyz)); }`;

const slice = `
layout(location=0) in vec3 position;  // on a pie of radius 1.3 with its foot at zero
layout(location=1) in vec3 normal;
uniform vec4 where;                   // offset, scale
uniform vec2 rise;                    // height and how solid, 0 to 1`;
export const pieVertex = `#version 300 es
precision highp float;
${camera}${slice}
uniform vec4 pieTone;
out vec3 vAt, vN, vEye;
out vec2 vFlat;
uniform float ground;
out float vRise, vZ, vUp;
flat out vec3 vX, vY, vTone;
flat out vec4 vInfo;
void main(){
  vec3 p=position; p.y*=rise.x; vUp=p.y*where.w+where.y-ground;
  vN=normal; vFlat=position.xz/1.3; vRise=position.y/.42*2.-1.;
  vec3 zero=studio(vec3(target,0.));
  vX=studio(vec3(1,0,0)+vec3(target,0.))-zero; vY=vec3(0,1,0);
  vAt=studio(p*where.w+where.xyz);
  vEye=untilt(vec3(0,0,aim.z))-vAt;
  vTone=pieTone.rgb; vInfo=vec4(2.,.32,.5,pieTone.a);
  vec3 v=tilt(vAt); vZ=v.z;
  gl_Position=place(v);
}`;
export const pieShadowVertex = `#version 300 es
precision highp float;
${camera}${slice}${fromLamp}
void main(){ vec3 p=position; p.y*=rise.x; gl_Position=lamp(studio(p*where.w+where.xyz)); }`;
export const emptyFragment = `#version 300 es
void main(){}`;
/** A slice that is half gone lets half of the light through, a pixel at a time. The soft edge of every shadow smooths that out. */
export const pieShadowFragment = `#version 300 es
precision highp float;
uniform vec2 rise;
void main(){ if(rise.y<.995&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=rise.y*rise.y) discard; }`;

/**
 * What a coin has struck into it, as height over the face: a ring of beads, a band of engine
 * turning, and the storm's mark in the middle. Lines too fine for the pixel fade out before they shimmer.
 */
export const relief = `
const float TAU=6.28318;
float keep(float size,float px){ return 1.-smoothstep(size*.3,size*.95,px); }
float struck(vec2 p,float px,bool grand){
  float r=length(p), a=atan(p.y,p.x), h=0.;
  float many=grand?132.:46., at=grand?.865:.735, size=grand?.0145:.032;
  float cell=(fract(a/TAU*many)-.5)*TAU*at/many;
  float bead=1.-dot(vec2(cell,r-at),vec2(cell,r-at))/(size*size);
  h+=sqrt(max(bead,0.))*size*.8*keep(size,px);
  // Rosettes, as cut by an engraver's lathe.
  float lo=grand?.52:.5, hi=grand?.82:.675, band=smoothstep(lo,lo+.012,r)*smoothstep(hi,hi-.012,r);
  float petals=grand?36.:18., pitch=grand?.0205:.036;
  float w=(r-lo)/pitch;
  float lines=sin(TAU*(w+.42*sin(a*petals)))+sin(TAU*(w-.42*sin(a*petals)));
  h+=band*lines*pitch*.075*keep(pitch*.5,px);
  h+=(smoothstep(.012,.0,abs(r-lo+.022)-.004)+(grand?smoothstep(.01,.0,abs(r-hi-.012)-.003):0.))*.009*keep(.02,px);
  // Two arms winding into the eye.
  float in_=lo-.055, arm=abs(fract((a+3.1*log(r+.035)*1.6)/TAU*2.)-.5)*2.;
  float body=smoothstep(.78,.42,arm+.55*smoothstep(in_*.55,in_,r))*smoothstep(in_,in_*.86,r)*smoothstep(.045,.075,r);
  float eye=smoothstep(.06,.03,r);
  h+=max(body,eye)*(grand?.018:.03)*keep(.09,px);
  return h;
}`;

export const material = `
const float PI=3.14159265;
/** A pale room with two soft boxes and a magenta one, which the metal reflects. */
vec3 room(vec3 d,float rough){
  float b=.05+rough*.5;
  float sky=smoothstep(-.5-rough*.5,.9,d.y);
  vec3 c=mix(vec3(.045,.075,.065),vec3(.62,.72,.67),sky);
  float box=smoothstep(.5+b,.5-b,abs(dot(d,vec3(.66,0.,.75))+.05))*smoothstep(.42-b,.42+b,dot(d,vec3(-.52,.72,.46)));
  float strip=smoothstep(.13+b*.5,.13-b*.5,abs(d.x-.45))*smoothstep(-.1-b,.3+b,d.y)*step(-.4,d.z);
  float rake=smoothstep(.72-b,.86+b*.5,dot(d,RAKE));
  return c+vec3(2.1,2.15,2.05)*box/(1.+rough*1.2)+vec3(1.1,1.2,1.15)*strip*(1.-rough*.6)+vec3(1.5,.06,.62)*rake*.8;
}
float ggx(float nh,float a){ float d=nh*nh*(a*a-1.)+1.; return a*a/(PI*d*d); }
/** Highlights on turned metal stretch across the grain. */
float brushed(vec3 h,vec3 n,vec3 t,float along,float over){
  vec3 b=cross(n,t);
  float x=dot(h,t)/along, y=dot(h,b)/over, z=dot(h,n), d=x*x+y*y+z*z;
  return 1./(PI*along*over*d*d);
}
float geo(float nl,float nv,float a){ float k=a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
vec3 finish(vec3 c){ return pow(c/(1.+c*.22),vec3(1./2.2)); }`;

export const pieceFragment = (taps: number) => `#version 300 es
precision highp float;
#define TAPS ${taps}
in vec3 vAt, vN, vEye;
in vec2 vFlat;
in float vRise, vZ, vUp;
flat in vec3 vX, vY, vTone;
flat in vec4 vInfo;
uniform float ground, blush, solid;    // solid: 1, or less for a slice that is sinking into the ground
${lamps}${light}${veil}${relief}${material}
out vec4 color;
void main(){
  bool grand=vInfo.x>1.5;
  float coin=min(vInfo.x,1.), r=length(vFlat), a=atan(vFlat.y,vFlat.x);
  float px=max(length(dFdx(vFlat)),length(dFdy(vFlat)));
  vec3 n=normalize(vN);
  float face=smoothstep(.75,.95,abs(n.y)), side=smoothstep(.75,.4,abs(n.y)), flip=n.y<0.?-1.:1.;
  float cut=grand?side*smoothstep(.93,.8,r):0.;
  float worn=vInfo.z, dig=0.;
  if(coin>.02&&face>0.&&(grand||r<.8)){
    float e=max(px*.6,.0035);
    vec2 p=vec2(vFlat.x*flip,vFlat.y);
    float h=struck(p,px,grand), hx=struck(p+vec2(e,0),px,grand), hz=struck(p+vec2(0,e),px,grand);
    vec2 g=vec2((hx-h)*flip,hz-h)/e*face*coin*(grand?1.15:1.2)*(1.-.35*worn);
    n=normalize(n-vec3(g.x,0.,g.y)*1.0);
    dig=clamp(1.-h*(grand?55.:32.),0.,1.)*face*coin*keep(.06,px);
  }
  // Faces are struck very slightly domed, so light slides across them.
  n=normalize(n+vec3(vFlat.x,0.,vFlat.y)*face*coin*(grand?.2:.1));
  // The reeded edge.
  float reeds=grand?260.:84., fine=TAU/reeds;
  if(coin>.02&&cut<.5){
    float wave=sin(a*reeds)*side*coin*keep(fine*.6,px*1.1)*smoothstep(1.,.86,abs(vRise));
    n=normalize(n+vec3(-sin(a),0.,cos(a))*wave*.55);
  }
  // Fine lines left by the saw, on the cut faces of the pie.
  if(cut>0.) n=normalize(n+vec3(0.,sin(vRise*70.)*.07*keep(.02,px),0.)*cut);

  vec3 X=normalize(vX), Y=normalize(vY), Z=cross(X,Y);
  vec3 N=normalize(X*n.x+Y*n.y+Z*n.z), T=normalize(X*-sin(a)+Z*cos(a)+1e-4), V=normalize(vEye);
  float nv=max(dot(N,V),.03);
  float rough=mix(.42,.27+.12*worn,coin), alpha=rough*rough, metal=coin*.82;
  vec3 base=vTone*(1.+(worn-.5)*.16);
  vec3 f0=mix(vec3(.045),mix(pow(base,vec3(.66)),vec3(dot(pow(base,vec3(.66)),vec3(.3,.6,.1))),.28)*.9+.015,metal);
  // Old green stays in the low places.
  base=mix(base,base*.45,dig*.8); f0*=1.-dig*.55;

  float lit_=shadow(vAt+N*.012,.012);
  // Stacked coins shade each other where they meet, and everything darkens near the floor.
  float seam=1.-(grand?0.:.62)*side*coin*smoothstep(.45,1.,abs(vRise))*step(.98,Y.y);
  float low=mix(1.,smoothstep(-.12,.3,vAt.y-ground),.42*(1.-max(N.y,0.)));
  float open=seam*low*(1.-.35*dig);

  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 L=i==0?KEY:RAKE, power=i==0?vec3(3.5,3.5,3.35)*lit_:vec3(1.5,.32,.85)*mix(.35,1.,lit_);
    vec3 H=normalize(L+V);
    float nl=max(dot(N,L),0.), nh=max(dot(N,H),0.);
    vec3 F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);
    float D=mix(ggx(nh,alpha),brushed(H,N,T,alpha*2.4,alpha*.75),coin*face);
    c+=power*nl*(base*(1.-metal*.75)*(1.-F)/PI+F*min(D,9.)*geo(nl,nv,alpha));
  }
  vec3 bounce=reflect(-V,N), pinks=mix(vec3(1.),vec3(1.12,.93,1.),blush*smoothstep(.5,-.4,bounce.y));
  vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  c+=(base*(1.-metal*.6)*room(N,1.)*.5+F*room(bounce,rough)*pinks*mix(.55,1.,lit_))*open;
  // A piece under the pointer catches the light.
  c+=vInfo.w*(base*.55+F*.5+pow(1.-nv,3.)*.6);

  vec3 out_=finish(c);
  if(stormy>.01){ float over; vec4 s=veil(vZ,over); out_=out_*(1.-s.a)+s.rgb; }
  // What is under the ground is gone, and the light goes with the shape: colour and coverage fade as one, so no dark rim can show.
  float left=solid<1.?solid*smoothstep(0.,max(fwidth(vUp),1e-4),vUp):1.;
  color=vec4(out_*left,left);
}`;

/* ---------- Floor ---------- */

export const floorVertex = `#version 300 es
precision highp float;
${camera}
uniform float ground;
out vec3 vAt, vWorld;
void main(){
  vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vWorld=vec3(p.x*7.,ground,p.y*5.5);
  vAt=studio(vWorld);
  gl_Position=place(tilt(vAt));
}`;

/** Only shadow and spilled light are drawn. The page itself is the floor. */
export const floorFragment = (taps: number, spine: string) => `#version 300 es
precision highp float;
#define TAPS ${taps}
in vec3 vAt, vWorld;
uniform float ground, dark, stormy, blush;
uniform vec4 aim2;           // yaw, reach, clock, 0
${lamps}${light}${spine}
out vec4 color;
void main(){
  float far=smoothstep(4.6,2.2,length(vWorld.xz*vec2(.86,1.)));
  if(far<=0.) discard;
  float s=(1.-shadow(vAt+vec3(0,.004,0),.004))*.34;
  vec3 pink=vec3(0.); float glow=0.;
  if(stormy>.01){
    // The funnel's shadow: a row of soft blobs, sliding away from the key lamp with height.
    float c=cos(aim2.x), n=sin(aim2.x), left=1.;
    vec2 away=vec2(-KEY.x*c+KEY.z*n,-KEY.z*c-KEY.x*n)/KEY.y;
    for(int i=0;i<9;i++){
      float h=(float(i)+.3)/9.; if(h<1.-aim2.y) continue;
      vec2 d=vWorld.xz-spine(h,aim2.z)-away*h*1.15;
      float r=funnel(h)*1.25+.1+h*.35;
      left*=1.-.3*exp(-dot(d,d)/(r*r))*(1.-h*.45);
    }
    vec2 d=vWorld.xz-spine(0.,aim2.z);
    s=max(s,(1.-left)*.62*stormy)+.24*exp(-dot(d,d)*3.2)*stormy*aim2.y;
    vec2 to=vec2(c,n); float along=dot(d,to), over=dot(d,vec2(-to.y,to.x));
    glow=smoothstep(-.1,.7,along)*exp(-along*along*.5-over*over*2.6)*.3*stormy*aim2.y;
  }
  s*=far; glow*=far;
  float noise=(dither(gl_FragCoord.xy)-.5)/170.;
  // Shadows take after the ground they fall on: green on the pale page, a light plum on blush.
  vec3 ink=mix(mix(vec3(.055,.16,.135),vec3(.30,.09,.20),blush),vec3(.01,.035,.03),dark);
  s=clamp(s*(1.+dark*.9)*(1.-.3*blush)+noise*step(.004,s),0.,.8);
  color=vec4(ink*s+vec3(.80,.10,.52)*glow*.55,s+glow*.55*(1.-s));
}`;

/* ---------- Dust ---------- */

export const dustVertex = (spine: string) => `#version 300 es
precision highp float;
${camera}${spine}
layout(location=0) in vec4 spot;      // x y z, speed x
layout(location=1) in vec4 more;      // speed y z, size, light
uniform vec4 wind;                    // clock, bend x z, strength
uniform vec2 trail;                   // how far the foot of the storm drags behind
uniform vec2 screen;
out vec2 vAcross;
out float vAlpha, vLight, vZ;
void main(){
  float h=spot.y/3.4;
  vec3 p=spot.xyz, move=vec3(spot.w,more.xy);
  p.xz+=spine(h,wind.x)+wind.yz*h*h+trail*length(p.xz)*exp(-h*7.);
  vec3 a=tilt(studio(p)), b=tilt(studio(p-move*.03));
  vec4 A=place(a), B=place(b);
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1), line=(A.xy/A.w-B.xy/B.w)*screen;
  float far=length(line);
  vec2 t=far>1e-4?line/far:vec2(1,0), n=vec2(-t.y,t.x);
  float size=more.z*.0075*view.y*screen.y/A.w, thick=max(size,1.3);
  vec2 at=mix(B.xy/B.w,A.xy/A.w,q.x)+((q.x*2.-1.)*t+(q.y*2.-1.)*n)*thick/screen;
  vAcross=q*2.-1.; vZ=a.z; vLight=more.w;
  // A grain smaller than a pixel is drawn one pixel wide and fainter.
  vAlpha=wind.w*min(1.,size/thick)*thick/(thick+far*.5)*smoothstep(0.,.03,h)*smoothstep(1.,.75,h);
  gl_Position=vec4(at*A.w,A.zw);
}`;

export const dustFragment = `#version 300 es
precision highp float;
in vec2 vAcross;
in float vAlpha, vLight, vZ;
uniform float dark;
${veil}
out vec4 color;
void main(){
  float a=vAlpha*smoothstep(1.,.35,abs(vAcross.y))*smoothstep(1.,.6,abs(vAcross.x));
  if(stormy>.01){ float over; a*=1.-veil(vZ,over).a; }
  vec3 c=vLight>.93?vec3(.72,.06,.46):vLight>.6?vec3(.86,.91,.88):mix(vec3(.12,.29,.25),vec3(.55,.67,.61),max(dark,vLight));
  color=vec4(c*a,a);
}`;

/** Lays the storm over the page, pixel for pixel. */
export const layFragment = `#version 300 es
precision highp float;
uniform sampler2D stormColor;
out vec4 color;
void main(){ color=texelFetch(stormColor,ivec2(gl_FragCoord.xy),0); }`;

/* ---------- The year ---------- */

/**
 * The digits, cut into pieces. A piece in place is drawn flat and exact, pixel for pixel from its print. A piece that let go
 * flies round the funnel: with the wind, up, and in, until the body of the storm closes over it.
 */
export const yearVertex = (spine: string) => `#version 300 es
precision highp float;
${camera}${spine}
layout(location=0) in vec4 spot;      // the corner, and the middle of its piece
layout(location=1) in vec4 part;      // front or back, piece or dust, digit, number of the piece
layout(location=2) in vec4 luck;      // two chances of the slab, two of its own
uniform highp sampler2D broken;       // seconds since it let go, how loose it is, where the storm stood, how long it flies
uniform vec4 boxes[4], turns[4], cuts[4]; // left, top, height, how much shows; the way it leaves; place in the print
uniform vec4 paper;                   // page size, print pixels per page pixel, how far in front the digits stand
uniform vec4 wind;                    // clock, bend x z, beat
uniform float loose_;                 // 0 draws what stands, 1 what flies
out vec2 vCut, vOn;                   // place in the print, and on the whole year in heights of a digit
flat out vec2 vRoot, vRoom;
flat out vec3 vLife;                  // how far it has flown, dust, how much of the digit still shows
out vec3 vAt;
out float vZ;
vec2 onPage(int d,vec2 p){ vec2 q=boxes[d].xy+p*boxes[d].z; vec4 t=turns[d]; return vec2(q.x*t.z-q.y*t.w,q.x*t.w+q.y*t.z)+t.xy; }
vec2 onScreen(vec2 q){ return vec2(q.x/paper.x*2.-1.,1.-q.y/paper.y*2.); }
vec3 world(vec3 v){ float c=cos(aim.x), s=sin(aim.x); v=untilt(v); return vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c)+vec3(target,0.); }
vec3 twist(vec3 v,vec3 axis,float a){ float c=cos(a), s=sin(a); return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c); }
void main(){
  int d=int(part.z+.5), id=int(part.w+.5);
  vec4 now=texelFetch(broken,ivec2(id&63,id>>6),0);
  bool grain=part.y>.5, away=now.x>0.;
  vCut=(boxes[d].xy+spot.xy*boxes[d].z)*paper.z+cuts[d].xy; vRoot=(boxes[d].xy+spot.zw*boxes[d].z)*paper.z+cuts[d].xy; vRoom=cuts[d].zw;
  vOn=(boxes[d].xy-boxes[0].xy)/boxes[0].z+spot.xy;
  vLife=vec3(0.,part.y,boxes[d].w); vAt=vec3(0.); vZ=paper.w;
  gl_Position=vec4(2.,2.,2.,1.);
  if(away!=(loose_>.5)) return;
  // A piece hangs by a thread for a moment. Its dust goes first.
  float age=now.x-(grain?luck.w*.75:.1+.12*luck.z);
  if(grain&&age<=0.) return;
  if(age<=0.){
    // Before it goes it shakes, and the cracks round it open.
    float l=now.y*now.y, a=(luck.z-.5)*.16*l;
    vec2 off=(spot.xy-spot.zw)*(1.-.07*l); off=vec2(off.x*cos(a)-off.y*sin(a),off.x*sin(a)+off.y*cos(a));
    off+=vec2(sin(wind.w*41.+luck.z*60.),cos(wind.w*37.+luck.x*50.))*.0022*l+vec2(-.35,-.6)*.012*l*l*luck.y;
    float w=1.-paper.w/aim.z;
    vec2 n=onScreen(onPage(d,spot.zw+off));
    gl_Position=vec4(n*w,1.0408*w-.1633,w);
    return;
  }
  float life=now.w*(grain?.62+.3*luck.y:1.), k=min(age/life,1.);
  if(k>=1.) return;
  // Back from the page to the place in the world where it broke off.
  float w0=1.-paper.w/aim.z, unit=boxes[d].z*2./paper.x*w0/view.x;
  vec2 n0=onScreen(onPage(d,spot.zw));
  vec3 p=world(vec3((n0-vec2(now.z,view.w))*w0/view.xy,paper.w));
  float h=clamp(p.y/TALL,0.,1.);
  vec2 from=p.xz-spine(h,wind.x)-wind.yz*h*h;
  float r0=length(from), a0=atan(from.y,from.x), own=grain?1.:.35, soft=k*k*(3.-2.*k);
  float up=p.y+(.42+.75*luck.x+(luck.w-.5)*.5*own)*pow(k,1.45)*mix(1.25,.8,h)+.05*own*sin(age*5.+luck.z*40.)*k;
  up=min(up,TALL*.8+.1*luck.x);
  float h1=clamp(up/TALL,0.,1.), core=funnel(h1);
  // In front of the storm or behind it is only a matter of how far round it has come.
  float a=a0+(3.7+2.8*luck.y+(luck.z-.5)*1.3*own)*pow(k,1.55)*(.55+.45*min(1.,.62/r0)+.1*own);
  float r=mix(r0,core*(.35+.3*luck.z),smoothstep(.04,.92,k))*(1.+(.1+.28*luck.x*own)*sin(k*3.1416))+.035*own*sin(age*7.3+luck.w*50.)*soft;
  p=vec3(r*cos(a),up,r*sin(a)); p.xz+=spine(h1,wind.x)+wind.yz*h1*h1;
  // The body is a chip of the digit, as thick as it is small.
  vec3 e=vec3((spot.xy-spot.zw)*vec2(1.,-1.)*unit,-part.x*(grain?0.:.012+.012*luck.z));
  vec3 axis=normalize(vec3(luck.x-.5,luck.y-.5,(luck.z-.5)*.7)+1e-3);
  e=twist(e,axis,(2.2+4.6*luck.z+(grain?9.*luck.w:0.))*pow(age,1.35));
  e*=(1.-smoothstep(.76,1.,k))*mix(1.,.78,soft);
  vec3 v=tilt(studio(p));
  // It starts exactly where it broke off, whatever the storm does meanwhile, and is then taken along.
  float grip=exp(-age*2.6); v+=e;
  vAt=v; vZ=v.z; vLife.x=smoothstep(0.,.45,age);
  gl_Position=place(v); gl_Position.x+=(now.z-view.z)*grip*gl_Position.w;
}`;

export const yearFragment = `#version 300 es
precision highp float;
in vec2 vCut, vOn;
flat in vec2 vRoot, vRoom;
flat in vec3 vLife;
in vec3 vAt;
in float vZ;
uniform sampler2D print;
uniform vec3 inkTone;
uniform vec3 gloss;                   // where the light is, how strong, and the width of a digit, see shine.ts
${lamps}${veil}${shineGlsl}
out vec4 color;
void main(){
  vec2 size=vec2(textureSize(print,0));
  float a=texture(print,(vLife.y>.5?vRoot:vCut)/size).r;
  // Next to this digit's print lies the print of the next.
  if(vCut.x<vRoom.x||vCut.x>vRoom.y) discard;
  vec3 c=mix(inkTone,LIGHT,shine(vOn,gloss.x,gloss.z)*gloss.y);
  if(vLife.x>0.){
    if(a<.3) discard;
    a=smoothstep(.3,.7,a);
    vec3 n=normalize(cross(dFdx(vAt),dFdy(vAt))+1e-9); n*=n.z<0.?-1.:1.;
    float key=max(dot(n,KEY),0.), rake=max(dot(n,RAKE),0.), shine=pow(max(dot(n,normalize(KEY+vec3(0,0,1))),0.),18.);
    vec3 lit=inkTone*(.62+.75*key)+vec3(.20,.27,.25)*shine*.8+vec3(.34,.02,.20)*rake*rake*.55;
    c=mix(c,lit,vLife.x*(vLife.y>.5?.5:1.));
  }
  if(a<.004) discard;
  if(stormy>.01){ float over; vec4 s=veil(vZ,over); c=c*(1.-s.a)+s.rgb; }
  a*=vLife.z;
  color=vec4(c*a,a);
}`;
