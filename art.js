"use strict";
// ═══ v64: Konvert's picture studio ═══════════════════════════════════════════════════════════════════════════════════════════════
// Draws the pictures that are about a PERSON or a YEAR: the Konvert Seal, the member card (front and back), the exchanger badge, the staff check, Wrapped and
// the live board. It only draws: every number and name is handed in by index.js, and nothing here talks to Discord, the database or a wallet.
// Every function gives back a picture (Buffer) or throws; index.js catches that and carries on without the picture.
const fs=require("fs"),path=require("path"),crypto=require("crypto");
const TAU=Math.PI*2;
// v72: everything is drawn HD times as large as it is laid out, so a 1200-wide picture comes out 1920 wide and stays sharp when it is opened or on a phone.
// All places and sizes below are layout units. Only shadows don't follow the scale, so theirs are multiplied by HD where they are set.
const HD=1.6;
// The word "Konvert" from his banner, as an outline: sharp at any size
const WORD={d:"M12.1 9.9H38.4V64.3L101.7 9.9H139.6L74.1 65.0L139.1 126.45H102.4L50 76.9L38.4 86V126.45H12.1ZM190.35 37.9C223.1515 37.9 247.1 57.1221 247.1 83.45C247.1 109.7779 223.1515 129 190.35 129C157.5485 129 133.6 109.7779 133.6 83.45C133.6 57.1221 157.5485 37.9 190.35 37.9ZM190.14999999999998 58.35C172.38939999999997 58.35 159.1 69.0821 159.1 83.425C159.1 97.7679 172.38939999999997 108.5 190.14999999999998 108.5C207.9106 108.5 221.2 97.7679 221.2 83.425C221.2 69.0821 207.9106 58.35 190.14999999999998 58.35ZM261.4 126.45V54.2C261.4 45.6 266 40.3 275 40.3H286.7V52.4C292 45.6 303.5 37.9 320.5 37.9C348 37.9 364 55.5 364 83.4V126.45H338.8V84.6C338.8 68.6 330.4 58.6 313.6 58.6C296.6 58.6 286.75 70.4 286.75 86V126.45ZM368.9 40.2H396.7L428.5 101.5L460.2 40.2H488.2L441.2 126.45H415.7ZM599.2 90.2H515.3C519.2 101.9 529.6 109.2 545.4 109.2C558.2 109.2 568.6 106 577.6 99.1L593.9 112.9C582.6 123.6 566.4 129 545 129C511.4 129 489.1 110.4 489.1 83.4C489.1 57.4 512.2 37.9 544.6 37.9C578 37.9 599.2 55.6 599.2 82.6ZM575.1 74.1C570.6 62.4 560.2 56.1 545.4 56.1C530.6 56.1 519.8 62.6 515.4 74.1ZM614.9 126.45V48.6C614.9 43.2 617.8 40.2 623.4 40.2H640.6V53.6C647.2 43.4 657 37.7 668.4 37.7C674.2 37.7 680 38.7 685.3 40.5L680.3 63.2C676.2 60.6 671.6 59.3 667 59.3C651.4 59.3 641 69.4 641 87.6V126.45ZM738.6 14.9V39.8H772L770 59.1H738.5V93.6C738.5 102.8 743.4 107.7 752 107.7C758.6 107.7 764.8 106.3 770.9 103.6L776.7 123.1C767.4 127.2 758 129 748.4 129C724.6 129 711.3 116.6 711.3 94V59.1H693.6L697.8 40.1H710.9L711.5 33.6C712 27.2 715 23.4 720.6 21.2Z",x:12.1,y:9.9,w:764.6,h:119.1};

// ── The Konvert Seal ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// An engraved rosette like the ones on banknotes, worked out from a Discord ID and nothing else. The same account always has the same seal; another
// account, whatever name or picture it wears, has another one. (The recipe must never change: people learn to recognise a seal. A new one needs a new name.)
const SEAL_RECIPE="konvert-seal-1:";
const SEAL_INKS=[
  ["Violet & Cyan","#8b5cff","#28d7ff"],["Rose & Gold","#ff5c9a","#ffc857"],["Mint & Blue","#2ee6a6","#3f7bff"],["Orange & Purple","#ff7a3d","#d94bff"],
  ["Ice & White","#7fd8ff","#ffffff"],["Lime & Teal","#b6ff4d","#12c7b0"],["Pink & Blue","#ff4fd8","#4a78ff"],["Gold & Cream","#ffcf5c","#fff6dc"],
  ["Red & Amber","#ff4d5e","#ffb03a"],["Cyan & Pink","#29e0ff","#ff7bd5"],["Green & Gold","#1fd67a","#ffd25e"],["Lilac & Peach","#b99bff","#ffb59a"],
];
function sealSpec(id){
  const h=crypto.createHash("sha256").update(SEAL_RECIPE+String(id)).digest();
  let i=0;const b=()=>h[i++%32],pick=n=>b()%n,f=(a,z)=>a+(z-a)*b()/255;
  const petals=5+pick(8),ink=SEAL_INKS[pick(SEAL_INKS.length)];
  return {petals,ink,code:h.slice(28,30).toString("hex").toUpperCase(),
    outer:{n:petals*(2+pick(3)),amp:f(0.045,0.085),lobe:f(0.25,0.9),lines:12,turn:f(0,TAU)},
    mid:{n:petals*(1+pick(2)),amp:f(0.10,0.17),lines:9+pick(5),skew:f(0.25,1.1)*(pick(2)?1:-1),turn:f(0,TAU)},
    core:{mult:petals+1,pts:petals*(petals<8?16:12),rot:f(0,TAU)},
    inner:{turn:f(0,TAU)}};
}

