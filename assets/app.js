MathfieldElement.fontsDirectory='./fonts'
MathfieldElement.soundsDirectory=null
const samples={calc:'\\frac{\\sqrt{18}}{3}+2^2',solve:'x^2-5x+6=0',system:'x+y+z=6;xy=2;z=3',complex:'(3+4i)(1-2i)',factor:'x^2-9',expand:'(x+2)^3',trig:'\\sin(x)^2+\\cos(x)^2',diff:'x^6+\\sin(x)',integral:'x+y',limit:'\\frac{\\sin(x)}{x}',counting:'',statistics:'',distributions:'',regression:'',matrix:'',det:'',inv:'',rref:'',ode:"y''+y=0",graph:'2\\sin(x)'}
let field,worker,busy=false,ready=false,failed=false,last=null,tab=0,request
const mode=()=>$('mode').value
for(const m in samples)$('mode').add(new Option(t(m),m))
function node(tag,parent,txt=''){
 const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n
}
function label(parent,key){let el=node('small',parent,t(key));el.dataset.i=key;return el}
function math(parent,value='',readonly=false){
 if(desktop&&!readonly)return nativeField(parent,value)
 const f=new MathfieldElement()
 f.mathVirtualKeyboardPolicy='manual';f.smartFence=false
 if(readonly)f.setAttribute("max-matrix-cols","144")
 f.readOnly=readonly;f.value=value;parent.append(f);f.menuItems=[]
 if(!readonly){
 f.onfocus=()=>field=f
 f.addEventListener('input',invalidate)
 f.addEventListener('keydown',e=>{if(e.key==='Enter')$('go').click()})
 }
 return f
}
function variable(parent,v='x'){
 const sel=node('select',parent)
 for(const a of [...new Set('xyz'+abc+abc.toUpperCase()+hellenic+hellenic.toUpperCase())])sel.add(new Option(a,a))
 sel.value=v;sel.onchange=invalidate;return sel
}
function invalidate(){
 if(busy){worker.terminate();boot()}
 last=null;$('result').hidden=$('chart').hidden=true
}
function setup(example=false){
 invalidate()
 const c=$('config'),e=$('expr'),a=$('extra'),m=mode()
 for(const box of [c,e,a])box.replaceChildren()
 e.className=''
 if(Lab.open(m))return
 if(['matrix','det','inv','rref'].includes(m)){
  mxSetup();return
 }
 field=math(e,!example?'':desktop&&m==='calc'?'sqrt(18)/3+2^2':desktop&&m==='limit'?'sin(x)/x':samples[m])
 if(desktop){field.focus();field.select()}
 if(m==='system')e.classList.add('sysField')
 extraControls(m,c,a)
 if(m==='limit'){let r=node('div',a);r.className='row';node('span',r,'x →');math(r,example?'0':'')}
 if(['diff','integral'].includes(m)){
  label(c,'order')
  const n=node(m==='diff'?'input':'select',c);n.id='order'
  if(m==='diff'){
   n.type='number';n.min=1;n.max=1000;n.value=1;variable(c);n.oninput=invalidate
  }else{
   for(let j=1;j<=12;j++)n.add(new Option(j,j))
   n.value=1
   function rows(example=false){
    invalidate();a.replaceChildren();label(a,'limits')
    for(let j=0;j<+n.value;j++){
     let r=node('div',a);r.className='row'
     node('span',r,(j+1)+'.');variable(r,example&&j?'y':'x')
     math(r,example?'0':'');node('span',r,'→');math(r,example?'1':'')
    }
   }
   n.onchange=()=>rows()
   rows(example)
  }
 }
}
const layouts=[
 'a/b √ xⁿ ( ) ⌫ 7 8 9 ÷ x AC 4 5 6 × y π 1 2 3 − ← → 0 . = + ↑ ↓',
 'sin cos tan cot ln ⌫ asin acos atan abs log AC √ ∛ ⁿ√ x² xⁿ x π e ∞ exp ← → ( ) , × ↑ ↓',
 "x y z = < ⌫ π e ∞ ≤ > AC y′ y″ ; , ≥ × ( ) + − ← → a/b √ xⁿ ⅈ ↑ ↓ ! !! !n nPk nCk n!ₖ"]
