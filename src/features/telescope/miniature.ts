import { createRoutine, samplePose, SCENES } from './choreography';
import { drawCan, drawGlass, drawPrince, drawRose } from './illustration';

const clamp = (v:number) => Math.min(1,Math.max(0,v));
const eased = (v:number) => {const t=clamp(v);return t*t*(3-2*t);};

function makeStars() {
  let seed=36512;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  return Array.from({length:275},(_,index)=>({x:random(),y:random(),r:.23+random()*.62,a:.08+random()*.54,amber:random()>.46,bright:index<11}));
}
const stars=makeStars();
const assetUrl=`${import.meta.env.BASE_URL}telescope/asteroid.webp`;

function radial(g:CanvasRenderingContext2D,x:number,y:number,r:number,stops:[number,string][]) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  for(const [at,color] of stops) gradient.addColorStop(at,color);
  return gradient;
}

function paintSky(g:CanvasRenderingContext2D,width:number,height:number) {
  const gradient=g.createLinearGradient(0,0,width*.67,height);
  gradient.addColorStop(0,'#101d36');gradient.addColorStop(.47,'#101a34');gradient.addColorStop(1,'#090e22');
  g.fillStyle=gradient;g.fillRect(0,0,width,height);
  const span=Math.max(width,height);
  g.fillStyle=radial(g,width*.21,height*.19,span*.7,[[0,'#36497479'],[.47,'#23345a57'],[1,'#1b2b4a00']]);
  g.fillRect(0,0,width,height);
  g.save();g.translate(width*.72,height*.38);g.rotate(-.63);g.scale(1,.27);
  g.fillStyle=radial(g,0,0,span*.7,[[0,'#65658149'],[.49,'#555f7936'],[1,'#60617400']]);
  g.fillRect(-span,-span,span*2,span*2);g.restore();
  for(const star of stars) {
    if(star.bright) continue;
    if(width<460 && star.a<.32) continue;
    g.globalAlpha=star.a;
    g.fillStyle=star.amber?'#f2cd96':'#bccce3';
    g.beginPath();g.arc(star.x*width,star.y*height,star.r,0,Math.PI*2);g.fill();
  }
  g.globalAlpha=1;
}

function light(g:CanvasRenderingContext2D,x:number,y:number,r:number,intensity:number) {
  g.save();g.translate(x,y);g.globalAlpha=intensity;
  g.fillStyle=radial(g,0,0,r*7,[[0,'#efca8da5'],[.32,'#e3b4762e'],[1,'#6b736200']]);
  g.fillRect(-r*7,-r*7,r*14,r*14);
  g.fillStyle='#ffe2ad';
  g.beginPath();g.moveTo(-r*.34,0);g.quadraticCurveTo(-.3,-.4,0,-r*1.35);
  g.quadraticCurveTo(.4,-.3,r,0);g.quadraticCurveTo(.3,.4,0,r*1.35);
  g.quadraticCurveTo(-.3,.4,-r,0);g.fill();g.restore();
}

function fallback(g:CanvasRenderingContext2D) {
  const stone=new Path2D('M -186 30 Q -175 -15 -137 -25 Q -115 -63 -101 -61 Q -92 -59 -82 -47 Q -68 -52 -55 -32 Q -21 -16 13 -17 Q 78 -15 134 -21 Q 169 -21 183 15 Q 210 52 183 99 Q 152 165 80 216 Q 11 267 -62 251 Q -167 226 -192 118 Q -206 67 -186 30 Z');
  const color=g.createLinearGradient(-121,-42,147,229);
  color.addColorStop(0,'#b08554');color.addColorStop(.37,'#8a6150');color.addColorStop(1,'#3b2e43');
  g.fillStyle=color;g.fill(stone);
  g.save();g.clip(stone);
  g.strokeStyle='#e2ab6a35';g.lineWidth=1.2;
  for(let i=0;i<16;i++) {
    const y=18+i*14;
    g.beginPath();g.moveTo(-173,y);g.bezierCurveTo(-40,y+32,83,y-18,187,y+9);g.stroke();
  }
  g.restore();
}

