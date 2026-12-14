import type { Point, Pose } from './choreography';

const shapes = new Map<string, Path2D>();
function shape(g:CanvasRenderingContext2D, d:string, fill:string|CanvasGradient, stroke?:string, width=1) {
  let path = shapes.get(d);
  if (!path) { path = new Path2D(d); shapes.set(d,path); }
  g.fillStyle=fill;
  g.fill(path);
  if (stroke) {g.strokeStyle=stroke; g.lineWidth=width; g.stroke(path);}
}

function paint(g:CanvasRenderingContext2D,x:number,y:number,ex:number,ey:number,colors:string[]) {
  const gradient=g.createLinearGradient(x,y,ex,ey);
  colors.forEach((color,index)=>gradient.addColorStop(index/(colors.length-1),color));
  return gradient;
}

function line(g:CanvasRenderingContext2D, path:string, color:string, width=1) {
  shape(g,path,'transparent',color,width);
}

function oval(g:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string|CanvasGradient) {
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
}

function shade(g:CanvasRenderingContext2D,x:number,y:number,width:number,opacity:number) {
  g.save();g.translate(x,y);g.scale(1,.24);
  const shadow=g.createRadialGradient(0,0,0,0,0,width);
  shadow.addColorStop(0,`rgba(42,27,34,${opacity})`);shadow.addColorStop(1,'#29192300');
  oval(g,0,0,width,width,shadow);g.restore();
}

function limb(g:CanvasRenderingContext2D,start:Point,end:Point,upper:number,lower:number,side:number,width:number,color:string,highlight:string) {
  const dx=end[0]-start[0],dy=end[1]-start[1];
  const distance=Math.max(1,Math.hypot(dx,dy));
  const r=Math.min(distance,upper+lower-.05);
  const along=(upper*upper-lower*lower+r*r)/(2*r);
  const height=Math.sqrt(Math.max(0,upper*upper-along*along));
  const kx=start[0]+(dx*along+side*dy*height)/distance;
  const ky=start[1]+(dy*along-side*dx*height)/distance;
  const trace=(offset:number)=>{
    g.beginPath();g.moveTo(start[0]+offset,start[1]);
    g.quadraticCurveTo(kx+offset,ky,(kx+end[0])*.5+offset,(ky+end[1])*.5);
    g.lineTo(end[0]+offset,end[1]);g.stroke();
  };
  g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#282733';g.lineWidth=width+1.6;trace(0);
  g.strokeStyle=color;g.lineWidth=width;trace(0);
  g.strokeStyle=highlight;g.lineWidth=1.6;trace(-width*.25);
}

function shoe(g:CanvasRenderingContext2D,foot:Point,dark:boolean) {
  g.save();g.translate(...foot);
  shape(g,'M -5 -5 Q 0 -7 4 -3 Q 6 -1 10 -1 Q 14 0 14 3 Q 13 5 7 5 L -5 5 Q -8 4 -7 1 Z',dark?'#3b2b30':'#514037','#35282a',.9);
  line(g,'M -5 2 Q 3 3 12 2','#a07956',.8);
  line(g,'M 2 -2 L 5 0 M 5 -2 L 8 0','#ceb08a',.7);
  g.restore();
}

function hand(g:CanvasRenderingContext2D,from:Point,to:Point,near:boolean) {
  g.save();g.translate(...to);
  g.rotate(Math.atan2(to[1]-from[1],to[0]-from[0])-.55);
  shape(g,'M -2 -3 Q 2 -4 5 -2 L 8 0 Q 9 2 7 3 Q 3 5 -1 3 L -4 2 Z',near?'#c98e6b':'#ad7458','#86574a',.75);
  line(g,'M 3 1 L 7 2','#a96a54',.65);
  g.restore();
}

function face(g:CanvasRenderingContext2D,blink:number) {
  const skin=paint(g,-17,-26,13,1,['#edbb8c','#db9d77','#9f5d51']);
  shape(g,'M -14 -15 Q -20 -21 -16 -33 Q -10 -45 5 -43 Q 17 -38 17 -25 L 16 -19 Q 21 -13 21 -11 Q 20 -9 16 -9 L 17 -6 Q 16 1 11 2 L 4 2 L 3 9 L -8 10 L -10 -1 Q -17 -5 -14 -15 Z',skin,'#875849',1.0);
  const hair=paint(g,-18,-47,13,-21,['#e7bf70','#c99450','#936040']);
  shape(g,'M -14 -9 Q -21 -13 -21 -23 Q -25 -29 -22 -36 L -27 -36 Q -24 -42 -17 -44 L -20 -48 Q -14 -50 -8 -47 L -9 -52 Q 1 -53 8 -47 Q 16 -50 21 -45 L 17 -43 Q 23 -43 26 -39 Q 21 -38 18 -34 Q 14 -33 15 -26 Q 12 -29 10 -34 Q 5 -31 2 -31 L 3 -36 Q -4 -34 -8 -26 L -11 -17 Q -13 -15 -14 -9 Z',hair,'#8e5e3a',1);
  line(g,'M -22 -36 Q -18 -42 -11 -44 M -16 -39 Q -8 -45 4 -43 M -9 -33 Q -5 -40 5 -40 M 10 -43 Q 16 -45 20 -42', '#f4d18c',1.1);
  line(g,'M -19 -30 Q -17 -36 -13 -38 M -2 -48 Q 4 -47 8 -44','#ab713d',.9);
  shape(g,'M -9 -19 Q -18 -22 -16 -15 Q -15 -10 -11 -11 L -8 -13', '#d59970','#a56851',.7);
  line(g,'M -14 -17 Q -11 -18 -11 -14','#995a48',.65);
  oval(g,9,-11,4,2.4,'#c16d5d55');
  line(g,'M 9 -23 Q 12 -24 15 -22','#825341',.9);
  if (blink>.55) line(g,'M 9 -18 Q 12 -16 15 -18','#503832',1.1);
  else {
    line(g,'M 9 -18 Q 12 -20 15 -18','#503832',.95);
    oval(g,12.7,-17.8,1.05,1.3*(1-blink),'#3a3238');
  }
  line(g,'M 13 -5 Q 15 -4 17 -6','#854a43',.85);
  line(g,'M 6 0 Q 10 2 12 0','#f4bd915d',.75);
}

