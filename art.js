"use strict";
// ═══ v64: Konvert's picture studio ═══════════════════════════════════════════════════════════════════════════════════════════════
// Draws the pictures that are about a PERSON or a YEAR: the Konvert Seal, the member card (front and back), the exchanger badge, the staff check, Wrapped and
// the live board. It only draws: every number and name is handed in by index.js, and nothing here talks to Discord, the database or a wallet.
// Every function gives back a picture (Buffer) or throws; index.js catches that and carries on without the picture.
const fs=require("fs"),path=require("path"),crypto=require("crypto");
const TAU=Math.PI*2;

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

  // ── small tools ──
  const font=(x,px,face="KxInter600",ls=0)=>{x.font=`${px}px ${face}`;x.letterSpacing=`${ls}px`;};
  const width=(x,t,px,face,ls=0)=>{font(x,px,face,ls);return x.measureText(t).width-(ls&&t.length?ls:0);};
  const text=(x,t,px,face,ls,X,Y,color,align="left")=>{const w=width(x,t,px,face,ls),at=align==="right"?X-w:align==="center"?X-w/2:X;x.fillStyle=color;x.fillText(t,at,Y);return w;};
  const fit=(x,t,px,min,face,ls,max)=>{while(px>min&&width(x,t,px,face,ls)>max)px-=1;let s=t;if(width(x,s,px,face,ls)>max){while(s.length>1&&width(x,s.trimEnd()+"…",px,face,ls)>max)s=s.slice(0,-1);s=s.trimEnd()+"…";}return {t:s,px};};
  const rr=(x,X,Y,W,H,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath();};
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
  function tinted(img,W,H,color){const c=lib.createCanvas(Math.ceil(W),Math.ceil(H)),x=c.getContext("2d");x.drawImage(img,0,0,W,H);x.globalCompositeOperation="source-in";x.fillStyle=color;x.fillRect(0,0,W,H);return c;}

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
    x.fillStyle=x.strokeStyle;const beads=s.petals*8;for(let k=0;k<beads;k++){const t=TAU*k/beads;x.beginPath();x.arc(R*0.96*Math.cos(t),R*0.96*Math.sin(t),R*0.0085,0,TAU);x.fill();}
    ring(0.815,s.outer.amp,s.outer.n,s.outer.lines,s.outer.lobe,s.outer.turn,0,px,0.8);
    x.strokeStyle=grad(s.mid.turn);ring(0.585,s.mid.amp,s.mid.n,s.mid.lines,0.5,s.mid.turn,s.mid.skew,px,0.75);
    x.lineWidth=px*0.8;x.globalAlpha=0.42*A0;const K=s.core.pts,r2=R*0.44;
    for(let k=0;k<K;k++){const a=s.core.rot+TAU*k/K,b=s.core.rot+TAU*((k*s.core.mult)%K)/K;x.beginPath();x.moveTo(r2*Math.cos(a),r2*Math.sin(a));x.lineTo(r2*Math.cos(b),r2*Math.sin(b));x.stroke();}
    x.strokeStyle=grad(s.inner.turn);x.globalAlpha=0.95*A0;x.lineWidth=px*1.2;x.beginPath();x.arc(0,0,r2,0,TAU);x.stroke();
    if(o.disc!==null){x.globalAlpha=1;x.fillStyle=o.disc||"#0b0817";x.beginPath();x.arc(0,0,R*0.265,0,TAU);x.fill();x.globalAlpha=0.95;x.lineWidth=px*1.4;x.stroke();}
    if(o.k){const w=R*0.31,h=w*o.k.height/o.k.width;x.globalAlpha=1;x.drawImage(o.k,-w/2,-h/2,w,h);}
    x.restore();
    return s;
  }
  // The seal as an enamel badge: a dark glass disc with a soft edge, so its colours read on any metal
  function medal(x,id,cx,cy,R,k){
    x.save();x.shadowColor="rgba(0,0,0,0.55)";x.shadowBlur=R*0.16;x.shadowOffsetY=R*0.05;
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
    const F=FINISH[Math.max(0,Math.min(FINISH.length-1,tier))],cv=lib.createCanvas(CW,CH),x=cv.getContext("2d");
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
    const {cv,x,F}=await plate(d.tier,d.id,false),k=await load("brand/k.png"),w=await load("brand/word.png");
    const wh=50,ww=wh*w.width/w.height;
    x.drawImage(tinted(w,ww,wh,F.dark?"rgba(255,255,255,0.5)":"rgba(0,0,0,0.55)"),66,68.5);x.drawImage(tinted(w,ww,wh,F.ink),64,66);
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
    const sx=64,sy=212,sw=780,sh=92;x.save();rr(x,sx,sy,sw,sh,10);x.clip();x.fillStyle="#f4f0e6";x.fillRect(sx,sy,sw,sh);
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
  async function face(x,buf,name,cx,cy,r,ring){
    x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();
    let im=null;if(buf)im=await lib.loadImage(buf).catch(()=>null);
    if(im)x.drawImage(im,cx-r,cy-r,2*r,2*r);
    else{const g=x.createLinearGradient(cx-r,cy-r,cx+r,cy+r);g.addColorStop(0,"#7c4dff");g.addColorStop(1,"#2b1a66");x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);text(x,(String(name).match(/[\p{L}\p{N}]/u)||["K"])[0].toUpperCase(),r*1.05,"KxInter700",0,cx,cy+r*0.37,"#ffffff","center");}
    x.restore();
    x.lineWidth=7;x.strokeStyle="#0b0817";x.beginPath();x.arc(cx,cy,r+3,0,TAU);x.stroke();x.lineWidth=6;x.strokeStyle=ring;x.beginPath();x.arc(cx,cy,r+9,0,TAU);x.stroke();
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
    x.save();x.shadowColor=rgba(c,0.7);x.shadowBlur=r*0.7;x.fillStyle=c;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.restore();
    x.strokeStyle="#0b0817";x.lineWidth=r*0.24;x.lineCap="round";x.lineJoin="round";x.beginPath();
    if(kind==="ok"){x.moveTo(cx-r*0.42,cy+r*0.04);x.lineTo(cx-r*0.10,cy+r*0.36);x.lineTo(cx+r*0.46,cy-r*0.32);}
    else{x.moveTo(cx-r*0.32,cy-r*0.32);x.lineTo(cx+r*0.32,cy+r*0.32);x.moveTo(cx+r*0.32,cy-r*0.32);x.lineTo(cx-r*0.32,cy+r*0.32);}
    x.stroke();
  }
  async function badge(d){
    const K=KIND[d.kind]||KIND.none,good=d.kind==="owner"||d.kind==="exchanger"||d.kind==="staff",facts=(d.facts||[]).slice(0,2),BH=facts.length?500:408,cv=lib.createCanvas(BW,BH),x=cv.getContext("2d"),k=await load("brand/k.png");
    rr(x,0,0,BW,BH,40);x.clip();
    const sx=1006,sr=facts.length?160:124,sy=facts.length?206:166,s=good?night(x,BW,BH,d.id,sx,sy):(()=>{x.fillStyle="#0b0810";x.fillRect(0,0,BW,BH);const g=x.createRadialGradient(150,150,0,150,150,760);g.addColorStop(0,rgba(K.c,0.34));g.addColorStop(1,rgba(K.c,0));x.fillStyle=g;x.fillRect(0,0,BW,BH);return sealSpec(d.id);})();
    await face(x,d.avatar,d.name,160,170,92,good?angled(x,160,170,s.ink[1],s.ink[2]):K.c);
    tick(x,228,240,27,K.c,good?"ok":"no");
    const L=302,max=sx-sr-L-30;
    const T=fit(x,d.title||K.l,27,20,"KxInter700",4,max);text(x,T.t,T.px,"KxInter700",4,L,112,K.c);
    const N=fit(x,d.name,64,34,"KxInter700",-1,max);text(x,N.t,N.px,"KxInter700",-1,L-2,184,"#ffffff");
    if(d.line){const Q=fit(x,d.line,30,22,"KxInter600",0,max);text(x,Q.t,Q.px,"KxInter600",0,L,238,"#c4cbdd");}
    let X=64;for(const [v,l] of facts){const w=Math.max(text(x,v,50,"KxWide",-1,X,364,"#ffffff"),text(x,l,25,"KxInter600",0,X+2,402,"#aab4ca"));X+=w+84;}
    medal(x,d.id,sx,sy,sr,k);
    text(x,`SEAL ${s.code}`,26,"KxInter700",5,sx,sy+sr+56,good?"#ffffff":"#aab4ca","center");
    x.fillStyle="rgba(255,255,255,0.12)";x.fillRect(64,BH-72,sx-sr-64-40,1.5);
    const F=fit(x,d.foot||"Same account, same seal, even if the name changes.",26,18,"KxInter600",0,sx-sr-64-30);text(x,F.t,F.px,"KxInter600",0,64,BH-31,"#b4bdd2");
    x.strokeStyle=good?angled(x,BW/2,BH/2,rgba(s.ink[1],0.8),rgba(s.ink[2],0.35)):rgba(K.c,0.75);x.lineWidth=4;rr(x,2,2,BW-4,BH-4,38);x.stroke();
    return png(cv);
  }

  // ── The year in pictures (/recap) ────────────────────────────────────────────────────────────────────────────────────────────
  // Pages 1200x750, then a till receipt (1080x1350) people can save and share. Every figure comes from index.js.
  const PW=1200,PH=750,INK="#0b0817";
  const page=()=>{const cv=lib.createCanvas(PW,PH);return {cv,x:cv.getContext("2d")};};
  function vivid(x,W,H,id,o={}){ // the person's two inks at full strength, with their seal engraved across them
    const s=sealSpec(id),g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
    const l=x.createRadialGradient(W*0.1,0,0,W*0.1,0,W*0.9);l.addColorStop(0,"rgba(255,255,255,0.35)");l.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=l;x.fillRect(0,0,W,H);
    drawSeal(x,id,o.sx===undefined?W*0.8:o.sx,o.sy===undefined?H*0.4:o.sy,o.big||H*1.1,{ink:INK,disc:null,line:1.4,alpha:o.lines||0.20});
    return s;
  }
  async function wordmark(x,X,Y,h,color){const w=await load("brand/word.png");x.drawImage(tinted(w,h*w.width/w.height,h,color),X,Y);}
  const foot=(x,t,color)=>text(x,t,24,"KxInter600",4,64,PH-48,color);
  // letters filled with a drawing: the drawing is made on its own sheet and kept only where the letters are
  function filled(x,t,px,face,ls,X,Y,paint){
    const c=lib.createCanvas(PW,PH),y=c.getContext("2d");paint(y);y.globalCompositeOperation="destination-in";text(y,t,px,face,ls,X,Y,"#000");x.drawImage(c,0,0);
  }
  // 1. d: {id, name, year, no}
  async function recapCover(d){
    const {cv,x}=page(),s=night(x,PW,PH,d.id,PW*0.74,PH*0.44,{glow:0.5,lines:0.07}),y=String(d.year);
    await wordmark(x,64,60,42,"#ffffff");text(x,"YOUR YEAR",26,"KxInter700",6,PW-64,94,"#c4cbdd","right");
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
    x.save();x.shadowColor=rgba(s.ink[1],0.45);x.shadowBlur=40;text(x,d.amount,px,"KxWide",-5,60,152+px*0.74,g);x.restore();
    const y0=152+px*0.74+78;const L=fit(x,d.line,44,26,"KxInter700",-0.5,PW-128);text(x,L.t,L.px,"KxInter700",-0.5,64,y0,"#ffffff");
    // the skyline: one bar per client, smallest to biggest, theirs lit up
    const n=d.crowd.length,bx=64,bw=PW-128,base=PH-112,top=Math.min(250,base-y0-70),lo=Math.log(Math.max(1,d.crowd[0])),hi=Math.log(Math.max(2,d.crowd[n-1])),h=v=>10+(top-10)*Math.pow(Math.max(0,Math.min(1,(Math.log(Math.max(1,v))-lo)/Math.max(0.01,hi-lo))),1.25);
    for(let i=0;i<n;i++){const w=bw/n,H=h(d.crowd[i]);x.fillStyle="rgba(255,255,255,0.20)";x.fillRect(bx+i*w,base-H,Math.max(0.8,w*0.72),H);}
    if(d.me>=0){const w=bw/n,H=h(d.crowd[d.me]),W=Math.max(9,w),X=Math.max(bx,Math.min(bx+bw-W,bx+d.me*w+w/2-W/2));x.save();x.shadowColor=s.ink[2];x.shadowBlur=26;x.fillStyle=g;rr(x,X,base-H,W,H,Math.min(4,W/2));x.fill();x.restore();
      const lx=Math.max(bx+34,Math.min(bx+bw-34,X+W/2));x.fillStyle="#ffffff";rr(x,lx-36,base-H-54,72,36,18);x.fill();text(x,"YOU",20,"KxInter700",1.5,lx+1,base-H-29,INK,"center");}
    foot(x,`EVERY BAR IS A KONVERT CLIENT. ${n} OF THEM.`,"#aab4ca");
    return png(cv);
  }
  const COIN_FILE={BTC:"btc",ETH:"eth",SOL:"sol",BNB:"bnb",LTC:"ltc"};
  async function disc(x,coin,cx,cy,r){ // a coin: its own logo, or its letters on a dark disc
    x.save();x.shadowColor="rgba(0,0,0,0.45)";x.shadowBlur=r*0.3;x.shadowOffsetY=r*0.1;x.fillStyle=INK;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.restore();
    const f=COIN_FILE[coin],im=await load(f?`coins/${f}.png`:/^[A-Z0-9]{2,10}$/.test(coin)?`icons/${coin}.svg`:"-").catch(()=>null);
    x.save();x.beginPath();x.arc(cx,cy,r,0,TAU);x.clip();
    if(im)x.drawImage(im,cx-r,cy-r,2*r,2*r);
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
      if(h===d.peak){x.shadowColor=s.ink[2];x.shadowBlur=26;}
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
    const {cv,x}=page(),s=vivid(x,PW,PH,d.id,{sx:PW/2,sy:290,big:520,lines:0.15}),o=sealSpec(d.other.id),cy=290,ax=262,bx=PW-262;
    text(x,"YOUR GO-TO EXCHANGER",30,"KxInter700",6,PW/2,96,INK,"center");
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
    const W=1080,H=1350,cv=lib.createCanvas(W,H),x=cv.getContext("2d"),s=vivid(x,W,H,d.id,{sx:W*0.5,sy:H*0.45,big:H*0.78,lines:0.17}),k=await load("brand/k.png");
    const pw=760,rows=d.rows,rh=49,headH=250+(d.head||[]).length*38+14,ph=headH+rows.reduce((a,r)=>a+(r?rh:34),0)+154+(d.tail||[]).length*40+178,pc=lib.createCanvas(pw,ph+8),y=pc.getContext("2d"),M=54,F="KxMono";
    // the paper: cut in a zigzag top and bottom, a little shaded, a little rough
    const z=14;y.beginPath();y.moveTo(0,z);for(let i=0;i<=pw/z;i++)y.lineTo(i*z,i%2?0:z);y.lineTo(pw,ph-z);for(let i=Math.ceil(pw/z);i>=0;i--)y.lineTo(i*z,i%2?ph:ph-z);y.closePath();y.save();y.clip();
    const g=y.createLinearGradient(0,0,pw,0);g.addColorStop(0,"#ece7da");g.addColorStop(0.06,"#fbf8f0");g.addColorStop(0.5,"#fffdf7");g.addColorStop(0.94,"#f8f4ea");g.addColorStop(1,"#e7e1d2");y.fillStyle=g;y.fillRect(0,0,pw,ph);
    for(const fy of [ph*0.36,ph*0.70]){const q=y.createLinearGradient(0,fy-26,0,fy+26);q.addColorStop(0,"rgba(90,80,60,0)");q.addColorStop(0.48,"rgba(90,80,60,0.07)");q.addColorStop(0.52,"rgba(255,255,255,0.55)");q.addColorStop(1,"rgba(255,255,255,0)");y.fillStyle=q;y.fillRect(0,fy-26,pw,52);}
    const T="#17131f",dash=Y=>{y.strokeStyle="rgba(23,19,31,0.55)";y.lineWidth=2.4;y.setLineDash([9,8]);y.beginPath();y.moveTo(M,Y);y.lineTo(pw-M,Y);y.stroke();y.setLineDash([]);};
    const w=await load("brand/word.png"),wh=58,ww=wh*w.width/w.height;y.drawImage(tinted(k,96,96*k.height/k.width,T),pw/2-48,58);y.drawImage(tinted(w,ww,wh,T),pw/2-ww/2,150);
    let Y=248;for(const l of d.head||[]){text(y,l,27,F,1,pw/2,Y,T,"center");Y+=38;}
    Y=headH;dash(Y);Y+=20;
    for(const r of rows){if(!r){Y+=17;dash(Y);Y+=17;continue;}Y+=rh;const v=fit(y,String(r[1]),31,19,F,0,430);text(y,r[0],31,F,0,M,Y-13,T);text(y,v.t,v.px,F,0,pw-M,Y-13,T,"right");}
    Y+=22;dash(Y);y.fillStyle=T;Y+=84;const tv=fit(y,d.total[1],76,34,"KxWide",-3,pw-2*M-160);text(y,d.total[0],38,F,0,M,Y-6,T);text(y,tv.t,tv.px,"KxWide",-3,pw-M,Y,T,"right");Y+=30;dash(Y);Y+=16;
    for(const l of d.tail||[]){Y+=40;const L=fit(y,l,29,18,F,0,pw-2*M);text(y,L.t,L.px,F,0,pw/2,Y,T,"center");}
    // a barcode of their own: the bars come from the same place as the seal
    const h=crypto.createHash("sha256").update("konvert-bars:"+String(d.stampId||d.id)).digest();Y+=34;let X=M+20,b=0;y.fillStyle=T;while(X<pw-M-20){const v=h[b%32]>>((b*3)%6),bw=2+(v&3)*2,gap=3+((v>>2)&3)*2;if(X+bw<pw-M-20)y.fillRect(X,Y,bw,70);X+=bw+gap;b++;}
    text(y,d.code||"",24,F,6,pw/2,Y+102,T,"center");
    y.restore();
    const sc=Math.min(1,(H-96)/ph);x.save();x.translate(W/2,H/2);x.rotate(-0.030);x.scale(sc,sc);x.shadowColor="rgba(10,5,30,0.50)";x.shadowBlur=60;x.shadowOffsetY=26;x.drawImage(pc,-pw/2,-ph/2);x.restore();
    // the seal, pressed on as a stamp
    x.save();x.translate(W/2+pw*sc*0.425,H/2-ph*sc*0.432);x.rotate(0.22);medal(x,d.stampId||d.id,0,0,118,k);x.restore();
    return png(cv);
  }

  // ── The board ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // An airport board with split-flap letters: the latest finished exchanges, no names. When it changes, the letters that change flip over, once.
  // d: {rows:[{when,paid,got,amount}], foot:[[value,label],...]} · prev: the d it showed before (null = everything flips in) → {gif, still}
  const FW=1080,FC={bg:"#09090d",tile:"#1c1c23",top:"#23232b",line:"#000000",text:"#f5f1e4",amber:"#ffc933",head:"#7c4dff",dim:"#8d8da0",ok:"#36e28c"};
  const COLS=[["when",6,"WHEN","#f5f1e4"],["paid",9,"PAID","#f5f1e4"],["got",9,"GOT","#f5f1e4"],["amount",8,"AMOUNT","#ffc933"]],BR=7,TW=26,TH=42,TG=3,GAP=20,LX=46,TOPY=150,RH=55;
  const FLIP=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$.,:";
  const flapText=(v,n,right)=>{const t=String(v==null?"":v).toUpperCase().replace(/[^A-Z0-9$.,:&\/ -]/g," ").slice(0,n);return right?t.padStart(n):t.padEnd(n);};
  const footText=v=>flapText(v,7,true);
  function boardCells(d){ // every letter on the board, with its place
    const out=[];
    for(let r=0;r<BR;r++){const row=(d&&d.rows&&d.rows[r])||{};let X=LX;for(const [k,n,,col] of COLS){const t=flapText(row[k],n,k==="amount");for(let i=0;i<n;i++)out.push({x:X+i*(TW+TG),y:TOPY+r*RH,c:t[i],col});X+=n*(TW+TG)+GAP;}}
    const fy=TOPY+BR*RH+36,f=(d&&d.foot)||[];for(let j=0;j<3;j++){const t=footText(f[j]&&f[j][0]);for(let i=0;i<7;i++)out.push({x:LX+j*FS+i*(TW+TG),y:fy,c:t[i],col:"#f5f1e4"});}
    return out;
  }
  const FH=TOPY+BR*RH+36+TH+58,FS=Math.floor((FW-2*LX-7*(TW+TG)+TG)/2);
  async function boardBase(d){
    const cv=lib.createCanvas(FW,FH),x=cv.getContext("2d");x.fillStyle=FC.bg;x.fillRect(0,0,FW,FH);x.fillStyle=FC.head;x.fillRect(0,0,FW,82);
    await wordmark(x,LX,25,32,"#ffffff");text(x,"LATEST EXCHANGES",27,"KxInter700",4,FW-LX,51,"#ffffff","right");
    let X=LX;for(const [,n,l] of COLS){text(x,l,20,"KxInter700",3,X,TOPY-20,FC.dim);X+=n*(TW+TG)+GAP;}
    const fy=TOPY+BR*RH+36;x.fillStyle="#2a2a34";x.fillRect(LX,fy-24,FW-2*LX,2);
    ((d&&d.foot)||[]).slice(0,3).forEach((f,j)=>text(x,f[1],20,"KxInter700",2,LX+j*FS+7*(TW+TG)-TG,fy+TH+32,FC.dim,"right"));
    return {cv,x};
  }
  const glyphs=new Map();
  function flap(c,col){ // one still tile
    const key=c+col;if(glyphs.has(key))return glyphs.get(key);
    const g=lib.createCanvas(TW,TH),y=g.getContext("2d");y.fillStyle=FC.tile;rr(y,0,0,TW,TH,4);y.fill();y.save();rr(y,0,0,TW,TH,4);y.clip();y.fillStyle=FC.top;y.fillRect(0,0,TW,TH/2);y.restore();
    if(c!==" ")text(y,c,32,"KxInter600",0,TW/2,TH/2+11.4,col,"center");
    y.fillStyle=FC.line;y.fillRect(0,TH/2-1,TW,2);glyphs.set(key,g);return g;
  }
  function flapping(x,X,Y,a,b,col,t){ // a falling into b; t 0..1
    const A=flap(a,col),B=flap(b,col),h=TH/2;
    x.drawImage(B,0,0,TW,h,X,Y,TW,h);x.drawImage(A,0,h,TW,h,X,Y+h,TW,h);
    if(t<0.5){const k=1-t*2;if(k>0.02){x.drawImage(A,0,0,TW,h,X,Y+h*(1-k),TW,h*k);x.fillStyle=`rgba(0,0,0,${0.45*(1-k)})`;x.fillRect(X,Y+h*(1-k),TW,h*k);}}
    else{const k=(t-0.5)*2;if(k>0.02){x.drawImage(B,0,h,TW,h,X,Y+h,TW,h*k);x.fillStyle=`rgba(255,255,255,${0.10*(1-k)})`;x.fillRect(X,Y+h,TW,h*k);}}
  }
  async function board(d,prev){
    const now=boardCells(d),was=prev?boardCells(prev):now.map(c=>({...c,c:" "})),{cv,x}=await boardBase(d);
    // each changing letter turns over a few times before it lands, a little later the further right and down it is
    const jobs=[];now.forEach((c,i)=>{if(c.c===was[i].c)return;const n=3+((i*7)%4),seq=[was[i].c];for(let k=1;k<n;k++)seq.push(FLIP[(i*13+k*11+c.c.charCodeAt(0))%FLIP.length]);seq.push(c.c);jobs.push({...c,seq,at:Math.min(9,Math.floor((c.x-LX)/115)+Math.floor((c.y-TOPY)/RH)*0.45)});});
    now.forEach((c,i)=>{if(c.c===was[i].c)x.drawImage(flap(c.c,c.col),c.x,c.y);else x.drawImage(flap(was[i].c,c.col),c.x,c.y);});
    let gif=null;
    if(jobs.length&&lib.GifEncoder){
      const enc=new lib.GifEncoder(FW,FH,{repeat:d.loops||1,quality:d.quality||20}),STEP=0.62,last=Math.ceil(Math.max(...jobs.map(j=>j.at+(j.seq.length-1)/STEP)));
      for(let f=0;f<=last;f++){
        for(const j of jobs){const t=(f-j.at)*STEP;if(t<0)continue;const k=Math.floor(t),m=j.seq.length-1;if(k>=m)x.drawImage(flap(j.seq[m],j.col),j.x,j.y);else flapping(x,j.x,j.y,j.seq[k],j.seq[k+1],j.col,t-k);}
        const px=x.getImageData(0,0,FW,FH).data;enc.addFrame(new Uint8Array(px.buffer,px.byteOffset,px.byteLength),FW,FH,{delay:f===last?8000:f?60:200});
      }
      gif=enc.finish();
      const at=gif.indexOf("NETSCAPE2.0",0,"latin1");if(at>3&&!d.loops)gif=Buffer.concat([gif.subarray(0,at-3),gif.subarray(at+16)]);      // (without this block a GIF plays once and stays on its last picture)
    }
    for(const j of jobs)x.drawImage(flap(j.c,j.col),j.x,j.y);
    return {gif,still:await png(cv),frames:jobs.length};
  }

  // ── Exchanger stats and the exchanger leaderboard ────────────────────────────────────────────────────────────────────────────
  // d: {id,name,avatar,kind,since,total,rank,of,cells:[[label,value] x8],months:[[letter,amount] x12]}
  async function exStats(d){
    const W=1200,H=840,cv=lib.createCanvas(W,H),x=cv.getContext("2d"),K=KIND[d.kind]||{c:"#aab4ca",l:"PAST EXCHANGER"},k=await load("brand/k.png");
    const s=night(x,W,H,d.id,1040,150,{glow:0.46,lines:0.07}),g=x.createLinearGradient(64,0,W-64,0);g.addColorStop(0,s.ink[1]);g.addColorStop(1,s.ink[2]);
    await face(x,d.avatar,d.name,142,142,76,angled(x,142,142,s.ink[1],s.ink[2]));if(KIND[d.kind]&&d.kind!=="none")tick(x,200,200,23,K.c,"ok");
    const L=258,max=1040-116-L-30;text(x,K.l,27,"KxInter700",4,L,104,K.c);const N=fit(x,d.name,60,32,"KxInter700",-1,max);text(x,N.t,N.px,"KxInter700",-1,L-2,168,"#ffffff");if(d.since)text(x,KIND[d.kind]?`Exchanging here since ${d.since}`:`First exchange in ${d.since}`,28,"KxInter600",0,L,212,"#c4cbdd");
    medal(x,d.id,1040,146,106,k);
    // the total, and the place it takes
    text(x,"EXCHANGED",28,"KxInter700",5,66,318,"#c4cbdd");if(d.rank)text(x,"RANK",28,"KxInter700",5,W-64,318,"#c4cbdd","right");
    const R=d.rank?`#${d.rank}`:"",rw=R?width(x,R,104,"KxWide",-4):0,T=fit(x,d.total,112,54,"KxWide",-4,W-128-rw-70);
    x.save();x.shadowColor=rgba(s.ink[1],0.42);x.shadowBlur=34;text(x,T.t,T.px,"KxWide",-4,60,426,g);x.restore();if(R)text(x,R,104,"KxWide",-4,W-62,426,"#ffffff","right");if(R)text(x,`of ${d.of}`,28,"KxInter600",0,W-64,466,"#aab4ca","right");
    d.cells.slice(0,8).forEach(([l,v],i)=>{const X=64+(i%4)*276,Y=528+Math.floor(i/4)*102;text(x,l,25,"KxInter700",2.5,X,Y,"#aab4ca");const V=fit(x,v,42,24,"KxInter700",-0.5,258);text(x,V.t,V.px,"KxInter700",-0.5,X-1,Y+46,"#ffffff");});
    // one bar a month
    const mx=Math.max(1,...d.months.map(m=>m[1])),bx=64,bw=(W-128)/d.months.length,by=H-44;d.months.forEach(([l,v],i)=>{const h=v>0?Math.max(6,64*Math.sqrt(v/mx)):3,X=bx+i*bw;x.fillStyle=v>0?(i===d.months.length-1?"#ffffff":g):"rgba(255,255,255,0.14)";rr(x,X,by-h,bw-14,h,Math.min(5,h/2));x.fill();text(x,l,21,"KxInter700",1,X+(bw-14)/2,by+27,i===d.months.length-1?"#ffffff":"#8f98ad","center");});
    return png(cv);
  }
  const MEDAL=["#ffd15c","#cfd8e6","#e09a62"];
  // d: {period, note, rows:[{id,name,avatar,total,count,owner}] (up to 10), more:"+4 more"}
  async function exBoard(d){
    const W=1200,R=d.rows,slots=R.length>3?R.length-2:0,per=Math.ceil(slots/2),H=slots?488+per*78:484,cv=lib.createCanvas(W,H),x=cv.getContext("2d");x.fillStyle="#0a0815";x.fillRect(0,0,W,H);
    for(const [cx,cy,r,c,a] of [[W*0.5,250,620,"#7c4dff",0.40],[W,0,560,"#28d7ff",0.20],[0,H,520,"#ff4fd8",0.12]]){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(c,a));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,W,H);}
    drawSeal(x,"konvert-server-93",W/2,262,880,{ink:"#ffffff",disc:null,line:1.1,alpha:0.06});
    text(x,"TOP EXCHANGERS",46,"KxWide",-1.5,44,82,"#ffffff");const pw=width(x,d.period,26,"KxInter700",3)+44;x.fillStyle="#7c4dff";rr(x,W-44-pw,42,pw,52,26);x.fill();text(x,d.period,26,"KxInter700",3,W-44-pw/2+1,78,"#ffffff","center");
    if(!R.length){text(x,"Nobody yet. The first one takes the gold.",40,"KxInter700",0,W/2,H/2,"#ffffff","center");return png(cv);}
    const tag=(X,Y,al)=>{const w=94;x.fillStyle="rgba(255,200,87,0.18)";rr(x,al==="center"?X-w/2:X,Y-22,w,30,15);x.fill();text(x,"OWNER",17,"KxInter700",2,(al==="center"?X:X+w/2)+1,Y-1,"#ffc857","center");};
    for(const [i,X,w,Y,h] of [[1,44,344,162,262],[2,W-44-344,344,162,262],[0,W/2-196,392,128,296]]){
      const r=R[i];if(!r)continue;const c=MEDAL[i],cx=X+w/2,big=i===0;
      x.save();x.shadowColor="rgba(0,0,0,0.5)";x.shadowBlur=30;x.fillStyle="#141026";rr(x,X,Y,w,h,26);x.fill();x.restore();const g=x.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,rgba(c,0.30));g.addColorStop(0.6,rgba(c,0.03));x.fillStyle=g;rr(x,X,Y,w,h,26);x.fill();x.strokeStyle=rgba(c,0.85);x.lineWidth=3;rr(x,X+1.5,Y+1.5,w-3,h-3,25);x.stroke();
      const ar=big?56:46,ay=Y+22+ar+8;await face(x,r.avatar,r.name,cx,ay,ar,c);
      x.fillStyle=c;x.beginPath();x.arc(cx+ar*0.86,ay+ar*0.70,big?23:20,0,TAU);x.fill();text(x,String(i+1),big?27:23,"KxInter700",0,cx+ar*0.86,ay+ar*0.70+(big?9.5:8),"#0b0817","center");
      const N=fit(x,r.name,big?34:30,19,"KxInter700",-0.3,w-36);text(x,N.t,N.px,"KxInter700",-0.3,cx,Y+(big?186:156),"#ffffff","center");
      const A=fit(x,r.total,big?48:39,22,"KxWide",-1.5,w-40);text(x,A.t,A.px,"KxWide",-1.5,cx,Y+(big?240:202),c,"center");text(x,r.count,24,"KxInter600",0,cx,Y+(big?275:238),"#b9c1d4","center");if(r.owner)tag(X+14,Y+38);
    }
    for(let i=3;i<Math.min(10,R.length);i++){
      const r=R[i],q=i-3,X=q<per?44:612,Y=452+(q%per)*78,w=544;x.fillStyle="rgba(255,255,255,0.065)";rr(x,X,Y,w,66,18);x.fill();
      text(x,String(i+1),27,"KxInter700",0,X+34,Y+42,"#aab4ca","center");await face(x,r.avatar,r.name,X+88,Y+33,22,"rgba(255,255,255,0.35)");
      const aw=width(x,r.total,29,"KxInter700",-0.3);text(x,r.total,29,"KxInter700",-0.3,X+w-20,Y+33,"#ffffff","right");text(x,r.count,20,"KxInter600",0,X+w-20,Y+56,"#aab4ca","right");
      const room=w-128-Math.max(aw,120)-34-(r.owner?104:0),N=fit(x,r.name,28,18,"KxInter600",0,room),nw=text(x,N.t,N.px,"KxInter600",0,X+128,Y+42,"#ffffff");if(r.owner)tag(X+128+nw+10,Y+40);
    }
    if(slots){const q=slots-1,X=q<per?44:612,Y=452+(q%per)*78,w=544;const g=x.createLinearGradient(X,0,X+w,0);g.addColorStop(0,"rgba(124,77,255,0.55)");g.addColorStop(1,"rgba(40,215,255,0.30)");x.fillStyle=g;rr(x,X,Y,w,66,18);x.fill();const V=fit(x,d.more,31,20,"KxWide",-1,250);text(x,V.t,V.px,"KxWide",-1,X+24,Y+44,"#ffffff");text(x,"Your place: My Stats",22,"KxInter600",0,X+w-20,Y+41,"#e3defc","right");}
    text(x,d.note,20,"KxInter600",0,W/2,H-16,"#8f98ad","center");
    return png(cv);
  }
  return {sealSpec,drawSeal,medal,cardFront,cardBack,badge,exStats,exBoard,board,recapCover,recapMoney,recapTaste,recapClock,recapPartner,receipt,_t:{load,text,width,fit,rr,rgba,tinted,png,font}};
};
module.exports.sealSpec=sealSpec;

// ── On its own thread ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// index.js starts this file as a worker, so drawing (a quarter of a second for a card, more for the board's film) never holds up the bot's answers.
// A job is {id, fn, d}; the answer is {id, ok, out} or {id, ok:false, err}. One job at a time, in order.
{
  const wt=require("worker_threads");
  if(!wt.isMainThread&&wt.workerData&&wt.workerData.kxArt){
    let st=null,line=Promise.resolve();
    const JOBS=new Set(["cardFront","cardBack","badge","exStats","exBoard","board","recapCover","recapMoney","recapTaste","recapClock","recapPartner","receipt"]);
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
