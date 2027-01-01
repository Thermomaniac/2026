/**
 * The seven flags as struck coins: how each one falls, wobbles and comes to rest, and how its metal and enamel are lit.
 * They use the mesh, the metal and the lamps of the chart coins. The page is the table they land on.
 */
import { camera, lamps, material, outline, relief } from "./shaders.ts";

/** In the order of the pictures in public/flags/atlas.png, which scripts/bake-flags.ts makes. */
export const FLAGS = ["kuwait", "iraq", "qatar", "bahrain", "iran", "uae", "saudi-arabia"] as const;
export const ATLAS = { src: "/flags/atlas.png", columns: 4, rows: 2, /** Half a cell over the radius of the face. */ bleed: 188 / 180 };
/** Where the metal rim begins, as a share of the coin inside its bevel, and how thick a coin is for its radius. */
export const DISH = 0.93, THICK = 0.6;
/** x y z, radius; half depth, thickness, corner, 1; a quaternion; picture, place of the glint, height over the page, glow. */
export const FLAG = 16;

type Quat = [x: number, y: number, z: number, w: number];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - v) ** 3;
const about = (x: number, y: number, z: number, angle: number): Quat => { const s = Math.sin(angle / 2); return [x * s, y * s, z * s, Math.cos(angle / 2)]; };
const times = ([ax, ay, az, aw]: Quat, [bx, by, bz, bw]: Quat): Quat => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz,
];

/** Seconds: when a coin touches the page, when it lies still, and how much later the next one starts. */
export const TOUCH = 0.44, STILL = 1, STAGGER = 0.07;
/** The page as a table seen from a little below and to the right, so the reeded edge shows under each face. */
const LEAN = 0.37, SIDE = -0.18, HEEL = 0.56;

/** A coin on its way, in radii from its place: along the page, and how far its middle is off it. */
export type Fall = { x: number; y: number; lift: number; size: number; turn: Quat };
/**
 * `time` is in seconds since this coin started. `from` is the side it comes in from, 1 is the right. `gone` is how far it has left again, 0 to 1.
 * It somersaults in, lands on its edge, and rolls round on it lower and faster, like any coin that runs out of energy.
 */
export function fall(time: number, from: 1 | -1, gone: number): Fall {
  const air = clamp(time / TOUCH), ring = clamp((time - TOUCH) / (STILL - TOUCH)), glide = 1 - out(clamp(time / (STILL * 0.86)));
  const heel = time < TOUCH ? HEEL + Math.PI * 2 * (1 - air) : HEEL * (1 - ring) ** 1.45, round = Math.PI * 2 * 1.6 * ring ** 1.35;
  const hop = ring < 0.3 ? Math.sin((ring / 0.3) * Math.PI) * 0.16 : 0, leave = gone * gone;
  // The axis lies in the page. It starts across the way the coin travels, and walks round as the coin does.
  const a = Math.PI / 2 + from * round, tip = about(Math.cos(a), 0, Math.sin(a), -from * (heel + leave * 2.2));
  return {
    x: from * (3.4 * glide - 1.6 * leave), y: 1.7 * glide ** 1.5 + leave * 0.8, size: clamp(time / 0.16) * (1 - leave),
    lift: 2.4 * (1 - air * air) + Math.sin(time < TOUCH ? HEEL : heel) + hop + leave * 1.5, turn: times(tip, about(0, 1, 0, -from * 1.1 * glide)),
  };
}
/** That turn as the scene sees it. `yaw` and `nod` lean the coin towards the pointer. */
export const facing = (turn: Quat, yaw = 0, nod = 0): Quat => times(times(about(0, 1, 0, SIDE + yaw), about(1, 0, 0, Math.PI / 2 - LEAN + nod)), turn);

const turnBy = `
vec3 by(vec4 q,vec3 p){ return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p); }`;