function scarf(g:CanvasRenderingContext2D,x:number,y:number,time:number) {
  const wave=Math.sin(time*.98)*5;
  const rise=Math.sin(time*.7+.7)*4;
  const gold=paint(g,x-100,y-21,x,y+11,['#ce9248','#f2bd66','#ab7337']);
  // The split ends move at a different phase from the knot.
  g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-25,y-11,x-42,y-22+wave,x-68,y-13+rise);
  g.quadraticCurveTo(x-84,y-7+wave,x-98,y-12+rise);g.lineTo(x-89,y-3+rise);g.lineTo(x-96,y+2+rise);
  g.bezierCurveTo(x-74,y+7+rise,x-64,y-7+wave,x-44,y-6+wave);g.quadraticCurveTo(x-17,y-5,x,y+7);g.closePath();
  g.fillStyle=gold;g.fill();g.lineWidth=.9;g.strokeStyle='#a56f3c';g.stroke();
  g.beginPath();g.moveTo(x-11,y+2);g.quadraticCurveTo(x-37,y+1+wave,x-70,y+5+rise);g.quadraticCurveTo(x-35,y+9+wave,x-8,y+7);g.fillStyle='#b17b42';g.fill();
  g.beginPath();g.moveTo(x-4,y+1);g.bezierCurveTo(x-31,y-13,x-51,y-16+wave,x-87,y-8+rise);g.strokeStyle='#f8cc79';g.lineWidth=.8;g.stroke();
}

export function drawPrince(g:CanvasRenderingContext2D,pose:Pose,time:number) {
  const hip=pose.hip;
  const lean=pose.lean+Math.sin(time*1.6)*.014;
  const nearShoulder:Point=[hip[0]+Math.sin(lean)*35+4,hip[1]-Math.cos(lean)*34];
  const farShoulder:Point=[nearShoulder[0]+9,nearShoulder[1]+2.5];
  const neck:Point=[nearShoulder[0]+2,nearShoulder[1]-5];
  shade(g,hip[0]+9,1,39,hip[1]>-22?.60:.38);
  limb(g,[hip[0]+5,hip[1]+1],pose.feet[1],25,25,1,11,'#3e504b','#6c7360');
  shoe(g,pose.feet[1],true);
  limb(g,farShoulder,pose.hands[0],22,21,-1,9.5,'#505d48','#8b8d5f');
  hand(g,farShoulder,pose.hands[0],false);
  scarf(g,neck[0]-3,neck[1]+1,time);
  g.save();g.translate(...hip);g.rotate(lean);
  shape(g,'M -10 3 Q -15 -8 -12 -15 L -13 -33 Q -11 -42 2 -42 Q 13 -42 16 -31 L 12 -17 L 11 -7 L 16 4 Q 10 9 2 8 L -3 4 L -11 8 Z',paint(g,-14,-32,15,4,['#919463','#607558','#425745','#465a4d']),'#39433a',1.1);
  shape(g,'M -6 -37 L 2 -31 L 0 -23 L 5 -17 L 6 -4 L 4 4 L 1 5 L -1 -17 L -5 -23 Z','#b4a67595');
  line(g,'M 5 -26 L 8 -17 L 8 4 M -9 -7 L -4 -9','#343e37',.9);
  line(g,'M -12 2 L -7 4 M 9 4 L 13 2','#b0aa796e',.85);
  for(const [x,y] of [[6,-20],[7,-13],[7,-6]]) oval(g,x,y,.95,.9,'#d7ad64');
  g.restore();
  limb(g,[hip[0]-5,hip[1]+1],pose.feet[0],25,25,1,12,'#586550','#94946d');
  shoe(g,pose.feet[0],false);
  limb(g,nearShoulder,pose.hands[1],23,23,-1,11,'#697c57','#acac73');
  oval(g,nearShoulder[0],nearShoulder[1],4,5,'#89945e');
  hand(g,nearShoulder,pose.hands[1],true);
  g.save();g.translate(...neck);g.rotate(pose.gaze);
  const blink=Math.max(pose.eyelids,Math.max(0,1-Math.abs(time%6.9-3)/.115));
  face(g,blink);
  shape(g,'M -10 6 Q -7 1 3 4 L 10 7 Q 10 11 6 13 Q -4 13 -10 9 Z',paint(g,-8,5,8,12,['#f2c56e','#c38e44']),'#a16c38',.8);
  line(g,'M -6 6 Q 0 8 7 8','#ffdc91',.7);
  g.restore();
}

