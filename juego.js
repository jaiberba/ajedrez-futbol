// Protección: no se deja mostrar dentro de otra web
if(self!==top){document.documentElement.classList.add('marco');try{top.location=self.location.href}catch{}}
window.SALAS={use:async n=>n==='room'&&window.FIREBASE?(await import('./red.js')).sala:null};
{
const $=i=>document.getElementById(i),L='ABCDEFGHIJKLM',T=['X','O'];
const R={por:['Portero','POR'],cen:['Central','CEN'],lat:['Lateral','LAT'],med:['Mediocentro','MED'],ext:['Extremo','EXT'],del:['Delantero','DEL']};
// [delante, detrás, lado, diagonal]
const BASE={por:[1,1,1,1],cen:[1,1,1,1],lat:[1,1,1,1],med:[1,1,1,1],ext:[1,1,1,1],del:[1,1,1,1]};
// [puesto, columna, distancia a su línea de fondo]
const back=[['por',6,0],['cen',4,3],['cen',8,3],['lat',1,3],['lat',11,3]];
const F={'4-4-2':[...back,['med',4,5],['med',8,5],['ext',1,6],['ext',11,6],['del',5,8],['del',7,8]],
'4-3-3':[...back,['med',3,5],['med',6,5],['med',9,5],['ext',1,7],['ext',11,7],['del',6,8]]};
const NORMAS=[
'Final: gana el primer equipo que llega a 2 goles.',
'Modo clásico: todas las fichas se mueven igual, 1 casilla en cualquier dirección: delante, detrás, a los lados o en diagonal.',
'Modo dinámico: empieza igual, con 1 casilla. Después de 10 rondas cada ficha puede mover hasta 2 casillas en línea recta, y después de 20, hasta 3. Una ronda es un turno de cada equipo. Si hay otra ficha en medio, no se puede pasar por encima.',
'Turno: 20 segundos para mover todas las fichas que quieras, con un movimiento cada una. Al acabar el tiempo, o cuando ya no te quede nada por hacer, le toca al rival.',
'Balón: la ficha que lo tiene se lo lleva al moverse, y después puede pasar o tirar en el mismo turno. También al revés: pasar y luego moverse.',
'Un pase y un tiro por turno: quien recibe puede tirar en el momento si está en la zona. El pase no gasta ficha. Después de un tiro siempre se acaba el turno.',
'Saque de centro: un equipo saca desde el punto central (G10) y el rival espera fuera del círculo, con sus delanteros junto a la línea de medio campo. Después de un gol saca quien lo ha encajado.',
'Pase y tiro: en línea recta, ya sea vertical, lateral o diagonal. Si en un pase hay una ficha en medio, rival o compañera, se la queda la primera que encuentra. Los compañeros no tapan los tiros. Desde las zonas de color siempre hay tiro, aunque no haya línea recta: va al palo más cercano.',
'Fuera de juego: en un pase, el compañero que lo recibe no puede estar en campo rival, por delante del balón y más cerca de la portería que el penúltimo rival. En línea vale. Cuenta dónde estaba al salir el pase, también si va al hueco. Si lo hay, el balón y el turno pasan al rival más cercano.',
'Zona de tiro: solo se puede tirar a la portería rival desde las zonas de color: columnas D a J y las 4 filas más cercanas a ella. Los colores y la leyenda aparecen cuando la ficha con balón entra en la zona.',
'Portero: no tapa el tiro con su cuerpo. Si está en su área pequeña, elige dónde se tira. Si está fuera de ella, el tiro es gol automático.',
'Tiro: si ningún jugador de campo rival lo corta, quien tira elige un sitio de la portería y el portero elige otro sin saber cuál es. Si coinciden, es parada, saca el portero y es su turno. Si no, es gol.',
'Sitios según la zona: roja (área pequeña), 6; naranja (dentro del área), 4; azul (fuera del área), 3: izquierda, medio y derecha; amarilla (tiro ladeado), 2: la escuadra del lado desde el que tiras o abajo al palo largo.',
'Balón suelto: se lo queda la primera ficha que llega a su casilla.',
'Robo: si una ficha llega con su movimiento a la casilla del rival que tiene el balón, se lo quita y se queda en esa misma casilla, aunque el rival siga ahí.',
'Recuperar: si te roban y el rival se queda en la casilla con el balón, en tu turno la ficha que sigue ahí se lo puede robar sin moverse.',
'Después de robar, esa ficha puede hacer un movimiento más: pasar, tirar o moverse con el balón, pero solo una de las tres.'];
$('live').innerHTML=NORMAS.map(n=>`<li>${n}</li>`).join('');
const copy=o=>JSON.parse(JSON.stringify(o));
// en el saque, un delantero del equipo que saca está en el punto central y los rivales, fuera del círculo
const line=(f,k)=>[0,1].flatMap(t=>{let n=0;return F[f[t]].map(([r,x,d])=>{
  if(r==='del'){if(t!==k)x=n++?9:3,d=8;else if(n++)x=7,d=8;else x=6,d=9}
  return {t,r,x,y:t?d:18-d}})});
const taker=(p,t)=>p.findIndex(q=>q.t===t&&q.r==='del');
const lineup=(g,f,t)=>{g.p=line(f,t);g.own=taker(g.p,t);g.b=[g.p[g.own].x,g.p[g.own].y];g.turn=t;g.used=[];g.moved=false;g.off=[];g.thief=null;return g};
const fresh=f=>lineup({s:[0,0],log:[],n:0},f,0); // n: turnos jugados, dos por ronda
// modo 0, clásico: siempre 1 casilla. Modo 1, dinámico: una casilla más cada RONDAS rondas completas, hasta 3
const RONDAS=10,MODOS=['Clásico','Dinámico'],ronda=()=>((S.g.n|0)>>1)+1,alcance=()=>S.modo?Math.min(3,1+Math.floor((ronda()-1)/RONDAS)):1;
const largo=r=>S.M[r].map(v=>v&&v+alcance()-1);
let S={g:fresh(['4-4-2','4-4-2']),h:[],M:copy(BASE),f:['4-4-2','4-4-2'],v:15,free:false,turns:true,secs:20,max:11,figs:true,modo:0,bot:2,level:2,roles:true,notes:''};
let sel=null,drag=null,note='';

const timed=()=>S.turns&&!S.free,dead=()=>goal(...S.g.b)||gana()>=0;
// gana el primero que llega a META goles; -1 mientras se juega
const META=2,gana=()=>S.g.s.findIndex(n=>n>=META);
const clock={on:false,left:20000,last:0,idle:0,acted:false};
const full=()=>{clock.left=S.secs*1000};
let net=null; // partida online en curso
function run(on){clock.on=on&&timed()&&!dead();clock.last=performance.now();face()}
// turnos seguidos sin corte ni tiro (los robos no cuentan, para no quitarse el balón en bucle): la máquina se impacienta y arriesga más
let quiet=0;
function pass(){quiet++;S.g.n=(S.g.n|0)+1;S.g.turn=1-S.g.turn;S.g.used=[];S.g.moved=false;S.g.thief=null;clock.acted=false;full()}
function spend(i){if(!timed())return;S.g.used.push(i);ended()}
// el turno acaba solo si ya no queda ni ficha por mover ni pase por hacer
// tirar se puede aunque ya se haya pasado, salvo quien acaba de robar y ya ha gastado su movimiento extra
const shotOk=()=>{const g=S.g,i=g.own;return shooter()!==null&&(!timed()||g.p[i].t===g.turn)&&!(i===g.thief&&g.used.includes(i))};
function ended(){
  const g=S.g;if(!timed())return;
  const ficha=g.used.length<S.max&&g.p.some((p,j)=>p.t===g.turn&&!g.used.includes(j)),balon=g.p[g.own]?.t===g.turn&&(!g.moved||shotOk());
  if(!ficha&&!balon)pass()}
function played(i){const g=S.g;g.moved=true;if(i===g.thief)spend(i);else ended()}
function face(){
  const c=S.g.turn?'var(--o)':'var(--x)';$('clock').style.setProperty('--c',c);$('clock').style.visibility=timed()?'':'hidden';
  $('secs').textContent=Math.max(0,Math.ceil(clock.left/1000))+' s';$('fill').style.width=Math.min(100,clock.left/S.secs/10)+'%';
  $('clock').classList.toggle('prisa',clock.on&&clock.left<5000);
  const p=clock.on?'Pausar':'Empezar';if($('play').textContent!==p)$('play').textContent=p;
  $('play').disabled=!timed()||dead()}
setInterval(()=>{if(!clock.on)return;const n=performance.now();clock.left-=n-clock.last;clock.last=n;
  if(clock.left>0||net?.on&&S.g.turn!==net.side&&clock.left>-5000)return face(); // online, el cambio de turno lo hace el rival; si no llega, lo hago yo
  if(net?.on&&S.g.turn===net.side){net.nada=clock.acted?0:net.nada+1;if(net.nada>5)return sal('Partida cerrada por inactividad.')}
  clock.idle=clock.acted?0:clock.idle+1;drop();sel=null;pass();note=net?.on?(S.g.turn===net.side?'Tiempo. Te toca.':'Tiempo. Le toca a tu rival.'):`Tiempo. Le toca a ${T[S.g.turn]}.`;
  if(clock.idle>1&&!net){clock.on=false;clock.idle=0;note='Reloj en pausa: nadie ha movido en los dos últimos turnos.'}
  draw()},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&clock.on&&!net?.on)run(false)});
const all=(x,y)=>S.g.p.flatMap((p,i)=>p.x===x&&p.y===y?[i]:[]);
const at=(x,y)=>all(x,y)[0]??-1;
const inside=(x,y)=>x>=0&&x<13&&y>=0&&y<19;
const goal=(x,y)=>(y===-1||y===19)&&x>=5&&x<=7;
const name=(x,y)=>goal(x,y)?'portería de '+(y<0?'O':'X'):L[x]+(19-y);
const robbable=(x,y,t)=>{const q=S.g.p[S.g.own];return !!q&&q.t!==t&&q.x===x&&q.y===y};
// zona de tiro: columnas D a J y las 4 filas pegadas a la portería rival
const zone=(x,y,t)=>x>=3&&x<=9&&(t?y>=15&&y<=18:y>=0&&y<=3);
// zonas de tiro: nombre, sitios entre los que se elige, color
const Z=[['roja',6,'#ff5a45'],['naranja',4,'#ff9a3c'],['azul',3,'#3fb8ff'],['amarilla',2,'#ffd84a']];
// roja: frente a la portería en el área pequeña; naranja: frente a ella dentro del área; azul: fuera del área; amarilla: tiro ladeado
const zi=(x,y,t)=>{const d=t?19-y:y+1,c=Math.abs(x-6)<2;return d>3?2:!c?3:d===1?0:1};
// probabilidad de gol si el portero elige al azar entre los mismos sitios
const prob=z=>1-1/Z[z][1];
const odds=z=>`zona ${Z[z][0]}, ${Z[z][1]} sitios para elegir`;
function leyenda(){$('ley').innerHTML='<h2>Sitios para tirar</h2>'+Z.map((z,i)=>`<div style="--z:${z[2]}" data-z="${i}"><b>${z[1]}</b><span>${['Área pequeña','Dentro del área','Fuera del área','Tiro ladeado'][i]}</span></div>`).join('')+'<p>Portero fuera del área pequeña: gol seguro</p>'}
// ¿está el portero rival del equipo t en su área pequeña?
const guarded=t=>{const q=S.g.p.find(p=>p.t!==t&&p.r==='por');return q.x>=5&&q.x<=7&&q.y===(t?18:0)};
let rolling=false;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,SP=window.SPEED??(calm?.35:1);
const COL=['#ff4b46','#4a93ff'],OSC=['#a80f17','#113f9e'];
// aviso grande sobre el campo
function pop(txt,t){const e=$('pop');e.textContent=txt;e.style.setProperty('--c',COL[t]);
  e.animate([{opacity:0,transform:'scale(2.4)'},{opacity:1,transform:'scale(1)',offset:.22},{opacity:1,transform:'scale(1.03)',offset:.75},{opacity:0,transform:'scale(.9)'}],{duration:1100*SP,easing:'cubic-bezier(.2,1.1,.3,1)'})}
const fig=(t,glove,mark)=>`<g class="pata pi"><path d="M-7-30V-6" stroke="#e8c39e" stroke-width="7" stroke-linecap="round"/><path d="M-7-16V-6" stroke="${COL[t]}" stroke-width="8"/><path d="M-10-2h7" stroke="#111" stroke-width="6" stroke-linecap="round"/></g>
<g class="pata pd"><path d="M7-30V-6" stroke="#e8c39e" stroke-width="7" stroke-linecap="round"/><path d="M7-16V-6" stroke="${COL[t]}" stroke-width="8"/><path d="M3-2h7" stroke="#111" stroke-width="6" stroke-linecap="round"/></g>
<path d="M-13-42H13L12-26H1L0-31-1-26H-12Z" fill="#fff"/>
<g class="brz"><path d="M-14-64V-44" stroke="${glove?'#d9a514':OSC[t]}" stroke-width="8" stroke-linecap="round"/><circle cx="-14" cy="-41" r="${glove?6:4}" fill="${glove?'#fff':'#e8c39e'}"/></g><g class="brz"><path d="M14-64V-44" stroke="${glove?'#d9a514':OSC[t]}" stroke-width="8" stroke-linecap="round"/><circle cx="14" cy="-41" r="${glove?6:4}" fill="${glove?'#fff':'#e8c39e'}"/></g>
<path d="M-14-68Q0-73 14-68L13-40H-13Z" fill="${glove?'#ffd23f':COL[t]}"/>${mark?`<text y="-47" text-anchor="middle" fill="#fff" font-family="Archivo,sans-serif" font-weight="900" font-size="19">${mark}</text>`:''}
<circle cy="-80" r="9.500" fill="#e8c39e"/><path d="M-9.500-80a9.500 9.500 0 0 1 19 0${mark?'q-9.500 9-19 0':'q-9.500-7-19 0'}Z" fill="#2b1a12"/>`;
// ---- minijuego de tiro: quien tira elige un sitio, el portero elige otro; si coinciden, parada ----
// Medidas en metros. La cámara va detrás de quien tira, mirando a la portería.
const ANP=3.66,ALP=2.44;
// sitios de cada zona, vistos por quien tira: [nombre, x, altura, medio ancho, medio alto]. l: lado desde el que tira (-1 izquierda, 1 derecha)
const huecos=(z,l)=>z===0?[['arriba a la izquierda',-2.42,1.8],['arriba al medio',0,1.8],['arriba a la derecha',2.42,1.8],['abajo a la izquierda',-2.42,.62],['abajo al medio',0,.62],['abajo a la derecha',2.42,.62]].map(h=>[...h,1.08,.5])
  :z===1?[['arriba a la izquierda',-1.82,1.8],['arriba a la derecha',1.82,1.8],['abajo a la izquierda',-1.82,.62],['abajo a la derecha',1.82,.62]].map(h=>[...h,1.66,.5])
  :z===2?[['a la izquierda',-2.42,1.2],['al medio',0,1.2],['a la derecha',2.42,1.2]].map(h=>[...h,1.08,1.08])
  :[[`a la escuadra ${l<0?'izquierda':'derecha'}`,l*2.6,1.82,.95,.5],[`abajo a la ${l<0?'derecha':'izquierda'}, al palo largo`,-l*2.6,.6,.95,.5]];