export const flagVertex = `#version 300 es
precision highp float;
${camera}${outline}${turnBy}
out vec3 vAt, vN, vEye;
out vec2 vFlat;
out float vRise;
flat out vec3 vX, vY;
flat out vec4 vInfo;
void main(){
  vec3 p,n; build(p,n,vFlat);
  vN=n; vRise=p.y/max(shape.y*.5,1e-4); vInfo=tone;
  vec3 zero=studio(vec3(target,0.));
  vX=studio(by(turned,vec3(1,0,0))+vec3(target,0.))-zero; vY=studio(by(turned,vec3(0,1,0))+vec3(target,0.))-zero;
  vAt=studio(by(turned,p)+spot.xyz);
  vEye=untilt(vec3(0,0,aim.z))-vAt;
  gl_Position=spot.w<1e-4 ? vec4(2.,2.,2.,1.) : place(tilt(vAt));
}`;

/** Pale metal round hard enamel. The back is struck like every other coin. */
export const flagFragment = `#version 300 es
precision highp float;
in vec3 vAt, vN, vEye;
in vec2 vFlat;
in float vRise;
flat in vec3 vX, vY;
flat in vec4 vInfo;                   // picture, place of the glint, height over the page, glow
uniform sampler2D flags;
${lamps}${relief}${material}
out vec4 color;
const float DISH=${(DISH * 0.93).toFixed(4)};         // the bevel takes 7% of the radius
vec2 cell(vec2 p){
  vec2 at=clamp(p/DISH/${ATLAS.bleed.toFixed(5)},-.995,.995)*.5+.5;
  return (vec2(mod(vInfo.x,${ATLAS.columns}.),floor(vInfo.x/${ATLAS.columns}.))+at)/vec2(${ATLAS.columns}.,${ATLAS.rows}.);
}
void main(){
  float r=length(vFlat), a=atan(vFlat.y,vFlat.x);
  vec2 dx=dFdx(vFlat), dy=dFdy(vFlat);
  float px=max(length(dx),length(dy));
  vec3 n=normalize(vN);
  float face=smoothstep(.75,.95,abs(n.y)), side=smoothstep(.75,.4,abs(n.y))*step(.95,r);
  bool front=vRise>0.;
  float enamel=front?smoothstep(DISH*.997+px*.5,DISH*.997-px*.5,r):0., q=r/DISH;
  vec3 paint=vec3(0.);
  if(enamel>0.){
    // Four looks inside each pixel, each at a sharper size than the chip would pick, so script and points stay crisp.
    paint=(texture(flags,cell(vFlat+dx*.125+dy*.375),-1.).rgb+texture(flags,cell(vFlat-dx*.125-dy*.375),-1.).rgb
      +texture(flags,cell(vFlat+dx*.375-dy*.125),-1.).rgb+texture(flags,cell(vFlat-dx*.375+dy*.125),-1.).rgb)*.25;
    paint=pow(paint,vec3(2.2));
    // Pale parts stand a hair higher than deep ones, so every border catches the light.
    float e=max(px*.8,.009); const vec3 W=vec3(.35,.5,.15);
    float l=dot(texture(flags,cell(vFlat)).rgb,W);
    vec2 g=vec2(dot(texture(flags,cell(vFlat+vec2(e,0))).rgb,W)-l,dot(texture(flags,cell(vFlat+vec2(0,e))).rgb,W)-l);
    // Enamel is poured a little too full: nearly flat in the middle, round where it meets the metal.
    vec2 dome=vFlat*(.2+.55*smoothstep(.72,1.,q));
    n=normalize(mix(n,vec3(dome.x-g.x*.5,1.,dome.y-g.y*.5),enamel));
  }
  if(!front&&face>0.&&r<DISH){
    float e=max(px*.6,.0035), h=struck(vFlat,px,false), hx=struck(vFlat+vec2(e,0),px,false), hz=struck(vFlat+vec2(0,e),px,false);
    n=normalize(n+vec3(hx-h,0.,hz-h)/e*face);
  }
  // The flat of the rim is polished round, so light runs along it.
  if(front&&r>DISH) n=normalize(n+vec3(vFlat.x,0.,vFlat.y)*face*clamp((r-.905)/.025,-.5,1.)*.5);
  const float REEDS=60.;
  float wave=sin(a*REEDS)*side*keep(TAU/REEDS*.6,px)*smoothstep(1.,.86,abs(vRise));
  n=normalize(n+vec3(-sin(a),0.,cos(a))*wave*.95);

  vec3 X=normalize(vX), Y=normalize(vY), Z=cross(X,Y), N=normalize(X*n.x+Y*n.y+Z*n.z), V=normalize(vEye);
  float nv=max(dot(N,V),.03), rough=mix(.24,.1,enamel), alpha=rough*rough;
  const vec3 METAL=vec3(.80,.87,.82);
  vec3 base=mix(METAL*.62,paint,enamel), f0=mix(METAL*.86,vec3(.05),enamel);
  // Grooves between the reeds, and the line where enamel meets metal, hold a little shade.
  float open=(1.-.5*side*(.5-.5*cos(a*REEDS)*keep(TAU/REEDS*.6,px)))*(1.-.22*enamel*smoothstep(.93,1.,q));

  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 L=i==0?KEY:RAKE, power=i==0?vec3(3.5,3.5,3.4):mix(vec3(.8,.3,.52),vec3(.4,.3,.34),enamel), H=normalize(L+V);
    float nl=max(dot(N,L),0.), nh=max(dot(N,H),0.);
    vec3 F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);
    c+=power*nl*(base*(1.-F)/PI+F*min(ggx(nh,max(alpha,.02)),9.)*geo(nl,nv,alpha));
  }
  vec3 bounce=reflect(-V,N), F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 seen=room(bounce,rough);
  // Metal that faces the page mirrors its pale ground.
  seen=mix(seen,vec3(.5,.58,.53),.85*(1.-enamel)*max(smoothstep(.15,-.45,bounce.z),step(r,.9)*.7));
  // Enamel shows the lamps and not the walls, so its colours stay deep.
  vec3 air=room(N,1.);
  air=mix(air,vec3(dot(air,vec3(.3,.5,.2))),enamel*.85);
  c+=(base*air*mix(.5,.42,enamel)+F*mix(seen*.85,max(seen-.75,0.)*.2,enamel))*open;
  float cap=dot(bounce,vec3(-.56,.83,0.));
  c+=enamel*(.3*smoothstep(.86,.89,cap)*smoothstep(1.02,.9,cap)+.05*smoothstep(.5,.95,cap));
  c*=mix(mix(.58,.98,side),.94,enamel);
  // The glint is one more lamp, a tall strip carried past. Face, rim and reeds each bend it their own way.
  float way=dot(bounce,normalize(vec3(.9,-.42,0.)))-vInfo.y, strip=exp(-way*way*160.)+.22*exp(-way*way*14.);
  c+=strip*mix(METAL*1.5,vec3(.62),enamel);
  c+=vInfo.w*(base*.2+F*.3);
  color=vec4(finish(c),1.);
}`;

/** The soft shadow on the page under each coin. It is tight and dark where the coin lies, wide and faint while it is in the air. */
export const flagShadeVertex = `#version 300 es
precision highp float;
${camera}
layout(location=3) in vec4 spot;
layout(location=6) in vec4 tone;
out vec2 vFlat;
flat out float vSoft;
void main(){
  vec2 p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*2.2;
  float up=tone.z/max(spot.w,1e-4);
  vFlat=p; vSoft=min(.14+up*.3,1.1);
  vec3 v=tilt(studio(spot.xyz)); v.z-=tone.z+spot.w*.3;
  v.xy+=(p+vec2(.1,-.17)*(1.+up*1.6))*spot.w;
  gl_Position=spot.w<1e-4 ? vec4(2.,2.,2.,1.) : place(v);
}`;
export const flagShadeFragment = `#version 300 es
precision highp float;
in vec2 vFlat;
flat in float vSoft;
out vec4 color;
void main(){
  float a=.42/(1.+vSoft*1.4)*smoothstep(1.+vSoft,1.-vSoft,length(vFlat));
  color=vec4(vec3(.02,.09,.07)*a,a);
}`;
