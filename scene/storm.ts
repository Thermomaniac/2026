import { camera } from "./shaders.ts";
import { funnel } from "./vortex.ts";

/** The centre line and mean radius, the same as `centre` and `funnel` in vortex.ts. */
export const spine = `
const float TALL=3.4;
float bump(float v){ return exp(-v*v); }
float rampUp(float a,float b,float v){ v=clamp((v-a)/(b-a),0.,1.); return v*v*(3.-2.*v); }
vec2 spine(float h,float t){
  float grow=.3+.7*h;
  return TALL*vec2(
    .125*bump((h-.365)/.135)-.04*bump((h-.66)/.12)-.012+.02*sin(h*4.6-t*.31)*grow,
    .06*bump((h-.25)/.2)-.05*rampUp(.45,.75,h)+.018*sin(h*3.7-t*.23+1.9)*grow);
}
float funnel(float h){ return TALL*(.05+.135*h+.22*rampUp(.6,.85,h)); }`;

/**
 * A block of noise that repeats in every direction, drawn once into a 3D texture.
 * Red: billows. Green: small lumps. Blue: fine grain. Alpha: strands, long one way and thin the other.
 */
export const noiseFragment = `#version 300 es
precision highp float;
uniform float slice;
uniform vec2 screen;
out vec4 color;
vec3 hash(ivec3 p,int s){
  uvec3 q=uvec3(p+ivec3(s*17,s*31,s*7))*uvec3(1597334673u,3812015801u,2798796415u);
  uint n=q.x^q.y^q.z; q=n*uvec3(1597334673u,3812015801u,2798796415u);
  return vec3(q)/4294967295.;
}
ivec3 around(ivec3 p,ivec3 n){ return ((p%n)+n)%n; }
float smoothNoise(vec3 p,ivec3 n,int s){
  p*=vec3(n); ivec3 i=ivec3(floor(p)); vec3 f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.);
  float v=0.;
  for(int k=0;k<8;k++){
    ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);
    vec3 w=mix(1.-u,u,vec3(o)), g=hash(around(i+o,n),s)*2.-1.;
    v+=w.x*w.y*w.z*dot(normalize(g+1e-4),f-vec3(o));
  }
  return v;
}
float cells(vec3 p,int n,int s){
  p*=float(n); ivec3 i=ivec3(floor(p)); vec3 f=fract(p); float d=1.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){
    ivec3 o=ivec3(x,y,z); vec3 q=vec3(o)+hash(around(i+o,ivec3(n)),s)-f; d=min(d,dot(q,q));
  }
  return 1.-sqrt(d);
}
float layers(vec3 p,ivec3 n,int s,int count){ float v=0.,a=.55; for(int k=0;k<count;k++){ v+=a*smoothNoise(p,n,s+k); n*=2; a*=.5; } return v; }
void main(){
  vec3 p=vec3(gl_FragCoord.xy/screen,slice);
  float puff=cells(p,4,1)*.6+cells(p,8,2)*.27+cells(p,16,3)*.13;
  float billow=clamp(layers(p,ivec3(4),4,3)*.75+puff*1.05-.1,0.,1.);
  float lumps=clamp((cells(p,8,5)*.55+cells(p,16,6)*.3+cells(p,32,7)*.15)*1.25-.12,0.,1.);
  float grain=clamp(layers(p,ivec3(8),8,3)*1.5+.5,0.,1.);
  vec3 q=p+.02*vec3(0.,layers(p,ivec3(3),12,2),0.);
  float strands=clamp(layers(q,ivec3(2,12,4),16,3)*1.7+.5,0.,1.);
  color=vec4(billow,lumps,grain,strands);
}`;

/**
 * Draws the storm by walking through its air. Colour in the first target, distance in the second.
 * "whole" does it in one go and needs no other pass. The page splits it in two, which is fast enough for every pixel of the screen:
 * "lamp" is small. It finds where along each ray the air starts and ends, and how much of the lamp gets that deep. All of that is smooth.
 * "air" walks only that short stretch, at full size, so edges, folds and threads are as sharp as the screen.
 */
