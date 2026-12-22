// Glow look, for a black background and Screen blend: letters draw on, fill, glow, then fade out.
const W=1920,H=1080,FPS=30,rnd=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),io=t=>{t=cl(t);return t*t*(3-2*t)},back=t=>{t=cl(t);const k=2.2;return t<=0?0:1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2)};
const c=document.createElement('canvas');c.width=W;c.height=H;document.body.style.margin=0;document.body.append(c);const x=c.getContext('2d');
const PAL={yellow:{hi:'#fffbd0',lo:'#ffe95c',g:'255,214,30',o:'#fff3a0'},red:{hi:'#fff4ea',lo:'#ffd2bd',g:'255,42,28',o:'#ffc9b8'}};
function starPath(r){x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.46:r,A=i*Math.PI/5;x.lineTo(q*Math.sin(A),-q*Math.cos(A))}x.closePath()}
function glow(p,a,blur){x.shadowColor=`rgba(${p.g},${a})`;x.shadowBlur=blur}
function noglow(){x.shadowColor='transparent';x.shadowBlur=0}
// Faceted parol star: trace, then fill
function bigStar(X,Y,r,rot,t,p,al){if(t<=0)return;const d=cl(t/.35),f=cl((t-.2)/.3);x.save();x.translate(X,Y);x.rotate(rot);x.globalAlpha=al;x.lineJoin='round';
 if(f>0){x.globalAlpha=al*f;const G=[[.85,46],[.8,22]];for(const[a,b]of G){glow(p,a,b);x.fillStyle='#ffd21f';starPath(r);x.fill()}noglow();
  for(let i=0;i<10;i++){const q=k=>{const R=k%2?r*.46:r,A=k*Math.PI/5;return[R*Math.sin(A),-R*Math.cos(A)]};const[a,b]=q(i),[e,g]=q((i+1)%10);x.fillStyle=i%2?'#ffc21a':'#fff08a';x.beginPath();x.moveTo(0,0);x.lineTo(a,b);x.lineTo(e,g);x.closePath();x.fill();x.strokeStyle=x.fillStyle;x.lineWidth=.8;x.stroke()}
  x.strokeStyle='#fffbd6';x.lineWidth=r*.055;for(let i=0;i<10;i+=2){const A=i*Math.PI/5;x.beginPath();x.moveTo(0,0);x.lineTo(r*Math.sin(A),-r*Math.cos(A));x.stroke()}}
 x.globalAlpha=al;x.strokeStyle='#fff6b8';x.lineWidth=r*.09;const L=r*8;x.setLineDash([L*d,L]);starPath(r);x.stroke();x.setLineDash([]);x.restore()}