export function drawRose(g:CanvasRenderingContext2D,time:number) {
  shade(g,70,0,20,.62);
  g.save();g.translate(69,-1);g.rotate(Math.sin(time*1.15)*.024);
  line(g,'M 1 0 C -4 -14 5 -22 1 -37','#36452c',2.4);
  line(g,'M 0 -1 C -3 -12 5 -23 1 -37','#8b9864',.9);
  shape(g,'M 0 -13 Q -8 -12 -14 -22 Q -3 -23 1 -16 L 6 -22 Q 13 -26 15 -29 Q 16 -20 7 -17 Z',paint(g,-13,-23,10,-16,['#87925b','#52664a','#9da26d']),'#4a5137',.65);
  line(g,'M -12 -21 L 0 -15 M 4 -19 L 13 -26','#bfc18a77',.6);
  const crimson=paint(g,-10,-49,12,-36,['#ee9a85','#a93948','#681f39']);
  shape(g,'M 0 -35 Q -7 -36 -11 -43 Q -14 -45 -12 -48 Q -11 -51 -7 -49 Q -4 -54 0 -51 Q 4 -53 6 -49 Q 11 -51 13 -46 Q 13 -44 9 -40 Q 7 -36 2 -35 Z',crimson,'#812f40',.7);
  shape(g,'M -7 -48 Q -3 -53 3 -49 Q 8 -48 4 -44 Q 0 -43 -3 -46 Q -1 -48 3 -47', '#d77069','#a1404d',.7);
  shape(g,'M -11 -45 Q -3 -44 2 -42 Q 8 -43 12 -46 Q 8 -37 1 -36 Q -7 -37 -11 -45 Z','#c95b5d','#993646',.6);
  line(g,'M -10 -44 Q 0 -39 7 -41 M -5 -49 Q 0 -51 3 -49','#f1a08a',.8);
  g.restore();
}

export function drawGlass(g:CanvasRenderingContext2D,[x,y]:Point) {
  shade(g,x,y,26,.36);
  g.save();g.translate(x,y);
  shape(g,'M -22 -1 L -21 -30 Q -21 -52 0 -55 Q 21 -52 21 -30 L 22 -1 Q 0 4 -22 -1 Z',paint(g,-23,-42,21,-29,['#c1d0c74a','#e3e1cc09','#46657d0a','#a7c7cf55']),'#e1debe9c',.85);
  line(g,'M -18 -7 L -17 -31 Q -17 -44 -7 -49 M 18 -35 L 19 -9 M -21 -2 Q 0 4 22 -2','#e8e4cbb0',.85);
  line(g,'M -15 -36 Q -14 -42 -9 -46 M -15 -20 L -15 -29','#fff0d3bd',1.15);
  oval(g,0,-55,3.8,2.3,'#e6d9ba');
  oval(g,-.7,-56,1.65,.85,'#fff6d8');
  g.restore();
}

export function drawCan(g:CanvasRenderingContext2D,[x,y]:Point,pour:number,time:number) {
  if (y>-3) shade(g,x,y+2,15,.55);
  g.save();g.translate(x,y);g.rotate(.75*pour);
  shape(g,'M -7 -3 Q -14 -11 -10 -15 Q -7 -18 -2 -13 L -4 -11 Q -9 -15 -9 -10 L -5 -6 Z','#a58255');
  line(g,'M -5 -13 Q -5 -22 1 -22 Q 7 -22 8 -13','#b59462',1.5);
  shape(g,'M -8 -13 Q 0 -16 8 -13 L 8 -7 L 18 -14 L 20 -14 L 21 -11 L 17 -10 L 8 -3 Q 8 1 -6 0 Z',paint(g,-8,-14,8,-2,['#d5bb78','#b39056','#826446']),'#725640',.75);
  line(g,'M -7 -12 Q 1 -10 8 -12 M -7 -2 Q 1 0 7 -2','#efd190',.75);
  g.restore();
  if (pour>.27) {
    const tilt=.75*pour;
    const startX=x+20*Math.cos(tilt)+12*Math.sin(tilt);
    const startY=y+20*Math.sin(tilt)-12*Math.cos(tilt);
    g.strokeStyle=`rgba(203,225,222,${pour*.82})`;g.lineWidth=.85;
    for(let i=0;i<8;i++) {
      const p=(time*2.7+i/8)%1;
      const dripX=startX+(69-startX)*p+Math.sin(Math.PI*p)*3;
      const dripY=startY+(0-startY)*p*p;
      g.beginPath();g.moveTo(dripX,dripY);g.lineTo(dripX+.1,dripY+1+p*2);g.stroke();
    }
  }
}