export const stormFragment = (steps: number, pass: "whole" | "lamp" | "air" = "whole") => `#version 300 es
#define ${pass.toUpperCase()}
// The small pass also counts air too thin to see, so the large one never stops short of a wisp.
#define THIN ${pass === "lamp" ? "0." : ".02"}
precision highp float;
precision highp sampler3D;
${camera}${spine}
uniform vec2 screen;
uniform sampler3D noise;
uniform sampler2D form;      // left half: smooth radius, right half: folds
uniform vec4 clock;          // time, turn of the core, of the ribbons, of the skirt
uniform vec4 state;          // amount, reach, calm, rush
uniform vec2 bend;
uniform vec2 trail;            // how far the dust round the foot drags behind a storm that is being moved
uniform vec3 roll;             // whole: a different nudge every frame, for a picture blended over a few of them
#ifdef LAMP
out vec4 color;                // shade times coverage, nearness of the first air, distance of the last, coverage
#else
uniform sampler2D lamp;
uniform float stride;          // air: how long the steps are, 1 or more
layout(location=0) out vec4 color;
layout(location=1) out vec4 depth;
#endif
const float TAU=6.28318;

vec3 key, rake;

/** Radius and folds of the sculpted model at an angle (in turns) and height. */
vec2 sculpted(float a,float h){
  float u=fract(a); vec2 at=vec2((u*.996+.002)*.5,clamp(h,.004,.996));
  return vec2(textureLod(form,at,0.).r*.5*TALL,(textureLod(form,at+vec2(.5,0.),0.).r-.5)*.07*TALL);
}

/** How thick the air is, and what it is made of: x density, y chalk, z dust, w depth into the folds. */
vec4 air(vec3 p,bool fine){
  float h=p.y/TALL;
  vec2 q=p.xz-spine(h,clock.x)-bend*h*h;
  float rad=length(q), a=atan(q.y,q.x)/TAU;
  float low=1.-state.y, tip_=smoothstep(low-.01,low+.3,h);
  // The cloud above turns more slowly, in heaps. The heaps push its rim up and down, so it has no flat side.
  float a1=a-clock.y/TAU, hh=h; vec2 g_=vec2(0.); vec4 m=vec4(.5);
  if(h>.54){
    float s=sin(clock.w), c=cos(clock.w); g_=vec2(q.x*c+q.y*s,q.y*c-q.x*s);
    m=textureLod(noise,vec3(g_.x*.31+.2,p.y*.42,g_.y*.31),0.);
    hh=h+(m.r-.5)*.17*smoothstep(.54,.72,h);
  }
  float cap=smoothstep(.66,.82,hh);
  vec2 made=sculpted(a1,min(hh,.97));
  float R=made.x*mix(.25,1.,tip_)*(1.-.12*state.w*(1.-cap))*(1.+.45*smoothstep(.34,.02,h));
  float ratio=rad/max(R,.02);
  vec4 o=vec4(0.);

  // The core: folded like rope, with strands running along the folds.
  if(ratio<mix(1.5,1.85,cap)&&h>low-.03){
    vec4 n=textureLod(noise,vec3(a1,h*4.+a1*2.,rad*.55),0.);
    // Up in the cloud the rope is gone, and so is the need to read it.
    vec4 big=cap<.995?textureLod(noise,vec3(a1*2.,h*1.6+a1-clock.x*.008,rad*.4),0.):vec4(.5);
    // Rope: round strands with a sharp groove between them, wound the way the air climbs.
    float rope=abs(sin(3.14159*(7.*a1+h*16.+(big.r-.5)*.7+(n.b-.5)*.2)))*(1.-cap);
    float x=(R*(.88+.24*rope)+made.y*1.6*tip_-rad)/(.11*R+.01)+(n.a-.5)*.9+(big.r-.5)*.6;
    float thread=n.a, hair=0.;
    if(fine){
      vec4 d=cap<.995?textureLod(noise,vec3(a1*3.,h*8.+a1*3.,rad*1.5),0.):vec4(.5), e=textureLod(noise,vec3(a1*2.,h*6.+a1*3.,rad*.8),0.);
      x+=(d.g-.45)*1.5+(d.b-.5)*.8+(e.a-.5)*1.3; thread=mix(n.a,e.a,.55); hair=smoothstep(.5,.72,e.a)*smoothstep(.95,.75,e.a);
    }
    float roof=1., puff=0.;
    if(cap>.005){
      float lobe=textureLod(noise,vec3(g_.x*.4+.6,p.y*.46,g_.y*.4),0.).g;
      puff=mix(m.r,lobe,.65);
      float y=(R*(.62+.95*puff)-rad)/(.13*R)+(n.a-.5)*.4;
      if(fine){ vec4 d=textureLod(noise,vec3(g_.x*.92,p.y*1.15,g_.y*.92),0.); y+=(d.r-.45)*2.+(d.g-.4)*1.4+(d.b-.5)*.9; puff=mix(puff,d.r*.5+d.g*.5,.4); }
      x=mix(x,y,cap); roof=mix(1.,min(.95+.24*(puff-.5)-.1*ratio*ratio,1.05),cap);
    }
    o.x=smoothstep(0.,1.,x)*smoothstep(roof,roof-.07,h)*smoothstep(low-.02,low+.1,h)*mix(36.,30.,cap);
    float crest=clamp(made.y/.05,-1.,1.), strand=smoothstep(.3,.85,rope);
    o.y=clamp(mix(strand*.66+max(crest,0.)*.14+hair*.24,.22+smoothstep(.34,.66,puff)*.6+hair*.12,cap),0.,1.);
    o.w=clamp(mix(1.1-smoothstep(.1,.62,rope)*1.1-crest*.2+(.5-thread)*.8,smoothstep(.6,.3,puff),cap),0.,1.);
  }
  // Torn ribbons that have come loose and circle outside the core.
  if(fine&&ratio>.95&&ratio<2.9&&h>low+.02&&h<.76){
    float a2=a-clock.z/TAU;
    vec4 n=textureLod(noise,vec3(a2,h*1.3+a2,ratio*.16),0.);
    float w=abs(fract(h*2.6+a2+(n.b-.5)*.34)-.5)*2., strip=exp(-w*w*6.5), path=1.66+.95*(n.r-.42);
    // Most of the space around the core has no ribbon in it, which shows before the finer noise is read.
    if(strip*smoothstep(.2,.5,n.g)>.06&&abs(ratio-path)<.52){
    vec4 t=textureLod(noise,vec3(a2*2.,h*4.5+a2*2.,ratio*.5),0.);
    path+=.4*(t.r-.5);
    float band=strip*exp(-pow((ratio-path)/.2,2.));
    float torn=t.a*.4+t.g*.36+t.b*.24;
    vec4 d_=textureLod(noise,vec3(a2*5.,h*10.+a2*5.,ratio*1.1),0.); torn+=(d_.r-.5)*.34;
    float d=band*smoothstep(.2,.5,n.g)*1.6-(1.-torn)*1.02;
    d=max(d,0.)*17.*smoothstep(.72,.5,h)*smoothstep(low+.02,low+.2,h);
    float add=d/(o.x+d+1e-3); o.x+=d; o.y=mix(o.y,.9,add); o.w*=1.-add;
    }
  }
  // Dust thrown up around the foot.
  if(p.y<.95&&state.y>.8){
    vec2 f=p.xz-spine(.02,clock.x); f-=trail*min(length(f),1.2); float s=sin(clock.w), c=cos(clock.w), k=length(f);
    vec2 g=vec2(f.x*c+f.y*s,f.y*c-f.x*s);
    // Swept outward in curls: the further out, the further the pattern lags behind.
    float lag=k*1.4, cl=cos(lag), sl=sin(lag); g=vec2(g.x*cl+g.y*sl,g.y*cl-g.x*sl);
    vec4 n=textureLod(noise,vec3(g.x*.5,p.y*.75-clock.x*.04,g.y*.5),0.);
    float top=.2+.85*n.r*smoothstep(.15,.7,k)*smoothstep(1.35,.7,k)+.1*exp(-k*k*8.);
    float ring=exp(-pow((k-.5)/.4,2.))+.6*exp(-k*k*10.);
    float hold=ring*(1.-smoothstep(top*.25,top,p.y)), d=hold*1.4-(1.-n.r)*1.05;
    float under=.3;
    if(fine){ vec4 m=textureLod(noise,vec3(g.x*1.45,p.y*1.9-clock.x*.1,g.y*1.45),0.); d+=(m.r-.5)*1.7+(m.g-.45)*.9; under=clamp((.54-m.r)*3.,0.,1.); }
    d=smoothstep(0.,.4,d)*smoothstep(.12,.45,hold)*15.*(state.y-.8)*5.*(1.-.35*state.z);
    float add=d/(o.x+d+1e-3); o.x+=d; o.z=add; o.w=mix(o.w,under,add);
  }
  o.x*=state.x*state.x;
  return o;
}

float dither(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }

void main(){
  vec2 n=(gl_FragCoord.xy+roll.xy)/screen*2.-1.;
  vec3 eye=vec3(0,0,aim.z), way=normalize(vec3((n-view.zw)/view.xy,0.)-eye);
  float c=cos(aim.x), s=sin(aim.x);
  #define WORLD(v) vec3((v).x*c-(v).z*s,(v).y,(v).x*s+(v).z*c)
  vec3 from=WORLD(untilt(eye))+vec3(target,0.), dir=WORLD(untilt(way));
  key=WORLD(vec3(-.5199,.7199,.4599)); rake=WORLD(vec3(.8944,.1789,.4099));
  color=vec4(0.);
#ifndef LAMP
  depth=vec4(0.);
#endif
#ifdef AIR
  vec2 uv=gl_FragCoord.xy/screen;
  vec4 far_=texelFetch(lamp,ivec2(uv*vec2(textureSize(lamp,0))),0), soft=textureLod(lamp,uv,0.);
  if(far_.b<=0.) return;
#endif

  // Only the part of the ray inside a drum around the storm is worth walking.
  float A=dot(dir.xz,dir.xz), B=dot(from.xz,dir.xz), C=dot(from.xz,from.xz)-2.1*2.1, D=B*B-A*C;
  if(D<0.) return;
  D=sqrt(D);
  float t0=(-B-D)/A, t1=(-B+D)/A, y0=(0.-from.y)/dir.y, y1=(TALL*1.06-from.y)/dir.y;
  t0=max(max(t0,min(y0,y1)),0.); t1=min(t1,max(y0,y1));
  if(t1<=t0) return;

  // The two passes share distances as 0 to 1 over the eight units around the middle of the scene.
  float base=aim.z-4., left=1., at=0.;
#ifdef LAMP
  float t=t0+dither(gl_FragCoord.xy)*.08, shades=0., known=0., opens=-1., shuts=0.;
#else
  vec3 sum=vec3(0.);
#endif
#ifdef WHOLE
  float t=t0+dither(gl_FragCoord.xy+roll.z)*.06;
#endif
#ifdef AIR
  // Samples lie on one fixed row along each ray, whatever small pixel it starts from, so the grid leaves no seams.
  float ds=clamp(funnel(clamp((from.y+dir.y*(-B/A))/TALL,0.,1.))*.15,.032,.09)*stride, row=t0+dither(gl_FragCoord.xy)*ds*.14, before=0., near_=.12, past=0.;
  int entries=0, looks=0;
  int k=max(int((base+(1.-far_.g)*8.-.05-row)/ds),0)&~1;
  t1=min(t1,base+far_.b*8.+.07);
  float t=row+float(k)*ds, deep=soft.r/max(soft.a,.004)*3.;
#endif
  for(int i=0;i<${steps};i++){
    if(t>t1||left<.05) break;
    vec3 p=from+dir*t;
    float h=p.y/TALL, near=length(p.xz-spine(h,clock.x)-bend*h*h), R=funnel(h);
    // Clear air is crossed in long strides.
    float gap=near-R*2.6-(p.y<.95?.9:0.);
#ifdef AIR
    if(gap>.05){ k=(k+max(int(gap*.8/ds),2)+1)&~1; t=row+float(k)*ds; before=0.; past=t; continue; }
    // Loose air outside the core takes every second sample.
    int hop=near<R*1.5||(k&1)==1?1:2;
#else
    if(gap>.05){ t+=max(gap*.8,.06); continue; }
    float ds=clamp(R*.135,.03,.08)*(near<R*1.5?1.:1.5);
#endif
    vec4 m=air(p,true);
#ifdef AIR
    // The small pass can miss a fold that stands out between its rays. Then the walk began inside it, so it steps back out.
    if(past<=0.&&m.x>2.&&k>3){ k-=4; t=row+float(k)*ds; continue; }
    // Where the air turns thick all at once there is a surface. Halving the last stride finds it, so folds are cut sharp instead of falling between two samples.
    if(entries<2&&stride<1.6&&before<4.&&m.x>9.&&past>0.){
      entries++;
      float lo=past, hi=t;
      for(int j=0;j<2;j++){ float mid=(lo+hi)*.5; vec4 v=air(from+dir*mid,true); if(v.x>6.){ hi=mid; m=v; } else lo=mid; }
      row-=t-hi; t=hi; p=from+dir*t; h=p.y/TALL; near=length(p.xz-spine(h,clock.x)-bend*h*h);
    }
    past=t;
#endif
    if(m.x>THIN){
#ifdef AIR
      float a=1.-exp(-m.x*ds*float(hop));
      // The shade right behind each fold is as fine as the folds, so it is looked up here. The rest comes from the small pass.
      if(looks<1&&a*left>.12||looks<2&&stride<1.3&&a*left>.5){ looks++; near_=air(p+key*.11,false).x*.12; }
#else
      float a=1.-exp(-m.x*ds);
#endif
#ifdef LAMP
      if(opens<0.) opens=t-ds;
      shuts=t;
      if(a*left>.08){ shades+=left*a*min(air(p+key*.34,false).x*.13/3.,1.); known+=left*a; }
      left*=1.-a;
      // Behind this there may be more, and the large pass finds out for itself.
      if(left<.12){ shuts=base+8.; break; }
    }
#else
      // Air that barely shows is not worth a walk to the lamp.
      vec2 out_=(p.xz-spine(h,clock.x))/max(near,.01);
      float side_=smoothstep(-.25,.85,dot(out_,normalize(rake.xz))), shade_=.12, pink_=m.x*mix(.16,.05,side_);
#ifdef AIR
      shade_=m.x*.035+near_+deep;
#else
      if(a*left>.045){
        shade_=m.x*.035+air(p+key*.11,false).x*.12+air(p+key*.34,false).x*.13;
      }
#endif
      float lit=(1.-.6*m.w)*(exp(-shade_*.95)*.86+exp(-shade_*.2)*.14), warm=exp(-pink_*.8)*.8+exp(-pink_*.16)*.2;
      float fold=m.w, open=mix(1.,mix(.12,.32,smoothstep(.62,.8,h)),fold);
      vec3 body=mix(vec3(.030,.066,.054),vec3(.56,.64,.60),m.y*m.y*.8+m.y*.06);
      body=mix(body,vec3(.29,.36,.32),m.z);
      // Thin edges pass light on toward the reader.
      float thin=exp(-m.x*.09);
      vec3 e=body*(vec3(1.75,1.77,1.70)*lit*(1.+.35*thin)+vec3(.24,.31,.28)*mix(open,mix(1.,.45,fold),m.z)*(.5+.5*h+.3*thin));
      // Light wraps the silhouette, so the funnel holds against dark type as well as pale air.
      float rim=smoothstep(.55,1.,1.-abs(dot(out_,normalize(dir.xz))))*smoothstep(.8,.5,h)*(1.-m.z)*mix(1.,.45,fold);
      e+=mix(vec3(.30,.36,.33),vec3(.62,.05,.32),side_)*rim;
      // The magenta lamp reaches into the folds, and dies out across the front.
      e+=vec3(1.22,.02,.56)*warm*side_*(.12+.62*fold+.45*body.g)*mix(1.,.62,smoothstep(.64,.84,h))*mix(1.,.42,m.z)*(1.-.45*state.z);
      sum+=left*a*e; at+=left*a*t; left*=1.-a;
    }
#endif
#ifdef AIR
    before=m.x; k+=hop; t=row+float(k)*ds;
#else
    t+=ds;
#endif
  }
  float a=1.-left;
#ifdef LAMP
  if(opens<0.) return;
  color=vec4(known>0.?shades/known*a:0.,clamp(1.-(opens-base)/8.,1./255.,1.),clamp((shuts-base)/8.,1./255.,1.),a);
#else
  if(a<.004) return;
  a=min(a*1.05,1.);
  vec3 g=sum/(1.-left);
  g=pow(g/(1.+g*.26),vec3(1./2.2));
  float grain=(dither(gl_FragCoord.yx+7.)-.5)/255.;
  color=vec4(g*a+grain,a);
  // Distance toward the reader from the middle of the scene, weighted by coverage.
  float z=aim.z+(way*(at/(1.-left))).z;
  depth=vec4(clamp((z+4.)/8.,0.,1.)*a,0.,0.,1.);
#endif
}`;