export function createMiniature(canvas:HTMLCanvasElement) {
  const g=canvas.getContext('2d',{alpha:false});
  const sky=document.createElement('canvas');
  const skyPaint=sky.getContext('2d',{alpha:false});
  if(!g || !skyPaint) return undefined;
  const asteroid=new Image();
  asteroid.decoding='async';
  asteroid.src=assetUrl;
  const routine=createRoutine();
  let width=0,height=0,ratio=1;
  let time=0;
  let reveal=0;
  let sunset=0;
  let visiblePreviously=false;
  let lastActive=0;

  function resize(w:number,h:number,scale:number) {
    if(w===width && h===height && scale===ratio) return;
    width=w;height=h;ratio=scale;
    canvas.width=sky.width=Math.max(1,Math.round(w*scale));
    canvas.height=sky.height=Math.max(1,Math.round(h*scale));
    skyPaint!.setTransform(scale,0,0,scale,0,0);
    paintSky(skyPaint!,w,h);
  }

  function draw(now:number,arrived:boolean,reduced:boolean) {
    const dt=visiblePreviously ? Math.min(.09,Math.max(0,(now-lastActive)/1000)) : 0;
    lastActive=now;visiblePreviously=true;
    if(arrived) reveal+=dt;
    if(!reduced && arrived) time+=dt;
    const plot=runtimePlot(dt,now,arrived,reduced);
    sunset+=(Number(plot.name==='Sunset')-sunset)*dt*.6;
    const context=g!;
    context.setTransform(ratio,0,0,ratio,0,0);
    context.drawImage(sky,0,0,width,height);
    for(const star of stars) {
      if(!star.bright) continue;
      light(context,star.x*width+Math.sin(time*.026+star.x*9)*7,star.y*height,1.3+star.r*2.5,.16+star.a*.85+Math.sin(time*.6+star.y*22)*.07);
    }
    light(context,width*.77,height*.24,Math.max(3,Math.min(width,height)*.011),.82+sunset*.16);
    const wash=radial(context,width*.74,height*.30,Math.max(width,height)*.56,[[0,`rgba(187,103,71,${.045+sunset*.19})`],[.45,'#623c4d2b'],[1,'#2c224500']]);
    context.fillStyle=wash;context.fillRect(0,0,width,height);
    const portrait=height>=width;
    const phone=width<520;
    const scale=portrait ? Math.min(width/(phone?416:478),height/520) : Math.min(width/720,height/(height<470?390:512));
    const acquisition=reduced ? 1 : eased((reveal-.35)/3.35);
    const rockScale=scale*(.11+.89*acquisition);
    const x=width*(.58-.075*acquisition)+Math.sin(time*.16)*acquisition*2;
    const y=height*(portrait ? .43+.06*(1-acquisition) : .415+.04*(1-acquisition))+Math.sin(time*.23)*acquisition*1.5;
    context.save();context.translate(x,y);context.scale(rockScale,rockScale);
    context.rotate(Math.sin(time*.09)*.009);
    const halo=radial(context,0,84,252,[[0,'#8e666148'],[.56,'#5d50613c'],[1,'#53495600']]);
    context.fillStyle=halo;context.fillRect(-260,-180,520,520);
    if(asteroid.complete && asteroid.naturalWidth) context.drawImage(asteroid,-198,-56,396,327);
    else fallback(context);
    drawRose(context,time);
    drawGlass(context,plot.pose.dome);
    drawCan(context,plot.pose.can,plot.pose.pour,time);
    drawPrince(context,plot.pose,time);
    context.restore();
    const vignette=radial(context,width*.5,height*.47,Math.hypot(width,height)*.55,[[0,'#03091500'],[.57,'#03091500'],[1,'#030915b9']]);
    context.fillStyle=vignette;context.fillRect(0,0,width,height);
  }

  function runtimePlot(dt:number,now:number,arrived:boolean,reduced:boolean) {
    if(import.meta.env.DEV) {
      const probe=(window as Window & {__telescopeReview?: {activity:number; seconds?:number}}).__telescopeReview;
      const scene=probe && SCENES[probe.activity];
      if(scene) return {name:scene.name,pose:samplePose(scene,probe.seconds ?? (now/1000)%scene.seconds)};
    }
    return reduced ? {name:SCENES[0].name,pose:samplePose(SCENES[0],8)} : routine.advance(arrived?dt:0);
  }

  return {resize,draw,suspend(){visiblePreviously=false;},dispose(){sky.width=sky.height=1;canvas.width=canvas.height=1;}};
}