// desde dónde se ve cada zona: posición del balón, ancho de la portería en pantalla y distancia de la cámara al balón
const vista=(z,s,l)=>z===0?[s*1.3,5,316,5]:z===1?[s*1.9,10.5,246,5.5]:z===2?[s*2.1,20,178,7]:[l*8.4,9,232,5.5];
function camara([px,pz,ancho,atras]){
  const D=Math.hypot(px,pz),fx=-px/D,fz=-pz/D,cx=px-fx*atras,cz=pz-fz*atras,rx=-fz,rz=fx,far=D+atras,
    lado=(x,z)=>((x-cx)*rx+(z-cz)*rz)/((x-cx)*fx+(z-cz)*fz),a=lado(-ANP,0),b=lado(ANP,0),f=ancho/(b-a),H=56/(f*(1/atras-1/far)),x0=200-f*(a+b)/2,y0=172-f*H/far;
  const pr=(x,y,z)=>{const d=Math.max(.6,(x-cx)*fx+(z-cz)*fz),s=f/d;return [x0+((x-cx)*rx+(z-cz)*rz)*s,y0+(H-y)*s,s]};
  // polígono sobre el césped, recortado por lo que queda detrás de la cámara
  const suelo=ps=>{const o=[],dd=([x,z])=>(x-cx)*fx+(z-cz)*fz-1;ps.forEach((p,i)=>{const q=ps[(i+1)%ps.length],u=dd(p),v=dd(q);if(u>=0)o.push(p);if(u*v<0){const k=u/(u-v);o.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k])}});
    return o.length?'M'+o.map(([x,z])=>pr(x,0,z).slice(0,2).map(n=>n.toFixed(1)).join(' ')).join('L')+'Z':''};
  return {pr,suelo,bola:[px,.11,pz]}}
const rc=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
// red: el fondo se hunde donde entra el balón (bx,by) con fuerza f
function malla(C,bx=0,by=1,f=0){
  const P=(x,y,z)=>{const g=f*Math.exp(-((x-bx)**2+(y-by)**2)/1.1);return C.pr(x,y,z-g).slice(0,2).map(n=>n.toFixed(1)).join(' ')},l=a=>'M'+a.join('L'),N=[...Array(15)].map((_,i)=>-ANP+i*ANP/7),Y=[0,.44,.88,1.32,1.76,2.2];
  return N.map(x=>l([C.pr(x,ALP,0).slice(0,2).join(' '),...[...Y].reverse().map(y=>P(x,y,-1.5))])).join('')+Y.map(y=>l([C.pr(-ANP,y*ALP/2.2,0).slice(0,2).join(' '),...N.map(x=>P(x,y,-1.5)),C.pr(ANP,y*ALP/2.2,0).slice(0,2).join(' ')])).join('')+[-.5,-1].map(z=>l([P(-ANP,0,z),P(-ANP,2.35,z),P(ANP,2.35,z),P(ANP,0,z)])).join('')}
function estadio(C,t,open,num,hs){
  const row=(y,n,r,o)=>'<g>'+Array.from({length:n},(_,i)=>`<circle cx="${(i+(o?.5:0))*400/(n-1)}" cy="${y+(i*7%5)}" r="${r}" fill="${['#24493b',COL[t],'#1c3a2f','#dfe9e2','#2e5a49',COL[t]][(i*5+o*3)%6]}"/>`).join('')+'</g>';
  const pt=(...p)=>C.pr(...p).slice(0,2).map(n=>n.toFixed(1)).join(' '),hor=Math.min(C.pr(-9,0,-6)[1],C.pr(9,0,-6)[1]),s0=C.pr(0,0,0)[2],[bx,by]=C.pr(...C.bola),
    raya=ps=>`<path d="${C.suelo(ps)}"/>`,w=.14;
  return `<defs><linearGradient id="cie" x2="0" y2="1"><stop stop-color="#071410"/><stop offset="1" stop-color="#14382b"/></linearGradient><linearGradient id="luz" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="gb" cx=".35" cy=".3"><stop stop-color="#fff"/><stop offset="1" stop-color="#c3cfc9"/></radialGradient><clipPath id="cor"><rect width="400" height="260" rx="2"/></clipPath></defs>
<g clip-path="url(#cor)"><rect width="400" height="260" fill="url(#cie)"/><path d="M34 6-60 190H150ZM366 6 460 190H250Z" fill="url(#luz)"/>
<g fill="#fff"><circle cx="26" cy="10" r="4"/><circle cx="37" cy="10" r="4"/><circle cx="363" cy="10" r="4"/><circle cx="374" cy="10" r="4"/></g>
<g class="gente">${[[24,7],[22,8],[20,9],[19,10]].map(([n,r],i)=>row(hor-94+i*21,n,r,i%2)).join('')}</g>
<rect y="${hor-17}" width="400" height="18" fill="#0a1613"/><text x="200" y="${hor-4}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="11" fill="#ff8a3d" letter-spacing="1">AJEDREZ DE FÚTBOL · AJEDREZ DE FÚTBOL · AJEDREZ DE FÚTBOL</text>
<rect y="${hor}" width="400" height="${260-hor}" fill="#17683f"/><g fill="#1f7c4c">${[-4,1.5,7,12.5,18,23.5].map(z=>raya(rc(-45,z,45,z+2.75))).join('')}</g>
<g fill="#fff" fill-opacity=".85">${raya(rc(-45,-w/2,45,w/2))}${[[5.8,5.9],[13,15.5]].map(([a,b])=>raya(rc(-a,b,a,b+w))+raya(rc(-a,0,-a+w,b))+raya(rc(a-w,0,a,b))).join('')}<ellipse cx="${C.pr(0,0,11)[0]}" cy="${C.pr(0,0,11)[1]}" rx="${C.pr(0,0,11)[2]*.13}" ry="${C.pr(0,0,11)[2]*.04}"/></g>
<path d="M${pt(-ANP,0,0)}L${pt(-ANP,ALP,0)}L${pt(ANP,ALP,0)}L${pt(ANP,0,0)}Z" fill="#06140e" fill-opacity=".72"/><path id="sn" d="${malla(C)}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width=".9"/>
<path d="M${pt(-ANP,0,0)}L${pt(-ANP,ALP,0)}L${pt(ANP,ALP,0)}L${pt(ANP,0,0)}" fill="none" stroke="#04120c" stroke-opacity=".5" stroke-width="${s0*.16}" transform="translate(2 2)"/><path d="M${pt(-ANP,0,0)}L${pt(-ANP,ALP,0)}L${pt(ANP,ALP,0)}L${pt(ANP,0,0)}" fill="none" stroke="#fff" stroke-width="${s0*.13}" stroke-linejoin="round"/>
${open?'':`<g id="sk">${fig(1-t,true,false)}</g>`}
<ellipse id="ss" rx="12" ry="3.500" fill="#0008"/>
<g id="sb"><circle r="21" fill="url(#gb)" stroke="#111" stroke-width="2"/><path d="M0-9 9-3 5 7H-5L-9-3Z" fill="#111"/><path d="M0-9V-20M9-3 19-7M5 7 12 16M-5 7-12 16M-9-3-19-7" stroke="#111" stroke-width="3"/></g>
<g id="sp"><g id="sq" style="transform:translate(${bx-108}px,${by+44}px) scale(1.15)">${fig(t,false,num)}</g></g>
<g id="shu">${hs.map((h,i)=>{const [n,x,y,a,b]=h,Q=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>pt(x+u,y+v,0)).join('L'),[mx,my]=C.pr(x,y,0);return `<g class="hu" data-h="${i}" tabindex="0" role="button" aria-label="${n[0].toUpperCase()+n.slice(1)}"><path class="to" d="M${Q(a+.25,b+.2)}Z"/><path class="ma" d="M${Q(a-.06,b-.03)}Z"/><circle cx="${mx}" cy="${my}" r="6.500"/><circle class="pu" cx="${mx}" cy="${my}" r="2"/></g>`}).join('')}</g></g>`}
// coloca balón y portero
function ponBola(C,x,y,z,giro=0){const [a,b,s]=C.pr(x,y,z),[c,d]=C.pr(x,0,z),k=Math.min(12.5,Math.max(3.4,s*.155))/21;$('sb').setAttribute('transform',`translate(${a.toFixed(1)} ${b.toFixed(1)}) rotate(${giro|0}) scale(${k.toFixed(3)})`);$('ss').setAttribute('transform',`translate(${c.toFixed(1)} ${d.toFixed(1)}) scale(${(k*1.7).toFixed(3)})`)}
// el portero se estira hasta que los guantes llegan al sitio h; q va de 0 (de pie) a 1
function ponPortero(C,h,q,bote=0){const e=$('sk');if(!e)return;const [ax,ay,s]=C.pr(0,0,.25),k=s*1.9/90;
  if(!h)return e.setAttribute('transform',`translate(${ax+bote*3} ${ay-Math.abs(bote)*3}) scale(${k})`);
  const [tx,ty]=C.pr(h[1],h[2],.25),lat=Math.abs(h[1])>.5,alto=h[2]>1.5,sg=Math.sign(tx-ax)||1,ang=lat?sg*(alto?54:h[2]>1?70:84):0,r=ang*Math.PI/180,
    fx=lat?tx-Math.sin(r)*88*k:ax,fy=lat?ty+Math.cos(r)*88*k:alto?ty+88*k:ay;
  e.setAttribute('transform',`translate(${(ax+(fx-ax)*q).toFixed(1)} ${(ay+(fy-ay)*q-(lat&&!alto?Math.sin(q*Math.PI)*6:0)).toFixed(1)}) rotate(${(ang*q).toFixed(1)}) scale(${k.toFixed(3)})`);
  const br=lat||alto?180*Math.min(1,q*1.6):h[2]>1?60*q:0;e.querySelectorAll('.brz').forEach((b,i)=>b.style.transform=`rotate(${i&&!lat&&!alto?-br:br}deg)`)}

let tiro=null; // tiro en curso
const TPO=window.TIRO??10000,VER=3;
const mandoDe=e=>net?.on?(e===net.side?'yo':'red'):timed()&&isBot(e)?'bot':'yo';
const alAzar=n=>Math.floor(Math.random()*n);
// los temporizadores mueren con el tiro
const luego=(T,f,ms)=>setTimeout(()=>{if(tiro===T)f()},ms);
function anima(T,ms,f,fin){const t0=performance.now();let ya=false;const paso=()=>{if(ya||tiro!==T)return;f(Math.min(1,(performance.now()-t0)/(ms*SP)));requestAnimationFrame(paso)};paso();luego(T,()=>{ya=true;f(1);fin?.()},ms*SP)}
function shoot(x,y,rm){ // rm: tiro del rival online
  const g=S.g,i=g.own,o=g.p[i],t=o.t,open=!guarded(t),z=zi(o.x,o.y,t),s=t?6-o.x:o.x-6,l=Math.sign(s)||1,hs=huecos(z,l),C=camara(vista(z,s,l)),W=$('roll');
  const T=tiro={x,y,i,t,open,z,hs,C,rm:!!rm,id:rm?.id??azar(8),a:rm?null:rm?.a??null,b:null,n:azar(16),c:null,rev:false,desde:Date.now()};
  quiet=0;rolling=true;sel=null;note='';run(false);mark();drop();
  document.querySelector('.side').inert=true;W.className='';W.hidden=false;W.style.setProperty('--c',COL[t]);W.style.setProperty('--z',Z[z][2]);$('conf').innerHTML='';
  $('rgo').style.display='none';$('rs').hidden=true;$('rz').className='';$('rz').textContent='';
  $('esc').innerHTML=estadio(C,t,open,dorsal(i),hs);ponBola(C,...C.bola);ponPortero(C);
  const A=mandoDe(t),B=mandoDe(1-t);
  // portero dando saltitos mientras se elige
  let k=0;const salta=()=>{if(tiro!==T||T.ya)return;ponPortero(C,null,0,Math.sin(k++*.7));setTimeout(salta,90)};if(!open&&!calm)salta();
  const zona=`Zona ${Z[z][0]}: ${Z[z][1]} sitios.`;
  if(net?.on){
    if(!rm){net.R?.presence({t:{id:T.id,x,y}})?.catch?.(()=>{});return pide(T,'¿Dónde tiras?',`${zona} ${open?'Portería vacía: es gol seguro.':'Tu rival elige a la vez dónde se tira.'}`,a=>compromete(T,a))}
    if(open)return dice(T,'Portería vacía',`Tira ${who(i)} y tu portero está fuera.`);
    if(net.a?.id===T.id){T.b=net.a.d;return dice(T,'Esperando el tiro…','Ya has elegido.')}
    return pide(T,'¿Dónde te tiras?',`Tira ${who(i)}. ${zona}`,b=>{T.b=b;dice(T,'Esperando el tiro…',`Te tiras ${hs[b][0]}.`);contesta(T)})}
  const va=()=>{if(T.a===null)T.a=alAzar(hs.length);if(T.b===null&&!open)T.b=alAzar(hs.length);patea(T)};
  const dos=A==='yo'&&B==='yo'&&!open;
  if(A==='yo')pide(T,'¿Dónde tiras?',`${who(i)}. ${zona}${open?' Portería vacía: es gol seguro.':dos?' Que el portero no mire.':''}`,a=>{T.a=a;if(!dos)return va();
    pide(T,'Portero, ¿dónde te tiras?','El tiro ya está elegido. Ahora decide el portero.',b=>{T.b=b;va()},true)},dos);
  else if(B==='yo'&&!open)pide(T,'¿Dónde te tiras?',`Tira ${who(i)}. ${zona}`,b=>{T.b=b;va()});
  else{dice(T,'Tira '+who(i),open?'El portero está fuera del área pequeña.':zona);luego(T,va,700*SP)}}