function smallStar(X,Y,r,rot,t,p,al){const s=back(t/.35);if(s<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.scale(s,s);x.globalAlpha=al;x.lineJoin='round';glow(p,.9,16);x.fillStyle='#ffe870';x.strokeStyle='#ffe870';x.lineWidth=r*.3;starPath(r);x.fill();x.stroke();noglow();x.fillStyle='#fffad0';starPath(r*.62);x.fill();x.restore()}
function stars(x0,x1,yc,h,t,p,al,seed,left=true){const tw=(i)=>.12*Math.sin(t*1.7+i*2.1);
 if(left)bigStar(x0-62,yc-h*.52,43,-.22+tw(0)*.6,t-.1,p,al);bigStar(x1+58,yc+h*.62,43,.2+tw(1)*.6,t-.35,p,al);
 const S=[[x0-72,yc+h*.3,17,.6],[x0-26,yc-h*.92,11,1.5],[x0-38,yc+h*.72,12,1.15],[x0+2,yc+h*.88,8,1.75],[x1+62,yc-h*.2,17,.8],[x1+30,yc-h*.66,13,1.3],[x1+2,yc-h*.92,8,1.9],[x1+8,yc+h*.95,10,1.6]];
 S.forEach(([X,Y,r,d],i)=>smallStar(X+4*Math.sin(t*1.1+i+seed),Y+4*Math.cos(t*1.3+i*2),r,tw(i+3)*2.2,t-d,p,al*(.86+.14*Math.sin(t*3+i*1.9))))}
// one glyph: k = progress of its own draw-on
function glyph(ch,X,Y,rot,size,font,k,p,al){if(k<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.font=`${size}px ${font}`;x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin=x.lineCap='round';
 const d=cl(k/.55),f=io((k-.4)/.4),g=io((k-.6)/.4),w=size*.034;
 if(f>0){const B=[[.75,52],[.9,26],[.9,10]];
  for(const[a,b]of B){glow(p,a*g,b);x.globalAlpha=al*f;x.fillStyle=x.strokeStyle=p.lo;x.lineWidth=w;x.strokeText(ch,0,0);x.fillText(ch,0,0)}noglow();
  const q=x.createLinearGradient(0,-size*.75,0,size*.2);q.addColorStop(0,p.hi);q.addColorStop(1,p.lo);x.fillStyle=x.strokeStyle=q;x.lineWidth=w;x.strokeText(ch,0,0);x.fillText(ch,0,0)}
 if(f<1){x.globalAlpha=al*(1-f*.6);x.strokeStyle=p.o;x.lineWidth=size*.022;const L=size*7;x.setLineDash([L*d*.55,L]);x.strokeText(ch,0,0);x.setLineDash([])}x.restore()}
function layout(s,size,font,ls){x.font=`${size}px ${font}`;let X=0;const o=[...s].map((ch,i)=>{const w=x.measureText(ch).width,r={ch,x:X+w/2,i};X+=w+size*ls;return r});return{o,w:X-size*ls}}
const YB=905;
function lyric(l,t,seed){const p=PAL[l.pal||'yellow'],a=t-l.in,al=1-cl((t-l.out)/.3);if(a<0||al<=0)return;let size=92,L=layout(l.text,size,'P',.055);if(L.w>1420){size*=1420/L.w;L=layout(l.text,size,'P',.055)}
 const x0=(W-L.w)/2,n=L.o.length;L.o.forEach(q=>{const k=(a-(q.i/n)*.35-rnd(q.i+seed*31)*.12)/.6;glyph(q.ch,x0+q.x,YB+(rnd(q.i+seed*17)-.5)*size*.07,(rnd(q.i+seed*7)-.5)*.07,size,'P',k,p,al)});stars(x0,x0+L.w,YB-size*.3,size,a,p,al,seed)}
// Title: {I} = candle with star, {A} = tree; ^ marks an oversized initial
function candle(X,Y,h,k,p,al){if(k<=0)return;const f=io(k/.7);x.save();x.translate(X,Y);x.globalAlpha=al*f;x.lineCap='round';for(const[a,b]of [[.75,52],[.9,24],[.9,10]]){glow(p,a,b);x.strokeStyle=p.lo;x.lineWidth=h*.15;x.beginPath();x.moveTo(0,0);x.lineTo(0,-h*.56);x.stroke()}noglow();x.strokeStyle=p.hi;x.lineWidth=h*.085;x.beginPath();x.moveTo(0,0);x.lineTo(0,-h*.56);x.stroke();x.restore();bigStar(X,Y-h*.86,h*.3,.06,k*.55,p,al)}
function tree(X,Y,h,k,p,al){if(k<=0)return;const f=io(k/.7);x.save();x.translate(X,Y);x.globalAlpha=al*f;x.lineJoin='round';const path=()=>{x.beginPath();x.moveTo(0,-h*.92);for(const s of[1,-1]){const P=[[.17,.66],[.08,.66],[.25,.4],[.12,.4],[.33,.12],[.06,.12],[.06,0]];(s>0?P:P.reverse()).forEach(([a,b])=>x.lineTo(s*a*h,-b*h))}x.closePath()};for(const[a,b]of [[.75,48],[.9,22],[.9,10]]){glow(p,a,b);x.fillStyle=x.strokeStyle=p.lo;x.lineWidth=h*.05;path();x.fill();x.stroke()}noglow();x.fillStyle=p.hi;path();x.fill();x.restore();smallStar(X,Y-h*1.04,h*.12,0,k*.55-.2,p,al)}
function title(l,t,seed){const p=PAL[l.pal||'yellow'],a=t-l.in,al=1-cl((t-l.out)/.3);if(a<0||al<=0)return;const S=112;const T=[];let X=0;
 for(let i=0;i<l.text.length;i++){let ch=l.text[i],big=false;if(ch=='^'){ch=l.text[++i];big=true}if(ch=='|'){T.push({k:'c',x:X+S*.2});X+=S*.46;continue}if(ch=='~'){T.push({k:'t',x:X+S*.32});X+=S*.7;continue}const z=big?S*1.75:S;x.font=`${z}px P`;const w=x.measureText(ch).width;T.push({k:'g',ch,z,big,x:X+w/2});X+=w+S*.05}
 const s=Math.min(1,1480/X),x0=(W-X*s)/2,Y=YB;T.forEach((q,i)=>{const k=(a-i*.045)/.6,PX=x0+q.x*s;if(q.k=='c')candle(PX,Y,S*1.12*s,k,p,al);else if(q.k=='t')tree(PX,Y,S*.95*s,k,p,al);else glyph(q.ch,PX,Y+(q.big?S*.36*s:(rnd(i+seed)-.5)*S*.09),(rnd(i+seed*3)-.5)*.07,q.z*s,'P',k,p,al)});stars(x0,x0+X*s,Y-S*.32,S,a-.25,p,al,seed)}
window.setup=async lines=>{window.LN=lines;const F=new FontFace('P','url(fonts/PatrickHand-Regular.ttf)');await F.load();document.fonts.add(F)};
window.draw=(t,bg)=>{x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;noglow();if(bg){x.fillStyle=bg;x.fillRect(0,0,W,H)}else x.clearRect(0,0,W,H);LN.forEach((l,i)=>(l.title?title:lyric)(l,t,i+1))};
