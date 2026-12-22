// Clean look, for chroma key: solid colours, hard outline, no glow or opacity fades (both mix with the key colour).
const W=1920,H=1080,FPS=30,rnd=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),io=t=>{t=cl(t);return t*t*(3-2*t)},back=t=>{t=cl(t);const k=2.2;return t<=0?0:1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2)};
const c=document.createElement('canvas');c.width=W;c.height=H;document.body.style.margin=0;document.body.append(c);const x=c.getContext('2d');
const PAL={yellow:{hi:'#fffbd0',lo:'#ffe95c',g:'255,214,30',o:'#fff3a0'},red:{hi:'#fff4ea',lo:'#ffd2bd',g:'255,42,28',o:'#ffc9b8'}};
let SC=1;PAL.yellow.hi='#ffec78';PAL.yellow.lo='#ffd83a';PAL.red.hi='#ffe25e';PAL.red.lo='#ffc02e';PAL.yellow.b='#a34f00';PAL.red.b='#b30f16';
function starPath(r){x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.46:r,A=i*Math.PI/5;x.lineTo(q*Math.sin(A),-q*Math.cos(A))}x.closePath()}
function noglow(){x.shadowColor='transparent';x.shadowBlur=0}
// Faceted parol star: trace, then fill
function bigStar(X,Y,r,rot,t,p){if(t<=0||SC<=0)return;const d=cl(t/.35),f=back((t-.2)/.3);x.save();x.translate(X,Y);x.rotate(rot);x.scale(SC,SC);x.lineJoin='round';
 x.strokeStyle=p.b;x.lineWidth=r*.3;const L=r*8;x.setLineDash([L*d,L]);starPath(r);x.stroke();x.setLineDash([]);
 if(f>0){x.scale(f,f);x.lineWidth=r*.3;starPath(r);x.stroke();for(let i=0;i<10;i++){const q=k=>{const R=k%2?r*.46:r,A=k*Math.PI/5;return[R*Math.sin(A),-R*Math.cos(A)]};const[a,b]=q(i),[e,g]=q((i+1)%10);x.fillStyle=x.strokeStyle=i%2?'#ffb91a':'#ffe766';x.beginPath();x.moveTo(0,0);x.lineTo(a,b);x.lineTo(e,g);x.closePath();x.fill();x.lineWidth=1;x.stroke()}
 x.strokeStyle='#ffe978';x.lineWidth=r*.07;starPath(r);x.stroke()}x.restore()}
