const bilingual=(en,hy)=>lang==='hy'?hy:en
async function copyValue(value){
 const text=String(value)
 let ok=false
 try{
  if(window.MathClipboard?.copy)ok=window.MathClipboard.copy(text)
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);ok=true}
 }catch(e){}
 if(!ok){
  const prev=document.activeElement,f=document.createElement('textarea')
  f.value=text;f.style.cssText='position:fixed;left:0;top:0;opacity:.01'
  document.body.append(f);f.focus();f.select()
  try{ok=document.execCommand('copy')}catch(e){}
  f.remove();if(prev)prev.focus({preventScroll:true})
 }
 if(!ok){window.prompt(t('copyFail'),text);return}
 const toast=$('copied');toast.textContent=t('copied');toast.hidden=false
 clearTimeout(copyValue.timer);copyValue.timer=setTimeout(()=>toast.hidden=true,1300)
}
function copyButton(box,value,caption=t('copy')){
 const b=node('button',box,caption);b.className='copyBtn';b.type='button';b.title=t('copy')
 b.setAttribute('aria-label',caption==='⧉'?t('copy'):caption)
 b.onclick=()=>copyValue(typeof value==='function'?value():value);return b
}
function showCopy(d){
 const box=$('copyActions');box.replaceChildren()
 if(d.error||d.message||!d.result)return
 const target=d.graph?$('chart'):$('result')
 target.prepend(box)
 copyButton(box,()=>d.plain||$('answer').querySelector('math-field')?.getValue('ascii-math')||d.result)
 copyButton(box,d.result,'LaTeX')
}
const Lab=(()=>{
 const P=Probability,T=bilingual
 let root,plot,state,active
 const isLab=m=>['counting','statistics','regression','distributions'].includes(m)
 const cache={}
 const fresh=m=>({sel:({counting:'factorial',statistics:'raw',regression:'poly1',distributions:'normal'})[m],values:{},tab:'',side:'between'})
 const fmt=(n,digits=10)=>n==null||Number.isNaN(n)?'—':typeof n!=='number'?String(n):!isFinite(n)?(n>0?'∞':'−∞'):String(+n.toPrecision(digits))
 function el(parent,tag,cls,txt){
  const e=node(tag,parent,txt??'');if(cls)e.className=cls
  return e
 }
 const box=(parent,cls,txt)=>el(parent,'div',cls,txt)
 const btn=(parent,name,fn,cls='')=>{const b=el(parent,'button',cls,name);b.type='button';b.onclick=fn;return b}
 function select(parent,id,ids,value,fn){
  const e=el(parent,'select','labSel');e.id=id
  for(let item of ids){let [v,title]=Array.isArray(item)?item:[item,t(item)];e.add(new Option(title,v))}
  e.value=value;e.onchange=()=>fn(e.value);return e
 }
 function input(parent,key,title,fn,opt={}){
  const l=el(parent,'label','labInput')
  el(l,'span','',title)
  const f=el(l,opt.area?'textarea':'input','');f.id='q_'+key
  if(!opt.area){f.type='text';f.inputMode=opt.dec?'decimal':'text'}
  f.spellcheck=false;f.autocomplete='off'
  f.value=state.values[key]??''
  if(opt.hint!=null)f.placeholder=opt.hint
  f.oninput=()=>{state.values[key]=f.value;fn()}
  f.onkeydown=e=>{if(e.key==='Enter'&&(!opt.area||e.ctrlKey)){e.preventDefault();fn(true);f.blur()}}
  f.onfocus=()=>{if(!opt.area)f.select()}
  return f
 }
 function formula(parent,tex){
  const place=box(parent,'labFormula')
  if(typeof MathfieldElement==='function')math(place,tex,true)
  else place.textContent=tex
 }
 function warning(parent,e){
  parent.hidden=!e
  parent.textContent=e?(dictionary[e.message]?t(e.message):t('checkFields')):''
 }
 function panel(parent,group,rows){
  const [title]=group
  const card=box(parent,'metricPanel'),header=box(card,'labHead')
  el(header,'strong','',title)
  const lines=[]
  for(const [name,value,raw] of rows){
   const row=box(card,'metric')
   el(row,'span','',name);el(row,'b','',value)
   if(value!=='—')copyButton(row,raw??value,'⧉')
   lines.push(name+'\t'+(raw??value))
  }
  copyButton(header,lines.join('\n'),t('copyAll'))
  formulas(card,group)
 }
 function equation(parent,row,primary=false){
  const [caption,...tex]=row
  const wrap=box(parent,primary?'formulaLead':'formulaRow')
  const head=box(wrap,'formulaHeader')
  el(head,'span','',caption)
  const latex=tex.length===1?tex[0]:'\\begin{gathered}'+tex.join('\\\\')+'\\end{gathered}'
  const copy=copyButton(head,latex,'LaTeX')
  copy.title=T('Copy LaTeX','Պատճենել LaTeX-ը')
  copy.setAttribute('aria-label',copy.title+' · '+caption)
  for(const line of tex){
   const block=box(wrap,'texLine')
   // Render only our bundled formulas. Static math also includes accessible MathML.
   if(window.MathLive?.renderMathInElement){
    block.textContent='$$'+line+'$$'
    MathLive.renderMathInElement(block)
   }else block.textContent=line
  }
 }
 function showGroup(parent,[,rows,note],lead){
  parent.replaceChildren()
  if(note)info(parent,note)
  for(const row of rows)if(row!==lead)equation(parent,row)
 }
 function formulas(parent,group){
  const details=el(parent,'details','equations')
  el(details,'summary','',T('Formulas','Բանաձևեր'))
  details.ontoggle=()=>{
   if(details.open&&details.children.length===1)showGroup(box(details,'formulaList'),group)
  }
 }
 function formulaBook(parent,{lead,groups}){
  const sheet=box(parent,'formulaBook')
  equation(sheet,lead,true)
  const details=el(sheet,'details','equations')
  el(details,'summary','',T('Formulas','Բանաձևեր'))
  const entries=Object.entries(groups)
  const saved=state.reference
  function remember(){
   state.reference=details.open?(details.querySelector('[aria-pressed=true]')?.dataset.topic||entries[0][0]):null
  }
  details.ontoggle=()=>{
   if(!sheet.isConnected)return
   remember()
   if(!details.open||details.children.length>1)return
   const tabs=box(details,'formulaTabs')
   tabs.setAttribute('role','group')
   tabs.setAttribute('aria-label',T('Formula topics','Բանաձևերի խմբեր'))
   const list=box(details,'formulaList')
   function display(key){
    state.reference=key
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.topic===key))
    showGroup(list,groups[key],lead)
   }
   for(const [key,[title]] of entries){
    const tab=btn(tabs,title,()=>display(key))
    tab.dataset.topic=key
   }
   display(groups[saved]?saved:entries[0][0])
  }
  if(saved)details.open=true
 }
 function info(parent,text){return el(parent,'small','labInfo',text)}
 function chart(parent,handles=false){
  if(plot)plot.close()
  plot=new LabChart(parent,{in:T('Zoom in','Մեծացնել'),out:T('Zoom out','Փոքրացնել'),home:T('Reset view','Սկզբնական տեսք'),
   tip:(handles?T('Drag a or b to change the probability. ','Քաշիր a-ն կամ b-ն՝ հավանականությունը փոխելու համար։ '):'')+
   T('Tap to inspect. Drag to pan. Pinch or scroll to zoom.','Հպվիր՝ արժեքը տեսնելու համար։ Քաշիր՝ շարժելու, երկու մատով կամ անիվով փոխիր մասշտաբը։')})
  return plot
 }
 function buttons(parent,items,current,fn){
  const wrap=box(parent,'segmented')
  for(const item of items){
   const b=btn(wrap,t(item),()=>{for(const z of wrap.children)z.classList.toggle('selected',z===b);fn(item)})
   if(item===current)b.className='selected'
  }
  return wrap
 }
 function change(sel,keep=false){
  state.sel=sel;state.tab='';state.side='between'
  if(!keep)state.values={}
  build()
 }
 function counting(){
  const card=box(root,'labCard')
  const menu=select(card,'countOp',countRows.map(([id])=>[id,t('op_'+id)]),state.sel,change)
  const index=countRows.findIndex(a=>a[0]===state.sel)
  for(const [title,i,j] of [[T('Counting','Կոմբինատորիկա'),0,13],[T('Probability','Հավանականություն'),13,countRows.length]]){
   let group=el(menu,'optgroup');group.label=title
   for(const id of countRows.slice(i,j).map(a=>a[0]))group.append(menu.querySelector('option[value="'+id+'"]'))
  }
  menu.value=state.sel
  const [id,en,hy,fields,example,tex]=countRows[index]
  formula(card,tex)
  const grid=box(card,'labFields')
  const inputs=fields.map((title,i)=>input(grid,'arg'+i,title,compute,{dec:index<13&&id!=='multinomial'}))
  const tip=id==='multi'?T('Multiply n, n−k, n−2k and so on while positive. k ≥ 1.','Բազմապատկիր n, n−k, n−2k անդամները, քանի դեռ դրական են։ k ≥ 1։'):
   id==='subfact'?T('Permutations in which no item keeps its original position.','Տեղափոխություններ, որոնցում ոչ մի տարր չի մնում սկզբնական տեղում։'):
   id==='multinomial'?T('Enter the sizes of groups of identical items.','Գրիր նույնատիպ տարրերի խմբերի քանակները։'):
   id==='classic'?T('m favorable outcomes out of n equally likely outcomes.','n հավասարահնար ելքերից m-ը նպաստավոր են։'):
   (id==='binProb'||id==='atleast')?T('Independent trials with the same success probability p.','Անկախ փորձեր՝ հաջողության նույն p հավանականությամբ։'):
   index<13?T('Nonnegative integers up to 2,000.','Ոչ բացասական ամբողջ թվեր՝ մինչև 2000։'):T('Use probabilities from 0 to 1. Fractions such as 1/3 are allowed.','Հավանականությունները՝ 0-ից 1։ Կարող ես գրել նաև 1/3 տեսքով։')
  info(card,tip)
  const actions=box(card,'labHead')
  btn(actions,t('clear'),()=>{state.values={};build()},'subtle')
  btn(actions,t('go'),()=>compute(true),'action')
  const warn=box(card,'labWarning'),out=box(root,'labHero')
  function compute(force=false){
   out.replaceChildren();out.hidden=true;warning(warn)
   if(!force&&inputs.some(f=>!f.value.trim()))return
   try{
    const ans=P.counting(id,inputs.map(f=>f.value)),v=fmt(ans,13)
    out.hidden=false
    const row=box(out,'labHead');el(row,'small','',t('answer'));copyButton(row,String(ans))
    el(out,'div','bigValue'+(v.length>22?' longNumber':''),v)
    if(typeof ans==='number')el(out,'small','',fmt(100*ans)+'%')
    if(v.length>22)el(out,'small','',v.length+T(' digits',' թվանշան'))
    if(id==='multi'||id==='double'){
     const n=P.number(inputs[0].value),k=id==='double'?2:P.number(inputs[1].value)
     if(n>0&&Math.ceil(n/k)<=20)el(out,'p','',Array.from({length:Math.ceil(n/k)},(_,i)=>n-i*k).join(' × '))
    }
   }catch(e){warning(warn,e)}
  }
  compute()
 }
 const limits={
  normal:[[-1e6,1e6],[.0001,1e5]],uniform:[[-1e6,1e6],[-1e6,1e6]],exponential:[[.0001,1e5]],
  student:[[1,10000]],chi2:[[1,10000]],fisher:[[1,10000],[1,10000]],gamma:[[.1,1000],[.0001,1e4]],beta:[[.1,1000],[.1,1000]],
  lognormal:[[-10,10],[.01,3]],bernoulli:[[0,1]],binomial:[[0,1000],[0,1]],poisson:[[0,1000]],geometric:[[.01,1]],hyper:[[1,10000],[0,10000],[0,10000]]
 }
 const hints={
  normal:['μ = mean, σ = standard deviation','μ՝ միջին, σ՝ ստանդարտ շեղում'],
  lognormal:['μ and σ refer to ln X.','μ-ն ու σ-ն վերաբերում են ln X-ին։'],
  gamma:['k = shape, θ = scale','k՝ ձև, θ՝ մասշտաբ'],beta:['α, β = shape parameters','α, β՝ ձևի պարամետրեր'],
  uniform:['L = lower limit, U = upper limit','L՝ ստորին, U՝ վերին սահման'],
  chi2:['ν = degrees of freedom','ν՝ ազատության աստիճանների թիվ'],
  student:['ν = degrees of freedom','ν՝ ազատության աստիճանների թիվ'],
  fisher:['ν₁, ν₂ = numerator and denominator degrees of freedom','ν₁, ν₂՝ համարիչի և հայտարարի ազատության աստիճանները'],
  exponential:['λ = rate, mean = 1/λ','λ՝ ինտենսիվություն, միջինը՝ 1/λ'],
  poisson:['λ = mean event count','λ՝ պատահույթների միջին քանակ'],
  binomial:['n = trials, p = success probability','n՝ փորձերի թիվ, p՝ հաջողության հավանականություն'],
  bernoulli:['p = probability of success','p՝ հաջողության հավանականություն'],
  geometric:['X counts trials up to and including the first success.','X-ը փորձերի թիվն է՝ ներառյալ առաջին հաջողությունը։'],
  hyper:['N = population, K = successes, n = draws without replacement','N՝ ընդհանուր քանակ, K՝ նպաստավորներ, n՝ ընտրանք առանց վերադարձի']
 }
 function dist(){
  const card=box(root,'labCard')
  const menu=select(card,'distKind',Object.keys(distSpecs),state.sel,change)
  const id=state.sel,[specs,example]=distSpecs[id]
  const reference=LabFormulas.distribution(id)
  formulaBook(card,reference)
  info(card,T(...hints[id]))
  const fields=[],sliders=[]
  specs.forEach(([label,val,lo,hi,step],i)=>{
   const row=box(card,'paramRow')
   const f=input(row,'p'+i,label,()=>refresh(true),{hint:val})
   fields.push(f)
   const slider=el(row,'input','labSlider')
   slider.type='range';slider.min=lo;slider.max=hi;slider.step=step
   slider.value=f.value||val;slider.setAttribute('aria-label',label)
   slider.oninput=()=>{state.values['p'+i]=f.value=slider.value;refresh(true)}
   sliders.push(slider)
  })
  const disc=reference.discrete
  const primary=disc?'pmass':'density'
  state.tab=state.tab||primary
  const controls=box(card,'probControls')
  const sides=select(controls,'side',disc?['between','leftTail','rightTail','point']:['between','leftTail','rightTail'],state.side,v=>{state.side=v;refresh()})
  const A=input(controls,'a','a',()=>refresh()),B=input(controls,'b','b',()=>refresh())
  const warn=box(card,'labWarning')
  const hero=box(card,'chance')
  const prob=el(hero,'b',''),percent=el(hero,'span','')
  let answer
  copyButton(hero,()=>String(answer))
  buttons(card,[primary,'cdf'],state.tab,k=>{state.tab=k;refresh(false,true)})
  const graphParent=box(card,'labPlot'),g=chart(graphParent,true)
  const summary=box(root,'labCard')
  const readout=box(summary,'labTiles')
  const quantBox=box(summary,'metric')
  const q=input(quantBox,'q',T('Quantile · q','Քվանտիլ · q'),quant,{hint:'0 < q < 1'})
  const quantAnswer=el(quantBox,'b')
  let model,quantValue
  const qCopy=copyButton(quantBox,()=>String(quantValue),'⧉')
  function quant(){
   qCopy.hidden=true;quantAnswer.textContent='—'
   if(!q.value.trim()||!model)return
   try{quantValue=model.quantile(P.number(q.value));quantAnswer.textContent=fmt(quantValue);qCopy.hidden=false}
   catch(e){quantAnswer.textContent=t('quantRange')}
  }
  const [title,main]=reference.groups.main
  formulas(summary,[title,[reference.lead,...main]])
  const sim=box(summary,'labHead')
  const amount=input(sim,'size',T('Sample size','Ընտրանքի ծավալ'),()=>{},{hint:'100',dec:true})
  btn(sim,T('Draw → Statistics','Ստեղծել → Վիճակագրություն'),()=>{
   try{
    const n=P.nat(P.number(amount.value||100),1,1000)
    const data=Array.from({length:n},()=>fmt(model.quantile(Math.max(1e-12,Math.random())),9))
    cache.statistics={...fresh('statistics'),values:{x:data.join(', ')}}
    $('mode').value='statistics';setup()
   }catch(e){warning(warn,e)}
  },'subtle')
  function refresh(newModel=false,keep=false){
   const s=state.side
   A.parentNode.hidden=s==='leftTail';B.parentNode.hidden=s==='rightTail'||s==='point'
   warning(warn);hero.hidden=true
   if(newModel||!model){
    try{
     const parameters=fields.map((f,i)=>{
      const v=f.value.trim()===''?specs[i][1]:P.number(f.value),[min,max]=limits[id][i]
      if(v<min||v>max||specs[i][4]===1&&!Number.isInteger(v)){
       throw new RangeError(specs[i][0]+' ∈ ['+min+', '+max+']'+(specs[i][4]===1?' ∩ ℤ':''))
      }
      const slider=sliders[i]
      slider.min=Math.min(specs[i][2],v)
      slider.max=Math.max(specs[i][3],v)
      slider.value=v;return v
     })
     model=P.model(id,parameters)
     graphParent.hidden=summary.hidden=false
     readout.replaceChildren()
     for(const [name,v] of [['E(X)',model.mean],['Var(X)',model.variance],['σ',model.variance==null?null:Math.sqrt(model.variance)]]){
      const tile=box(readout,'tile');el(tile,'small','',name);el(tile,'strong','',fmt(v,7))
      if(v!=null)copyButton(tile,fmt(v,15),'⧉')
     }
     quant()
    }catch(e){
     model=null;graphParent.hidden=summary.hidden=true
     warning(warn,e);if(e instanceof RangeError)warn.textContent=e.message
     return
    }
   }
   const m=model
   let handles=[],rangeOK=true
   try{
    const bound=(f,d)=>f.value.trim()===''?d:P.number(f.value)
    const a=bound(A,example[0]),b=bound(B,example[1])
    handles=[s==='leftTail'?null:a,s==='rightTail'||s==='point'?null:b]
    if(s==='between')P.check(a<=b,'badLimits')
    if(disc)P.check(handles.every(v=>v===null||Number.isSafeInteger(v)),'integerBounds')
    answer=s==='point'?m.pdf(a):s==='leftTail'?m.cdf(b):s==='rightTail'?m.sf(disc?a-1:a):m.interval(a,b)
    prob.textContent=fmt(answer,10);percent.textContent=fmt(100*answer,7)+'%'
    A.placeholder=String(example[0]);B.placeholder=String(example[1]);hero.hidden=false
   }catch(e){warning(warn,e);handles=[];rangeOK=false}
   const cumulative=state.tab==='cdf'
   let peak=1
   if(!cumulative){
    peak=0
    const [lo,hi]=m.domain
    if(disc){for(let i=Math.ceil(lo);i<=Math.floor(hi);i++)peak=Math.max(peak,m.pdf(i))}
    else{
     for(let i=0;i<=400;i++){
      const v=m.pdf(lo+(hi-lo)*i/400)
      if(Number.isFinite(v))peak=Math.max(peak,v)
     }
    }
   }
   g.set({domain:m.domain,min:0,max:cumulative?1.04:(peak||1)*1.13,integer:disc,fn:cumulative?m.cdf:m.pdf,cumulative,
    type:disc?(cumulative?'step':'mass'):'line',yname:cumulative?'F(x)':disc?'P(X = x)':'f(x)',title:t(id),handles,point:s==='point',
    caption:rangeOK?t(s).replace('a',fmt(handles[0])).replace('b',fmt(handles[1]))+' = '+fmt(answer,8):'',
    move(i,v){
     if(s==='between')v=i?Math.max(handles[0],v):Math.min(handles[1],v)
     const key=i?'b':'a';state.values[key]=(i?B:A).value=String(v);refresh(false,true)
    }},keep||!newModel)
  }
  refresh(true)
 }
 function domain(data,margin=.08){
  const lo=Math.min(...data),hi=Math.max(...data),pad=lo===hi?Math.max(.5,Math.abs(lo)*.1):margin*(hi-lo)
  return [lo-pad,hi+pad]
 }
 function dataView(isFit){
  const card=box(root,'labCard'),kind=isFit?'pair':state.sel
  const menu=select(card,isFit?'fitKind':'statKind',isFit?Regression.kinds:['raw','freq','weights','pair'],state.sel,v=>change(v,true))
  const reference=isFit?LabFormulas.regression(state.sel):LabFormulas.statistics(kind)
  formulaBook(card,reference)
  const groups=reference.groups
  info(card,T('Separate values with spaces, commas or new lines. Use a decimal point.','Թվերն առանձնացրու բացատով, ստորակետով կամ նոր տողով։ Տասնորդականի համար օգտագործիր կետ։'))
  let delay
  function update(){clearTimeout(delay);delay=setTimeout(()=>{if(card.isConnected)compute()},170)}
  const dataGrid=box(card,kind==='raw'?'':'dataGrid')
  const X=input(dataGrid,'x',kind==='raw'?T('Values · X','Տվյալներ · X'):'X',update,{area:true})
  const Y=kind==='raw'?null:input(dataGrid,'y',kind==='freq'?T('Counts','Քանակներ'):kind==='weights'?'P(X)':'Y',update,{area:true})
  if(Y){
   info(card,T('You can paste two columns from a spreadsheet into X.','Կարող ես աղյուսակի երկու սյուներն էլ տեղադրել X դաշտում։'))
   X.onpaste=event=>{
    const data=event.clipboardData?.getData('text/plain')?.trim()
    if(!data?.includes('\t'))return
    const rows=data.split(/\r?\n/).map(row=>row.split('\t').map(s=>s.trim()))
    if(!rows.every(r=>r.length===2&&r.every(Boolean)))return
    event.preventDefault()
    state.values.x=X.value=rows.map(row=>row[0]).join(', ')
    state.values.y=Y.value=rows.map(row=>row[1]).join(', ')
    update()
   }
  }
  const options=box(card,'labFields')
  let order,pct,bins,ci,predict
  if(!isFit){
   order=input(options,'order',T('Moment k','Մոմենտ k'),update,{hint:3,dec:true})
   pct=input(options,'pct',T('Percentile','Պրոցենտիլ'),update,{hint:90,dec:true})
   if(kind!=='weights'){
    bins=input(options,'bins',T('Bins','Սյուներ'),update,{hint:t('auto'),dec:true})
    ci=select(options,'confidence',[[90,'CI 90%'],[95,'CI 95%'],[99,'CI 99%']],state.level||95,v=>{state.level=+v;compute()})
   }
  }else{
   predict=input(options,'predict',T('Predict ŷ at x','Կանխատեսել ŷ-ը տրված x-ում'),update)
  }
  const actions=box(card,'labHead')
  btn(actions,t('clear'),()=>{state.values={};build()},'subtle')
  if(kind==='pair')btn(actions,isFit?t('statistics'):t('regression'),()=>{
   const dest=isFit?'statistics':'regression'
   cache[dest]={...fresh(dest),sel:isFit?'pair':'poly1',values:{x:X.value,y:Y.value}}
   $('mode').value=dest;setup()
  },'subtle')
  btn(actions,t('go'),()=>compute(true),'action')
  const warn=box(card,'labWarning')
  const result=box(root,'')
  function compute(force=false){
   if(plot)plot.close()
   result.replaceChildren();warning(warn)
   if(!force&&(!X.value.trim()||Y&&!Y.value.trim()))return
   try{
    const k=P.number(order?.value||3),p=P.number(pct?.value||90),bin=P.number(bins?.value||0)
    P.check(Number.isInteger(k)&&k>=0&&k<=20,'momentRange')
    P.check(Number.isInteger(bin)&&bin>=0&&bin<=100,'binsRange')
    const d=P.stats(X.value,kind,Y?.value,k,p,bin,state.level||95)
    const {x,y,desc}=d
    let fit
    if(isFit){
     fit=Regression.fit(x,y,state.sel)
     const hero=box(result,'labHero')
     const eq=fitFormula(fit)
     const head=box(hero,'labHead');el(head,'small','',t(state.sel));copyButton(head,eq.plain)
     formula(hero,eq.tex)
     const eqfield=hero.querySelector('math-field')
     if(eqfield){
      eqfield.style.width='max-content'
      eqfield.style.minWidth='100%'
     }
     const coefficients=el(hero,'details','fitCoefficients')
     el(coefficients,'summary','',T('Coefficients','Գործակիցներ'))
     fit.coef.forEach((v,i)=>{
      const row=box(coefficients,'labHead')
      el(row,'span','','a'+i+' = '+fmt(v,14))
      copyButton(row,v,'⧉')
     })
     const score=box(hero,'labHead')
     el(score,'b','','R² = '+fmt(fit.r2,7));el(score,'span','','RMSE = '+fmt(fit.rmse,7))
     if(predict.value.trim()){
      try{
       const v=P.number(predict.value),a=fit.predict(v)
       P.check(!fit.logarithmic||v>0,'positiveX');P.check(Number.isFinite(a))
       const row=box(hero,'labHead');el(row,'b','','ŷ('+fmt(v)+') = '+fmt(a));copyButton(row,a)
       if(v<desc.lo||v>desc.hi)info(hero,T('Outside the observed X range.','Դիտարկված X արժեքների միջակայքից դուրս է։'))
      }catch(e){warning(warn,e)}
     }
     if(fit.transform)info(hero,T('Fit minimizes errors in ln Y. Scores use the original Y values.','Մոդելը նվազեցնում է ln Y-ի սխալների քառակուսիների գումարը։ Ցուցանիշները հաշվվում են սկզբնական Y-ով։'))
     if(x.length===fit.degree+1)info(hero,T('Just enough points to interpolate. Check predictions on new data.','Կետերի քանակը բավարար է միայն ինտերպոլման համար։ Կանխատեսումը ստուգիր նոր տվյալներով։'))
    }
    const views=isFit?['fit','residuals']:kind==='weights'?['weighted','ecdf']:kind==='pair'?['scatter','hist','ecdf','box']:['hist','ecdf','box']
    const frame=box(result,'labCard')
    if(!views.includes(state.tab))state.tab=views[0]
    if(views.length>3)select(frame,'chartType',views,state.tab,draw)
    else buttons(frame,views,state.tab,draw)
    const g=chart(box(frame,'labPlot'))
    function draw(v){
     state.tab=v
     let opts={title:t(v),type:v,domain:domain(x),min:0,max:1.06,yname:'y'}
     if(v==='hist'||v==='weighted'){
      const pts=v==='hist'?d.hist:d.counts
      let dx=d.dx
      if(v==='weighted'&&pts.length>1)dx=.8*Math.min(...pts.slice(1).map(([a],i)=>a-pts[i][0]))
      opts={...opts,points:pts,dx,max:Math.max(...pts.map(a=>a[1]))*1.15,domain:[pts[0][0]-.65*dx,pts[pts.length-1][0]+.65*dx],yname:v==='hist'?'n':'p'}
     }else if(v==='ecdf'){opts.points=d.cdf;opts.yname='F(x)'}
     else if(v==='box'){opts.desc=desc;opts.data=d.a}
     else{
      const yy=v==='residuals'?fit.residual:y
      const [min,max]=domain(v==='residuals'?[...yy,0]:yy,.14)
      opts={...opts,type:'scatter',min,max,points:x.map((u,i)=>[u,yy[i]]),slope:v==='residuals'?0:desc.slope,intercept:v==='residuals'?0:desc.intercept,fit:v==='fit'?fit.predict:null,yname:v==='residuals'?'ε':'y'}
     }
     g.set(opts)
    }
    draw(state.tab)
    const rows=(obj,keys)=>keys.filter(key=>Object.hasOwn(obj,key)).map(key=>{
     let v=obj[key],extra=key.endsWith('Moment')?' · k = '+k:key==='percentile'?' · '+p+'%':key==='ci'?' · '+(state.level||95)+'%':''
     let str=Array.isArray(v)?v.length?v.map(a=>fmt(a)).join(', '):t('noMode'):fmt(v)
     return [t(key)+extra,str,Array.isArray(v)&&v.length?v.join(', '):typeof v==='number'&&isFinite(v)?String(v):str]
    })
    if(isFit){
     panel(result,groups.scores,rows(fit,['r2','adjusted','rmse','mae','sse']))
     const cmp=box(result,'labCard')
     el(cmp,'strong','',T('Compare models','Համեմատել մոդելները'))
     info(cmp,T('Training data only. Tap a row to switch. A high R² alone does not establish predictive accuracy.','Հաշվարկը նույն տվյալներով է։ Հպվիր տողին՝ մոդելը փոխելու համար։ Բարձր R²-ը դեռ չի երաշխավորում ճշգրիտ կանխատեսում։'))
     const lines=['Model\tR²\tRMSE']
     const head=box(cmp,'compare');for(let a of [T('Model','Մոդել'),'R²','RMSE'])el(head,'small','',a)
     for(const opt of Regression.kinds){
      try{
       const r=opt===state.sel?fit:Regression.fit(x,y,opt)
       const b=btn(cmp,'',()=>change(opt,true),'compare'+(opt===state.sel?' picked':''))
       for(const v of [t(opt),fmt(r.r2,5),fmt(r.rmse,5)])el(b,'span','',v)
       lines.push([t(opt),fmt(r.r2),fmt(r.rmse)].join('\t'))
      }catch(e){}
     }
     copyButton(cmp,lines.join('\n'),t('copyAll'))
     const table=['x\ty\tŷ\ty-ŷ',...x.map((v,i)=>[v,y[i],fmt(fit.predict(v),14),fmt(fit.residual[i],14)].join('\t'))]
     copyButton(cmp,table.join('\n'),T('Copy residuals','Պատճենել մնացորդները'))
     return
    }
    if(kind==='pair')panel(result,groups.paired,rows(desc,['meanY','varY','cov','sampleCov','pearson','spearman','slope','intercept','r2']))
    panel(result,groups.summary,rows(desc,['n','mean','median','modes','variance','sd','sampleVar','sampleSD','se','ci','sum','sumSq','geomMean','harmMean','rms']))
    if(desc.ci)info(result,T('The t interval assumes independent observations and is exact for a normal population.','Միջինի t միջակայքը ենթադրում է անկախ դիտարկումներ և ճշգրիտ է նորմալ համակցության դեպքում։'))
    panel(result,groups.moments,rows(desc,['rawMoment','centralMoment','standardMoment','skew','kurt','excess']))
    panel(result,groups.spread,rows(desc,['lo','hi','range','q1','q3','iqr','percentile','outliers','meanDev','mad','cv']))
    info(result,T('— means undefined. Empirical moments use divisor n. Quartiles use linear interpolation. For probability weights, quantiles use the inverse CDF.','«—» նշանակում է՝ սահմանված չէ։ Էմպիրիկ մոմենտների բաժանարարը n է։ Քառորդականները հաշվվում են գծային միջարկմամբ, իսկ հավանականությունների դեպքում՝ հակադարձ բաշխման ֆունկցիայով։'))
   }catch(e){warning(warn,e)}
  }
  compute()
 }
 function fitFormula(f){
  const coeff=v=>fmt(v,9)
  let plain
  if(f.kind.startsWith('poly')){
   let terms=[]
   for(let j=f.degree;j>=0;j--){
    const a=f.coef[j]
    if(a===0||Math.abs(a)*Math.max(1,Math.abs(f.model.center)+f.model.scale)**j<1e-13*Math.max(...f.model.b.map(Math.abs)))continue
    terms.push((a<0?' - ':terms.length?' + ':'')+coeff(Math.abs(a))+(j?'*x'+(j===1?'':'^'+j):''))
   }
   plain=terms.join('').trim()||'0'
  }else{
   const [a,b]=f.coef
   plain=f.kind==='logFit'?coeff(a)+(b<0?' - ':' + ')+coeff(Math.abs(b))+'*ln(x)':f.kind==='powerFit'?coeff(a)+'*x^('+coeff(b)+')':coeff(a)+'*exp('+coeff(b)+'*x)'
  }
  const tex='\\hat y='+plain.replace(/([\d.]+)e([+\-]?\d+)/g,'$1\\cdot10^{$2}').replace(/\*exp/g,'\\,\\exp').replace(/\*ln/g,'\\,\\ln').replace(/\^\(([^)]+)\)/g,'^{$1}').replaceAll('*','\\,')
  return {tex,plain}
 }
 function build(){
  if(plot){plot.close();plot=null}
  root.replaceChildren()
  if(active==='counting')counting()
  if(active==='distributions')dist()
  if(active==='statistics'||active==='regression')dataView(active==='regression')
 }
 function open(m,op){
  root=$('lab');active=isLab(m)?m:null
  document.body.classList.toggle('labOpen',!!active)
  if(!active){if(plot)plot.close();plot=null;root.replaceChildren();return false}
  state=cache[m]??=fresh(m)
  if(op)change(op);else build()
  return true
 }
 function example(){
  if(!active)return false
  if(active==='counting'){
   state.values={}
   countRows.find(a=>a[0]===state.sel)[4].forEach((v,i)=>state.values['arg'+i]=String(v))
  }else if(active==='distributions'){
   const [specs,[a,b]]=distSpecs[state.sel]
   state.values={a:String(a),b:String(b),q:'.95'}
   specs.forEach(([_,v],i)=>state.values['p'+i]=String(v))
  }else{
   state.values=active==='regression'||state.sel==='pair'?{x:'1, 2, 3, 4, 5, 6, 7, 8',y:'2, 4, 8, 13, 21, 28, 39, 50'}:
     state.sel==='raw'?{x:'2, 3, 3, 4, 6, 7, 8, 8, 8, 10, 14'}:
     {x:'0, 1, 2, 3',y:state.sel==='weights'?'0.1, 0.4, 0.3, 0.2':'1, 4, 3, 2'}
  }
  build();return true
 }
 function guides(){
  const group=(key,op)=>[t(key),t(op),t(op),op,key]
  return [...Object.keys(distSpecs).map(k=>group(k,'distributions')),...Regression.kinds.map(k=>group(k,'regression')),
    ...['raw','freq','weights','pair'].map(k=>group(k,'statistics')),...countRows.map(([id,en,hy])=>[T(en,hy),en,hy,'counting',id])]
 }
 return {isLab,open,example,guides,translate:()=>{if(active)build()}}
})()
dictionary.integerBounds=['Use integer cutoffs for a discrete distribution.','Դիսկրետ բաշխման համար սահմանները պետք է ամբողջ թվեր լինեն։']
dictionary.momentRange=['Moment order must be an integer from 0 to 20.','Մոմենտի կարգը պետք է ամբողջ թիվ լինի՝ 0-ից 20։']
dictionary.binsRange=['Use 1–100 bins or leave the field blank.','Ընտրիր 1–100 սյուն կամ դաշտը թող դատարկ։']