function dice(T,tit,txt){T.elige=null;$('shu').style.display='none';$('tb').style.visibility='hidden';$('rq').textContent=tit;$('rp').textContent=txt}
// enseña los sitios y espera a que se toque uno; si se acaba el tiempo, elige al azar
function pide(T,tit,txt,f,sinreloj){
  const ok=T.elige=j=>{if(T.elige!==ok)return;T.elige=null;$('shu').style.display='none';$('tb').style.visibility='hidden';f(j)};
  $('rq').textContent=tit;$('rp').textContent=txt;$('shu').style.display='';$('tb').style.visibility=sinreloj?'hidden':'';
  if(!sinreloj){$('tb').firstChild.animate([{width:'100%'},{width:'0%'}],{duration:TPO,fill:'forwards'});luego(T,()=>ok(alAzar(T.hs.length)),TPO)}}
const tocaHueco=e=>{const h=e.target.closest?.('.hu');if(h&&tiro?.elige){e.preventDefault();tiro.elige(+h.dataset.h)}};
$('esc').addEventListener('click',tocaHueco);$('esc').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')tocaHueco(e)});
function patea(T){
  const {C,hs,open,t,i,x,y,z}=T,g=S.g,hit=open||T.a!==T.b,h=hs[T.a],hp=open?null:hs[T.b],W=$('roll'),o=g.p[i],[bx,by]=C.pr(...C.bola),mv=(id,fr,ms,ease='ease-out')=>$(id)?.animate(fr.map(f=>({transform:f})),{duration:ms*SP,easing:ease,fill:'forwards'});
  dice(T,`Tira ${who(i)}`,'');T.ya=true;ponPortero(C);
  const at=(a,b,s)=>`translate(${bx+a}px,${by+b}px) scale(${s})`;
  mv('sq',[at(-108,44,1.15),at(-74,40,1.15),at(-30,33,1.15)],650,'ease-in');
  luego(T,()=>{ // golpeo
    $('esc').querySelector('#sq .pd').animate([{transform:'rotate(40deg)'},{transform:'rotate(-70deg)'},{transform:'rotate(0)'}],{duration:380*SP});
    const [px,py,pz]=C.bola,zf=hit?-.9:.35,ms=z===2?680:z===0?430:540;
    anima(T,ms,q=>{ponBola(C,px+(h[1]-px)*q,py+(h[2]-py)*q+Math.sin(q*Math.PI)*(h[2]>1.5?.5:.15),pz+(zf-pz)*q,q*620);ponPortero(C,hp,hp?Math.min(1,Math.max(0,q*1.35-.25)):0)},()=>{ // desenlace
      const s=[...g.s];$('rgo').style.display='';
      if(hit){
        s[t]++;W.className='gana fiesta';luego(T,()=>{$('rz').className='go';$('rz').textContent='¡GOL!'},260*SP);
        $('flash').animate([{opacity:.85},{opacity:0}],{duration:420*SP});
        if(!calm)document.querySelector('.esc').animate(Array.from({length:9},(_,j)=>({transform:j===8?'none':`translate(${(j%2?1:-1)*(9-j)}px,${(j%3-1)*(8-j)}px)`})),{duration:460});
        anima(T,900,q=>{$('sn').setAttribute('d',malla(C,h[1],h[2],Math.exp(-3*q)*Math.cos(q*15)*.9+.12));const c=Math.min(1,q*1.5);ponBola(C,h[1]*(1-.06*c),Math.max(.11,h[2]*(1-c*c)),-.9+.3*c,620+c*160)});
        if(!calm){$('conf').innerHTML=Array.from({length:90},(_,j)=>`<i style="background:${[COL[t],'#fff','#ff8a3d','#ffd23f'][j%4]}"></i>`).join('');
          [...$('conf').children].forEach((e,j)=>{const a=Math.random()*Math.PI*2,v=innerWidth*(.12+Math.random()*.5),dx=Math.cos(a)*v,dy=Math.sin(a)*v*.7-innerHeight*.18;
            e.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.8}px,${dy}px) rotate(${a*300}deg)`,opacity:1,offset:.32,easing:'ease-in'},{transform:`translate(${dx}px,${innerHeight*.75}px) rotate(${a*900}deg)`,opacity:1}],{duration:(1900+Math.random()*1500)*SP,delay:j%3*140*SP,easing:'cubic-bezier(.1,.7,.3,1)'})})}
      }else{
        $('rz').className='no';$('rz').textContent='¡Parada!';const d=Math.sign(h[1])||(Math.random()<.5?-1:1);
        anima(T,650,q=>ponBola(C,h[1]+d*3.4*q,Math.max(.11,h[2]+Math.sin(Math.min(1,q*1.4)*Math.PI)*.7-q*q*h[2]),.35+2.6*q,620+d*q*400))}
      $('rs').hidden=false;$('rs').textContent=`${s[0]} - ${s[1]}`;$('rq').textContent='';
      $('rp').textContent=open?`${who(i)}, a puerta vacía`:hit?`Tiro ${h[0]}. El portero ha ido ${hp[0]}.`:`Los dos han elegido lo mismo: ${h[0]}.`;
      $('rgo').textContent=net?.on||!hit?'Seguir':s[t]>=META?'Ver el resultado':'Saque de centro';
      $('rgo').focus({preventScroll:true});if(net?.on||timed()&&S.bot===3)luego(T,()=>$('rgo').click(),(net?.on?3000:2000)*SP)})},650*SP);
  $('rgo').onclick=()=>{
    cierraTiro();if(T.rm){const p=net?.pend;if(net)net.pend=null;if(p)recibe(p);return}
    push();clock.acted=true;g.off=[];g.log.push(`${who(i)} tira desde ${name(o.x,o.y)}, ${open?'con el portero fuera':'zona '+Z[z][0]}: ${hit?'GOL':'parada'}`);
    if(hit){g.b=[x,y];g.own=null;g.s[t]++;g.last=t;clock.on=false;if(gana()>=0){g.turn=1-t;g.n=(g.n|0)+1;g.used=[];g.moved=false;g.thief=null;draw();return fin()}if(!net?.on)draw();$('kick').onclick();$('s'+t).classList.remove('sube');void $('s'+t).offsetWidth;$('s'+t).classList.add('sube');return}
    const q=g.p.findIndex(p=>p.t!==t&&p.r==='por');g.own=q;g.b=[g.p[q].x,g.p[q].y];note=`¡Parada! Saca ${who(q)}.`;if(timed())pass();run(true);draw()}}
function cierraTiro(){tiro=null;rolling=false;$('rgo').onclick=null;$('roll').hidden=true;$('esc').innerHTML='';$('conf').innerHTML='';document.querySelector('.side').inert=false}
// ---- tiro online sin trampas: quien tira manda primero su elección sellada (huella), el portero contesta y solo entonces se abre el sello ----
const huella=async(id,a,n)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+'|'+a+'|'+n)))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function compromete(T,a){
  T.a=a;dice(T,'Esperando al portero…',`Tiras ${T.hs[a][0]}.`);vigilaTiro();const c=await huella(T.id,a,T.n);if(tiro!==T||!net)return;
  T.c=c;T.desde=Date.now();guardaRed();if(T.open)return revela(T);
  net.R?.presence({t:{id:T.id,x:T.x,y:T.y,c}})?.catch?.(()=>{});tiroRed(net.ve)}
function revela(T){if(T.rev)return;T.rev=true;net.R?.presence({t:{id:T.id,x:T.x,y:T.y,c:T.c,z:T.a,n:T.n}})?.catch?.(()=>{});patea(T)}
function contesta(T){if(!net||T.b===null||!T.c||T.dio)return;T.dio=true;T.desde=Date.now();net.a={id:T.id,d:T.b};guardaRed();net.R?.presence({a:net.a})?.catch?.(()=>{})}
async function tiroRed(r){ // lo que llega del rival sobre el tiro
  if(!net?.on||!r)return;net.ve=r;const e=r.t,el=1-net.side;let T=tiro;
  if(T&&!T.rm){if(T.c&&!T.rev&&r.a?.id===T.id&&ent(r.a.d,0,T.hs.length-1)){T.b=r.a.d;revela(T)}return}
  const vale=e&&typeof e==='object'&&typeof e.id==='string'&&e.id.length<=12&&ent(e.x,5,7)&&e.y===(el?19:-1);
  if(T&&!T.rev&&(!vale||e.id!==T.id)){cierraTiro();run(!net.fuera);note='Tu rival ha vuelto a empezar el tiro.';mark();return}
  if(!vale||e.id===net.ev)return;
  if(!T){if(rolling||net.res||S.g.turn!==el||shooter()!==el||!shotOk())return;shoot(e.x,e.y,{id:e.id});T=tiro}
  if(!T||T.rev)return;
  if(!T.c&&typeof e.c==='string'&&e.c.length===64){T.c=e.c;contesta(T)}
  if(!T.c||!ent(e.z,0,T.hs.length-1)||typeof e.n!=='string'||e.n.length>20||!T.open&&T.b===null)return;
  T.rev=true;const ok=await huella(T.id,e.z,e.n)===T.c;if(tiro!==T||!net)return;
  if(!ok)return sal('Partida cerrada: el tiro del rival no cumple las normas.');
  T.a=e.z;net.ev=T.id;net.res={g:+(T.open||T.a!==T.b)};guardaRed();patea(T)}
// si el otro sigue conectado pero no contesta, no se espera para siempre
function vigilaTiro(){const T=tiro;if(!T||T.ya||!net?.on)return;if(net.fuera){T.desde=Date.now();if(!T.elige)$('rp').textContent='Tu rival se ha desconectado. Esperamos a que vuelva.';return}
  if(!T.elige&&Date.now()-T.desde>TPO+25000)sal('Partida cerrada: tu rival no ha contestado al tiro.')}
// pantalla de final del partido
const tit=()=>{const w=gana(),yo=net?.on?net.side:S.bot===1?1:S.bot===2?0:null;return yo===null?`¡Gana ${S.bot===3?'la máquina ':''}${T[w]}!`:yo===w?'¡Has ganado!':'Has perdido'};
function fin(){const w=gana();if(w<0)return;const [a,b]=S.g.s;
  $('fin').style.setProperty('--c',COL[w]);$('ft').textContent=tit();$('fn0').textContent=$('n0').textContent;$('fn1').textContent=$('n1').textContent;$('fs').textContent=`${a} - ${b}`;
  $('fd').textContent=`${w?'Las azules':'Las rojas'} han llegado antes a ${META} goles.`;
  document.querySelector('main').inert=true;$('fin').hidden=false;$('fo').focus({preventScroll:true})}
function cierraFin(){if($('fin').hidden)return;$('fin').hidden=true;document.querySelector('main').inert=false}
const shooter=()=>{const o=S.g.p[S.g.own];return o&&zone(o.x,o.y,o.t)?o.t:null};
// casillas a las que puede ir la pelota, y el primer rival que la cortaría en cada una
const palo=x=>Math.max(5,Math.min(7,x));
// primer jugador de campo rival que toca la línea entre la casilla y el palo más cercano
function tapa(ps,x,y,t){
  const dx=palo(x)-x,dy=(t?19:-1)-y,n=dx*dx+dy*dy;let hit=null,near=1;
  ps.forEach((q,i)=>{if(q.t===t||q.r==='por')return;const a=q.x-x,b=q.y-y,k=(a*dx+b*dy)/n;if(k>0&&k<near&&Math.abs(a*dy-b*dx)/Math.sqrt(n)<.45){near=k;hit=i}});
  return hit}
function lanes(){
  const out=new Map(),[bx,by]=S.g.b,o=S.g.p[S.g.own];if(!o)return out;
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]){
    let cut=null,field=null;const rival=o.t?19:-1; // field: corte sin contar al portero, para los tiros
    for(let x=bx+dx,y=by+dy;inside(x,y)||(goal(x,y)&&y===rival&&shooter()!==null);x+=dx,y+=dy){
      out.set(x+','+y,goal(x,y)?field:cut);
      const foes=all(x,y).filter(i=>S.g.p[i].t!==o.t);
      cut??=foes[0]??all(x,y)[0]??null;field??=foes.find(i=>S.g.p[i].r!=='por')??null}}
  // desde toda la zona se puede tirar: si no hay línea recta, va al palo más cercano
  if(shooter()!==null&&![...out.keys()].some(k=>goal(...k.split(',').map(Number))))out.set(palo(o.x)+','+(o.t?19:-1),tapa(S.g.p,o.x,o.y,o.t));
  if(timed()&&S.g.moved){for(const k of [...out.keys()])if(!goal(...k.split(',').map(Number)))out.delete(k);return out}
  return out}
// límite del fuera de juego para el equipo t: medio campo, penúltimo rival o balón, lo que esté más cerca de la portería rival
function limit(t){
  const ys=S.g.p.filter(p=>p.t!==t).map(p=>p.y).sort((a,b)=>t?b-a:a-b),v=[9,ys[1],S.g.b[1]];
  return t?Math.max(...v):Math.min(...v)}
function offside(){
  const g=S.g,o=g.p[g.own];if(!o||S.free)return [];const m=limit(o.t);
  return g.p.flatMap((p,i)=>p.t===o.t&&i!==g.own&&(o.t?p.y>m:p.y<m)?[i]:[])}
// falta: el balón y el turno pasan al rival más cercano
function flag(i){
  const g=S.g,q=g.p[i];let n=null,d=1e9;
  g.p.forEach((p,j)=>{const e=Math.hypot(p.x-q.x,p.y-q.y);if(p.t!==q.t&&e<d){d=e;n=j}});
  g.own=n;g.b=[g.p[n].x,g.p[n].y];g.off=[];
  note=`Fuera de juego de ${who(i)}. El balón es para ${who(n)}.`;g.log.push(`Fuera de juego de ${who(i)}, balón para ${who(n)}`);
  pop('Fuera de juego',1-q.t);if(timed())pass()}
function targets(s){
  if(s==='b'&&!S.free)return new Set(lanes().keys());
  const out=new Set();
  if(s==='b'||S.free){for(let y=-1;y<20;y++)for(let x=0;x<13;x++)if(s==='b'?inside(x,y)||goal(x,y):inside(x,y)&&(at(x,y)<0||robbable(x,y,S.g.p[s].t)))out.add(x+','+y);return out}
  const p=S.g.p[s],f=p.t?1:-1,[a,b,l,d]=largo(p.r);
  if(robbable(p.x,p.y,p.t))out.add(p.x+','+p.y); // comparte casilla con el rival que tiene el balón: se lo puede quitar sin moverse
  for(const [dx,dy,n] of [[0,f,a],[0,-f,b],[1,0,l],[-1,0,l],[1,1,d],[1,-1,d],[-1,1,d],[-1,-1,d]])
    for(let i=1;i<=n;i++){const x=p.x+dx*i,y=p.y+dy*i;if(!inside(x,y))break;if(at(x,y)>=0){if(robbable(x,y,p.t))out.add(x+','+y);break}out.add(x+','+y)}
  return out}
const say=r=>{const [a,b,l,d]=largo(r);return [a&&a+' adelante',b&&b+' atrás',l&&l+' al lado',d&&d+' en diagonal'].filter(Boolean).join(', ')||'no se mueve'};

$('cells').innerHTML=Array.from({length:273},(_,i)=>{const x=i%13,y=(i/13|0)-1;
  return inside(x,y)||goal(x,y)?`<button data-c="${x},${y}" class="${goal(x,y)?'g':(x+y)%2?'d':''}"></button>`:'<i></i>'}).join('');
for(const c of $('cells').querySelectorAll('button')){const [x,y]=c.dataset.c.split(',').map(Number),t=zone(x,y,0)?0:zone(x,y,1)?1:null;if(t!==null){c.classList.add('z');c.style.setProperty('--z',Z[zi(x,y,t)][2])}}
leyenda();
const cell=(x,y)=>$('cells').children[(y+1)*13+x];
$('nums').innerHTML=Array.from({length:19},(_,i)=>`<span>${19-i}</span>`).join('');
const size=()=>{$('nums').style.height=$('board').clientHeight*19/21+'px';$('nums').style.top=4+$('board').clientHeight/21+'px'};
const ro=new ResizeObserver(size);ro.observe($('board'));
$('lets').innerHTML=[...L].map(c=>`<span>${c}</span>`).join('');

// dorsales clásicos: 1 portero, 2 y 3 laterales, 4 y 5 centrales, 6 y 8 mediocentros, 7 y 11 extremos, 9 y 10 delante.
// La lista va de izquierda a derecha del equipo; O ataca hacia abajo, así que la suya se lee al revés.
const DOR={por:{1:[1]},cen:{2:[5,4]},lat:{2:[3,2]},med:{2:[6,8],3:[10,6,8]},ext:{2:[11,7]},del:{1:[9],2:[9,10]}};
const dorsal=i=>{const p=S.g.p[i],g=S.g.p.flatMap((q,j)=>q.t===p.t&&q.r===p.r?[j]:[]),l=DOR[p.r][g.length]||[],k=g.indexOf(i);return l[p.t&&p.r!=='del'?l.length-1-k:k]??''};
// ficha: disco con canto; el portero lleva los colores invertidos
const cap=(p,n)=>{const gk=p.r==='por',ink=gk?(p.t?'#2463f5':'#ee2440'):'#fff',low=gk?'#8b9ba6':p.t?'#123a9e':'#98122a';
  return `<svg viewBox="-50 -50 100 100"><ellipse cy="13" rx="50" ry="45" fill="url(#gs)"/><circle cy="5" r="41" fill="${low}"/><circle cy="-3" r="41" fill="url(#${gk?'gw':p.t?'go':'gx'})"/><circle cy="-3" r="39.500" fill="none" stroke="#fff" stroke-opacity="${gk?.9:.38}" stroke-width="3"/>${
  S.roles&&p.r?`<text y="7" text-anchor="middle" fill="${ink}" font-family="Archivo,sans-serif" font-weight="850" font-size="29">${R[p.r][1]}</text>`:
  n?`<text y="${n>9?15:18}" text-anchor="middle" fill="${ink}" font-family="Archivo,sans-serif" font-weight="900" font-size="${n>9?52:60}" letter-spacing="-2">${n}</text>`:
  p.t?`<circle cy="-3" r="15.500" fill="none" stroke="${ink}" stroke-width="9.500"/>`:`<path d="M-14-17 14 11M14-17-14 11" stroke="${ink}" stroke-width="11" stroke-linecap="round"/>`}</svg>`};
// figurita: jugador inventado de juguete sobre una peana negra, con la camiseta de su equipo; el portero va de amarillo con guantes
const PIEL=['#f0c6a0','#d9a273','#a9703f','#6f4526'],PELO=['#2a1a12','#15100d','#7a4a22','#c8963f','#3b2618'];
const PEINADO=['M-11.500-50Q-13-64 0-64.500 13-64 11.500-50 10-56 4-57.500-4-56-8-57-10.500-54-11.500-50Z','M-11.500-49Q-13.500-63 0-63.500 13.500-63 11.500-49 11-55 8.500-57H-8.500Q-11-55-11.500-49Z','M-12-46Q-16-66 0-66.500 16-66 12-46 12-54 7-58-2-55-9-56-11.500-52-12-46Z','M-11-52Q-10-62 0-62.500 10-62 11-52 7-58.500 0-58.500-7-58.500-11-52Z','M-11.500-50Q-13-61-6-63L-3-69 1-64 6-68 7-62Q13-60 11.500-50 9-56.500 0-57-9-56.500-11.500-50Z'];
const munecoG=(p,n)=>{
  const gk=p.r==='por',q=(n|0)*7+p.t*5+(p.r?p.r.charCodeAt(1):0),pi=PIEL[q%4],pe=PELO[(q>>1)%5],c=gk?'#ffc928':p.t?'#2f78ff':'#f0332f',o=gk?'#c98d08':p.t?'#1648b8':'#ac1119',me=p.t?'#2f78ff':'#f0332f',ma=gk?'#fff':pi;
  const pierna=x=>`<path d="M${x}-8V6" stroke="${pi}" stroke-width="8"/><path d="M${x} 0V13" stroke="${me}" stroke-width="8.500"/><path d="M${x}-1V2" stroke="#fff" stroke-width="8.500"/><path d="M${x-5} 17Q${x-5} 11 ${x} 11T${x+5} 17Z" fill="#f4f6f5" stroke="#0008" stroke-width=".8"/>`;
  return `<ellipse cx="3" cy="35" rx="47" ry="15" fill="url(#gs)"/><path d="M-43 17V33A43 13 0 0 0 43 33V17Z" fill="url(#fp)"/><ellipse cy="17" rx="43" ry="13" fill="#1a1e21"/><ellipse cy="17" rx="41.500" ry="11.800" fill="none" stroke="${me}" stroke-width="3"/><path d="M-30 11Q-12 5 8 6" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/><g transform="translate(0 17) scale(1.13) translate(0 -17)">
<g stroke-linecap="butt">${pierna(-7)}${pierna(7)}</g><path d="M-13.500-19H13.500L14.500-4H1L0-9-1-4H-14.500Z" fill="#fff"/><path d="M-13.500-19H13.500L14.500-4H1L0-9-1-4H-14.500Z" fill="url(#fv)"/>
<g fill="none" stroke-linecap="round"><path d="M-16-36-22-22-21-13M16-36 22-22 21-13" stroke="${gk?o:pi}" stroke-width="6.500"/><path d="M-14-40-19.500-29M14-40 19.500-29" stroke="${o}" stroke-width="9.500"/></g><circle cx="-21" cy="-11" r="${gk?5.5:3.8}" fill="${ma}"/><circle cx="21" cy="-11" r="${gk?5.5:3.8}" fill="${ma}"/>
<path d="M-4-46H4V-38H-4Z" fill="${pi}"/><path d="M-15-42Q-8-45-5-44 0-39 5-44 8-45 15-42L14-17H-14Z" fill="${c}"/><path d="M-15-42Q-8-45-5-44 0-39 5-44 8-45 15-42L14-17H-14Z" fill="url(#fv)"/>${n?`<text y="-23.500" text-anchor="middle" fill="${gk?'#3a2a00':'#fff'}" font-family="Archivo,sans-serif" font-weight="900" font-size="15">${n}</text>`:''}
<circle cx="-11" cy="-52" r="2.500" fill="${pi}"/><circle cx="11" cy="-52" r="2.500" fill="${pi}"/><path d="M-11-54Q-11-64 0-64T11-54Q11-42 0-41-11-42-11-54Z" fill="${pi}"/><path d="M-11-54Q-11-64 0-64T11-54Q11-42 0-41-11-42-11-54Z" fill="url(#fh)"/><circle cx="-4.200" cy="-52" r="1.500" fill="#14100d"/><circle cx="4.200" cy="-52" r="1.500" fill="#14100d"/><path d="M-3-46.500Q0-44.800 3-46.500" stroke="#0008" stroke-width="1.300" fill="none"/>
<path d="${PEINADO[q%5]}" fill="${pe}"/></g>`};
const rotulo=(p,n)=>{const x=S.roles&&p.r?R[p.r][1]:n||'';return x?`<text y="45" text-anchor="middle" fill="#fff" font-family="Archivo,sans-serif" font-weight="850" font-size="${S.roles?25:28}" stroke="${p.t?'#0d3488':'#8a0c15'}" stroke-width="6" paint-order="stroke" stroke-linejoin="round">${x}</text>`:''};
const VB='viewBox="-50 -70 100 120"',muneco=(p,n)=>!S.figs?cap(p,n).replace('<svg ','<svg class="fg" '):`<svg class="fg" ${VB}>${munecoG(p,n)}</svg><svg class="et" ${VB}>${rotulo(p,n)}</svg>`;
$('c0').innerHTML=cap({t:0}).replace(/<\/?svg[^>]*>/g,'');$('c1').innerHTML=cap({t:1}).replace(/<\/?svg[^>]*>/g,'');
const BALL='<svg viewBox="-50 -50 100 100"><circle cx="3" cy="5" r="21" fill="#0007"/><circle r="21" fill="url(#gb)" stroke="#111" stroke-width="3"/><path d="M0-9 9-3 5 7H-5L-9-3Z" fill="#111"/><path d="M0-9V-20M9-3 19-7M5 7 12 16M-5 7-12 16M-9-3-19-7" stroke="#111" stroke-width="3"/></svg>';

// rondas del modo dinámico: en cuál vamos, cuánto mueve cada ficha y cuándo cambia
const cas=n=>n+(n===1?' casilla':' casillas');let antesA=null;
function rondas(){const a=alcance(),e=$('ron');e.hidden=!S.modo;if(!S.modo)return;
  e.innerHTML=`Ronda ${ronda()}: <b>${cas(a)} por ficha</b>${a<3?`. Desde la ronda ${a*RONDAS+1}, ${a+1}`:''}`}
function draw(){view=null;render();{const a=alcance();if(antesA!==null&&a>antesA)pop(`¡${cas(a)}!`,S.g.turn);antesA=a}if(net?.on)publica();save()}
function render(){
  const men=$('men'),g=S.g;
  men.classList.toggle('chapas',!S.figs);
  if(men.children.length!==23)men.innerHTML='<div class="m"></div>'.repeat(23);
  g.p.forEach((p,i)=>{const e=men.children[i],n=dorsal(i),k=p.t+p.r+S.roles+S.figs+n,c=all(p.x,p.y),two=c.length>1;
    if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=muneco(p,n)}
    e.style.setProperty('--y',p.y+2);
    const o=!two?0:i===g.own?.14:-.18+.12*c.filter(j=>j!==g.own).indexOf(i);
    put(e,p.x+o,p.y+o);e.classList.toggle('two',two);e.classList.toggle('own',i===g.own);
    e.classList.toggle('last',(!!S.bot||!!net?.on||view!==null)&&trail.has(i));
    e.classList.toggle('used',view===null&&timed()&&!dead()&&p.t===g.turn&&!!bad(i)&&!(i===g.own&&!bad('b')))});
  const e=men.children[22];if(!e.dataset.k){e.dataset.k='b';e.innerHTML=BALL;e.classList.add('ball')}
  const o=at(...g.b)>=0;put(e,g.b[0]+(o?S.figs?.34:.27:0),g.b[1]+(o?!S.figs?.27:all(...g.b).length>1?.26:.04:0));
  // la pelota da un salto cuando viaja sola
  {const now=g.b+'',far=ballAt&&ballAt!==now&&Math.hypot(...ballAt.split(',').map((v,j)=>v-g.b[j]))>2.5;ballAt=now;if(far){e.classList.remove('vuela');void e.offsetWidth;e.classList.add('vuela')}}
  $('n0').textContent=net?.on?(net.side?'Rival':'Tú'):S.bot===3?'Máquina X':isBot(0)?'Máquina':S.bot?'Tú':'Equipo X';$('n1').textContent=net?.on?(net.side?'Tú':'Rival'):S.bot===3?'Máquina O':isBot(1)?'Máquina':S.bot?'Tú':'Equipo O';
  $('s0').textContent=g.s[0];$('s1').textContent=g.s[1];
  $('kick').disabled=gana()>=0;
  $('turn').textContent=gana()>=0?'Final del partido':(net?.on?g.turn===net.side?'Tu turno':'Turno del rival':S.bot&&S.bot<3&&timed()?isBot(g.turn)?'Máquina':'Tu turno':'Turno de '+T[g.turn])+(timed()?`: ${g.used.length}/${S.max}${S.max>9?'':(g.moved?'':' fichas')}${g.moved?', balón jugado':''}`:'');face();
  rondas();$('ball').textContent=S.free?'Mover pelota':'Pasar';
  for(const k of ['turns','roles'])$(k).checked=S[k];
  if(view===null){const a=start0(),n=S.h.length-a;$('tl').max=n;$('tl').value=n;$('tl').disabled=!n;$('tl').style.setProperty('--p','100%');$('back').disabled=true}
  mark()}
function put(e,x,y){e.style.left=x/13*100+'%';e.style.top=(y+1)/21*100+'%'}
const who=i=>`${R[S.g.p[i].r][0]} ${dorsal(i)} de ${T[S.g.p[i].t]}`;
function mark(){
  const ok=sel===null?new Set():targets(sel),g=S.g,sp=sel!==null&&sel!=='b'?g.p[sel]:null,ln=sel==='b'&&!S.free?lanes():new Map(),hot=shooter(),shut=timed()&&g.moved,offs=sel==='b'&&!shut?offside():[];
  for(const c of $('cells').querySelectorAll('button')){
    const [x,y]=c.dataset.c.split(',').map(Number),l=all(x,y),b=g.b[0]===x&&g.b[1]===y,hit=!!sp&&ok.has(x+','+y);
    c.classList.toggle('has',l.length>0||b);
    c.classList.toggle('hot',hot!==null&&(zone(x,y,hot)||(goal(x,y)&&y===(hot?19:-1))));
    const k=x+','+y,way=ln.has(k),pal=way&&ln.get(k)!==null&&g.p[ln.get(k)].t===g.p[g.own].t,foe=l.some(i=>g.p[i].t!==g.p[g.own]?.t);
    c.classList.toggle('ok',(hit&&!S.free||(way&&!pal))&&!l.length);
    c.classList.toggle('tras',S.figs&&inside(x,y+1)&&all(x,y+1).length>0);
    c.classList.toggle('risk',(way&&ln.get(k)!==null&&!pal)||(hit&&b&&g.own===null&&(g.off||[]).includes(sel)));
    c.classList.toggle('off',way&&ln.get(k)===null&&l.some(i=>offs.includes(i)));
    c.classList.toggle('mate',way&&l.length>0&&!foe&&ln.get(k)===null&&!l.some(i=>offs.includes(i)));
    c.classList.toggle('rob',hit&&l.length>0);
    c.classList.toggle('sel',sel==='b'?b:!!sp&&sp.x===x&&sp.y===y);
    c.tabIndex=l.length||b||ok.has(x+','+y)?0:-1;
    c.setAttribute('aria-label',name(x,y)+l.map(i=>', '+who(i)).join('')+(b?', pelota':''))}
  g.p.forEach((_,i)=>$('men').children[i].classList.toggle('sube',sel===i));
  $('ball').setAttribute('aria-pressed',sel==='b');
  const o=g.p[g.own],y=o?limit(o.t)+(o.t?2:1):0;$('offl').setAttribute('d',sel==='b'&&o&&!S.free&&!shut?`M0 ${y}H13`:'');
  const sh=g.p[g.own],aim=hot===null||S.free?'':guarded(hot)?` Tiro desde aquí: ${odds(zi(sh.x,sh.y,hot))}.`:' Portero fuera del área pequeña: si tiras, es gol.';
  const can=aim&&!bad('b');$('shot').classList.toggle('lista',!!can&&!locked());$('ball').disabled=$('end').disabled=timed()&&(dead()||locked());$('shot').textContent=can?!guarded(hot)?'¡Gol seguro!':'Tirar':'Tirar';
  $('ley').classList.toggle('ve',hot!==null);
  {const on=aim?zi(sh.x,sh.y,hot):-1;for(const e of $('ley').querySelectorAll('[data-z]'))e.classList.toggle('on',+e.dataset.z===on)}
  $('msg').textContent=note||(sel==='b'?shut?'Ya has pasado. Ahora toca la portería para tirar.'+aim:S.free?'Toca la casilla a la que va la pelota.':'Elige destino en línea recta.'+' En rojo, donde la cortaría un rival.'+(offs.length?' Tras la línea naranja, fuera de juego.':'')+aim:
    sp?`${who(sel)}: ${S.free?'modo libre, a cualquier casilla vacía':say(sp.r)}.${ok.has(sp.x+','+sp.y)?' Tócala otra vez para robar el balón.':''}${sel===g.own&&!bad('b')?' Tócala otra vez para '+(shut?'tirar.':aim?'pasar o tirar.':'pasar.')+aim:''}`:
    gana()>=0?`${tit()} Pulsa «Partida nueva» para jugar otro partido.`:dead()&&!S.free?'Gol. Pulsa «Saque de centro» para seguir.':'Arrastra una ficha, o tócala y luego toca la casilla de destino.')}
// por qué no se puede usar ahora esta ficha (o la pelota); vacío si se puede
function bad(s){
  if(S.free)return '';
  if(dead())return gana()>=0?'El partido ha terminado. Pulsa «Partida nueva» para jugar otro.':'Ha sido gol. Pulsa «Saque de centro» para seguir.';
  const i=s==='b'?S.g.own:s;
  if(i===null)return 'La pelota está suelta. Lleva una ficha a su casilla.';
  if(!timed())return '';
  if(S.g.p[i].t!==S.g.turn)return s==='b'?`La pelota la tiene ${T[S.g.p[i].t]}. Hay que robársela.`:`Ahora le toca a ${T[S.g.turn]}.`;
  if(s==='b')return S.g.moved&&!shotOk()?'Ya has jugado el balón en este turno. Solo puedes tirar si quien lo tiene está en la zona de tiro.':'';
  return S.g.used.includes(i)?'Esa ficha ya ha hecho su movimiento en este turno.':S.g.used.length>=S.max?`Ya has movido ${S.max} fichas. Juega el balón o termina el turno.`:''}
function pick(s){
  note=s===null?'':bad(s);sel=note?null:s;
  if(sel!==null&&timed()&&!clock.on)run(true);
  mark();return sel!==null}
// cada foto guarda la posición antes de una jugada; las jugadas apuntadas solo se copian al cambiar de partida
function push(end){S.h.push(JSON.stringify(end?{...S.g,end}:{...S.g,log:S.g.log.length}));if(S.h.length>400)S.h.shift()}
const photo=(i,log)=>{const g=JSON.parse(S.h[i]);if(!Array.isArray(g.log))g.log=log.slice(0,g.log);g.used??=[];delete g.end;return g};
// primera foto de la partida actual
const start0=()=>{for(let i=S.h.length-1;i>=0;i--)if(S.h[i].endsWith('"end":true}'))return i+1;return 0};
let view=null,resume=false,ballAt='';
function look(k){
  const a=start0(),n=S.h.length-a;
  if(rolling)return;
  if(k>=n)return live();
  if(view===null){resume=clock.on&&!net;if(!net)clock.on=false;sel=null}
  view=k;$('tl').style.setProperty('--p',`calc(14px + (100% - 28px)*${k/n})`);
  const now=S.g,oldTrail=trail,g=photo(a+k,now.log),prev=k?photo(a+k-1,now.log):null;
  trail=new Set(prev?g.p.flatMap((p,i)=>p.x!==prev.p[i].x||p.y!==prev.p[i].y||(g.own===i&&prev.own!==i)?[i]:[]):[]);
  S.g=g;note='Estás viendo la repetición. Pulsa «Volver al juego» para seguir jugando.';render();
  $('turn').textContent=`Repetición: ${k} de ${n}`;$('back').disabled=false;
  S.g=now;trail=oldTrail}
function live(){if(view===null)return;note='';draw();if(resume)run(true)}
function go(x,y){
  if(sel===null)return;
  const g=S.g,s=sel;
  if(s==='b'&&g.b[0]===x&&g.b[1]===y)return pick(null);
  if(!targets(s).has(x+','+y)){note=s==='b'?goal(x,y)&&shooter()===null?'Desde ahí no se puede tirar. Hay que tener el balón en la zona de tiro: columnas D a J, 4 filas junto a la portería rival.':'La pelota solo va en línea recta: vertical, lateral o diagonal.':`Ese movimiento no vale. ${R[g.p[s].r][0]}: ${say(g.p[s].r)}.`;sel=null;mark();return}
  const cut=s==='b'&&!S.free?lanes().get(x+','+y):null;
  if(s==='b'&&goal(x,y)&&!S.free&&cut===null)return shoot(x,y);
  if(s==='b'&&cut!==null&&g.p[cut].t===g.p[g.own].t){
    // un compañero en medio: el pase se queda en él
    go(g.p[cut].x,g.p[cut].y);if(!note&&g.own===cut){note=`${who(cut)} estaba en medio y se queda el balón.`;mark()}return}
  push();sel=null;note='';clock.acted=true;
  if(s==='b'&&cut!==null){
    const from=g.own,q=g.p[cut];
    g.log.push(`${who(from)}${goal(x,y)?' tira':' pasa'} ${name(...g.b)} → ${name(x,y)}, la corta ${who(cut)} en ${name(q.x,q.y)}`);
    note=`¡Cortada! Se la queda ${who(cut)}.`;g.b=[q.x,q.y];g.own=cut;g.off=[];quiet=0;pop('Cortada',q.t);played(from);
  }else if(s==='b'){
    const from=g.own,t=from===null?null:g.p[from].t,l=all(x,y),offs=goal(x,y)?[]:offside();
    g.log.push(`${from===null?'Pelota':who(from)+(goal(x,y)?' tira':' pasa')} ${name(...g.b)} → ${name(x,y)}`);
    g.b=[x,y];g.own=l.find(i=>g.p[i].t===t)??l[0]??null;
    const bad1=offs.includes(g.own);g.off=g.own===null?offs:[];
    if(bad1)flag(g.own);
    else if(goal(x,y)){const w=y<0?0:1;g.s[w]++;g.last=w;clock.on=false;note=`¡Gol de ${T[w]}! Pulsa «Saque de centro» para seguir.`}
    else if(from!==null&&!S.free)played(from)
  }else{
    const p=g.p[s],a=name(p.x,p.y),rob=robbable(x,y,p.t),had=g.own===s;let foul=false;
    if(rob){
      note=`¡Robo de ${who(s)}! Tiene un movimiento más: pasar o moverse con el balón.`;
      g.log.push(`${who(s)} ${a===name(x,y)?'en '+a:a+' → '+name(x,y)}, roba a ${who(g.own)}`);g.own=s;g.moved=false;g.thief=s;pop('¡Robo!',p.t)}
    p.x=x;p.y=y;
    if(had){g.b=[x,y];if(s===g.thief)g.moved=true}else if(g.own===null&&g.b[0]===x&&g.b[1]===y){g.own=s;foul=!S.free&&(g.off||[]).includes(s);g.off=[]}
    if(!rob){g.log.push(`${who(s)} ${a} → ${name(x,y)}${g.own===s?' con balón':''}`);if(foul)flag(s);else spend(s)}
  }
  draw()}

function tap(x,y,onBall){
  const l=all(x,y),b=S.g.b[0]===x&&S.g.b[1]===y;
  if(sel==='b'&&!b)return go(x,y);
  if(sel!==null&&sel!=='b'&&targets(sel).has(x+','+y))return go(x,y);
  if(!l.length&&!b)return go(x,y);
  if(onBall&&sel!=='b')return pick('b');
  // tocar varias veces recorre las fichas de la casilla y la pelota
  const can=[...l.sort((i,j)=>(j===S.g.own)-(i===S.g.own)),...(b?['b']:[])].filter(i=>!bad(i));
  if(!can.length)return pick(l.find(i=>S.g.p[i].t===S.g.turn)??l[0]??'b');
  pick(can[can.indexOf(sel)+1]??null)}
const where=e=>{const r=$('board').getBoundingClientRect(),u=(e.clientX-r.left)/r.width*13,v=(e.clientY-r.top)/r.height*21-1;return [Math.floor(u),Math.floor(v),u-Math.floor(u),v-Math.floor(v)]};
const toca=e=>{const [x,y,u,v]=where(e);return S.figs&&v>.5&&u>.2&&u<.8&&!all(x,y).length&&!(S.g.b[0]===x&&S.g.b[1]===y)&&all(x,y+1).length&&!(sel!==null&&targets(sel).has(x+','+y))?[x,y+1,u,0]:[x,y,u,v]};
const B=$('board');
B.addEventListener('pointerdown',e=>{
  if(e.button||drag||rolling||!$('guia').hidden||view!==null||locked())return;const [x,y,u,v]=toca(e),l=all(x,y),i=l.find(j=>j===sel)??l.find(j=>!bad(j)&&j===S.g.own)??l.find(j=>!bad(j))??l[0]??-1,b=S.g.b[0]===x&&S.g.b[1]===y;
  const onBall=b&&(i<0||(S.figs?u>.62&&v>.3&&v<.8:u>.56&&v>.56));
  drag={id:e.pointerId,x,y,onBall,s:onBall||(b&&i>=0&&bad(i)&&!bad('b'))?'b':i>=0?i:null,cx:e.clientX,cy:e.clientY,on:false}});
addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||drag.s===null)return;
  const dx=e.clientX-drag.cx,dy=e.clientY-drag.cy;
  if(!drag.on){if(Math.hypot(dx,dy)<6)return;if(!pick(drag.s)){drag=null;return}drag.on=true;drag.el=$('men').children[drag.s==='b'?22:drag.s];drag.el.classList.add('drag')}
  drag.el.style.transform=`translate(${dx}px,${dy}px) scale(1.15)`});
const drop=()=>{if(drag?.el){drag.el.classList.remove('drag');drag.el.style.transform=''}drag=null};
addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;const d=drag,[x,y]=d.on?where(e):toca(e);drop();
  if(d.on){if(x===d.x&&y===d.y)return;go(x,y)}
  else if((inside(x,y)||goal(x,y))&&x===d.x&&y===d.y)tap(x,y,d.onBall)});
addEventListener('pointercancel',()=>{if(drag?.on){sel=null;mark()}drop()});
B.addEventListener('click',e=>{const c=e.target.closest('button');if(c&&e.detail===0&&view===null&&!locked())tap(...c.dataset.c.split(',').map(Number))});
B.addEventListener('keydown',e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key],c=e.target.closest('button');
  if(!m||!c)return;e.preventDefault();const [x,y]=c.dataset.c.split(',').map(Number),X=x+m[0],Y=y+m[1];if(inside(X,Y)||goal(X,Y))cell(X,Y).focus()});
addEventListener('keydown',e=>{if(e.key==='Escape')pick(null);});

// ---- rival automático: mueve con las mismas normas que una persona ----
const isBot=t=>!!(S.bot>>t&1),locked=()=>timed()&&(isBot(S.g.turn)||!!net?.on&&(S.g.turn!==net.side||net.fuera));
const DIR=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
const cl=G=>({...G,p:G.p.map(p=>({...p})),used:[...G.used],b:[...G.b]});
const occ=G=>{const m=new Map();G.p.forEach((p,i)=>{const k=p.x*32+p.y,l=m.get(k);l?l.push(i):m.set(k,[i])});return m};
const box=p=>p.x>=5&&p.x<=7&&p.y===(p.t?0:18);
const prog=(y,t)=>(t?y:18-y)/18;
function moves(G,m,i){
  const p=G.p[i],f=p.t?1:-1,[a,b,l,d]=largo(p.r),q=G.p[G.own],out=[];
  if(q&&q.t!==p.t&&q.x===p.x&&q.y===p.y)out.push([p.x,p.y]);
  for(const [dx,dy,n] of [[0,f,a],[0,-f,b],[1,0,l],[-1,0,l],[1,1,d],[1,-1,d],[-1,1,d],[-1,-1,d]])
    for(let k=1;k<=n;k++){const x=p.x+dx*k,y=p.y+dy*k;if(!inside(x,y))break;
      if(m.has(x*32+y)){if(q&&q.t!==p.t&&q.x===x&&q.y===y)out.push([x,y]);break}out.push([x,y])}
  return out}
// probabilidad de gol tirando desde una casilla (0 si no hay zona o línea libre)
function shotP(G,m,x,y,t){
  if(!zone(x,y,t))return 0;
  const gy=t?19:-1;
  for(const [dx,dy] of DIR){let a=x+dx,b=y+dy,ok=true;
    while(ok&&inside(a,b)){for(const i of m.get(a*32+b)||[])if(G.p[i].t!==t&&G.p[i].r!=='por')ok=false;a+=dx;b+=dy}
    if(ok&&goal(a,b)&&b===gy)return box(G.p.find(p=>p.t!==t&&p.r==='por'))?prob(zi(x,y,t)):1}
  // sin línea recta: tiro al palo más cercano
  if(!DIR.some(([dx,dy])=>{let a=x+dx,b=y+dy;while(inside(a,b)){a+=dx;b+=dy}return goal(a,b)&&b===gy})&&tapa(G.p,x,y,t)===null)return box(G.p.find(p=>p.t!==t&&p.r==='por'))?prob(zi(x,y,t)):1;
  return 0}
function edge(G,t){const ys=G.p.filter(p=>p.t!==t).map(p=>p.y).sort((a,b)=>t?b-a:a-b),v=[9,ys[1],G.b[1]];return t?Math.max(...v):Math.min(...v)}
const off=(p,e)=>p.t?p.y>e:p.y<e;
// compañeros a los que llega el pase limpio y en posición legal
function mates(G,m,i){
  const h=G.p[i],e=edge(G,h.t),out=[];
  G.p.forEach((q,j)=>{
    if(q.t!==h.t||j===i||off(q,e))return;
    const dx=q.x-h.x,dy=q.y-h.y,n=dx*dx+dy*dy;if(!n)return;
    if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return;
    if(G.p.some((f,z)=>{if(z===i)return false;const a=f.x-h.x,b=f.y-h.y,k=(a*dx+b*dy)/n;return (a||b)&&k>0&&k<1&&!(f.x===q.x&&f.y===q.y)&&Math.abs(a*dy-b*dx)/Math.sqrt(n)<.45}))return;
    out.push(j)});
  return out}
function simMove(G,i,x,y){
  const g=cl(G),p=g.p[i],q=g.p[g.own],rob=q&&q.t!==p.t&&q.x===x&&q.y===y,had=g.own===i;
  p.x=x;p.y=y;
  if(rob){g.own=i;g.moved=false;g.thief=i;return g}
  if(had){g.b=[x,y];if(g.thief===i)g.moved=true}else if(g.own===null&&g.b[0]===x&&g.b[1]===y)g.own=i;
  g.used.push(i);return g}
function simPass(G,j){const g=cl(G);if(g.own===g.thief)g.used.push(g.own);g.own=j;g.b=[g.p[j].x,g.p[j].y];g.moved=true;return g}
const hunters=(G,m,t)=>{let n=0;G.p.forEach((p,i)=>{if(p.t===t&&p.r!=='por'&&moves(G,m,i).some(([x,y])=>x===G.b[0]&&y===G.b[1]))n++});return n};
// valor de la posición para el equipo t
const hurry=()=>Math.min(1,Math.max(0,quiet-8)/10);
function worth(G,t,home){
  const m=occ(G),u=1-t,h=G.p[G.own];let v=0;
  if(h&&h.t===t){
    const n=hunters(G,m,u),pr=prog(h.y,t),ms=mates(G,m,G.own);
    v+=3+18*pr-.08*Math.abs(h.x-6)-(n?(1+3.5*(1-pr)+.2*n)*Math.max(0,1-hurry()):0)+(n?2:7)*shotP(G,m,h.x,h.y,t);
    v+=4*Math.max(0,...ms.map(j=>shotP(G,m,G.p[j].x,G.p[j].y,t)))+.15*Math.min(5,ms.length);
  }else if(h){
    let d=shotP(G,m,h.x,h.y,u);
    for(const [x,y] of moves(G,m,G.own))d=Math.max(d,shotP(G,m,x,y,u));
    for(const j of mates(G,m,G.own))d=Math.max(d,shotP(G,m,G.p[j].x,G.p[j].y,u));
    v-=3+18*prog(h.y,u)+12*d;v+=.5*(1+2*hurry())*Math.min(3,hunters(G,m,t));
  }else{
    const near=k=>Math.min(...G.p.filter(p=>p.t===k&&p.r!=='por').map(p=>Math.max(Math.abs(p.x-G.b[0]),Math.abs(p.y-G.b[1]))));
    v+=.4*(near(u)-near(t))}
  const shift=(prog(G.b[1],t)-.5)*9*(t?1:-1),e=edge(G,t),up=h&&h.t===t?{del:6,ext:5,med:3,lat:1,cen:0}:{del:2,ext:1,med:0,lat:0,cen:0};
  G.p.forEach((p,i)=>{if(p.t!==t)return;
    if(p.r==='por'){v-=box(p)?.1*Math.abs(p.x-6):30;return}
    if(i===G.own)return;
    const hy=Math.max(1,Math.min(17,home[i].y+shift+up[p.r]*(t?1:-1)));
    v-=.12*Math.hypot(p.x-home[i].x,p.y-hy);if(off(p,e))v-=.4});
  return v}
// siguiente acción del equipo t: {k:'move'|'pass'|'shot'|'end'}
function think(t){
  const G=cl(S.g),m=occ(G),home=line(S.f,1-t),free=i=>G.used.length<S.max&&!G.used.includes(i),mine=G.p.flatMap((p,i)=>p.t===t?[i]:[]);
  const h=G.p[G.own],easy=S.level===1,fuzz=()=>easy?(Math.random()-.5)*3:Math.random()*(.05+.8*hurry());
  let best={v:-1e9};const put=(v,a)=>{if(v>best.v)best={v,...a}};
  const field=i=>G.p[i].r!=='por';
  if(!h||h.t!==t){
    // robar o recoger el balón suelto es lo primero
    for(const i of mine)if(free(i)&&field(i)&&(h||!(G.off||[]).includes(i)))for(const [x,y] of moves(G,m,i))if(x===G.b[0]&&y===G.b[1]){
      const g=simMove(G,i,x,y),n=occ(g);put(worth(g,t,home)+8*shotP(g,n,x,y,t)+fuzz(),{k:'move',i,x,y})}
    if(best.k)return best;
  }else{
    // buscar un tiro: directo, avanzando, pasando o preparando el pase
    const can=!(G.own===G.thief&&G.used.includes(G.own)),plan=(p,cost,a)=>{if(p>0)put(p-cost,a)};
    if(can)plan(shotP(G,m,h.x,h.y,t),0,{k:'shot'});
    if(!G.moved)for(const j of mates(G,m,G.own))plan(shotP(G,m,G.p[j].x,G.p[j].y,t),.01,{k:'pass',j});
    if(!easy&&free(G.own)&&G.own!==G.thief)for(const [x,y] of moves(G,m,G.own)){
      if(!field(G.own))break;
      const g=simMove(G,G.own,x,y),n=occ(g),a={k:'move',i:G.own,x,y};plan(shotP(g,n,x,y,t),.01,a);
      if(!g.moved)for(const j of mates(g,n,g.own))plan(shotP(g,n,g.p[j].x,g.p[j].y,t),.02,a)}
    if(!easy&&!G.moved)for(const i of mine)if(i!==G.own&&free(i)&&field(i))for(const [x,y] of moves(G,m,i)){
      if(!zone(x,y,t))continue;const g=simMove(G,i,x,y),n=occ(g);
      if(mates(g,n,g.own).includes(i))plan(shotP(g,n,x,y,t),.02,{k:'move',i,x,y})}
    if(best.v>.3*(1-.6*hurry())||(best.v>.05&&hunters(G,m,1-t)))return best;
    best={v:-1e9}}
  put(worth(G,t,home)+.12,{k:'end'});
  if(!easy||G.used.length<3)for(const i of mine)if(free(i))for(const [x,y] of moves(G,m,i))put(worth(simMove(G,i,x,y),t,home)+fuzz(),{k:'move',i,x,y});
  if(h&&h.t===t&&!G.moved)for(const j of mates(G,m,G.own))put(worth(simPass(G,j),t,home)+fuzz(),{k:'pass',j});
  return best}
let trail=new Set(),wait=0;
function act(){
  const g=S.g,t=g.turn,a=think(t),was=JSON.stringify([g.p,g.own]);
  if(!g.used.length&&!g.moved&&g.thief===null){trail=new Set()}
  if(a.k==='shot'){trail.add(g.own);return tirar()}
  if(a.k==='end')finish();
  else if(a.k==='pass'){sel='b';go(g.p[a.j].x,g.p[a.j].y)}
  else{trail.add(a.i);sel=a.i;go(a.x,a.y)}
  if(S.g.turn===t&&a.k!=='end'&&JSON.stringify([S.g.p,S.g.own])===was)finish();
  if(S.g.turn!==t){if(!isBot(S.g.turn))note='Te toca.';draw()}}
function finish(){clock.acted=true;clock.idle=0;S.g.log.push(`${T[S.g.turn]} termina el turno`);pass();sel=null;note='';draw()}
setInterval(()=>{
  if(!S.bot||net?.on||rolling||drag||view!==null||document.hidden)return;
  if(gana()>=0)return;
  if(dead()){if(S.bot===3&&++wait>3){wait=0;$('kick').click()}return}
  if(clock.on&&locked())act()},S.pace||500);

// ---- cartel de cómo se juega ----
const ficha=(t,r,x,y,extra='')=>!S.figs?`<g ${extra}>${cap({t,r}).replace('<svg ',`<svg x="${x*10}" y="${y*10}" width="10" height="10" `)}</g>`:`<g ${extra}><svg x="${x*10-1}" y="${y*10-4.4}" width="12" height="14.4" ${VB}>${munecoG({t,r})}${rotulo({t,r})}</svg></g>`;
const bola=(x,y,extra='')=>`<g ${extra}>${BALL.replace('<svg ',`<svg x="${x*10}" y="${y*10}" width="10" height="10" `)}</g>`;
const va=(dx,dy)=>`class="va" style="--dx:${dx*10}px;--dy:${dy*10}px"`;
const cesped=(hot)=>Array.from({length:28},(_,i)=>{const x=i%7,y=i/7|0;return `<rect x="${x*10}" y="${y*10}" width="10" height="10" fill="${hot?Z[zi(x+3,y,0)][2]:(x+y)%2?'#1c784a':'#17683f'}"/>`}).join('');
const red='<path d="M20 0V-7H50V0" fill="#081a13" stroke="#fff" stroke-width="1"/><path d="M26-7V0M32-7V0M38-7V0M44-7V0M20-3.500H50" stroke="#fff" stroke-opacity=".4" stroke-width=".4"/><path d="M0 0H70" stroke="#fff" stroke-width=".8"/>';
const punto=(x,y,c='#fff')=>`<circle cx="${x*10+5}" cy="${y*10+5}" r="1.5" fill="${c}"/>`;
const guia=()=>{const yo=net?.on?net.side:S.bot===1?1:0,el=1-yo,col=['rojas','azules'][yo];return [
 [`Gana quien marque ${META} goles`,S.bot===2||S.bot===1?`Llevas las fichas ${col} y atacas hacia ${yo?'abajo':'arriba'}. Juegas contra la máquina.`:'Las rojas atacan hacia arriba y las azules hacia abajo. Empiezan las rojas.',
  cesped()+red+ficha(yo,'del',3,2.6)+bola(3.3,2.9,va(0,-3.4))],
 ['Mueve tus fichas',`En cada turno tienes ${S.secs} segundos. ${S.max>10?'Puedes mover todas tus fichas':`Puedes mover hasta ${S.max} fichas`}, una vez cada una: 1 casilla hacia donde quieras.${S.modo?` En el modo dinámico, desde la ronda ${RONDAS+1} son 2, y desde la ${2*RONDAS+1}, 3.`:''}`,
  cesped()+[-1,0,1].flatMap(a=>[-1,0,1].map(b=>a||b?punto(3+a,1.5+b):'')).join('')+ficha(yo,'ext',3,1.5,va(1,-1))],
 ['Pasa el balón','Toca «Pasar» y elige a un compañero. El pase va en línea recta: de frente, de lado o en diagonal. Si hay alguien en medio, se la queda. Un pase por turno.',
  cesped()+'<path d="M15 25H55" stroke="#fff" stroke-width=".8" stroke-dasharray="1.6 1.6"/>'+ficha(yo,'lat',1,2)+ficha(yo,'ext',5,2)+bola(1.3,2.3,va(4,0))],
 ['Roba el balón','Lleva una ficha a la casilla del rival que tiene el balón y se lo quitas. Después, esa ficha puede hacer algo más: pasar, tirar o avanzar.',
  cesped()+'<rect x="40" y="10" width="10" height="10" fill="#ff4326"/>'+ficha(el,'del',4,1)+ficha(yo,'cen',3,2,va(.8,-.8))+bola(4.3,1.3)],
 ['Tira a puerta','Al llegar con el balón cerca de la portería se encienden estos colores. El número es la cantidad de sitios para elegir. Uno elige dónde tira y el otro dónde se tira el portero: si coinciden, parada; si no, ¡gol!',
  cesped(true)+red+ficha(el,'por',3,0)+ficha(yo,'del',2,2)+bola(2.3,2.3)+[[25,7.5,6],[35,20,4],[60,18,2],[10,18,2],[35,37.5,3]].map(([a,b,t])=>`<text x="${a}" y="${b}" text-anchor="middle" fill="#14261f" font-family="Archivo,sans-serif" font-weight="900" font-size="6.5">${t}</text>`).join('')],
 ['Ojo al fuera de juego','Si pasas a un compañero que está más adelantado que los defensas rivales, pierdes el balón. Al pasar verás una línea naranja: no se la pases a quien esté más allá.',
  cesped()+red+ficha(el,'por',3,0)+'<rect x="50" y="10" width="10" height="10" fill="none" stroke="#ff4326" stroke-width="1.2"/>'+ficha(yo,'del',5,1)+ficha(el,'cen',2,2)+ficha(el,'cen',4,2)+'<path d="M0 20H70" stroke="#ff8a3d" stroke-width="1.2" stroke-dasharray="3 2"/>'+ficha(yo,'med',1,3)+bola(1.3,3.3)]]};
let paso=0;
function verGuia(n){
  const l=guia();paso=Math.max(0,Math.min(l.length-1,n));const [t,d,svg]=l[paso];
  if(clock.on&&!net?.on)run(false);
  document.querySelector('main').inert=true;$('guia').hidden=false;
  $('gt').textContent=t;$('gd').textContent=d;$('ge').innerHTML=svg;
  $('gp').innerHTML=l.map((_,i)=>`<i class="${i===paso?'on':''}"></i>`).join('');$('gc').textContent=`${paso+1} de ${l.length}`;
  $('ga').style.visibility=paso?'':'hidden';$('gsig').textContent=paso===l.length-1?'¡A jugar!':'Siguiente';$('gno').checked=!!S.noguia;$('gsig').focus({preventScroll:true})}
function cierraGuia(){
  S.vista=true;S.noguia=$('gno').checked;$('guia').hidden=true;$('ge').innerHTML='';document.querySelector('main').inert=false;save();
  if(locked()&&!S.g.log.length)run(true)}
$('gsig').onclick=()=>paso===guia().length-1?cierraGuia():verGuia(paso+1);
$('ga').onclick=()=>verGuia(paso-1);$('gx0').onclick=cierraGuia;$('como').onclick=()=>verGuia(0);
$('guia').onkeydown=e=>{if(e.key==='Escape')cierraGuia();if(e.key==='ArrowRight'&&paso<guia().length-1)verGuia(paso+1);if(e.key==='ArrowLeft'&&paso)verGuia(paso-1)};

$('tl').oninput=e=>look(+e.target.value);$('back').onclick=live;
// en plena repetición, cualquier botón vuelve primero al juego
for(const ev of ['click','change'])document.querySelector('.side').addEventListener(ev,e=>{if(view===null)return;if(ev==='click'&&(!e.target.closest('button')||e.target.closest('#tabs')))return;if(ev==='click'){e.stopPropagation();e.preventDefault()}live()},true);
$('play').onclick=()=>{note='';run(!clock.on);mark()};
$('end').onclick=()=>{if(locked())return;push();S.g.log.push(`${T[S.g.turn]} termina el turno`);pass();clock.idle=0;sel=null;note='';run(true);draw()};
$('shot').onclick=()=>{if(!locked())tirar()};
function tirar(){
  const m=S.free?'En modo libre no hay tiros. Mueve la pelota a la portería.':bad('b')||(shooter()===null?'Desde ahí no se puede tirar. Lleva el balón a la zona de tiro: columnas D a J, 4 filas junto a la portería rival.':'');
  if(m){sel=null;note=m;return mark()}
  const l=[...lanes()].filter(([k])=>goal(...k.split(',').map(Number))),ok=l.find(([,c])=>c===null);
  if(ok)return shoot(...ok[0].split(',').map(Number));
  sel=null;note=l.length?`${who(l[0][1])} tapa el tiro. Muévete o pasa el balón.`:'Desde esta casilla no hay línea recta a la portería. Muévete o pasa el balón.';mark()}
const tab=n=>{for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.t===n);for(const p of document.querySelectorAll('[data-p]'))p.hidden=p.dataset.p!==n};
// en móvil el aviso va encima del campo, para verlo sin bajar
const mq=matchMedia('(max-width:859px)'),aviso=()=>mq.matches?$('clock').after($('msg')):document.querySelector('.side h1').after($('msg'));
mq.addEventListener('change',aviso);aviso();
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};tab('partida');
$('ball').onclick=()=>!locked()&&pick(sel==='b'?null:'b');
$('kick').onclick=()=>{if(gana()>=0)return;push();lineup(S.g,S.f,S.g.last===0?1:0);S.g.n=(S.g.n|0)+1;S.g.log.push('Saque de centro de '+T[S.g.turn]);sel=null;note='';full();run(true);draw()};
function nueva(){cierraFin();push(true);S.g=fresh(S.f);trail=new Set();sel=null;full();clock.on=false;note='Partida nueva. Toca una ficha para empezar.';draw()}
$('new').onclick=()=>{nueva();if(!S.noguia)verGuia(0)};
// fichas o muñecos: es cosa de cada jugador, así que también se puede cambiar en plena partida online
function aspecto(){if(!net?.on)return;const o=local();if(o?.g)try{localStorage.setItem(KEY,JSON.stringify({...o,figs:S.figs,roles:S.roles}))}catch{}}
$('aspecto').innerHTML=[['Fichas',cap({t:0,r:'del'},9)+cap({t:1,r:'med'},8)],['Muñecos',[[0,'del',9],[1,'med',8]].map(([t,r,n])=>`<svg viewBox="-50 -72 100 122">${munecoG({t,r},n)}</svg>`).join('')]].map(([n,d],i)=>`<button type="button" data-figs="${i}"><b>${n}</b><span class="mu">${d}</span></button>`).join('');
$('aspecto').onclick=e=>{const b=e.target.closest('[data-figs]');if(!b)return;S.figs=b.dataset.figs==='1';drop();fill();aspecto();render();save()};
for(const k of ['turns','roles'])$(k).onchange=e=>{S[k]=e.target.checked;if(k==='roles'){aspecto();render();return save()}if(!S.turns)clock.on=false;sel=null;note='';draw()};
$('bot').onchange=e=>{S.bot=+e.target.value;trail=new Set();nueva();note='Partida nueva. Pulsa «Empezar»'+(isBot(0)?'.':' o toca una ficha.');draw()};
for(const e of document.querySelectorAll('.modos:not(#aspecto)')){e.innerHTML=MODOS.map((m,i)=>`<button type="button" data-modo="${i}"><b>${m}</b>${['Cada ficha mueve siempre 1 casilla.','Empieza en 1 casilla. Tras 10 rondas mueven 2, y tras 20, 3.'][i]}</button>`).join('');
  e.onclick=ev=>{const b=ev.target.closest('[data-modo]');if(!b||net||+b.dataset.modo===S.modo)return;const jugado=S.g.log.length;S.modo=+b.dataset.modo;nueva();note=`Modo ${MODOS[S.modo].toLowerCase()}. ${jugado?'Empieza una partida nueva.':'Toca una ficha para empezar.'}`;fill();draw()}}
$('level').onchange=e=>{S.level=+e.target.value;save()};
$('max').onchange=e=>{S.max=+e.target.value;note='';sel=null;ended();draw()};
$('time').onchange=e=>{S.secs=+e.target.value;full();face();save()};
for(const t of [0,1]){$('f'+t).innerHTML=Object.keys(F).map(f=>`<option>${f}</option>`).join('');
  $('f'+t).onchange=e=>{if(gana()>=0)nueva();push();S.f[t]=e.target.value;lineup(S.g,S.f,0);full();clock.on=false;S.g.log.push(`${T[t]} cambia a ${S.f[t]}`);sel=null;note='';draw()}}
$('rules').innerHTML=Object.keys(R).map(r=>`<tr><th scope="row">${R[r][0]}</th>${['delante','detrás','lado','diagonal'].map((d,i)=>`<td><select id="m-${r}-${i}" aria-label="${R[r][0]}, ${d}">${[0,1,2,3,4,5].map(n=>`<option>${n}</option>`).join('')}</select></td>`).join('')}</tr>`).join('');
$('rules').onchange=e=>{const [,r,i]=e.target.id.split('-');S.M[r][i]=+e.target.value;note='';mark();save()};
$('reset').onclick=()=>{S.M=copy(BASE);fill();mark();save()};
$('notes').oninput=e=>{S.notes=e.target.value;save()};
$('copy').onclick=async()=>{
  const txt='Movimientos (máximo de casillas)\n'+Object.keys(R).map(r=>`- ${R[r][0]}: ${say(r)}`).join('\n')+'\n\nNormas en juego\n'+NORMAS.map(n=>'- '+n).join('\n')+'\n\nNormas por añadir\n'+(S.notes||'(sin apuntar)');
  try{await navigator.clipboard.writeText(txt);$('copy').textContent='Copiado'}catch{$('copy').textContent='No se pudo copiar'}
  setTimeout(()=>$('copy').textContent='Copiar normas',1800)};
function fill(){for(const b of document.querySelectorAll('[data-figs]'))b.setAttribute('aria-pressed',(b.dataset.figs==='1')===!!S.figs);for(const b of document.querySelectorAll('[data-modo]'))b.setAttribute('aria-pressed',+b.dataset.modo===S.modo);for(const r in R)S.M[r].forEach((n,i)=>$(`m-${r}-${i}`).value=n);$('time').value=S.secs;$('max').value=S.max;$('bot').value=S.bot;$('level').value=S.level;$('f0').value=S.f[0];$('f1').value=S.f[1];$('notes').value=S.notes}
const KEY='ajedrez-futbol-1';
// ---- partida online: dos navegadores en una sala con código ----
// Cada jugador publica su estado completo con un número de orden; el otro aplica solo lo más nuevo. Manda quien tiene el turno.
const ENLACE=location.origin+location.pathname,SES='ajedrez-futbol-online';
const ALFA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const azar=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>ALFA[b%32]).join('');
const compacta=()=>{const g=S.g;return {md:S.modo,n:S.g.n|0,f:S.f,sc:S.secs,mx:S.max,M:S.M,p:g.p.flatMap(p=>[p.x,p.y]),b:g.b,o:g.own,s:g.s,t:g.turn,u:g.used,m:+!!g.moved,of:g.off||[],th:g.thief??null,la:g.last??null,L:g.log.length,l:g.log.slice(-12)}};
// única forma de texto que se acepta del rival: jugadas escritas con las palabras del juego
const VOCES=new Set(('X O → de del a al en el la un con para sale pasa tira roba corta desde termina turno Saque centro Fuera fuera juego balón zona roja naranja amarilla azul portero portería GOL parada '+Object.values(R).map(v=>v[0]).join(' ')).split(' '));
const ent=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function valida(d){ // lo que llega de fuera se comprueba entero antes de usarlo
  const lista=(l,n)=>Array.isArray(l)&&l.length<=n&&l.every(v=>ent(v,0,21)),nul=(v,a,b)=>v===null||ent(v,a,b);
  return d&&typeof d==='object'&&ent(d.q,0,1e9)&&ent(d.md,0,1)&&ent(d.n,0,1e5)&&Array.isArray(d.f)&&d.f.length===2&&d.f.every(x=>typeof x==='string'&&Object.hasOwn(F,x))&&ent(d.sc,5,120)&&ent(d.mx,1,11)
    &&d.M&&Object.keys(BASE).every(r=>Array.isArray(d.M[r])&&d.M[r].length===4&&d.M[r].every(v=>ent(v,0,5)))
    &&Array.isArray(d.p)&&d.p.length===44&&d.p.every((v,i)=>ent(v,0,i%2?18:12))&&Array.isArray(d.b)&&ent(d.b[0],0,12)&&ent(d.b[1],-1,19)
    &&nul(d.o,0,21)&&Array.isArray(d.s)&&ent(d.s[0],0,META)&&ent(d.s[1],0,META)&&ent(d.t,0,1)&&lista(d.u,22)&&lista(d.of,22)&&nul(d.th,0,21)&&nul(d.la,0,1)
    &&ent(d.L,0,1e6)&&Array.isArray(d.l)&&d.l.length<=12&&d.l.every(x=>typeof x==='string'&&x.length<200&&x.split(/[\s,:.()]+/).every(p=>VOCES.has(p)||/^([A-M]?\d{1,2})?$/.test(p)))}
function monta(d){
  if(S.modo!==d.md||!net?.on)antesA=null;S.modo=d.md;S.f=[...d.f];S.secs=d.sc;S.max=d.mx;S.M=Object.fromEntries(Object.keys(BASE).map(r=>[r,[...d.M[r]]]));
  const p=line(S.f,0).map((q,i)=>({...q,x:d.p[2*i],y:d.p[2*i+1]})),falta=d.L-S.g.log.length,log=falta<0?[...d.l]:falta?[...S.g.log,...d.l.slice(-falta)]:S.g.log;
  S.g={p,b:[d.b[0],d.b[1]],own:d.o,s:[d.s[0],d.s[1]],turn:d.t,used:[...d.u],moved:!!d.m,off:[...d.of],thief:d.th,n:d.n,log};if(d.la!==null)S.g.last=d.la}
function publica(){
  const st=compacta(),k=JSON.stringify(st);if(k===net.ult)return;
  net.ult=k;net.q++;marcaIni();net.R?.presence({d:{...st,q:net.q,k:Math.round(clock.left)}})?.catch?.(()=>{})}
// ¿puede salir este estado de una jugada legal del rival? No se fía de nada que el rival no pueda haber hecho
const nueva0=(antes,d)=>d.L<antes.log.length&&!d.s[0]&&!d.s[1]&&!d.n;
function limpio(antes,d){
  const yo=net.side,el=1-yo,mia=i=>i<11?0===yo:1===yo,pos=(i)=>[d.p[2*i],d.p[2*i+1]],igual=i=>antes.p[i].x===pos(i)[0]&&antes.p[i].y===pos(i)[1];
  if(!net.on)return true;
  if(d.md!==S.modo)return false;if(nueva0(antes,d))return true;
  if(Math.max(...antes.s)>=META)return false; // acabado el partido, solo vale empezar otro
  if(d.L<antes.log.length||d.s[yo]!==antes.s[yo])return false;
  const gol=d.s[el]-antes.s[el];if(gol<0||gol>1)return false;
  if(d.sc!==S.secs||d.mx!==S.max||JSON.stringify([d.f,d.M])!==JSON.stringify([S.f,Object.fromEntries(Object.keys(BASE).map(r=>[r,S.M[r]]))]))return false;
  if(d.n!==(antes.n|0)+(d.t!==antes.turn))return false; // las rondas avanzan de turno en turno
  const quietas=t=>antes.p.every((p,i)=>p.t!==t||igual(i));
  // después de un tiro, lo que llega tiene que ser justo su resultado; sin tiro no hay gol
  if(net.res){if(d.t!==yo||gol!==net.res.g||!gol&&d.o!==antes.p.findIndex(p=>p.t===yo&&p.r==='por'))return false}else if(gol)return false;
  if(antes.turn===yo){ // en mi turno solo puede llegar su final tardío o el aviso de que se me acabó el tiempo
    if(gol)return false;
    return d.t===yo?!antes.used.length&&!antes.moved&&quietas(yo):clock.left<1500&&quietas(0)&&quietas(1)}
  if(gol)return d.t===yo;
  return quietas(yo)&&antes.p.every((p,i)=>{if(p.t===yo||!net.ini)return true;const [x,y]=pos(i),[a,b]=net.ini[i];return Math.max(Math.abs(x-a),Math.abs(y-b))<=2*Math.max(...largo(p.r))})}
// recuerda dónde estaban las fichas al empezar el turno del rival
function marcaIni(fuerza){const suyo=S.g.turn!==net.side;if(suyo&&(!net.it||fuerza))net.ini=S.g.p.map(p=>[p.x,p.y]);net.it=suyo}
function recibe(d){
  if(!net||!valida(d)||d.q<=net.q)return;
  if(rolling){net.pend=d;return}
  const antes=S.g,suyo=antes.turn!==net.side;
  if(!limpio(antes,d)){if(net.mq!==d.q){net.mq=d.q;if(++net.mal>4)sal('Partida cerrada: llegaban jugadas que no cumplen las normas.')}return}
  net.mal=0;net.res=null;const reinicio=nueva0(antes,d)||d.s[1-net.side]!==antes.s[1-net.side];
  if(net.on)push(d.L<antes.log.length);
  if(d.t===net.side&&!suyo||!antes.used.length&&!antes.moved)trail=new Set();
  monta(d);const nuevas=d.L<antes.log.length?[]:S.g.log.slice(antes.log.length),g=S.g;
  g.p.forEach((p,i)=>{if(p.x!==antes.p[i].x||p.y!==antes.p[i].y)trail.add(i)});
  const miTurno=g.turn===net.side,cambia=g.turn!==antes.turn;
  sel=null;note=gana()<0&&cambia&&miTurno?'Te toca.':'';
  net.q=d.q;marcaIni(reinicio);net.ult=JSON.stringify(compacta());clock.left=ent(d.k,0,200000)?d.k:S.secs*1000;clock.acted=false;
  if(!net.on)empieza();
  draw();run(!net.fuera);
  if(gana()<0)cierraFin();else if(Math.max(...antes.s)<META)fin();
  for(const x of nuevas){if(/ roba a /.test(x))pop('¡Robo!',1-net.side);else if(/ la corta /.test(x))pop('Cortada',net.side);else if(/^Fuera de juego/.test(x))pop('Fuera de juego',net.side)}}
function empieza(){net.on=true;S.bot=0;S.turns=true;if(net.side)S.h=[];$('red').hidden=true;document.querySelector('main').inert=false;if(!$('guia').hidden)cierraGuia();document.body.classList.add('online');bloquea(true);$('nc').textContent=net.code;fill();pop('¡A jugar!',net.side)}
const bloquea=si=>{for(const p of ['partida','puestos'])document.querySelector(`[data-p=${p}]`).inert=si};
function guardaRed(){try{sessionStorage.setItem(SES,JSON.stringify({code:net.code,side:net.side,k:net.k,rk:net.rk,q:net.q,on:net.on,st:net.on?compacta():null,a:net.a,res:net.res,ev:net.ev,ti:tiro&&!tiro.rm&&tiro.c?{id:tiro.id,x:tiro.x,y:tiro.y,a:tiro.a,n:tiro.n,c:tiro.c}:null,h:Date.now()}))}catch{}}
const local=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
const estado=(t,mal)=>{$('re').textContent=t;$('re').classList.toggle('mal',!!mal)};
function verRed(paso){
  if(clock.on&&!net?.on)run(false);
  $('red').hidden=false;document.querySelector('main').inert=true;$('r1').hidden=paso!==1;$('r2').hidden=paso!==2;$('rt').textContent=paso===1?'Jugar online':'Tu partida está creada';$('rx').textContent=paso===1?'Cerrar':'Cancelar partida'}
function cierraRed(){$('red').hidden=true;document.querySelector('main').inert=false}
function sal(msg){ // vuelve a la partida que tenías guardada en este navegador
  cierraFin();if(tiro)cierraTiro();const n=net;net=null;n?.off?.();clearInterval(n?.reloj);n?.R?.leave?.()?.catch?.(()=>{});try{sessionStorage.removeItem(SES)}catch{}
  document.body.classList.remove('online');bloquea(false);
  if(n?.on){const o=local();if(o?.g?.p?.length===22)S={...S,...o};trail=new Set();clock.on=false;full();fill()}
  sel=null;note=msg||'';draw()}
const espera=(p,ms)=>Promise.race([p,new Promise((_,x)=>setTimeout(()=>x({code:'tiempo'}),ms))]);
async function conecta(code,side,ses){
  if(net)sal();
  const n=net={code,side,k:ses?.k||azar(12),rk:ses?.rk||null,q:ses?.q||0,on:false,ult:'',ev:ses?.ev||'',a:ses?.a||null,res:ses?.res||null,ve:null,pend:null,fuera:false,R:null,mal:0,mq:-1,ini:null,it:false,nada:0};
  estado(side?'Buscando la partida…':'Creando la partida…');
  let room=null;
  try{room=await espera((window.SALAS??window.claude)?.use?.('room')??Promise.resolve(null),15000)}catch{}
  if(net!==n)return;
  if(!room){net=null;verRed(1);return estado(window.SALAS?'El juego online no está disponible ahora mismo. Puedes jugar contra la máquina.':'',true)}
  let R;const nombre='partida-'+code.toLowerCase();
  try{R=await espera(window.SALAS?room.join(nombre,side,!!ses?.on):room.join(nombre),12000)}catch(e){
    if(net!==n)return;
    if(e?.code==='no_existe'){net=null;verRed(1);return estado('No encuentro esa partida, o ya tiene dos jugadores.',true)}
    if(e?.code==='not_permitted'||e?.code==='capability_removed')R={presence:room.presence,peers:room.peers,onPeers:room.onPeers,leave:async()=>room.presence({c:null,d:null})};
    else{net=null;verRed(1);return estado('La conexión ha fallado. Prueba otra vez en unos segundos.',true)}}
  if(net!==n){R.leave?.();return}
  n.R=R;const t0=Date.now();let visto=0;
  if(ses?.on&&valida({...ses.st,q:n.q})){S.g.log=[];S.h=[];S.bot=0;S.turns=true;monta(ses.st);n.ult=JSON.stringify(compacta());full();empieza();n.fuera=true;note='Reconectando con tu rival…';draw();const ti=ses.ti;if(ti&&shooter()===side){shoot(ti.x,ti.y);if(tiro){Object.assign(tiro,{id:ti.id,a:ti.a,n:ti.n,c:ti.c});dice(tiro,'Esperando al portero…',`Tiras ${tiro.hs[ti.a]?.[0]}.`);guardaRed();if(tiro.open)setTimeout(()=>tiro&&net&&revela(tiro),800)}}}
  R.presence({v:VER,a:n.a,...(tiro?.c&&!tiro.rm?{t:{id:tiro.id,x:tiro.x,y:tiro.y,c:tiro.c}}:{}),c:code,s:side,k:n.k,rk:n.rk,...(n.on?{d:{...compacta(),q:n.q,k:S.secs*1000}}:{})}).catch(()=>{});
  if(!side&&!n.on){$('rc').textContent=code;verRed(2);estado('Esperando a tu rival…')}
  const mira=()=>{
    if(net!==n)return;
    const v=R.peers().filter(p=>!p.sameTab&&p.presence?.c===code&&p.presence.s===1-side).map(p=>p.presence);
    let r;
    if(side){r=v[0];if(r&&r.rk&&r.rk!==n.k){if(n.on)r=null;else{sal();verRed(1);return estado('Esa partida ya tiene dos jugadores.',true)}}}
    else{
      r=n.rk?v.find(x=>x.k===n.rk):v.find(x=>typeof x.k==='string'&&x.k.length<=20);
      if(r&&!n.rk){n.rk=r.k;R.presence({rk:n.rk}).catch(()=>{});
        S={...S,g:fresh(S.f),h:[],bot:0,turns:true};trail=new Set();sel=null;note='Rival conectado. Sacas tú.';full();empieza();run(true);draw()}}
    if(r&&r.v!==VER){const m='Uno de los dos tiene una versión antigua del juego. Recargad la página los dos y cread otra partida.',on=n.on;sal(m);if(!on){verRed(1);estado(m,true)}return}
    if(r){visto=Date.now();
      if(n.fuera){n.fuera=false;note=gana()<0&&S.g.turn===side?'Tu rival ha vuelto. Te toca.':'Tu rival ha vuelto.';if(!rolling)run(true);mark()}
      recibe(r.d);if(net===n)tiroRed(r);if(net===n)vigilaTiro()}
    else if(n.on&&!n.fuera&&Date.now()-visto>4000){n.fuera=true;run(false);drop();sel=null;note='Tu rival se ha desconectado. El reloj está parado hasta que vuelva.';mark();vigilaTiro()}
    else if(side&&!n.on&&Date.now()-t0>12000){sal();verRed(1);estado('No encuentro esa partida. Revisa el código y que tu rival tenga el juego abierto.',true)}};
  n.off=R.onPeers(mira,()=>{if(net===n){const on=n.on;sal(on?'La partida online ha terminado: tu rival ha salido o se ha cortado la conexión.':'');if(!on){verRed(1);estado('Se ha cortado la conexión. Prueba otra vez.',true)}}});
  n.reloj=setInterval(mira,1000);mira()}
$('online').onclick=()=>{estado('');verRed(1)};
$('rcrea').onclick=()=>conecta(azar(6),0);
$('rform').onsubmit=e=>{e.preventDefault();const c=$('rcod').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==6)return estado('El código tiene 6 letras o números.',true);conecta(c,1)};
$('rx').onclick=()=>{if(net&&!net.on)sal();cierraRed()};
const copia=async(b,t)=>{const v=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copiado'}catch{b.textContent='No se pudo copiar'}setTimeout(()=>b.textContent=v,1600)};
$('rcop').onclick=e=>copia(e.currentTarget,net?.code||'');
$('rinv').onclick=e=>copia(e.currentTarget,`¿Echamos un partido? Abre ${ENLACE}, pulsa «Jugar online» y pon este código: ${net?.code||''}`);
$('red').onkeydown=e=>{if(e.key==='Escape')$('rx').click()};
$('nrev').onclick=()=>{if(!net?.on||rolling)return;cierraFin();push(true);S.g=fresh(S.f);trail=new Set();sel=null;full();net.it=false;note=net.side?'Partida nueva. Saca tu rival.':'Partida nueva. Sacas tú.';draw();run(true)};
$('fo').onclick=()=>{cierraFin();if(net?.on)$('nrev').click();else{nueva();run(true);note='';mark()}};
$('fv').onclick=()=>{cierraFin();mark()};$('fin').onkeydown=e=>{if(e.key==='Escape')$('fv').click()};
$('nsal').onclick=()=>{if(!rolling)sal('Has salido de la partida online.')};

function save(){if(net?.on)return guardaRed();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
function start(d){let o=d?.g?d:null;if(!o)try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(o?.g?.p?.length===22){
    if(o.v===3){o.v=4;o.secs=30}
    if((o.v|0)<4){o.v=4;o.secs=30;o.turns=true;o.h=[];o.g.used=[];const i=o.g.p.findIndex(p=>p.x===o.g.b[0]&&p.y===o.g.b[1]);o.g.own=i<0?null:i;if(!o.g.log.length)o.g=fresh(o.f)}
    if(o.v===4){o.v=5;if(!o.M.por[1])o.M.por[1]=1}
    if(o.v===5){o.v=6;o.h=[];lineup(o.g,o.f,o.g.last===0?1:0)}
    if(o.v===6){o.v=7;o.secs=60;const l=o.g.log.at(-1);if(!l||l.startsWith('Saque'))lineup(o.g,o.f,o.g.turn)}
    if(o.v===7){o.v=8;o.faces=2}
    if(o.v===8){o.v=9;o.secs=20;o.max=4}
    if(o.v===9){o.v=10;o.bot=2;o.level=2;o.free=false;o.turns=true;o.h=[];o.g=fresh(o.f)}
    if(o.v===10){o.v=11;o.max=11;o.secs=20;o.faces=3}
    if(o.v===11){o.v=12;o.M=copy(BASE)}
    if(o.v===12){o.v=13;o.roles=false}
    if(o.v===13){o.v=14;o.roles=true}
    if(o.v===14){o.v=15;if(Math.max(...o.g.s)>=META){o.h=[];o.g=fresh(o.f)}}
    o.free=false; // solo se juega con normas
    S={...S,...o}}
  full();fill();draw();
  let ses=null;try{ses=JSON.parse(sessionStorage.getItem(SES))}catch{}
  if(ses?.on&&Date.now()-ses.h<36e5)conecta(ses.code,ses.side,ses);
  else if(!S.vista||(!S.noguia&&!S.g.log.length))verGuia(0)}
start({});
}