function smallStar(X,Y,r,rot,t,p){const k=back(t/.35)*SC;if(k<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.scale(k,k);x.lineJoin='round';x.strokeStyle=p.b;x.lineWidth=r*.75;starPath(r);x.stroke();x.fillStyle=x.strokeStyle='#ffe050';x.lineWidth=r*.2;starPath(r);x.fill();x.stroke();x.restore()}
function stars(x0,x1,yc,h,t,p,al,seed,left=true){const tw=(i)=>.12*Math.sin(t*1.7+i*2.1);
 if(left)bigStar(x0-62,yc-h*.52,43,-.22+tw(0)*.6,t-.1,p,al);bigStar(x1+58,yc+h*.62,43,.2+tw(1)*.6,t-.35,p,al);
 const S=[[x0-72,yc+h*.3,17,.6],[x0-26,yc-h*.92,11,1.5],[x0-38,yc+h*.72,12,1.15],[x0+2,yc+h*.88,8,1.75],[x1+62,yc-h*.2,17,.8],[x1+30,yc-h*.66,13,1.3],[x1+2,yc-h*.92,8,1.9],[x1+8,yc+h*.95,10,1.6]];
 S.forEach(([X,Y,r,d],i)=>smallStar(X+4*Math.sin(t*1.1+i+seed),Y+4*Math.cos(t*1.3+i*2),r,tw(i+3)*2.2,t-d,p,al*(.86+.14*Math.sin(t*3+i*1.9))))}
// one glyph: k = progress of its own draw-on
function glyph(ch,X,Y,rot,size,font,k,p,pass){if(k<=0||SC<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.translate(0,-size*.3);x.scale(SC,SC);x.translate(0,size*.3);x.font=`${size}px ${font}`;x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin=x.lineCap='round';
 const d=cl(k/.5),f=io((k-.35)/.5),w=size*.034;
 if(pass==0){x.strokeStyle=p.b;x.lineWidth=size*.05;const L=size*7;x.setLineDash([L*d*.55,L]);if(d<1||f<1)x.strokeText(ch,0,0);x.setLineDash([])}
 if(f>0){if(f<1){x.beginPath();x.rect(-size,size*.45-f*size*1.5,size*2,size*3);x.clip()}
  if(pass==0){x.strokeStyle=p.b;x.lineWidth=size*.034+size*.105;x.strokeText(ch,0,0)}
  else{const q=x.createLinearGradient(0,-size*.75,0,size*.2);q.addColorStop(0,p.hi);q.addColorStop(1,p.lo);x.fillStyle=x.strokeStyle=q;x.lineWidth=w;x.strokeText(ch,0,0);x.fillText(ch,0,0)}}x.restore()}
function layout(s,size,font,ls){x.font=`${size}px ${font}`;let X=0;const o=[...s].map((ch,i)=>{const w=x.measureText(ch).width,r={ch,x:X+w/2,i};X+=w+size*ls;return r});return{o,w:X-size*ls}}
const YB=905;
function lyric(l,t,seed){const p=PAL[l.pal||'yellow'],a=t-l.in,al=1;SC=1-io((t-l.out)/.25);if(a<0||SC<=0)return;let size=92,L=layout(l.text,size,'P',.055);if(L.w>1420){size*=1420/L.w;L=layout(l.text,size,'P',.055)}
 const x0=(W-L.w)/2,n=L.o.length;for(const ps of[0,1])L.o.forEach(q=>{const k=(a-(q.i/n)*.35-rnd(q.i+seed*31)*.12)/.6;glyph(q.ch,x0+q.x,YB+(rnd(q.i+seed*17)-.5)*size*.07,(rnd(q.i+seed*7)-.5)*.07,size,'P',k,p,ps)});stars(x0,x0+L.w,YB-size*.3,size,a,p,al,seed)}
// Title: {I} = candle with star, {A} = tree; ^ marks an oversized initial
function candle(X,Y,h,k,p,ps){if(k<=0||SC<=0)return;const f=io(k/.7);x.save();x.translate(X,Y);x.scale(SC,SC);x.lineCap='round';x.strokeStyle=ps?p.hi:p.b;x.lineWidth=ps?h*.12:h*.21;x.beginPath();x.moveTo(0,0);x.lineTo(0,-h*.56*f);x.stroke();x.restore();if(ps)bigStar(X,Y-h*.86,h*.27,.06,k*.55,p)}
function tree(X,Y,h,k,p,ps){if(k<=0||SC<=0)return;const f=back(k/.7);x.save();x.translate(X,Y);x.scale(SC*f,SC*f);x.lineJoin='round';x.beginPath();x.moveTo(0,-h*.92);for(const s of[1,-1]){const P=[[.17,.66],[.08,.66],[.25,.4],[.12,.4],[.33,.12],[.06,.12],[.06,0]];(s>0?P:P.reverse()).forEach(([a,b])=>x.lineTo(s*a*h,-b*h))}x.closePath();if(ps){x.fillStyle=p.hi;x.fill()}else{x.strokeStyle=p.b;x.lineWidth=h*.14;x.stroke()}x.restore();if(ps)smallStar(X,Y-h*1.04,h*.11,0,k*.55-.2,p)}
function title(l,t,seed){const p=PAL[l.pal||'yellow'],a=t-l.in,al=1;SC=1-io((t-l.out)/.25);if(a<0||SC<=0)return;const S=112;const T=[];let X=0;
 for(let i=0;i<l.text.length;i++){let ch=l.text[i],big=false;if(ch=='^'){ch=l.text[++i];big=true}if(ch=='|'){T.push({k:'c',x:X+S*.2});X+=S*.46;continue}if(ch=='~'){T.push({k:'t',x:X+S*.32});X+=S*.7;continue}const z=big?S*1.75:S;x.font=`${z}px P`;const w=x.measureText(ch).width;T.push({k:'g',ch,z,big,x:X+w/2});X+=w+S*.05}
 const s=Math.min(1,1480/X),x0=(W-X*s)/2,Y=YB;for(const ps of[0,1])T.forEach((q,i)=>{const k=(a-i*.045)/.6,PX=x0+q.x*s;if(q.k=='c')candle(PX,Y,S*1.12*s,k,p,ps);else if(q.k=='t')tree(PX,Y,S*.95*s,k,p,ps);else glyph(q.ch,PX,Y+(q.big?S*.36*s:(rnd(i+seed)-.5)*S*.09),(rnd(i+seed*3)-.5)*.07,q.z*s,'P',k,p,ps)});stars(x0,x0+X*s,Y-S*.32,S,a-.25,p,al,seed)}
window.setup=async lines=>{window.LN=lines;const F=new FontFace('P','url(fonts/PatrickHand-Regular.ttf)');await F.load();document.fonts.add(F)};
window.draw=(t,bg)=>{x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;noglow();if(bg){x.fillStyle=bg;x.fillRect(0,0,W,H)}else x.clearRect(0,0,W,H);LN.forEach((l,i)=>(l.title?title:lyric)(l,t,i+1))};
