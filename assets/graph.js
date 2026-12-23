const canvas=$('plot'),ctx=canvas.getContext('2d'),pointers=new Map()
let cx=0,cy=0,scale=30,width,height,expr,seq=0,timer,curve,trace=null,down
let fx=1,fy=1
function startGraph(text,axes=[fx,fy]){
 ;[fx,fy]=axes
 $('chart').hidden=false;expr=text;cx=cy=0;curve=null;trace=null
 scale=Math.min(canvas.clientWidth,canvas.clientHeight)/12
 refresh()
}
function refresh(){
 if($('chart').hidden)return
 width=canvas.clientWidth;height=canvas.clientHeight
 let ratio=window.devicePixelRatio||1
 canvas.width=width*ratio;canvas.height=height*ratio
 ctx.scale(ratio,ratio)
 drawGraph()
 clearTimeout(timer)
 const view=++seq
 timer=setTimeout(()=>{
  if(!$('chart').hidden)worker.postMessage({view,unit,text:expr,lo:cx-width*fx/scale,hi:cx+width*fx/scale,count:width*4})
 },45)
}
function plotData(d){
 if(d.view!==seq)return
 curve={lo:cx-width*fx/scale,step:fx/(2*scale),values:d.points}
 drawGraph()
}
const fmt=v=>String(Number(v.toPrecision(5)))
function drawGraph(){
 const g=ctx,w=width,h=height,X=x=>w/2+(x-cx)*scale/fx,Y=y=>h/2-(y-cy)*scale/fy
 g.clearRect(0,0,w,h)
 function spacing(f){
  let k=52*f/scale,base=10**Math.floor(Math.log10(k))
  if(f>1&&k>10&&k<=180)return [15,30,45,60,90,180].find(n=>n>=k)
  return [1,2,5,10].find(n=>n*base>=k)*base
 }
 const sx=spacing(fx),sy=spacing(fy)
 function line(x,y,u,v,c){g.beginPath();g.strokeStyle=c;g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 g.lineWidth=1;g.font='11px system-ui';g.fillStyle='#547185'
 for(let j=-16;j<=16;j++){
  const ix=Math.round(cx/sx)+j,iy=Math.round(cy/sy)+j
  const x=X(ix*sx),y=Y(iy*sy)
  if(x>=0&&x<=w){line(x,0,x,h,ix?'#e4ecef':'#6c8896');g.fillText(fmt(ix*sx),x+3,Math.min(h-5,Math.max(13,Y(0)+14)))}
  if(y>=0&&y<=h){line(0,y,w,y,iy?'#e4ecef':'#6c8896');if(iy)g.fillText(fmt(iy*sy),Math.max(3,Math.min(w-40,X(0)+4)),y-4)}
 }
 $('coords').textContent='x ∈ ['+fmt(cx-w*fx/(2*scale))+', '+fmt(cx+w*fx/(2*scale))+']'
 if(!curve)return
 const {lo,step:dx,values}=curve
 g.beginPath();g.lineWidth=2.6;g.strokeStyle='#00836e'
 let prev=null
 values.forEach((v,i)=>{
  if(v===null||Math.abs(Y(v))>h*10){prev=null;return}
  let a=X(lo+i*dx),b=Y(v)
  if(prev===null||Math.abs(prev-b)>h)g.moveTo(a,b);else g.lineTo(a,b)
  prev=b
 });g.stroke()
 if(trace!==null){
  const i=Math.round((trace-lo)/dx),v=values[i],x=lo+i*dx
  if(v==null)return
  line(X(x),0,X(x),h,'#ec993c');g.beginPath();g.arc(X(x),Y(v),5,0,2*Math.PI);g.fillStyle='#eb8f2f';g.fill()
  $('coords').textContent='('+fmt(x)+', '+fmt(v)+')'
 }
}
function zoom(f,x=width/2,y=height/2){
 const next=Math.max(.015,Math.min(1e6,scale*f))
 cx+=(x-width/2)*fx*(1/scale-1/next);cy-=(y-height/2)*fy*(1/scale-1/next)
 scale=next;refresh()
}
$('plus').onclick=()=>zoom(1.5)
$('minus').onclick=()=>zoom(1/1.5)
$('reset').onclick=()=>startGraph(expr)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY])
 down=pointers.size===1?[e.offsetX,e.offsetY]:null
}
const distance=()=>{let [a,b]=pointers.values();return Math.hypot(b[0]-a[0],b[1]-a[1])||1}
canvas.onpointermove=e=>{
 let prev=pointers.get(e.pointerId);if(!prev)return
 const x=e.offsetX,y=e.offsetY
 if(pointers.size===2){
  let old=distance();pointers.set(e.pointerId,[x,y])
  const [a,b]=pointers.values()
  zoom(distance()/old,(a[0]+b[0])/2,(a[1]+b[1])/2)
 }else{
  if(down&&Math.hypot(x-down[0],y-down[1])<4)return
  down=null;trace=null;cx-=(x-prev[0])*fx/scale;cy+=(y-prev[1])*fy/scale
  pointers.set(e.pointerId,[x,y]);refresh()
 }
}
canvas.onpointerup=e=>{
 if(down){trace=cx+(e.offsetX-width/2)*fx/scale;drawGraph()}
 pointers.delete(e.pointerId);down=null
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);down=null}
window.addEventListener('resize',refresh)