module.exports=function studio(lib,dir){
  for(const [f,n] of [["Inter-Regular.ttf","KxInter400"],["Inter-SemiBold.ttf","KxInter600"],["Inter-Bold.ttf","KxInter700"],["Unbounded-Bold.ttf","KxWide"],["Caveat-Bold.ttf","KxHand"],["SpaceMono-Bold.ttf","KxMono"]])
    if(!lib.GlobalFonts.has(n)&&!lib.GlobalFonts.registerFromPath(path.join(dir,"fonts",f),n))throw new Error(`the font ${f} did not load`);
  const imgs=new Map();
  const load=async rel=>{if(rel.startsWith("cards/"))return lib.loadImage(fs.readFileSync(path.join(dir,rel)));if(!imgs.has(rel))imgs.set(rel,lib.loadImage(fs.readFileSync(path.join(dir,rel))).catch(e=>{imgs.delete(rel);throw e;}));return imgs.get(rel);};
  const png=cv=>cv.encode("png",{compressionLevel:6,filters:0x08});
  const sheet=(w,h)=>{const cv=lib.createCanvas(Math.round(w*HD),Math.round(h*HD)),x=cv.getContext("2d");x.scale(cv.width/w,cv.height/h);x.imageSmoothingQuality="high";return {cv,x};};
  // a picture at exactly the size it is printed, halved step by step on the way down, so its edges stay clean
  const _small=new WeakMap();
  function small(img,w,h,keep=true){
    const W=Math.max(1,Math.round(w*HD)),H=Math.max(1,Math.round(h*HD)),key=W+"x"+H,had=_small.get(img);if(had&&had.has(key))return had.get(key);
    let c=img,cw=img.width,ch=img.height;while(cw>=W*2&&ch>=H*2){const nw=Math.round(cw/2),nh=Math.round(ch/2),n=lib.createCanvas(nw,nh);n.getContext("2d").drawImage(c,0,0,nw,nh);c=n;cw=nw;ch=nh;}
    const n=lib.createCanvas(W,H),y=n.getContext("2d");y.imageSmoothingQuality="high";y.drawImage(c,0,0,W,H);
    if(keep){const m=had||new Map();m.set(key,n);_small.set(img,m);}return n;
  }

  // ── small tools ──
  const font=(x,px,face="KxInter600",ls=0)=>{x.font=`${px}px ${face}`;x.letterSpacing=`${ls}px`;};
  const width=(x,t,px,face,ls=0)=>{font(x,px,face,ls);return x.measureText(t).width-(ls&&t.length?ls:0);};
  const text=(x,t,px,face,ls,X,Y,color,align="left")=>{const w=width(x,t,px,face,ls),at=align==="right"?X-w:align==="center"?X-w/2:X;x.fillStyle=color;x.fillText(t,at,Y);return w;};
  const fit=(x,t,px,min,face,ls,max)=>{while(px>min&&width(x,t,px,face,ls)>max)px-=1;let s=t;if(width(x,s,px,face,ls)>max){while(s.length>1&&width(x,s.trimEnd()+"…",px,face,ls)>max)s=s.slice(0,-1);s=s.trimEnd()+"…";}return {t:s,px};};
  const rr=(x,X,Y,W,H,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath();};
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
  function stamp(x,img,X,Y,W,H,color){const a=small(img,W,H),c=lib.createCanvas(a.width,a.height),y=c.getContext("2d");y.drawImage(a,0,0);y.globalCompositeOperation="source-in";y.fillStyle=color;y.fillRect(0,0,c.width,c.height);x.drawImage(c,X,Y,W,H);}      // a picture's shape in one colour
  const wordPath=new lib.Path2D(WORD.d),wordW=h=>h*WORD.w/WORD.h;
  function wordmark(x,X,Y,h,color){const k=h/WORD.h;x.save();x.translate(X,Y);x.scale(k,k);x.translate(-WORD.x,-WORD.y);x.fillStyle=color;x.fill(wordPath);x.restore();}

  // Draws a seal around (cx,cy), radius R. o.ink: one colour (engraved into a card) instead of the seal's own two · o.disc: the middle's colour, null = none · o.k: the picture of the K
  function drawSeal(x,id,cx,cy,R,o={}){
    const s=sealSpec(id),px=o.line||Math.max(0.7,R/170);
    x.save();x.translate(cx,cy);x.lineJoin="round";x.lineCap="round";
    const A0=o.alpha||1,grad=t=>{if(o.ink)return o.ink;const g=x.createConicGradient(t,0,0);for(let k=0;k<=4;k++)g.addColorStop(k/4,k%2?s.ink[2]:s.ink[1]);return g;};
    const ring=(r0,amp,n,lines,lobe,turn,skew,w,a)=>{
      x.lineWidth=w;x.globalAlpha=a*A0;const steps=Math.max(360,n*22);
      for(let j=0;j<lines;j++){
        const ph=TAU*j/lines;x.beginPath();
        for(let k=0;k<=steps;k++){const t=TAU*k/steps,A=amp*(1-lobe*0.5+lobe*0.5*Math.cos(s.petals*t+turn)),r=R*(r0+A*Math.sin(n*t+ph+skew*Math.sin(s.petals*t)));const X=r*Math.cos(t),Y=r*Math.sin(t);if(k)x.lineTo(X,Y);else x.moveTo(X,Y);}
        x.closePath();x.stroke();
      }
    };
    x.strokeStyle=grad(s.outer.turn);
    x.globalAlpha=0.95*A0;x.lineWidth=px*1.5;x.beginPath();x.arc(0,0,R*0.985,0,TAU);x.stroke();x.lineWidth=px;x.beginPath();x.arc(0,0,R*0.935,0,TAU);x.stroke();
    x.fillStyle=x.strokeStyle;const beads=o.disc===null?0:s.petals*8;for(let k=0;k<beads;k++){const t=TAU*k/beads;x.beginPath();x.arc(R*0.96*Math.cos(t),R*0.96*Math.sin(t),R*0.0085,0,TAU);x.fill();}
    ring(0.815,s.outer.amp,s.outer.n,s.outer.lines,s.outer.lobe,s.outer.turn,0,px,0.8);
    x.strokeStyle=grad(s.mid.turn);ring(0.585,s.mid.amp,s.mid.n,s.mid.lines,0.5,s.mid.turn,s.mid.skew,px,0.75);
    x.lineWidth=px*0.8;x.globalAlpha=0.42*A0;const K=s.core.pts,r2=R*0.44;
    for(let k=0;k<K;k++){const a=s.core.rot+TAU*k/K,b=s.core.rot+TAU*((k*s.core.mult)%K)/K;x.beginPath();x.moveTo(r2*Math.cos(a),r2*Math.sin(a));x.lineTo(r2*Math.cos(b),r2*Math.sin(b));x.stroke();}
    x.strokeStyle=grad(s.inner.turn);x.globalAlpha=0.95*A0;x.lineWidth=px*1.2;x.beginPath();x.arc(0,0,r2,0,TAU);x.stroke();
    if(o.disc!==null){x.globalAlpha=1;x.fillStyle=o.disc||"#0b0817";x.beginPath();x.arc(0,0,R*0.265,0,TAU);x.fill();x.globalAlpha=0.95;x.lineWidth=px*1.4;x.stroke();}
    if(o.k){const w=R*0.31,h=w*o.k.height/o.k.width;x.globalAlpha=1;x.drawImage(small(o.k,w,h),-w/2,-h/2,w,h);}
    x.restore();
    return s;
  }
  // The seal as an enamel badge: a dark glass disc with a soft edge, so its colours read on any metal
  function medal(x,id,cx,cy,R,k){
    x.save();x.shadowColor="rgba(0,0,0,0.55)";x.shadowBlur=R*0.16*HD;x.shadowOffsetY=R*0.05*HD;
    const g=x.createRadialGradient(cx-R*0.3,cy-R*0.4,R*0.1,cx,cy,R*1.05);g.addColorStop(0,"#221a3d");g.addColorStop(0.55,"#0f0b1e");g.addColorStop(1,"#070510");
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*1.045,0,TAU);x.fill();x.restore();
    const e=x.createLinearGradient(cx-R,cy-R,cx+R,cy+R);e.addColorStop(0,"rgba(255,255,255,0.75)");e.addColorStop(0.45,"rgba(255,255,255,0.10)");e.addColorStop(1,"rgba(0,0,0,0.55)");
    x.strokeStyle=e;x.lineWidth=Math.max(1.5,R*0.018);x.beginPath();x.arc(cx,cy,R*1.045,0,TAU);x.stroke();
    return drawSeal(x,id,cx,cy,R,{k,disc:"#0b0817",line:Math.max(0.8,R/165)});
  }

  // ── The member card ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // One material per client tier (assets/cards, lowest tier first). ink = the raised lettering · sub = the small print · veil = how much the left side is
  // calmed so the lettering reads · dark = the lettering is dark (bright metals)
  const CW=1200,CH=756,CR=54,SX=906,SY=322,SR=212;
  const FINISH=[
    {f:"0-new",ink:"#eef1f7",sub:"#b3bccd",veil:0},{f:"1-client",ink:"#fff3e6",sub:"#ffdcbd",veil:0.10},{f:"2-ghost",ink:"#ffffff",sub:"#d6e3ed",veil:0.30},{f:"3-tuff",ink:"#e2fff4",sub:"#9beed0",veil:0.15},
    {f:"4-legend",ink:"#fff2fb",sub:"#ffd0ee",veil:0.42},{f:"5-zombie",ink:"#eeffdd",sub:"#c0f79a",veil:0.45},{f:"6-holy",ink:"#3b2a0e",sub:"#7b5b22",veil:0,dark:1},{f:"7-bear",ink:"#f5f0ff",sub:"#d2c2ff",veil:0.12},
    {f:"8-ethereal",ink:"#edfff8",sub:"#b5f5dd",veil:0.38},{f:"9-godly",ink:"#15181e",sub:"#434a56",veil:0,dark:1},{f:"10-whale",ink:"#f1f7ff",sub:"#c3dcff",veil:0.22},{f:"11-opulent",ink:"#2d200f",sub:"#6b5331",veil:0,dark:1},
    {f:"12-prestige",ink:"#2b1800",sub:"#5e3e08",veil:0,dark:1},{f:"13-diamond",ink:"#ffffff",sub:"#e0f3ff",veil:0.55},{f:"14-elite",ink:"#f0f8ff",sub:"#a9d5ff",veil:0.12},{f:"15-legendary",ink:"#ffe7bd",sub:"#ffcf96",veil:0.58},
  ];
  // Raised lettering: a dark edge below, a light edge above, then the letters
  function raised(x,t,px,face,ls,X,Y,F,color,align){
    const d=Math.max(1,px/42);
    text(x,t,px,face,ls,X+d,Y+d*1.25,F.dark?"rgba(255,255,255,0.55)":"rgba(0,0,0,0.62)",align);
    text(x,t,px,face,ls,X-d*0.6,Y-d*0.7,F.dark?"rgba(0,0,0,0.28)":"rgba(255,255,255,0.30)",align);
    return text(x,t,px,face,ls,X,Y,color||F.ink,align);
  }
  async function plate(tier,id,back){
    const F=FINISH[Math.max(0,Math.min(FINISH.length-1,tier))],{cv,x}=sheet(CW,CH);
    rr(x,0,0,CW,CH,CR);x.clip();
    x.drawImage(await load(`cards/${F.f}.webp`),0,0,CW,CH);
    if(back){x.fillStyle=F.dark?"rgba(255,255,255,0.18)":"rgba(4,3,10,0.38)";x.fillRect(0,0,CW,CH);}
    if(F.veil){const g=x.createLinearGradient(0,0,CW*0.72,0);g.addColorStop(0,`rgba(4,3,12,${F.veil})`);g.addColorStop(0.6,`rgba(4,3,12,${F.veil*0.72})`);g.addColorStop(1,"rgba(4,3,12,0)");x.fillStyle=g;x.fillRect(0,0,CW,CH);}
    // the whole plate is engraved with the member's own seal, very large and tone on tone
    if(!back){const e=F.dark?["rgba(40,24,0,1)","rgba(255,255,255,1)"]:["rgba(0,0,0,1)","rgba(255,255,255,1)"];
      drawSeal(x,id,SX+1.2,SY+1.2,760,{ink:e[0],disc:null,line:1.5,alpha:F.dark?0.20:0.34});drawSeal(x,id,SX,SY,760,{ink:e[1],disc:null,line:1.2,alpha:F.dark?0.34:0.16});}
    return {cv,x,F};
  }
  function edge(x){
    const g=x.createLinearGradient(0,0,CW,CH);g.addColorStop(0,"rgba(255,255,255,0.65)");g.addColorStop(0.35,"rgba(255,255,255,0.12)");g.addColorStop(0.7,"rgba(0,0,0,0.18)");g.addColorStop(1,"rgba(255,255,255,0.28)");
    x.strokeStyle=g;x.lineWidth=5;rr(x,2.5,2.5,CW-5,CH-5,CR-2.5);x.stroke();x.strokeStyle="rgba(0,0,0,0.35)";x.lineWidth=1.5;rr(x,5.8,5.8,CW-11.6,CH-11.6,CR-6);x.stroke();
  }
  // d: {id, name, tier (0..15), tierName, no, since}. No money on the front: it is the side people share.
  async function cardFront(d){
    const {cv,x,F}=await plate(d.tier,d.id,false),k=await load("brand/k.png");
    wordmark(x,65.4,67.8,50,F.dark?"rgba(255,255,255,0.5)":"rgba(0,0,0,0.55)");wordmark(x,64,66,50,F.ink);
    const T=fit(x,String(d.tierName).toUpperCase(),104,46,"KxWide",-1,SX-SR-64-38);
    raised(x,T.t,T.px,"KxWide",-1,62,SY+58,F);
    raised(x,"MEMBER CARD",25,"KxInter600",5,66,SY+58-T.px*0.98,F,F.sub);
    const N=fit(x,d.name,58,34,"KxInter700",-0.5,SX-64-150);
    raised(x,N.t,N.px,"KxInter700",-0.5,64,622,F);
    let X=66;const bit=(l,v)=>{X+=raised(x,l,25,"KxInter600",3,X,684,F,F.sub)+14;X+=raised(x,v,30,"KxInter700",1,X,685,F)+44;};
    if(d.no)bit("NO.",String(d.no).padStart(4,"0"));
    if(d.since)bit("SINCE",d.since);
    const s=medal(x,d.id,SX,SY,SR,k);
    raised(x,`SEAL ${s.code}`,25,"KxInter600",5,SX,SY+SR+66,F,F.sub,"center");
    edge(x);
    return png(cv);
  }
  // d adds: {volume, count, rank, of, coin, method, next:{name,left,pct}|null, perk}
  async function cardBack(d){
    const {cv,x,F}=await plate(d.tier,d.id,true),s=sealSpec(d.id);
    // the magnetic stripe
    x.fillStyle="#0a090d";x.fillRect(0,58,CW,118);const g=x.createLinearGradient(0,58,0,176);g.addColorStop(0,"rgba(255,255,255,0.14)");g.addColorStop(0.5,"rgba(255,255,255,0.02)");g.addColorStop(1,"rgba(0,0,0,0.4)");x.fillStyle=g;x.fillRect(0,58,CW,118);
    // the signature strip: the seal's lines run through it, the name is on it, and the seal's code sits where a card has its three digits
    const sx=64,sy=212,sw=CW-128-18-170,sh=92;x.save();rr(x,sx,sy,sw,sh,10);x.clip();x.fillStyle="#f4f0e6";x.fillRect(sx,sy,sw,sh);
    x.lineWidth=1.1;for(let j=0;j<16;j++){x.strokeStyle=j%2?s.ink[1]:s.ink[2];x.globalAlpha=0.34;x.beginPath();for(let q=0;q<=sw;q+=4){const yy=sy+sh/2+Math.sin(q/ (150/s.petals)+j*TAU/16)*sh*0.36*(0.6+0.4*Math.cos(q/110+s.outer.turn));if(q)x.lineTo(sx+q,yy);else x.moveTo(sx,yy);}x.stroke();}
    x.restore();x.globalAlpha=1;
    const hand=/^[\x20-\x7E]+$/.test(d.name),N=hand?fit(x,d.name,74,40,"KxHand",0,sw-80):fit(x,d.name,46,26,"KxInter600",0,sw-70);      // signed by hand when the hand font has every letter
    text(x,N.t,N.px,hand?"KxHand":"KxInter600",0,sx+38,sy+sh/2+N.px*(hand?0.27:0.35),"#1b1650");
    x.fillStyle="#ffffff";rr(x,sx+sw+18,sy+12,170,sh-24,8);x.fill();text(x,s.code,42,"KxInter700",4,sx+sw+18+85,sy+sh/2+15,"#1a1430","center");
    // the figures
    const cell=(l,v,X,Y,max)=>{raised(x,l,23,"KxInter600",3,X,Y,F,F.sub);const V=fit(x,v,46,26,"KxInter700",-0.5,max);raised(x,V.t,V.px,"KxInter700",-0.5,X-1,Y+50,F);};
    const c=[64,440,816],m=340;
    cell("EXCHANGED",d.volume,c[0],368,m);cell("EXCHANGES",String(d.count),c[1],368,m);cell("RANK",d.rank?`#${d.rank} of ${d.of}`:"—",c[2],368,m);
    cell("TOP COIN",d.coin||"—",c[0],478,m);cell("TOP METHOD",d.method||"—",c[1],478,m);cell("TIER",d.tierName,c[2],478,m);
    // the way to the next tier
    const by=604,bw=CW-128;x.fillStyle=F.dark?"rgba(0,0,0,0.22)":"rgba(255,255,255,0.20)";rr(x,64,by,bw,16,8);x.fill();
    const p=d.next?Math.max(0,Math.min(1,d.next.pct)):1;if(p>0){x.fillStyle=F.ink;rr(x,64,by,Math.max(16,bw*p),16,8);x.fill();}
    raised(x,d.next?`${d.next.left} to ${d.next.name}`:"Top tier reached",30,"KxInter600",0,64,by+58,F);
    if(d.perk)raised(x,d.perk,26,"KxInter600",0,CW-64,by+57,F,F.sub,"right");
    text(x,"Not a payment card. It shows your tier at Konvert Exchange.",21,"KxInter400",0,CW/2,724,F.dark?"rgba(0,0,0,0.55)":"rgba(255,255,255,0.62)","center");
    edge(x);
    return png(cv);
  }

  // ── The badge: who is this, really? ──────────────────────────────────────────────────────────────────────────────────────────
  // Shown when an exchanger claims a ticket, and by /verify. d: {id, name, avatar (picture bytes or null), kind:"owner"|"exchanger"|"none"|"alert", title, facts:[[value,label]], foot}
  const BW=1200;
  const KIND={owner:{c:"#ffc857",l:"KONVERT OWNER"},exchanger:{c:"#2ee68a",l:"KONVERT EXCHANGER"},staff:{c:"#28d7ff",l:"KONVERT STAFF"},none:{c:"#9aa4b8",l:"NOT KONVERT STAFF"},alert:{c:"#ff4d5e",l:"WARNING"}};
  const ringK=r=>Math.max(0.45,Math.min(1,r/70)),faceR=r=>r+12*ringK(r);      // (faceR: how far a face reaches with its ring)
  async function face(x,buf,name,cx,cy,r,ring){
    x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();
    let im=null;if(buf)im=await lib.loadImage(buf).catch(()=>null);
    if(im)x.drawImage(small(im,2*r,2*r,false),cx-r,cy-r,2*r,2*r);
    else{const g=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);g.addColorStop(0,"#7c4dff");g.addColorStop(1,"#2b1a66");x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);text(x,(String(name).match(/[\p{L}\p{N}]/u)||["K"])[0].toUpperCase(),r*1.05,"KxInter700",0,cx,cy+r*0.37,"#ffffff","center");}
    x.restore();
    const q=ringK(r);x.lineWidth=7*q;x.strokeStyle="#0b0817";x.beginPath();x.arc(cx,cy,r+3*q,0,TAU);x.stroke();x.lineWidth=6*q;x.strokeStyle=ring;x.beginPath();x.arc(cx,cy,r+9*q,0,TAU);x.stroke();
  }
  const angled=(x,cx,cy,a,b)=>{const g=x.createConicGradient(0.6,cx,cy);g.addColorStop(0,a);g.addColorStop(0.25,b);g.addColorStop(0.5,a);g.addColorStop(0.75,b);g.addColorStop(1,a);return g;};
  // The dark plate behind badges and recap pages: the person's own two inks glow in it, and their seal is engraved right across it
  function night(x,W,H,id,sx,sy,o={}){
    const s=sealSpec(id);x.fillStyle="#0a0815";x.fillRect(0,0,W,H);
    const a=o.glow===undefined?0.42:o.glow;for(const [cx,cy,r,c,k] of [[sx,sy,H*1.05,s.ink[1],a],[W*0.02,H*1.05,H*0.95,s.ink[2],a*0.5]]){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(c,k));g.addColorStop(0.55,rgba(c,k*0.22));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,W,H);}
    drawSeal(x,id,sx,sy,o.big||H*1.35,{ink:"#ffffff",disc:null,line:1.1,alpha:o.lines||0.10});
    return s;
  }
  function tick(x,cx,cy,r,c,kind){
    x.save();x.shadowColor=rgba(c,0.7);x.shadowBlur=r*0.7*HD;x.fillStyle=c;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.restore();
    x.strokeStyle="#0b0817";x.lineWidth=r*0.24;x.lineCap="round";x.lineJoin="round";x.beginPath();
    if(kind==="ok"){x.moveTo(cx-r*0.42,cy+r*0.04);x.lineTo(cx-r*0.10,cy+r*0.36);x.lineTo(cx+r*0.46,cy-r*0.32);}
    else{x.moveTo(cx-r*0.32,cy-r*0.32);x.lineTo(cx+r*0.32,cy+r*0.32);x.moveTo(cx+r*0.32,cy-r*0.32);x.lineTo(cx-r*0.32,cy+r*0.32);}
    x.stroke();
  }
  async function badge(d){
    const K=KIND[d.kind]||KIND.none,good=d.kind==="owner"||d.kind==="exchanger"||d.kind==="staff",facts=(d.facts||[]).slice(0,2),BH=facts.length?500:408,{cv,x}=sheet(BW,BH),k=await load("brand/k.png");
    rr(x,0,0,BW,BH,40);x.clip();
    const sr=facts.length?154:124,so=sr*1.045,sx=BW-(facts.length?56:64)-so,sy=(BH-(so+sr+56))/2+so,s=good?night(x,BW,BH,d.id,sx,sy):(()=>{x.fillStyle="#0b0810";x.fillRect(0,0,BW,BH);const g=x.createRadialGradient(150,150,0,150,150,760);g.addColorStop(0,rgba(K.c,0.34));g.addColorStop(1,rgba(K.c,0));x.fillStyle=g;x.fillRect(0,0,BW,BH);return sealSpec(d.id);})();
    await face(x,d.avatar,d.name,168,170,92,good?angled(x,168,170,s.ink[1],s.ink[2]):K.c);
    tick(x,236,240,27,K.c,good?"ok":"no");
    const L=306,max=sx-so-L-26;
    const T=fit(x,d.title||K.l,27,20,"KxInter700",4,max);text(x,T.t,T.px,"KxInter700",4,L,112,K.c);
    const N=fit(x,d.name,64,34,"KxInter700",-1,max);text(x,N.t,N.px,"KxInter700",-1,L-2,184,"#ffffff");
    if(d.line){const Q=fit(x,d.line,30,22,"KxInter600",0,max);text(x,Q.t,Q.px,"KxInter600",0,L,238,"#c4cbdd");}
    let X=64;for(const [v,l] of facts){const w=Math.max(text(x,v,50,"KxWide",-1,X,364,"#ffffff"),text(x,l,25,"KxInter600",0,X+2,402,"#aab4ca"));X+=w+84;}
    medal(x,d.id,sx,sy,sr,k);
    text(x,`SEAL ${s.code}`,26,"KxInter700",5,sx,sy+sr+56,good?"#ffffff":"#aab4ca","center");
    x.fillStyle="rgba(255,255,255,0.12)";x.fillRect(64,BH-72,sx-sr-64-40,1.5);
    const F=fit(x,d.foot||"Same account, same seal, even if the name changes.",26,18,"KxInter600",0,sx-sr-64-30);text(x,F.t,F.px,"KxInter600",0,64,BH-36+F.px*0.36,"#b4bdd2");
    x.strokeStyle=good?angled(x,BW/2,BH/2,rgba(s.ink[1],0.8),rgba(s.ink[2],0.35)):rgba(K.c,0.75);x.lineWidth=4;rr(x,2,2,BW-4,BH-4,38);x.stroke();
    return png(cv);
  }

  // ── The year in pictures (/recap) ────────────────────────────────────────────────────────────────────────────────────────────
  // Pages 1200x750, then a till receipt (1080x1350) people can save and share. Every figure comes from index.js.
  const PW=1200,PH=750,INK="#0b0817";
  const page=()=>sheet(PW,PH);
  function vivid(x,W,H,id,o={}){ // the person's two inks at full strength, with their seal engraved across them
    const s=sealSpec(id),g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
    const l=x.createRadialGradient(W*0.1,0,0,W*0.1,0,W*0.9);l.addColorStop(0,"rgba(255,255,255,0.35)");l.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=l;x.fillRect(0,0,W,H);
    drawSeal(x,id,o.sx===undefined?W*0.8:o.sx,o.sy===undefined?H*0.4:o.sy,o.big||H*1.1,{ink:INK,disc:null,line:1.4,alpha:o.lines||0.20});
    return s;
  }
  const foot=(x,t,color)=>text(x,t,24,"KxInter600",4,64,PH-48,color);
  // letters filled with a drawing: the drawing is made on its own sheet and kept only where the letters are
  function filled(x,t,px,face,ls,X,Y,paint){
    const {cv:c,x:y}=sheet(PW,PH);paint(y);y.globalCompositeOperation="destination-in";text(y,t,px,face,ls,X,Y,"#000");x.drawImage(c,0,0,PW,PH);
  }
  // 1. d: {id, name, year, no}
  async function recapCover(d){
    const {cv,x}=page(),s=night(x,PW,PH,d.id,PW*0.74,PH*0.44,{glow:0.5,lines:0.07}),y=String(d.year);
    wordmark(x,64,60,42,"#ffffff");text(x,"YOUR YEAR",26,"KxInter700",6,PW-64,94,"#c4cbdd","right");
    const px=fit(x,y,330,120,"KxWide",-10,PW-110).px;
    filled(x,y,px,"KxWide",-10,56,480,z=>{const g=z.createLinearGradient(60,200,PW-60,500);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);z.fillStyle=g;z.fillRect(0,0,PW,PH);drawSeal(z,d.id,PW*0.5,360,600,{ink:INK,disc:null,line:1.7,alpha:0.62});});
    const N=fit(x,d.name,62,34,"KxInter700",-1,PW-128);text(x,N.t,N.px,"KxInter700",-1,64,602,"#ffffff");
    foot(x,d.sub||"HERE IS WHAT YOU DID WITH IT","#aab4ca");
    return png(cv);
  }
  // 2. d: {id, amount, count, first:{pair,when}|null, line, crowd:[volumes, low to high], me: index in crowd}
  async function recapMoney(d){
    const {cv,x}=page(),s=night(x,PW,PH,d.id,PW*1.02,PH*0.12,{glow:0.5,lines:0.06});
    text(x,"YOU MOVED",30,"KxInter700",6,66,122,"#c4cbdd");
    const px=fit(x,d.amount,170,60,"KxWide",-5,PW-128).px,g=x.createLinearGradient(64,0,PW-64,0);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);
    x.save();x.shadowColor=rgba(s.ink[1],0.45);x.shadowBlur=40*HD;text(x,d.amount,px,"KxWide",-5,60,152+px*0.74,g);x.restore();
    const y0=152+px*0.74+78;const L=fit(x,d.line,44,26,"KxInter700",-0.5,PW-128);text(x,L.t,L.px,"KxInter700",-0.5,64,y0,"#ffffff");
    // the skyline: one bar per client, smallest to biggest, theirs lit up
    const n=d.crowd.length,bx=64,bw=PW-128,base=PH-112,top=Math.min(250,base-y0-70),lo=Math.log(Math.max(1,d.crowd[0])),hi=Math.log(Math.max(2,d.crowd[n-1])),h=v=>10+(top-10)*Math.pow(Math.max(0,Math.min(1,(Math.log(Math.max(1,v))-lo)/Math.max(0.01,hi-lo))),1.25);
    for(let i=0;i<n;i++){const w=bw/n,H=h(d.crowd[i]);x.fillStyle="rgba(255,255,255,0.20)";x.fillRect(bx+i*w,base-H,Math.max(0.8,w*0.72),H);}
    if(d.me>=0){const w=bw/n,H=h(d.crowd[d.me]),W=Math.max(9,w),X=Math.max(bx,Math.min(bx+bw-W,bx+d.me*w+w/2-W/2));x.save();x.shadowColor=s.ink[2];x.shadowBlur=26*HD;x.fillStyle=g;rr(x,X,base-H,W,H,Math.min(4,W/2));x.fill();x.restore();
      const lx=Math.max(bx+34,Math.min(bx+bw-34,X+W/2));x.fillStyle="#ffffff";rr(x,lx-36,base-H-54,72,36,18);x.fill();text(x,"YOU",20,"KxInter700",1.5,lx+1,base-H-29,INK,"center");}
    foot(x,`EVERY BAR IS A KONVERT CLIENT. ${n} OF THEM.`,"#aab4ca");
    return png(cv);
  }
  const COIN_FILE={BTC:"btc",ETH:"eth",SOL:"sol",BNB:"bnb",LTC:"ltc"},OWN_COIN={DOGE:["#e8c25a","#a97a17","\u00D0"]};      // (Doge's own picture is a pale dog on white: unreadable when it is small)
  async function disc(x,coin,cx,cy,r){ // a coin: its own logo, or its letters on a dark disc
    x.save();x.shadowColor="rgba(0,0,0,0.45)";x.shadowBlur=r*0.3*HD;x.shadowOffsetY=r*0.1*HD;x.fillStyle=INK;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.restore();
    const f=COIN_FILE[coin],own=OWN_COIN[coin],im=own?null:await load(f?`coins/hd/${f}.png`:/^[A-Z0-9]{2,10}$/.test(coin)?`icons/${coin}.svg`:"-").catch(()=>null);
    x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();
    if(own){const g=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);g.addColorStop(0,own[0]);g.addColorStop(1,own[1]);x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);x.strokeStyle="rgba(255,255,255,0.45)";x.lineWidth=r*0.07;x.beginPath();x.arc(cx,cy,r*0.84,0,TAU);x.stroke();text(x,own[2],r*1.18,"KxInter700",0,cx,cy+r*0.43,"#ffffff","center");}
    else if(im)x.drawImage(im.width>=16*r?small(im,2*r,2*r):im,cx-r,cy-r,2*r,2*r);
    else{const T=fit(x,coin,r*0.62,12,"KxInter700",0,r*1.6);text(x,T.t,T.px,"KxInter700",0,cx,cy+T.px*0.35,"#ffffff","center");}
    x.restore();
  }
  // 3. d: {id, coins:[[name,n]], methods:[[name,n]], count}
  async function recapTaste(d){
    const {cv,x}=page(),s=vivid(x,PW,PH,d.id,{sx:PW*0.16,sy:PH*0.62,lines:0.16});
    const mid=PW*0.52,c=d.coins||[],m=d.methods||[];
    text(x,"YOUR COIN",30,"KxInter700",6,66,122,INK);
    if(c[1])await disc(x,c[1][0],380,548,86);if(c[2])await disc(x,c[2][0],196,592,58);
    if(c[0]){await disc(x,c[0][0],232,372,158);const T=fit(x,c[0][0],92,40,"KxWide",-3,mid-470+40);text(x,T.t,T.px,"KxWide",-3,414,372,INK);text(x,`${c[0][1]} of ${d.count}`,36,"KxInter700",0,416,424,INK);}
    text(x,"YOUR METHOD",30,"KxInter700",6,mid+110,122,INK);
    const X=mid+110,W=PW-64-X,mx=Math.max(1,...m.map(v=>v[1]));
    m.slice(0,4).forEach(([n,v],i)=>{const Y=172+i*124,T=fit(x,n,i?38:54,24,"KxInter700",-0.5,W-90);text(x,T.t,T.px,"KxInter700",-0.5,X,Y+48,INK);text(x,String(v),i?38:54,"KxInter700",0,PW-64,Y+48,INK,"right");x.fillStyle="rgba(11,8,23,0.18)";rr(x,X,Y+66,W,16,8);x.fill();x.fillStyle=INK;rr(x,X,Y+66,Math.max(16,W*v/mx),16,8);x.fill();});
    foot(x,d.foot||"BY NUMBER OF EXCHANGES",INK);
    return png(cv);
  }
  // 4. d: {id, hours:[24 counts], peak: hour, title, text, extra:[[value,label]]}
  async function recapClock(d){
    const {cv,x}=page(),cx=322,cy=378,s=night(x,PW,PH,d.id,cx,cy,{glow:0.5,lines:0.05,big:PH}),mx=Math.max(1,...d.hours),r0=118,r1=286;
    for(let h=0;h<24;h++){
      const a=TAU*h/24-Math.PI/2,v=d.hours[h]/mx,L=10+(r1-r0-10)*Math.sqrt(v),on=d.hours[h]>0,t=h/24;
      x.save();x.translate(cx,cy);x.rotate(a);x.lineCap="round";x.lineWidth=22;x.strokeStyle=on?(h===d.peak?"#ffffff":(()=>{const g=x.createLinearGradient(r0,0,r1,0);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);return g;})()):"rgba(255,255,255,0.10)";
      if(h===d.peak){x.shadowColor=s.ink[2];x.shadowBlur=26*HD;}
      x.beginPath();x.moveTo(r0+11,0);x.lineTo(r0+Math.max(11.5,L),0);x.stroke();x.restore();
    }
    for(const [h,l] of [[0,"12 AM"],[6,"6 AM"],[12,"12 PM"],[18,"6 PM"]]){const a=TAU*h/24-Math.PI/2;text(x,l,21,"KxInter700",0,cx+Math.cos(a)*78,cy+Math.sin(a)*78+8,"#c4cbdd","center");}
    const X=690,W=PW-64-X;
    text(x,"YOU ARE",30,"KxInter700",6,X,178,"#c4cbdd");
    const words=String(d.title).toUpperCase().split(" "),g=x.createLinearGradient(X,0,PW-64,0);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);
    const px=Math.min(...words.map(w=>fit(x,w,92,34,"KxWide",-3,W).px));let y=196;for(const w of words){y+=px*0.98;text(x,w,px,"KxWide",-3,X-3,y,g);}
    y+=62;const lines=[];let cur="";for(const w of String(d.text).split(" ")){if(width(x,cur?cur+" "+w:w,34,"KxInter600",0)>W&&cur){lines.push(cur);cur=w;}else cur=cur?cur+" "+w:w;}lines.push(cur);for(const l of lines.slice(0,3)){text(x,l,34,"KxInter600",0,X,y,"#ffffff");y+=46;}
    let ex=X;for(const [v,l] of (d.extra||[]).slice(0,2)){text(x,v,44,"KxInter700",-0.5,ex,PH-116,"#ffffff");const w=Math.max(width(x,v,44,"KxInter700",-0.5),width(x,l,23,"KxInter600",0));text(x,l,23,"KxInter600",0,ex,PH-82,"#aab4ca");ex+=w+48;}
    text(x,"TORONTO TIME",20,"KxInter600",4,cx,PH-30,"#8f98ad","center");
    return png(cv);
  }
  // 5. d: {id, name, avatar, other:{id,name,avatar}, n, count, line}
  async function recapPartner(d){
    const {cv,x}=page(),s=vivid(x,PW,PH,d.id,{sx:PW/2,sy:329,big:520,lines:0.15}),o=sealSpec(d.other.id),cy=329,ax=262,bx=PW-262;
    text(x,"YOUR GO-TO EXCHANGER",30,"KxInter700",6,PW/2,135,INK,"center");
    // one bead for every exchange together (up to 24), hung between the two of them
    const n=Math.min(24,d.n);for(let i=0;i<n;i++){const t=(i+0.5)/n,X=ax+168+(bx-ax-336)*t,Y=cy+Math.sin(t*Math.PI)*46;x.fillStyle=INK;x.beginPath();x.arc(X,Y,Math.min(15,(bx-ax-336)/n*0.36),0,TAU);x.fill();}
    await face(x,d.avatar,d.name,ax,cy,128,INK);await face(x,d.other.avatar,d.other.name,bx,cy,128,INK);
    const A=fit(x,d.name,36,22,"KxInter700",0,360),B=fit(x,d.other.name,36,22,"KxInter700",0,360);text(x,A.t,A.px,"KxInter700",0,ax,cy+196,INK,"center");text(x,B.t,B.px,"KxInter700",0,bx,cy+196,INK,"center");
    text(x,String(d.n),128,"KxWide",-4,PW/2,cy+218,INK,"center");
    const L=fit(x,d.line,40,24,"KxInter700",0,PW-160);text(x,L.t,L.px,"KxInter700",0,PW/2,cy+308,INK,"center");
    return png(cv);
  }
  // 6. The receipt. d: {id, rows:[[label,value]|null], total:[label,value], head:[lines], tail:[lines], stampId, seedCode}
  async function receipt(d){
    const W=1080,H=1350,{cv,x}=sheet(W,H),s=vivid(x,W,H,d.id,{sx:W*0.5,sy:H*0.45,big:H*0.78,lines:0.17}),k=await load("brand/k.png");
    const pw=760,rows=d.rows,rh=49,headH=250+(d.head||[]).length*38+14,ph=headH+rows.reduce((a,r)=>a+(r?rh:34),0)+154+(d.tail||[]).length*40+178,{cv:pc,x:y}=sheet(pw,ph+8),M=54,F="KxMono";
    // the paper: cut in a zigzag top and bottom, a little shaded, a little rough
    const z=14;y.beginPath();y.moveTo(0,z);for(let i=0;i<=pw/z;i++)y.lineTo(i*z,i%2?0:z);y.lineTo(pw,ph-z);for(let i=Math.ceil(pw/z);i>=0;i--)y.lineTo(i*z,i%2?ph:ph-z);y.closePath();y.save();y.clip();
    const g=y.createLinearGradient(0,0,pw,0);g.addColorStop(0,"#ece7da");g.addColorStop(0.06,"#fbf8f0");g.addColorStop(0.5,"#fffdf7");g.addColorStop(0.94,"#f8f4ea");g.addColorStop(1,"#e7e1d2");y.fillStyle=g;y.fillRect(0,0,pw,ph);
    for(const fy of [ph*0.36,ph*0.70]){const q=y.createLinearGradient(0,fy-26,0,fy+26);q.addColorStop(0,"rgba(90,80,60,0)");q.addColorStop(0.48,"rgba(90,80,60,0.07)");q.addColorStop(0.52,"rgba(255,255,255,0.55)");q.addColorStop(1,"rgba(255,255,255,0)");y.fillStyle=q;y.fillRect(0,fy-26,pw,52);}
    const T="#17131f",dash=Y=>{y.strokeStyle="rgba(23,19,31,0.55)";y.lineWidth=2.4;y.setLineDash([9,8]);y.beginPath();y.moveTo(M,Y);y.lineTo(pw-M,Y);y.stroke();y.setLineDash([]);};
    const kh=96*k.height/k.width;stamp(y,k,pw/2-48,58,96,kh,T);wordmark(y,pw/2-wordW(58)/2,150,58,T);
    let Y=248;for(const l of d.head||[]){text(y,l,27,F,1,pw/2,Y,T,"center");Y+=38;}
    Y=headH;dash(Y);Y+=20;
    for(const r of rows){if(!r){Y+=17;dash(Y);Y+=17;continue;}Y+=rh;const v=fit(y,String(r[1]),31,19,F,0,430);text(y,r[0],31,F,0,M,Y-13,T);text(y,v.t,v.px,F,0,pw-M,Y-13,T,"right");}
    Y+=22;dash(Y);y.fillStyle=T;Y+=84;const tv=fit(y,d.total[1],76,34,"KxWide",-3,pw-2*M-160);text(y,d.total[0],38,F,0,M,Y-6,T);text(y,tv.t,tv.px,"KxWide",-3,pw-M,Y,T,"right");Y+=30;dash(Y);Y+=16;
    for(const l of d.tail||[]){Y+=40;const L=fit(y,l,29,18,F,0,pw-2*M);text(y,L.t,L.px,F,0,pw/2,Y,T,"center");}
    // a barcode of their own: the bars come from the same place as the seal
    const h=crypto.createHash("sha256").update("konvert-bars:"+String(d.stampId||d.id)).digest();Y+=34;let X=M+20,b=0;y.fillStyle=T;while(X<pw-M-20){const v=h[b%32]>>((b*3)%6),bw=2+(v&3)*2,gap=3+((v>>2)&3)*2;if(X+bw<pw-M-20)y.fillRect(X,Y,bw,70);X+=bw+gap;b++;}
    text(y,d.code||"",24,F,6,pw/2,Y+102,T,"center");
    y.restore();
    const sc=Math.min(1,(H-96)/ph);x.save();x.translate(W/2,H/2);x.rotate(-0.030);x.scale(sc,sc);x.shadowColor="rgba(10,5,30,0.50)";x.shadowBlur=60*HD;x.shadowOffsetY=26*HD;x.drawImage(pc,-pw/2,-ph/2,pw,ph+8);x.restore();
    // the seal, pressed on as a stamp
    x.save();x.translate(W/2+pw*sc*0.425,H/2-ph*sc*0.432);x.rotate(0.22);medal(x,d.stampId||d.id,0,0,118,k);x.restore();
    return png(cv);
  }

  // ── The board ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // An airport board with split-flap letters: the latest finished exchanges, no names. When it changes, the letters that change flip over, once.
  // d: {rows:[{when,paid,got,amount}], foot:[[value,label],...]} · prev: the d it showed before (null = everything flips in) → {gif, still}
  const FW=1080,FC={bg:"#09090d",tile:"#1c1c23",top:"#23232b",line:"#000000",text:"#f5f1e4",amber:"#ffc933",head:"#7c4dff",dim:"#8d8da0",ok:"#36e28c"};
  const COLS=[["when",6,"WHEN","#f5f1e4"],["paid",9,"PAID","#f5f1e4"],["got",9,"GOT","#f5f1e4"],["amount",8,"AMOUNT","#ffc933"]],BR=7,TW=26,TH=44,TG=3,GAP=21,LX=46,TOPY=150,RH=56;
  const BS=1.5,at=v=>Math.round(v*BS),TWd=TW*BS,THd=TH*BS;      // the board is drawn 1.5 times as large (1620 wide), its letters always on whole pixels
  const FLIP=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$.,:";
  const flapText=(v,n,right)=>{const t=String(v==null?"":v).toUpperCase().replace(/[^A-Z0-9$.,:&\/ -]/g," ").slice(0,n);return right?t.padStart(n):t.padEnd(n);};
  const footText=v=>{const t=flapText(v,7).trim();return t.padStart(t.length+Math.floor((7-t.length)/2)).padEnd(7);};      // in the middle of its seven letters
  function boardCells(d){ // every letter on the board, with its place
    const out=[];
    for(let r=0;r<BR;r++){const row=(d&&d.rows&&d.rows[r])||{};let X=LX;for(const [k,n,,col] of COLS){const t=flapText(row[k],n,k==="amount");for(let i=0;i<n;i++)out.push({x:X+i*(TW+TG),y:TOPY+r*RH,c:t[i],col});X+=n*(TW+TG)+GAP;}}
    const fy=TOPY+BR*RH+36,f=(d&&d.foot)||[];for(let j=0;j<3;j++){const t=footText(f[j]&&f[j][0]);for(let i=0;i<7;i++)out.push({x:LX+j*FS+i*(TW+TG),y:fy,c:t[i],col:"#f5f1e4"});}
    return out;
  }
  const FH=TOPY+BR*RH+36+TH+58,FS=Math.floor((FW-2*LX-7*(TW+TG)+TG)/2);
  async function boardBase(d){
    const cv=lib.createCanvas(FW*BS,FH*BS),x=cv.getContext("2d");x.scale(BS,BS);x.fillStyle=FC.bg;x.fillRect(0,0,FW,FH);x.fillStyle=FC.head;x.fillRect(0,0,FW,82);
    wordmark(x,LX,25,32,"#ffffff");text(x,"LATEST EXCHANGES",27,"KxInter700",4,FW-LX,50.8,"#ffffff","right");
    let X=LX;for(const [,n,l] of COLS){text(x,l,20,"KxInter700",3,X,TOPY-20,FC.dim);X+=n*(TW+TG)+GAP;}
    const fy=TOPY+BR*RH+36;x.fillStyle="#2a2a34";x.fillRect(LX,fy-24,FW-2*LX,2);
    ((d&&d.foot)||[]).slice(0,3).forEach((f,j)=>text(x,f[1],20,"KxInter700",2,LX+j*FS+(7*(TW+TG)-TG)/2,fy+TH+32,FC.dim,"center"));
    x.setTransform(1,0,0,1,0,0);return {cv,x};
  }
  const glyphs=new Map();
  function flap(c,col){ // one still tile
    const key=c+col;if(glyphs.has(key))return glyphs.get(key);
    const g=lib.createCanvas(TWd,THd),y=g.getContext("2d");y.scale(BS,BS);y.fillStyle=FC.tile;rr(y,0,0,TW,TH,4);y.fill();y.save();rr(y,0,0,TW,TH,4);y.clip();y.fillStyle=FC.top;y.fillRect(0,0,TW,TH/2);y.fillStyle="rgba(255,255,255,0.07)";y.fillRect(0,0,TW,1);y.restore();
    if(c!==" ")text(y,c,33,"KxInter600",0,TW/2,TH/2+12,col,"center");
    y.fillStyle=FC.line;y.fillRect(0,TH/2-1,TW,2);glyphs.set(key,g);return g;
  }
  const put=(x,g,j)=>x.drawImage(g,at(j.x),at(j.y));
  function flapping(x,j,a,b,t){ // a falling into b; t 0..1
    const A=flap(a,j.col),B=flap(b,j.col),X=at(j.x),Y=at(j.y),h=THd/2;
    x.drawImage(B,0,0,TWd,h,X,Y,TWd,h);x.drawImage(A,0,h,TWd,h,X,Y+h,TWd,h);
    if(t<0.5){const k=Math.round(h*(1-t*2));if(k>0){x.drawImage(A,0,0,TWd,h,X,Y+h-k,TWd,k);x.fillStyle=`rgba(0,0,0,${0.45*(1-k/h)})`;x.fillRect(X,Y+h-k,TWd,k);}}
    else{const k=Math.round(h*(t-0.5)*2);if(k>0){x.drawImage(B,0,h,TWd,h,X,Y+h,TWd,k);x.fillStyle=`rgba(255,255,255,${0.10*(1-k/h)})`;x.fillRect(X,Y+h,TWd,k);}}
  }
  async function board(d,prev){
    const now=boardCells(d),was=prev?boardCells(prev):now.map(c=>({...c,c:" "})),{cv,x}=await boardBase(d);
    // each changing letter turns over a few times before it lands, a little later the further right and down it is
    const jobs=[];now.forEach((c,i)=>{if(c.c===was[i].c)return;const n=3+((i*7)%4),seq=[was[i].c];for(let k=1;k<n;k++)seq.push(FLIP[(i*13+k*11+c.c.charCodeAt(0))%FLIP.length]);seq.push(c.c);jobs.push({...c,seq,at:Math.min(9,Math.floor((c.x-LX)/115)+Math.floor((c.y-TOPY)/RH)*0.45)});});
    now.forEach((c,i)=>put(x,flap(was[i].c,c.col),c));
    let gif=null;
    if(jobs.length&&lib.GifEncoder){
      const w=cv.width,h=cv.height,enc=new lib.GifEncoder(w,h,{repeat:d.loops||1,quality:d.quality||20}),STEP=0.62,last=Math.ceil(Math.max(...jobs.map(j=>j.at+(j.seq.length-1)/STEP)));
      for(let f=0;f<=last;f++){
        for(const j of jobs){const t=(f-j.at)*STEP;if(t<0)continue;const k=Math.floor(t),m=j.seq.length-1;if(k>=m)put(x,flap(j.seq[m],j.col),j);else flapping(x,j,j.seq[k],j.seq[k+1],t-k);}
        const px=x.getImageData(0,0,w,h).data;enc.addFrame(new Uint8Array(px.buffer,px.byteOffset,px.byteLength),w,h,{delay:f===last?8000:f?60:200});
      }
      gif=enc.finish();
      const at=gif.indexOf("NETSCAPE2.0",0,"latin1");if(at>3&&!d.loops)gif=Buffer.concat([gif.subarray(0,at-3),gif.subarray(at+16)]);      // (without this block a GIF plays once and stays on its last picture)
    }
    for(const j of jobs)put(x,flap(j.c,j.col),j);
    return {gif,still:await png(cv),frames:jobs.length};
  }

  // ── Exchanger stats and the exchanger leaderboard ────────────────────────────────────────────────────────────────────────────
  // d: {id,name,avatar,kind,since,total,rank,of,cells:[[label,value] x8],months:[[letter,amount] x12]}
  async function exStats(d){
    const W=1200,H=864,{cv,x}=sheet(W,H),K=KIND[d.kind]||{c:"#aab4ca",l:"PAST EXCHANGER"},k=await load("brand/k.png");
    const mr=100,mx0=W-64-mr*1.045,hy=144,s=night(x,W,H,d.id,mx0,hy,{glow:0.46,lines:0.07}),g=x.createLinearGradient(64,0,W-64,0);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);
    await face(x,d.avatar,d.name,152,hy,76,angled(x,152,hy,s.ink[1],s.ink[2]));if(KIND[d.kind]&&d.kind!=="none")tick(x,210,hy+58,23,K.c,"ok");
    const L=270,max=mx0-mr*1.045-L-30,hd=d.since?0:22;text(x,K.l,27,"KxInter700",4,L,98+hd,K.c);const N=fit(x,d.name,60,32,"KxInter700",-1,max);text(x,N.t,N.px,"KxInter700",-1,L-2,162+hd,"#ffffff");if(d.since)text(x,KIND[d.kind]?`Exchanging here since ${d.since}`:`First exchange in ${d.since}`,28,"KxInter600",0,L,206,"#c4cbdd");
    medal(x,d.id,mx0,hy,mr,k);
    // the total, and the place it takes
    text(x,"EXCHANGED",28,"KxInter700",5,66,318,"#c4cbdd");if(d.rank)text(x,"RANK",28,"KxInter700",5,W-64,318,"#c4cbdd","right");
    const R=d.rank?`#${d.rank}`:"",rw=R?width(x,R,104,"KxWide",-4):0,T=fit(x,d.total,112,54,"KxWide",-4,W-128-rw-70);
    x.save();x.shadowColor=rgba(s.ink[1],0.42);x.shadowBlur=34*HD;text(x,T.t,T.px,"KxWide",-4,60,426,g);x.restore();if(R)text(x,R,104,"KxWide",-4,W-62,426,"#ffffff","right");if(R)text(x,`of ${d.of}`,28,"KxInter600",0,W-64,466,"#aab4ca","right");
    d.cells.slice(0,8).forEach(([l,v],i)=>{const X=64+(i%4)*276,Y=528+Math.floor(i/4)*102;text(x,l,25,"KxInter700",2.5,X,Y,"#aab4ca");const V=fit(x,v,42,24,"KxInter700",-0.5,258);text(x,V.t,V.px,"KxInter700",-0.5,X-1,Y+46,"#ffffff");});
    // one bar a month
    const mx=Math.max(1,...d.months.map(m=>m[1])),bx=64,bw=(W-128+14)/d.months.length,by=H-68;d.months.forEach(([l,v],i)=>{const h=v>0?Math.max(6,64*Math.sqrt(v/mx)):3,X=bx+i*bw;x.fillStyle=v>0?(i===d.months.length-1?"#ffffff":g):"rgba(255,255,255,0.14)";rr(x,X,by-h,bw-14,h,Math.min(5,h/2));x.fill();text(x,l,21,"KxInter700",1,X+(bw-14)/2,by+29,i===d.months.length-1?"#ffffff":"#8f98ad","center");});
    return png(cv);
  }
  const MEDAL=["#ffd15c","#cfd8e6","#e09a62"];
  // d: {period, note, rows:[{id,name,avatar,total,count,owner}] (up to 10), more:"+4 more"}
  async function exBoard(d){
    // the first three stand in the middle, 4th to 10th in two columns under them; how many there are goes in the free place, or right across when there is none
    const W=1200,R=d.rows,n=Math.max(0,Math.min(10,R.length)-3),per=Math.ceil(n/2),wide=n>0&&n%2===0,FOOT=440,Y0=FOOT+24,end=n?Y0+(per+(wide?1:0))*78-12:FOOT,H=R.length?end+62:484,{cv,x}=sheet(W,H);x.fillStyle="#0a0815";x.fillRect(0,0,W,H);
    for(const [cx,cy,r,c,a] of [[W*0.5,250,620,"#7c4dff",0.40],[W,0,560,"#28d7ff",0.20],[0,H,520,"#ff4fd8",0.12]]){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(c,a));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,W,H);}
    drawSeal(x,"konvert-server-93",W/2,262,880,{ink:"#ffffff",disc:null,line:1.1,alpha:0.06});
    text(x,d.title||"TOP EXCHANGERS",46,"KxWide",-1.5,44,84,"#ffffff");const pw=width(x,d.period,26,"KxInter700",3)+44;x.fillStyle="#7c4dff";rr(x,W-44-pw,42,pw,52,26);x.fill();text(x,d.period,26,"KxInter700",3,W-44-pw/2,77.4,"#ffffff","center");
    if(!R.length){text(x,"Nobody yet. The first one takes the gold.",40,"KxInter700",0,W/2,H/2+34,"#ffffff","center");return png(cv);}
    const tag=(X,Y,al)=>{const w=94;x.fillStyle="rgba(255,200,87,0.18)";rr(x,al==="center"?X-w/2:X,Y-22,w,30,15);x.fill();text(x,"OWNER",17,"KxInter700",2,al==="center"?X:X+w/2,Y-0.8,"#ffc857","center");};
    const G=392,S=344,two=(W-S-20-G)/2,at=R.length===2?[two+S+20,two]:[(W-G)/2,44,W-44-S];      // (two of them: the pair stands in the middle)
    for(const [i,w,h] of [[1,S,276],[2,S,276],[0,G,312]]){
      const r=R[i];if(!r)continue;const c=MEDAL[i],X=at[i],Y=FOOT-h,cx=X+w/2,big=i===0;
      x.save();x.shadowColor="rgba(0,0,0,0.5)";x.shadowBlur=30*HD;x.fillStyle="#141026";rr(x,X,Y,w,h,26);x.fill();x.restore();const g=x.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,rgba(c,0.30));g.addColorStop(0.6,rgba(c,0.03));x.fillStyle=g;rr(x,X,Y,w,h,26);x.fill();x.strokeStyle=rgba(c,0.85);x.lineWidth=3;rr(x,X+1.5,Y+1.5,w-3,h-3,25);x.stroke();
      const ar=big?56:46,ay=Y+24+faceR(ar);await face(x,r.avatar,r.name,cx,ay,ar,c);
      const dr=big?22:19;x.fillStyle="#141026";x.beginPath();x.arc(cx+ar*0.86,ay+ar*0.70,dr+4,0,TAU);x.fill();x.fillStyle=c;x.beginPath();x.arc(cx+ar*0.86,ay+ar*0.70,dr,0,TAU);x.fill();text(x,String(i+1),big?26:22,"KxInter700",0,cx+ar*0.86,ay+ar*0.70+(big?9.4:8),"#0b0817","center");
      const N=fit(x,r.name,big?34:30,19,"KxInter700",-0.3,w-36);text(x,N.t,N.px,"KxInter700",-0.3,cx,Y+(big?195:169),"#ffffff","center");
      const A=fit(x,r.total,big?48:39,22,"KxWide",-1.5,w-40);text(x,A.t,A.px,"KxWide",-1.5,cx,Y+(big?251:217),c,"center");if(r.tier)await pill(x,r.tier[0],cx-pillW(r.tier[0],19)/2,Y+(big?263:228),{px:19,tier:r.tier[1]});else text(x,r.count,24,"KxInter600",0,cx,Y+(big?287:251),"#b9c1d4","center");if(r.owner)tag(X+14,Y+38);
    }
    for(let i=3;i<n+3;i++){
      const r=R[i],q=i-3,X=q<per?44:612,Y=Y0+(q%per)*78,w=544;x.fillStyle="rgba(255,255,255,0.065)";rr(x,X,Y,w,66,18);x.fill();
      text(x,String(i+1),27,"KxInter700",0,X+34,Y+42.8,"#aab4ca","center");await face(x,r.avatar,r.name,X+88,Y+33,20,"rgba(255,255,255,0.35)");
      const aw=width(x,r.total,29,"KxInter700",-0.3);text(x,r.total,29,"KxInter700",-0.3,X+w-20,Y+(r.count?32:43.4),"#ffffff","right");if(r.count)text(x,r.count,20,"KxInter600",0,X+w-20,Y+54,"#aab4ca","right");
      const room=w-128-Math.max(aw,120)-34-(r.owner?104:0),N=fit(x,r.name,28,18,"KxInter600",0,room),nw=text(x,N.t,N.px,"KxInter600",0,X+128,Y+33+N.px*0.36,"#ffffff");if(r.owner)tag(X+128+nw+10,Y+40);
    }
    if(n){const X=wide?44:612,Y=Y0+(wide?per:per-1)*78,w=wide?W-88:544;const g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,"rgba(124,77,255,0.55)");g.addColorStop(1,"rgba(40,215,255,0.30)");x.fillStyle=g;rr(x,X,Y,w,66,18);x.fill();const V=fit(x,d.more,31,20,"KxWide",-1,250);text(x,V.t,V.px,"KxWide",-1,X+24,Y+33+V.px*0.35,"#ffffff");text(x,d.hint||"Your place: My Stats",22,"KxInter600",0,X+w-20,Y+41,"#e3defc","right");}
    text(x,d.note,20,"KxInter600",0,W/2,(end+H)/2+7.2,"#8f98ad","center");
    return png(cv);
  }
  // ── Pictures for the everyday commands (v74) ─────────────────────────────────────────────────────────────────────────────────
  // /stats, /rank, /leaderboard, /myexchanges, /rates, /market, /fee, /convert, /estimate, /tierlist, /snapshot and the rest: one sheet, 1000 wide, made of blocks from
  // top to bottom and exactly as tall as they need. index.js says what is on it, this only draws:
  //   d = {seal (a person's ID, else Konvert's own colours), alert (red), head:{…}, blocks:[{t, …}], note}
  // The bottom left corner stays empty: Discord puts its ALT mark there.
  const PNW=1000,PM=52,PI=PNW-2*PM,UP="#2ee68a",DOWN="#ff5c74",DIM="#a9b3c9",SOFT="#c4cbdd",WHITE="#ffffff";
  const scratch=lib.createCanvas(4,4).getContext("2d");
  const finish=t=>FINISH[Math.max(0,Math.min(FINISH.length-1,Number(t)||0))];
  // A piece of a tier's own metal, cut to a rounded shape
  async function metal(x,tier,X,Y,W,H,r,k=2.1,calm=0){
    const F=finish(tier),im=await load(`cards/${F.f}.webp`),sw=Math.min(im.width,W*k),sh=Math.min(im.height,sw*H/W),sx=(im.width-sw)*0.32,sy=(im.height-sh)*0.3;
    x.save();rr(x,X,Y,W,H,r);x.clip();x.drawImage(im,sx,sy,sw,sh,X,Y,W,H);
    const v=F.dark?0:Math.max(F.veil*0.75,calm);if(v){x.fillStyle=`rgba(4,3,12,${v})`;x.fillRect(X,Y,W,H);}
    const g=x.createLinearGradient(0,Y,0,Y+H);g.addColorStop(0,"rgba(255,255,255,0.30)");g.addColorStop(0.5,"rgba(255,255,255,0.02)");g.addColorStop(1,"rgba(0,0,0,0.22)");x.fillStyle=g;x.fillRect(X,Y,W,H);x.restore();
    x.strokeStyle=F.dark?"rgba(255,255,255,0.75)":"rgba(255,255,255,0.42)";x.lineWidth=2;rr(x,X+1,Y+1,W-2,H-2,Math.max(1,r-1));x.stroke();
    return F;
  }
  // A small label in a pill. o: {tier} = in that tier's metal, {fill,ink} = plain
  const pillW=(t,px=23,ls=2.2)=>width(scratch,t,px,"KxInter700",ls)+2*Math.round(px*0.85);
  async function pill(x,t,X,Y,o={}){
    const px=o.px||23,h=Math.round(px*1.74),w=pillW(t,px),b=Y+h/2+px*0.364;
    if(o.tier!==undefined&&o.tier!==null){const F=await metal(x,o.tier,X,Y,w,h,h/2,2.1,0.42);text(x,t,px,"KxInter700",2.2,X+w/2+1,b+1,F.dark?"rgba(255,255,255,0.55)":"rgba(0,0,0,0.55)","center");text(x,t,px,"KxInter700",2.2,X+w/2,b,F.ink,"center");}
    else{x.fillStyle=o.fill||"rgba(124,77,255,0.95)";rr(x,X,Y,w,h,h/2);x.fill();text(x,t,px,"KxInter700",2.2,X+w/2,b,o.ink||WHITE,"center");}
    return w;
  }
  const tri=(x,cx,cy,w,up,c)=>{const h=w*0.82;x.fillStyle=c;x.beginPath();if(up){x.moveTo(cx-w/2,cy+h/2);x.lineTo(cx+w/2,cy+h/2);x.lineTo(cx,cy-h/2);}else{x.moveTo(cx-w/2,cy-h/2);x.lineTo(cx+w/2,cy-h/2);x.lineTo(cx,cy+h/2);}x.closePath();x.fill();};
  const FIAT_SIGN={USD:"$",CAD:"C$",EUR:"\u20AC",GBP:"\u00A3",AUD:"A$",JPY:"\u00A5",MXN:"M$",SGD:"S$",CHF:"Fr",AED:"AED"};
  // What stands in front of a line: a coin, a currency, a face, a number
  async function mark(x,m,cx,cy,r){
    if(m.coin)return disc(x,m.coin,cx,cy,r);
    if(m.pay&&/^[a-z]+$/.test(m.pay)){const im=await load(`pay/${m.pay}.png`).catch(()=>null);if(im){const k=r*1.84;x.drawImage(small(im,k,k),cx-k/2,cy-k/2,k,k);return;}}      // v75h: the payment method's own tile
    if(m.fiat){const g=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);g.addColorStop(0,"#38d996");g.addColorStop(1,"#0c7a4d");x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.strokeStyle="rgba(255,255,255,0.35)";x.lineWidth=Math.max(1.5,r*0.05);x.beginPath();x.arc(cx,cy,r-x.lineWidth/2,0,TAU);x.stroke();const s=FIAT_SIGN[m.fiat]||m.fiat,T=fit(x,s,r*(s.length>2?0.66:s.length>1?0.86:1.16),10,"KxInter700",0,r*1.56);text(x,T.t,T.px,"KxInter700",0,cx,cy+T.px*0.36,WHITE,"center");return;}
    if(m.name!==undefined)return face(x,m.face||null,m.name,cx,cy,r-6,m.ring||"rgba(255,255,255,0.35)");
    if(m.sign){x.fillStyle=m.fill||"rgba(255,255,255,0.10)";x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();const T=fit(x,m.sign,r*0.86,10,"KxInter700",0,r*1.5);text(x,T.t,T.px,"KxInter700",0,cx,cy+T.px*0.36,m.ink||WHITE,"center");}
  }
  const tone=v=>v==="up"?UP:v==="down"?DOWN:v==="gold"?"#ffd15c":v==="dim"?DIM:v==="bad"?"#ff6b7a":WHITE;
  // Words over as many lines as they need
  function wrap(t,px,f,max,ls=0){const out=[];let l="";for(const w of String(t).split(" ")){const n=l?l+" "+w:w;if(l&&width(scratch,n,px,f,ls)>max){out.push(l);l=w;}else l=n;}if(l)out.push(l);return out;}
  const bigFit=b=>{if(b.fit)return b.fit;let px=96,L;for(;;px-=4){L=wrap(b.text,px,"KxWide",PI,-px*0.036);if(px<=40||(L.length<=(px>=68?2:3)&&L.every(l=>width(scratch,l,px,"KxWide",-px*0.036)<=PI)))break;}return b.fit={px,L:L.slice(0,3)};};

  const BLOCK={
    // one big figure, and a second one at the right
    hero:{h:b=>(b.sub||(b.right&&b.right.sub)?170:128),async draw(x,b,Y,P){
      text(x,b.label,26,"KxInter700",4.5,PM+2,Y+22,SOFT);const R=b.right,rv=R?String(R.value):"",rf=R?fit(x,rv,R.px||80,34,"KxWide",-3,340):null,rw=R?width(x,rf.t,rf.px,"KxWide",-3):0;
      if(R)text(x,R.label,26,"KxInter700",4.5,PNW-PM,Y+22,SOFT,"right");
      const T=fit(x,b.value,104,44,"KxWide",-4,PI-(R?rw+56:0));x.save();x.shadowColor=rgba(P.a,0.42);x.shadowBlur=32*HD;text(x,T.t,T.px,"KxWide",-T.px*0.038,PM-4,Y+122,b.tone?tone(b.tone):P.g);x.restore();
      if(R)text(x,rf.t,rf.px,"KxWide",-3,PNW-PM+1,Y+122,R.tone?tone(R.tone):WHITE,"right");
      if(b.sub)text(x,b.sub,27,"KxInter600",0,PM+1,Y+164,DIM);if(R&&R.sub)text(x,R.sub,27,"KxInter600",0,PNW-PM,Y+164,DIM,"right");
    }},
    // the way to the next tier: from this tier's metal to the next one's (b.next null = the top is reached: a full track that ends in this tier's own metal)
    bar:{h:()=>92,async draw(x,b,Y,P){
      text(x,b.left,28,"KxInter700",0,PM+1,Y+24,WHITE);if(b.right)text(x,b.right,28,"KxInter600",0,PNW-PM,Y+24,SOFT,"right");
      const r=23,cy=Y+68,h=24,top=b.next===null||b.next===undefined,p=top?1:Math.max(0,Math.min(1,Number(b.pct)||0)),A=PM+(top?0:2*r-4),B=PNW-PM-2*r+4,W=B-A;
      x.fillStyle="rgba(255,255,255,0.12)";x.fillRect(A,cy-h/2,W,h);
      if(p>0){const fw=Math.max(14,W*p);x.save();x.shadowColor=rgba(P.a,0.5);x.shadowBlur=14*HD;x.fillStyle=P.g;if(top)rr(x,A,cy-h/2,fw,h,h/2);else{x.beginPath();x.moveTo(A,cy-h/2);x.lineTo(A+fw-h/2,cy-h/2);x.arc(A+fw-h/2,cy,h/2,-TAU/4,TAU/4);x.lineTo(A,cy+h/2);x.closePath();}x.fill();x.restore();}
      const dot=async(cx,t)=>{x.fillStyle="#0a0815";x.beginPath();x.arc(cx,cy,r+6,0,TAU);x.fill();await metal(x,t,cx-r,cy-r,2*r,2*r,r,5.5);};
      if(!top)await dot(PM+r,b.tier);await dot(PNW-PM-r,top?b.tier:b.next);
    }},
    // small figures: [label, value, tone, mark]
    cells:{h:b=>Math.ceil(b.items.length/(b.cols||3))*100-20,async draw(x,b,Y){
      const n=b.cols||3,w=PI/n;let i=0;
      for(const [l,v,t,m] of b.items){
        const X=PM+(i%n)*w,y=Y+Math.floor(i/n)*100;i++;text(x,l,25,"KxInter700",2.6,X+1,y+20,DIM);
        let vx=X;if(m){await mark(x,m,X+19,y+53,19);vx+=50;}
        const V=fit(x,String(v),b.px||43,22,"KxInter700",-0.6,w-22-(vx-X));text(x,V.t,V.px,"KxInter700",-0.6,vx,y+68,tone(t));
      }
    }},
    // lines. b.cols 1 or 2 · b.title · items: {mark, title, sub, right, rsub, rtone, dir (1/-1: an arrow before rsub), hot, no, tier}
    rows:{h:b=>(b.titles?58:0)+Math.ceil(b.items.length/(b.cols||1))*((b.rh||84)+(b.gap===undefined?10:b.gap))-(b.gap===undefined?10:b.gap),async draw(x,b,Y,P){
      const cols=b.cols||1,g=b.gap===undefined?10:b.gap,rh=b.rh||84,cg=24,w=(PI-(cols-1)*cg)/cols,per=Math.ceil(b.items.length/cols);let y0=Y;
      if(b.titles){for(let c=0;c<cols;c++){const t=b.titles[c];if(t)text(x,t[0],27,"KxInter700",3.5,PM+c*(w+cg)+2,Y+26,t[1]?tone(t[1]):SOFT);}y0+=58;}
      for(let i=0;i<b.items.length;i++){
        const it=b.items[i];if(!it)continue;const c=Math.floor(i/per),X=PM+c*(w+cg),y=y0+(i%per)*(rh+g),mid=y+rh/2,big=rh>=78;
        if(it.hot){const f=x.createLinearGradient(X,0,X+w,0);f.addColorStop(0,rgba(P.a,0.40));f.addColorStop(1,rgba(P.b,0.20));x.fillStyle=f;rr(x,X,y,w,rh,20);x.fill();x.strokeStyle=P.g;x.lineWidth=3;rr(x,X+1.5,y+1.5,w-3,rh-3,18.5);x.stroke();}
        else{x.fillStyle="rgba(255,255,255,0.062)";rr(x,X,y,w,rh,20);x.fill();}
        let L=X+22,R=X+w-22;
        if(it.no!==undefined){const nw=Math.max(46,width(x,String(it.no),29,"KxInter700",-0.5));text(x,String(it.no),29,"KxInter700",-0.5,L+nw/2,mid+10.6,it.hot?WHITE:DIM,"center");L+=nw+16;}
        if(it.mark){const r=b.mr||(big?27:22);await mark(x,it.mark,L+r,mid,r);L+=2*r+18;}
        const tp=b.tp||(big?33:29),sp=b.sp||(big?24:21),two=it.sub||it.rsub,ty=two?mid-(big?4:3):mid+tp*0.36,sy=mid+(big?27:23);
        const rw=it.right?width(x,it.right,tp,"KxInter700",-0.4):0,rs=it.rsub?width(x,it.rsub,sp,"KxInter600",0)+(it.dir?sp*0.95:0):0,room=R-L-Math.max(rw,0)-26;
        if(it.right)text(x,it.right,tp,"KxInter700",-0.4,R,it.rsub?mid-(big?4:3):mid+tp*0.36,tone(it.rtone),"right");
        if(it.rsub){const cc=it.dir>0?UP:it.dir<0?DOWN:DIM;text(x,it.rsub,sp,"KxInter600",0,R,sy,cc,"right");if(it.dir)tri(x,R-rs+sp*0.30,sy-sp*0.36,sp*0.58,it.dir>0,cc);}
        const T=fit(x,it.title,tp,Math.round(tp*0.62),"KxInter700",-0.4,room);text(x,T.t,T.px,"KxInter700",-0.4,L,it.sub?ty:mid+T.px*0.36,WHITE);
        if(it.sub){const S=fit(x,it.sub,sp,Math.round(sp*0.7),"KxInter600",0,R-L-rs-22);text(x,S.t,S.px,"KxInter600",0,L,sy,DIM);}
      }
    }},
    // two sides next to each other: what goes in, what comes out. sides: [{label, mark, value, sub, chip}] · arrow
    swap:{h:b=>(b.title?46:0)+(b.h||236),async draw(x,b,Y,P){
      const g=b.arrow?72:24,w=(PI-g)/2,h=b.h||236;if(b.title){text(x,b.title,26,"KxInter700",4.5,PM+2,Y+22,SOFT);Y+=46;}
      for(let i=0;i<2;i++){
        const s=b.sides[i],X=PM+i*(w+g),hot=b.hot===undefined?i===1:b.hot===i;
        if(hot){const f=x.createLinearGradient(X,Y,X+w,Y+h);f.addColorStop(0,rgba(P.a,0.36));f.addColorStop(1,rgba(P.b,0.18));x.fillStyle=f;}else x.fillStyle="rgba(255,255,255,0.062)";
        rr(x,X,Y,w,h,26);x.fill();x.strokeStyle=hot?P.g:"rgba(255,255,255,0.10)";x.lineWidth=hot?3:1.5;rr(x,X+1.5,Y+1.5,w-3,h-3,24.5);x.stroke();
        let lx=X+30;if(s.mark){await mark(x,s.mark,X+30+26,Y+56,26);lx+=68;}
        const L=fit(x,s.label,26,17,"KxInter700",2.6,X+w-24-lx);text(x,L.t,L.px,"KxInter700",2.6,lx,Y+56+L.px*0.364,SOFT);
        const V=fit(x,s.value,62,26,"KxWide",-2,w-56);text(x,V.t,V.px,"KxWide",-V.px*0.03,X+28,Y+(s.sub?146:160),WHITE);
        if(s.sub){const S=fit(x,s.sub,29,18,"KxInter600",0,w-58);text(x,S.t,S.px,"KxInter600",0,X+30,Y+196,s.tone?tone(s.tone):SOFT);}
      }
      if(b.arrow){const cx=PNW/2,cy=Y+h/2;x.fillStyle=P.g;x.beginPath();x.arc(cx,cy,30,0,TAU);x.fill();x.strokeStyle="#0b0817";x.lineWidth=5;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(cx-12,cy);x.lineTo(cx+12,cy);x.moveTo(cx+3,cy-9);x.lineTo(cx+12,cy);x.lineTo(cx+3,cy+9);x.stroke();}
    }},
    // label left, value right, like a receipt. items: [label, value, tone, big]
    ledger:{h:b=>b.items.reduce((s,i)=>s+(i[3]?84:62),0)-14,async draw(x,b,Y){
      let y=Y;for(const [l,v,t,big] of b.items){const h=big?84:62,px=big?46:32;if(y>Y){x.fillStyle="rgba(255,255,255,0.10)";x.fillRect(PM,y-10,PI,1.5);}const V=fit(x,String(v),px,20,big?"KxWide":"KxInter700",big?-1.6:-0.4,PI*0.68);text(x,l,big?30:29,"KxInter600",0,PM+1,y+(big?40:30),big?WHITE:DIM);text(x,V.t,V.px,big?"KxWide":"KxInter700",big?-1.6:-0.4,PNW-PM,y+(big?46:30),tone(t),"right");y+=h;}
    }},
    // the fee table: heads [3 words], items [amount, one way, the other way]
    fees:{h:b=>52+b.items.length*76-6,async draw(x,b,Y,P){
      const c=[PM+1,PM+PI*0.56,PM+PI*0.862];b.heads.forEach((t,i)=>text(x,t,22,"KxInter700",1.8,c[i],Y+20,SOFT,i?"center":"left"));
      b.items.forEach((r,i)=>{const y=Y+46+i*76;x.fillStyle="rgba(255,255,255,0.062)";rr(x,PM-14,y,PI+28,66,18);x.fill();text(x,r[0],31,"KxInter700",-0.3,c[0]+8,y+44,WHITE);text(x,r[1],35,"KxWide",-1.2,c[1],y+45.6,P.g,"center");text(x,r[2],35,"KxWide",-1.2,c[2],y+45.6,P.g,"center");});
    }},
    // the ladder: sixteen plates, each in its own metal. items: [name, from, here]
    tiers:{h:b=>Math.ceil(b.items.length/4)*(132+16)-16,async draw(x,b,Y,P){
      const g=16,w=(PI-3*g)/4,h=132;
      for(let i=0;i<b.items.length;i++){
        const [n,a,here]=b.items[i],X=PM+(i%4)*(w+g),y=Y+Math.floor(i/4)*(h+g);
        x.save();x.shadowColor="rgba(0,0,0,0.5)";x.shadowBlur=14*HD;x.shadowOffsetY=5*HD;x.fillStyle="#141026";rr(x,X,y,w,h,18);x.fill();x.restore();
        const F=await metal(x,i,X,y,w,h,18,2.6),T=fit(x,n,29,17,"KxInter700",-0.2,w-36);raised(x,T.t,T.px,"KxInter700",-0.2,X+18,y+82,F);raised(x,a,24,"KxInter600",0,X+18,y+113,F,F.sub);
        if(here){x.strokeStyle="#ffffff";x.lineWidth=5;rr(x,X-3.5,y-3.5,w+7,h+7,21);x.stroke();const pw=pillW("YOU",19);await pill(x,"YOU",X+w-pw-12,y+12,{px:19,fill:"#ffffff",ink:"#0b0817"});}
      }
    }},
    // one bar for each day or month. items: [letter, amount]
    days:{h:()=>118,async draw(x,b,Y,P){
      const n=b.items.length,mx=Math.max(1,...b.items.map(m=>m[1])),gap=n>20?6:12,bw=(PI+gap)/n,by=Y+84;b.items.forEach(([l,v],i)=>{const h=v>0?Math.max(7,78*Math.sqrt(v/mx)):3,X=PM+i*bw,last=i===n-1;x.fillStyle=v>0?(last?WHITE:P.g):"rgba(255,255,255,0.14)";rr(x,X,by-h,bw-gap,h,Math.min(5,h/2));x.fill();if(l)text(x,l,21,"KxInter700",0.6,X+(bw-gap)/2,by+30,last?WHITE:"#8f98ad","center");});
    }},
    // a few big words, like a prize
    big:{h:b=>{const {px,L}=bigFit(b);return 40+L.length*Math.round(px*1.08)-Math.round(px*0.2);},async draw(x,b,Y,P){
      const {px,L}=bigFit(b);text(x,b.label,26,"KxInter700",4.5,PM+2,Y+22,SOFT);
      L.forEach((l,i)=>{const T=fit(x,l,px,28,"KxWide",-px*0.036,PI);x.save();x.shadowColor=rgba(P.a,0.42);x.shadowBlur=30*HD;text(x,T.t,T.px,"KxWide",-T.px*0.036,PM-3,Y+40+px*0.80+i*Math.round(px*1.08),P.g);x.restore();});
    }},
    // a sentence
    say:{h:b=>(b.lines||(b.lines=wrap(b.text,b.px||31,"KxInter600",PI))).length*Math.round((b.px||31)*1.42)-8,async draw(x,b,Y){const px=b.px||31,lh=Math.round(px*1.42);b.lines.forEach((l,i)=>text(x,l,px,"KxInter600",0,b.center?PNW/2:PM+1,Y+px*0.78+i*lh,b.tone?tone(b.tone):SOFT,b.center?"center":"left"));}},
  };
  // The head: a person (face, tier or kind, name, a line, their seal) or a title with a pill
  const HEADP=214,HEADT=112;
  async function panelHead(x,h,d,P,k){
    if(h.name!==undefined){
      const cy=48+HEADP/2-20,r=68,L=PM+2*faceR(r)+30,mr=84,mx=PNW-PM-mr*1.045,max=mx-mr*1.045-24-L;
      await face(x,h.face||null,h.name,PM+faceR(r),cy,r,angled(x,PM+faceR(r),cy,P.a,P.b));
      let cx=L;const chips=(h.chips||[]).slice(0,2),top=cy-(h.sub?74:56);
      for(const c of chips)cx+=await pill(x,c.t,cx,top,{...c,px:c.px||22})+10;
      const base=top+(chips.length?38+56:58),N=fit(x,h.name,56,30,"KxInter700",-1,max);text(x,N.t,N.px,"KxInter700",-1,L-2,base,WHITE);
      if(h.sub){const S=fit(x,h.sub,27,18,"KxInter600",0,max);text(x,S.t,S.px,"KxInter600",0,L,base+42,SOFT);}
      medal(x,d.seal,mx,cy,mr,k);return;
    }
    const kh=50,kw=kh*k.width/k.height;x.drawImage(small(k,kw,kh),PM,46,kw,kh);
    const pw=h.pill?pillW(h.pill,24):0,T=fit(x,h.title,44,26,"KxWide",-1.4,PI-kw-22-(pw?pw+24:0));text(x,T.t,T.px,"KxWide",-1.4,PM+kw+22,46+kh/2+T.px*0.36,WHITE);
    if(h.pill)await pill(x,h.pill,PNW-PM-pw,46+kh/2-21,{px:24,fill:h.pillTone==="up"?"rgba(46,230,138,0.20)":h.pillTone==="down"?"rgba(255,92,116,0.22)":"rgba(124,77,255,0.95)",ink:h.pillTone?tone(h.pillTone):WHITE});
  }
  async function panel(d){
    const k=await load("brand/k.png"),H0=d.head.name!==undefined?48+HEADP:48+HEADT-24,GAP=34;let H=H0;const at=[];
    for(const b of d.blocks||[]){const B=BLOCK[b.t];if(!B)throw new Error(`no block ${b.t}`);at.push([B,b,H]);H+=B.h(b)+(b.after===undefined?GAP:b.after);}
    H+=54;const {cv,x}=sheet(PNW,Math.round(H));let P;
    if(d.seal&&!d.alert){const s=night(x,PNW,H,d.seal,PNW-PM-88,142,{glow:0.44,lines:0.065});P={a:s.ink[1],b:s.ink[2]};}
    else{
      const c=d.alert?[["#ff3d57",0.34],["#7c1030",0.30],["#ff7a3d",0.10]]:[["#7c4dff",0.42],["#28d7ff",0.18],["#ff4fd8",0.13]];x.fillStyle="#0a0815";x.fillRect(0,0,PNW,H);
      for(const [i,[cx,cy,r]] of [[PNW*0.62,40,720],[PNW,H*0.62,560],[0,H,520]].entries()){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(c[i][0],c[i][1]));g.addColorStop(1,rgba(c[i][0],0));x.fillStyle=g;x.fillRect(0,0,PNW,H);}
      drawSeal(x,"konvert-server-93",PNW*0.72,Math.min(H*0.4,320),760,{ink:"#ffffff",disc:null,line:1.1,alpha:0.055});P=d.alert?{a:"#ff5c74",b:"#ff9a5c"}:{a:"#9a6bff",b:"#38d0ff"};
    }
    P.g=x.createLinearGradient(PM,0,PNW-PM,0);P.g.addColorStop(0,P.a);P.g.addColorStop(1,P.b);
    await panelHead(x,d.head,d.seal?d:{...d,seal:"konvert-server-93"},P,k);
    for(const [B,b,Y] of at)await B.draw(x,b,Y,P);
    // the last line: a note in the middle, the name at the right on a person's picture (the left corner stays free)
    if(d.note){const N=fit(x,d.note,23,16,"KxInter600",0,PNW-2*158);text(x,N.t,N.px,"KxInter600",0,PNW/2,H-31,"#98a2b8","center");}
    if(d.head.name!==undefined){const wh=19;wordmark(x,PNW-PM-wordW(wh),H-31-wh*0.93,wh,"rgba(255,255,255,0.42)");}
    return png(cv);
  }

  // ── The ticket's first card (v75): one slim strip ────────────────────────────────────────────────────────────────────────────
  // What goes in and what comes out, and under it where the ticket stands: a red light until somebody claims it, then who that is, with their seal.
  //   d = {a, b: {mark, value, name, sub} (b can be missing), la, lb: the words above them, state: "open"|"claimed"|"hold"|"done"|"closed", say, right, who: {id, name, face, kind, line, pill}}
  const LAMP={go:["#1fce7c","#0f7a49"],stop:["#ff5468","#8e1d33"],wait:["#f5b53d","#8a5a10"],ok:["#8f7bff","#4b2fb0"],off:["#8f98ad","#3a4155"]};
  // The ground of every strip, and a light: go (an arrow), stop and wait (two bars), ok (a tick)
  function ground(x,W,H){
    x.fillStyle="#0c0918";x.fillRect(0,0,W,H);
    for(const [cx,cy,r,c,a] of [[W*0.7,-40,620,"#7c4dff",0.36],[W,H,430,"#28d7ff",0.13],[0,H,420,"#ff4fd8",0.08]]){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(c,a));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,W,H);}
    drawSeal(x,"konvert-server-93",W*0.72,H*0.5,640,{ink:"#ffffff",disc:null,line:1.1,alpha:0.05});
  }
  function lamp(x,kind,cx,cy,r,o={}){
    const c=LAMP[kind]||LAMP.off,glow=o.glow===undefined?0.5:o.glow,dx=(o.dx||0)*r;
    const g=x.createRadialGradient(cx,cy,r*0.5,cx,cy,r*2.1);g.addColorStop(0,rgba(c[0],glow));g.addColorStop(1,rgba(c[0],0));x.fillStyle=g;x.beginPath();x.arc(cx,cy,r*2.1,0,TAU);x.fill();
    const q=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);q.addColorStop(0,c[0]);q.addColorStop(1,c[1]);x.fillStyle=q;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();
    x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();x.globalAlpha=o.ink===undefined?1:o.ink;x.strokeStyle=WHITE;x.lineWidth=r*0.2;x.lineCap="round";x.lineJoin="round";x.beginPath();
    if(kind==="go"){x.moveTo(cx+dx-r*0.42,cy);x.lineTo(cx+dx+r*0.42,cy);x.moveTo(cx+dx+r*0.08,cy-r*0.36);x.lineTo(cx+dx+r*0.44,cy);x.lineTo(cx+dx+r*0.08,cy+r*0.36);}
    else if(kind==="ok"){x.moveTo(cx-r*0.42,cy+r*0.04);x.lineTo(cx-r*0.1,cy+r*0.36);x.lineTo(cx+r*0.46,cy-r*0.32);}
    else{x.moveTo(cx-r*0.2,cy-r*0.34);x.lineTo(cx-r*0.2,cy+r*0.34);x.moveTo(cx+r*0.2,cy-r*0.34);x.lineTo(cx+r*0.2,cy+r*0.34);}
    x.stroke();x.restore();
  }
  const tile=(x,X,Y,w,h,c,r=24)=>{x.fillStyle=rgba(c,0.13);rr(x,X,Y,w,h,r);x.fill();x.strokeStyle=rgba(c,0.55);x.lineWidth=2.5;rr(x,X+1.25,Y+1.25,w-2.5,h-2.5,r-1);x.stroke();};
  // who has the ticket: name, how far they are good for, their seal
  async function whoRow(x,who,TM,IW,Y,h,cy){
    const K=KIND[who.kind]||KIND.exchanger,r=36,fx=TM+22+faceR(r),sr=40,sx=PNW-TM-20-sr*1.045;tile(x,TM,Y,IW,h,K.c,26);
    await face(x,who.face||null,who.name,fx,cy,r,K.c);
    const L=fx+faceR(r)+20,S=sealSpec(who.id),code=`SEAL ${S.code}`,cw=width(x,code,18,"KxInter700",2.2),max=sx-sr*1.045-20-cw-18-L;
    const pw=who.pill?pillW(who.pill,17)+14:0,N=fit(x,who.name,35,20,"KxInter700",-0.4,max-44-pw),nw=text(x,N.t,N.px,"KxInter700",-0.4,L,cy-5,WHITE);
    tick(x,L+nw+25,cy-17,13,K.c,"ok");
    if(who.pill)await pill(x,who.pill,L+nw+50,cy-32,{px:17,fill:"rgba(255,255,255,0.13)",ink:"#dfe4f2"});
    const Q=fit(x,who.line,25,15,"KxInter600",0,max);text(x,Q.t,Q.px,"KxInter600",0,L,cy+30,"#aab4ca");
    medal(x,who.id,sx,cy,sr,await load("brand/k.png"));text(x,code,18,"KxInter700",2.2,sx-sr*1.045-16,cy+6.5,"#aab4ca","right");
  }
  // where the ticket stands: the light, what it means
  function stateRow(x,d,TM,IW,Y,h,cy){
    const k=d.state==="done"?"ok":d.state==="closed"?"off":d.state==="claimed"?"go":d.state==="review"?"wait":"stop",c=d.state==="done"?"#1fce7c":LAMP[k][0];tile(x,TM,Y,IW,h,c);
    if(d.state==="done")tick(x,TM+44,cy,22,"#1fce7c","ok");else lamp(x,k,TM+44,cy,22);
    const rw=d.right?width(x,d.right,25,"KxInter600",0)+30:0,T=fit(x,d.say||"",32,18,"KxInter700",-0.4,IW-86-26-rw);text(x,T.t,T.px,"KxInter700",-0.4,TM+86,cy+T.px*0.36,WHITE);
    if(d.right)text(x,d.right,25,"KxInter600",0,PNW-TM-26,cy+9,"#c4cbdd","right");
  }
  // v75i: the first picture of a ticket, 1.6 times as high: both sides as large tiles, what the exchanger gets and sends in one line, then whether anybody may send (or who has the ticket)
  async function ticketBig(d){
    const TM=34,TY=26,IW=PNW-2*TM,who=d.state==="claimed"?d.who:null,two=!!d.b,gap=68,w=two?(IW-gap)/2:IW,th=two?(d.a.sub||d.b.sub?240:212):134,job=!who&&d.job?68:0,low=who?122:72,H=TY+th+12+(job?job+10:0)+low+24,{cv,x}=sheet(PNW,H);ground(x,PNW,H);
    const g=x.createLinearGradient(TM,0,PNW-TM,0);g.addColorStop(0,"#9a6bff");g.addColorStop(1,"#38d0ff");
    const r=41,S2=[d.a,d.b].filter(Boolean),vx=Math.min(...S2.map(s=>s.value?fit(x,s.value,two?74:60,28,"KxWide",-2.4,two?w-54:IW*0.46).px:99)),nx=Math.min(...S2.map(s=>s.name?fit(x,s.name,40,20,"KxInter700",-0.5,two||!s.value?w-28-2*r-20-20:IW*0.38).px:99));      // (both amounts and both names in one size)
    const side=async(s,X,label,hot)=>{
      const Y=TY,cy=two?Y+26+r:Y+th/2,L=X+28+2*r+20;
      if(hot){const f=x.createLinearGradient(X,Y,X+w,Y+th);f.addColorStop(0,"rgba(124,77,255,0.34)");f.addColorStop(1,"rgba(56,208,255,0.16)");x.fillStyle=f;}else x.fillStyle="rgba(255,255,255,0.065)";
      rr(x,X,Y,w,th,26);x.fill();x.strokeStyle=hot?g:"rgba(255,255,255,0.14)";x.lineWidth=hot?3:2;rr(x,X+1.5,Y+1.5,w-3,th-3,24.5);x.stroke();
      await mark(x,s.mark,X+28+r,cy,r);
      text(x,label||"",25,"KxInter700",2.6,L+1,cy-12,"#c4cbdd");
      if(s.name)text(x,fit(x,s.name,nx,20,"KxInter700",-0.5,w).t,nx,"KxInter700",-0.5,L,cy+32,WHITE);
      if(s.value)text(x,fit(x,s.value,vx,28,"KxWide",-2.4,w).t,vx,"KxWide",-vx*0.032,two?X+26:X+w-28,two?Y+130+vx*0.72:cy+vx*0.36,WHITE,two?"left":"right");
      if(s.sub){const S=fit(x,s.sub,26,17,"KxInter600",0,w-56);text(x,S.t,S.px,"KxInter600",0,X+29,Y+219,"#b4bdd2");}
    };
    await side(d.a,TM,d.la);
    if(two){
      const cx=PNW/2,cy=TY+th/2;await side(d.b,TM+w+gap,d.lb,true);
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,29,0,TAU);x.fill();x.strokeStyle=INK;x.lineWidth=5.2;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(cx-12,cy);x.lineTo(cx+12,cy);x.moveTo(cx+3,cy-9.5);x.lineTo(cx+12,cy);x.lineTo(cx+3,cy+9.5);x.stroke();
    }
    let Y=TY+th+12;
    if(job){
      const c="#8f63ff",l="EXCHANGER",lw=width(x,l,20,"KxInter700",2)+32,L=TM+15+lw+18,T=fit(x,d.job,32,17,"KxInter700",-0.4,PNW-TM-20-L);x.fillStyle=rgba(c,0.17);rr(x,TM,Y,IW,job,22);x.fill();x.strokeStyle=rgba(c,0.6);x.lineWidth=2.5;rr(x,TM+1.25,Y+1.25,IW-2.5,job-2.5,20.75);x.stroke();
      x.fillStyle="#7c4dff";rr(x,TM+15,Y+job/2-19.5,lw,39,19.5);x.fill();text(x,l,20,"KxInter700",2,TM+15+lw/2+1,Y+job/2+7.2,WHITE,"center");text(x,T.t,T.px,"KxInter700",-0.4,L,Y+job/2+T.px*0.36,WHITE);Y+=job+10;
    }
    if(who)await whoRow(x,who,TM,IW,Y,low,Y+low/2);else stateRow(x,d,TM,IW,Y,low,Y+low/2);
    return cv.encode("webp",92);
  }
  async function ticket(d){
    if(d.big)return ticketBig(d);
    const TM=40,IW=PNW-2*TM,who=d.state==="claimed"?d.who:null,sub=!!((d.a&&d.a.sub)||(d.b&&d.b.sub)),top=sub?170:146,H=top+(who?144:98),{cv,x}=sheet(PNW,H);ground(x,PNW,H);
    const g=x.createLinearGradient(TM,0,PNW-TM,0);g.addColorStop(0,"#9a6bff");g.addColorStop(1,"#38d0ff");
    const side=async(s,X,w,label)=>{
      const r=38,cy=80,L=X+2*r+20,max=w-2*r-20;await mark(x,s.mark,X+r,cy,r);
      if(label)text(x,label,21,"KxInter700",2.6,L+1,54,"#b7bfd4");
      const nm=s.name?fit(x,s.name,30,18,"KxInter700",0,max*(s.value?0.44:1)):null,nw=nm?width(x,nm.t,nm.px,"KxInter700",0)+(s.value?12:0):0;let vx=L-2;
      if(s.value){const V=fit(x,s.value,50,24,"KxWide",-1.8,max-nw);vx+=text(x,V.t,V.px,"KxWide",-V.px*0.036,L-2,106,WHITE)+12;}
      if(nm)text(x,nm.t,nm.px,"KxInter700",0,s.value?vx:L,s.value?106:104,s.value?"#c9d0e2":WHITE);
      if(s.sub){const S=fit(x,s.sub,23,15,"KxInter600",0,max);text(x,S.t,S.px,"KxInter600",0,L+1,139,"#98a2b8");}
    };
    if(d.b){
      const w=(IW-84)/2,cx=PNW/2,cy=80;await side(d.a,TM,w,d.la);await side(d.b,TM+w+84,w,d.lb);
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,25,0,TAU);x.fill();x.strokeStyle=INK;x.lineWidth=4.6;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(cx-10,cy);x.lineTo(cx+10,cy);x.moveTo(cx+2,cy-8);x.lineTo(cx+10,cy);x.lineTo(cx+2,cy+8);x.stroke();
    }else await side(d.a,TM,IW,d.la);
    const Y=top,h=H-Y-22,cy=Y+h/2;if(who)await whoRow(x,who,TM,IW,Y,h,cy);else stateRow(x,d,TM,IW,Y,h,cy);
    return cv.encode("webp",92);
  }
  // ── The address to pay, to point a phone at (v75): square, the coin in the middle. d = {n, bits: n*n characters 0 or 1, coin, file} ──
  async function qr(d){
    const q=3,n=Number(d.n);if(!(n>=21&&n<=177)||String(d.bits).length!==n*n)throw new Error("no code to draw");
    const u=Math.max(4,Math.round(660/(n+2*q))),S=u*(n+2*q),cv=lib.createCanvas(S,S),x=cv.getContext("2d");x.imageSmoothingQuality="high";      // every square is a whole number of pixels, so no lines show between them
    x.fillStyle="#ffffff";x.fillRect(0,0,S,S);x.fillStyle="#120b24";
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(d.bits[r*n+c]==="1")x.fillRect((q+c)*u,(q+r)*u,u,u);
    const R=S*0.108;x.fillStyle="#ffffff";x.beginPath();x.arc(S/2,S/2,R*1.2,0,TAU);x.fill();
    const im=d.file?await load(`coins/hd/${d.file}.png`).catch(()=>null):null;
    if(im){x.save();x.beginPath();x.arc(S/2,S/2,R,0,TAU);x.clip();x.drawImage(small(im,2*R,2*R),S/2-R,S/2-R,2*R,2*R);x.restore();}else await disc(x,d.coin||"?",S/2,S/2,R);
    return png(cv);
  }

  // ── A profile picture as a fingerprint (v75): 8 bytes of outline (is the next block darker?), 16 colours, and the contrast ──
  async function look(d){
    const im=await lib.loadImage(Buffer.from(d.img)),cv=lib.createCanvas(72,64),x=cv.getContext("2d");x.fillStyle="#36393f";x.fillRect(0,0,72,64);x.imageSmoothingQuality="high";x.drawImage(small(im,72,64),0,0,72,64);
    const p=x.getImageData(0,0,72,64).data,L=new Float64Array(72),C=new Float64Array(48),out=Buffer.alloc(57);let sum=0,sq=0;
    for(let y=0;y<64;y++)for(let X=0;X<72;X++){const i=(y*72+X)*4,l=0.299*p[i]+0.587*p[i+1]+0.114*p[i+2],c=((y>>4)*4+Math.min(3,Math.floor(X/18)))*3;L[(y>>3)*9+(X>>3)]+=l/64;for(let k=0;k<3;k++)C[c+k]+=p[i+k]/288;sum+=l;sq+=l*l;}
    for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(L[r*9+c]>L[r*9+c+1]+0.8)out[r]|=1<<c;
    for(let i=0;i<48;i++)out[8+i]=Math.max(0,Math.min(255,Math.round(C[i])));
    const n=72*64;out[56]=Math.min(255,Math.round(Math.sqrt(Math.max(0,sq/n-(sum/n)**2))));return out;
  }
  return {look,sealSpec,drawSeal,medal,cardFront,cardBack,badge,exStats,exBoard,panel,ticket,qr,board,recapCover,recapMoney,recapTaste,recapClock,recapPartner,receipt,_t:{load,text,width,fit,rr,rgba,stamp,wordmark,small,png,font,ground,lamp,tile,LAMP,HD}};
};
module.exports.sealSpec=sealSpec;