function key(k){
 if(desktop)return rawKey(k)
 field.focus()
 const commands={'←':'moveToPreviousChar','→':'moveToNextChar','↑':'moveUp','↓':'moveDown','⌫':'deleteBackward','xⁿ':'moveToSuperscript'}
 const latex={'!n':'!','nPk':'\\operatorname{perm}(#?,#?)','nCk':'\\operatorname{comb}(#?,#?)','n!ₖ':'\\operatorname{multifact}(#?,#?)','ⅈ':'i','a/b':'\\frac{#@}{#?}','√':'\\sqrt{#0}','∛':'\\sqrt[3]{#0}','ⁿ√':'\\sqrt[#?]{#0}','x²':'^{2}','π':'\\pi','∞':'\\infty','×':'\\times','÷':'\\div','−':'-','≤':'\\le','≥':'\\ge','y′':"y'",'y″':"y''"}
 if(k==='AC'){field.value='';field.dispatchEvent(new Event('input'));return}
 if(commands[k])field.executeCommand(commands[k])
 else if(/^[a-z]{2,}$/.test(k))field.insert('\\operatorname{'+k+'}(#?)')
 else field.insert(latex[k]??k)
 if(!'←→↑↓'.includes(k))field.dispatchEvent(new Event('input'))
}
function keyboard(i){
 tab=i;$('keys').replaceChildren();$('tabs').replaceChildren()
 ;['numbers','functions','symbols','letters'].forEach((name,j)=>{
 const b=node('button',$('tabs'),t(name));b.className=i===j?'on':'';b.onclick=()=>keyboard(j)
 })
 if(i===3){alphaPad();return}
 for(const k of layouts[i].split(' ')){
 const b=node('button',$('keys'),k)
 if(!/^[0-9.]$/.test(k))b.className='op'
 if(k.length>2)b.classList.add('fn')
 if('←→↑↓'.includes(k))b.classList.add('arrow')
 if(k==='AC')b.classList.add('clear')
 b.onpointerdown=e=>e.preventDefault();b.onclick=()=>key(k)
 }
}
function data(){
 const val=f=>f.value
 const r={mode:mode(),unit,text:$('expr').firstChild.value}
 const a=$('extra')
 if(mode()==='complex'){r.operation=$('zop').value;r.degree=$('degree').value}
 if(['system','solve'].includes(mode())){
  r.domain=$('domain').value;r.method=$('method').value
  r.variables=$('variables').value;r.seed=$('seed').value
 }
 if(mode()==='limit')r.param=a.querySelector('math-field,.typed').value
 if(mode()==='diff'){r.order=$('order').value;r.variable=$('config').querySelector('select').value}
 if(mode()==='integral')r.limits=[...a.querySelectorAll('.row')].map(row=>[row.querySelector('select').value,...[...row.querySelectorAll('math-field,.typed')].map(val)])
 if($('expr').className==='matrix')return {mode:'matrix',text:'',unit,...mx}
 return r
}
function render(d){
 showCopy(d)
 $('result').hidden=!!d.graph
 $('answer').replaceChildren();$('notes').replaceChildren()
 if(d.error||d.message)$('answer').textContent=t(d.error||d.message)
 else if(!d.graph)math($('answer'),d.result,true)
 const notes=d.notes||[]
 let index=0
 function showNotes(){
  // Avoid mounting hundreds of math fields at once for high derivatives.
  const end=notes[0]?.[0]==='step'?Math.min(index+20,notes.length):notes.length
  while(index<end){
   const [k,v,s]=notes[index++]
   node('div',$('notes'),t(k)+(s?' '+s:''))
   if(v)math($('notes'),v,true)
  }
  if(index<notes.length){
   const more=node('button',$('notes'),t('moreSteps'))
   more.type='button'
   more.onclick=()=>{more.remove();showNotes()}
  }
 }
 showNotes()
 if(request?.mode==='matrix')mxResult(d)
}
function status(){
 $('go').disabled=!ready&&!failed
 $('go').textContent=t(failed?'failed':busy?'stop':ready?'go':'loading')
}
function translate(){
 document.documentElement.lang=lang;$('language').value=lang
 for(const o of $('mode').options)o.textContent=t(o.value)
 for(const el of document.querySelectorAll('[data-i]'))el.textContent=t(el.dataset.i)
 if($('expr').className==='matrix')mxDraw()
 Lab.translate();guide();keyboard(tab);status();if(last)render(last)
}
function boot(){
 busy=ready=failed=false;status()
 worker=new Worker('worker.js?steps=desc')
 worker.onerror=()=>{failed=true;status()}
 worker.onmessage=({data:d})=>{
  if(d.view){plotData(d);return}
  busy=false
  if(d.ready)ready=true
  else if(d.error==='failed')failed=true
  else{
   render(last=d)
   if(d.graph)startGraph(request.text,d.axes)
   ;(d.graph?$('chart'):$('result')).scrollIntoView({block:'nearest'})
  }
  status()
 }
}
$('language').onchange=()=>{lang=$('language').value;localStorage.setItem('language',lang);translate()}
$('mode').onchange=()=>setup()
$('example').onclick=()=>{
 if(Lab.example())return
 if($('expr').className==='matrix'){invalidate();mxSetup(true)}
 else setup(true)
}
$('go').onclick=()=>{
 if(failed||busy){worker.terminate();boot();return}
 invalidate();busy=true;status();request=data();worker.postMessage(request)
}
let unit=localStorage.getItem('unit')==='deg'?'deg':'rad'
function showUnit(){
 for(const u of ['rad','deg'])$(u).setAttribute('aria-pressed',String(unit===u))
}
for(const u of ['rad','deg'])$(u).onclick=()=>{
 if(unit===u)return
 const refreshResult=ready&&!busy&&last&&!last.error
 unit=u;localStorage.setItem('unit',unit);showUnit()
 invalidate()
 if(refreshResult)$('go').click()
}
showUnit();setup();translate();initDesk();boot()