/** Between the two passes: every small pixel takes the nearest start and the furthest end of those around it, so no wisp between two rays is lost. */
export const spreadFragment = `#version 300 es
precision highp float;
uniform sampler2D lampRaw;
out vec4 color;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy), most=textureSize(lampRaw,0)-1; vec2 far_=vec2(0.);
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++) far_=max(far_,texelFetch(lampRaw,clamp(at+ivec2(x,y),ivec2(0),most),0).gb);
  vec4 own=texelFetch(lampRaw,at,0); color=vec4(own.r,far_,own.a);
}`;

/** The storm's form before the sculpted map arrives, or if it never does: a plain funnel with regular folds. */
export function plainForm(width = 160, rows = 128): Uint8Array {
  const out = new Uint8Array(width * 2 * rows);
  for (let row = 0; row < rows; row++) for (let c = 0; c < width; c++) {
    const h = (row + 0.5) / rows, a = c / width, twist = (h * 2.6 + a) * Math.PI * 2;
    const fold = (0.5 * Math.sin(twist * 3) + 0.3 * Math.sin(twist * 5 + 1) + 0.2 * Math.sin(twist * 8 + 2)) * (0.25 + 0.4 * h) * Math.min(1, Math.max(0, (0.76 - h) * 10));
    out[row * width * 2 + c] = Math.min(255, (funnel(h) / 3.4 / 0.5) * 255);
    out[row * width * 2 + width + c] = 127.5 + 127.5 * fold;
  }
  return out;
}