// ── On its own thread ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// index.js starts this file as a worker, so drawing (a quarter of a second for a card, more for the board's film) never holds up the bot's answers.
// A job is {id, fn, d}; the answer is {id, ok, out} or {id, ok:false, err}. One job at a time, in order.
{
  const wt=require("worker_threads");
  if(!wt.isMainThread&&wt.workerData&&wt.workerData.kxArt){
    let st=null,line=Promise.resolve();
    const JOBS=new Set(["cardFront","cardBack","badge","exStats","exBoard","panel","ticket","qr","look","board","recapCover","recapMoney","recapTaste","recapClock","recapPartner","receipt"]);
    wt.parentPort.on("message",m=>{line=line.then(async()=>{
      try{
        if(!JOBS.has(m.fn))throw new Error("no such picture");
        if(!st)st=module.exports(require("@napi-rs/canvas"),wt.workerData.dir);
        if(m.fn==="board"){const r=await st.board(m.d,m.prev||null);wt.parentPort.postMessage({id:m.id,ok:true,out:{gif:r.gif||null,still:r.still,frames:r.frames}});return;}
        wt.parentPort.postMessage({id:m.id,ok:true,out:await st[m.fn](m.d)});
      }catch(e){wt.parentPort.postMessage({id:m.id,ok:false,err:String(e&&e.message||e).slice(0,200)});}
    });});
  }
}
