Object.assign(dictionary,{
 identityEq:["Identity · true for all defined inputs","Նույնություն․ ճիշտ է որոշման տիրույթում։"],contradiction:["No solution","Լուծում չկա։"],
 letters:['Aa · Αα','Aa · Αα'],complex:['Complex numbers','Կոմպլեքս թվեր'],
 rect:['Calculate · a + bi','Հաշվել · a + bi'],mod:['Modulus · |z|','Մոդուլ · |z|'],conj:['Conjugate · z̄','Համալուծ · z̄'],phase:['Argument · arg(z)','Արգումենտ · arg(z)'],re:['Real part · Re(z)','Իրական մաս · Re(z)'],im:['Imaginary part · Im(z)','Կեղծ մաս · Im(z)'],recip:['Reciprocal · 1/z','Հակադարձ · 1/z'],polar:['Polar form · (r, θ)','Բևեռային տեսք · (r, θ)'],roots:['All nth roots','Բոլոր n-րդ արմատները'],
 polarInfo:['Modulus and argument in','Մոդուլ և արգումենտ՝'],angleInfo:['Angle in','Անկյան միավոր՝'],undefinedZ:['Undefined for this value.','Այս արժեքի համար սահմանված չէ։'],rootRange:['Choose n from 1 to 24.','Ընտրիր n-ը 1-ից 24 միջակայքում։'],
 auto:['Auto','Ավտոմատ'],exact:['Exact','Ճշգրիտ'],numeric:['Numeric ≈','Մոտավոր ≈'],realDomain:['Real numbers ℝ','Իրական թվեր ℝ'],complexDomain:['Complex numbers ℂ','Կոմպլեքս թվեր ℂ'],
 advanced:['Unknowns & initial values','Անհայտներ և սկզբնական արժեքներ'],whichVars:['Unknowns in order, e.g. x,y,z. Empty = all.','Անհայտներն ըստ հերթականության՝ x,y,z։ Դատարկ՝ բոլորը։'],guess:['Initial values in that order, e.g. 1,2,3 (optional)','Սկզբնական արժեքները նույն կարգով՝ 1,2,3 (ըստ ցանկության)'],
 localRoots:['Approximate roots found near the starting values. Other roots may exist.','Սկզբնական արժեքների մոտ գտնված մոտավոր արմատներ։ Կարող են լինել նաև ուրիշները։'],
 unknownError:['Check the unknowns. Separate distinct variables with commas.','Ստուգիր անհայտները։ Տարբեր փոփոխականներն առանձնացրու ստորակետով։'],onlyEq:['Use equations separated by semicolons.','Հավասարումները բաժանիր կետ-ստորակետով։'],ineqError:['Choose one real unknown for an inequality.','Անհավասարման համար ընտրիր մեկ իրական անհայտ։'],
 needNumbers:['For numeric solving, assign all parameters and use at least as many equations as unknowns.','Թվային լուծման համար նշիր պարամետրերի արժեքները։ Հավասարումների քանակը պետք է առնվազն հավասար լինի անհայտների քանակին։'],
 badSeed:['Enter one starting value per unknown, separated by commas.','Յուրաքանչյուր անհայտի համար գրիր մեկ սկզբնական արժեք՝ բաժանելով ստորակետով։'],
 noConvergence:['No verified root found. Try different initial values.','Արմատ չհաջողվեց հաստատել։ Փորձիր այլ սկզբնական արժեքներ։'],noExact:['Exact solution unresolved. Try Numeric.','Ճշգրիտ լուծում չգտնվեց։ Փորձիր մոտավոր ռեժիմը։'],parametric:['Some variables remain free.','Որոշ փոփոխականներ ազատ են։'],
 letterHint:['Letters are variables. Use the Symbols tab for constants e, π and the imaginary unit ⅈ.','Տառերը փոփոխականներ են։ e, π հաստատուններն ու ⅈ կեղծ միավորը «Նշաններ» բաժնում են։']
})
const abc='abcdefghijklmnopqrstuvwxyz',hellenic='αβγδεζηθικλμνξοπρστυφχψω'
let isGreek=false,caps=false
function alphaPad(){
 const box=$('keys')
 const bar=node('div',box);bar.className='alphaBar'
 function pick(parent,text,fn,on=false){
  const b=node('button',parent,text)
  b.onpointerdown=e=>e.preventDefault()
  b.onclick=fn
  if(on)b.className='active'
  return b
 }
 pick(bar,'ABC',()=>{isGreek=false;keyboard(3)},!isGreek)
 pick(bar,'ΑΒΓ',()=>{isGreek=true;keyboard(3)},isGreek)
 pick(bar,'⇪ Aa',()=>{caps=!caps;keyboard(3)},caps).id='caps'
 pick(bar,'⌫',()=>key('⌫'))
 const alphabet=isGreek?hellenic:abc
 for(const c of (caps?alphabet.toUpperCase():alphabet)){
  pick(box,c,()=>{
   field.focus()
   if(desktop)insertText(field,({e:'letterE',i:'letterI',π:'letterPi'})[c]||c)
   else field.insert('eiπ'.includes(c)?'\\mathit{'+c+'}':c)
   field.dispatchEvent(new Event('input'))
  })
 }
 for(const k of (isGreek?['=',',',';','ⅈ','←','→']:['=',',','←','→']))pick(box,k,()=>key(k)).className='op'
 label(box,'letterHint').className='alphabetTip'
}
function options(parent,id,pairs){
 const sel=node('select',parent);sel.id=id
 for(const [value,k] of pairs){
  const o=new Option(t(k),value);o.dataset.i=k;sel.add(o)
 }
 sel.onchange=invalidate
 return sel
}
function extraControls(m,c,a){
 if(m==='complex'){
  const op=options(c,'zop',['rect','mod','conj','phase','re','im','recip','polar','roots'].map(k=>[k,k]))
  const b=node('button',c,'+ ⅈ');b.onclick=()=>key('ⅈ')
  const r=node('div',a);r.className='row';r.style.display='none'
  node('b',r,'n')
  const n=node('select',r);n.id='degree'
  for(let i=1;i<=24;i++)n.add(new Option(i,i))
  n.value=2;n.onchange=invalidate
  op.onchange=()=>{invalidate();r.style.display=op.value==='roots'?'flex':'none'}
 }else if(m==='solve'||m==='system'){
  options(c,'domain',[['real','realDomain'],['complex','complexDomain']])
  const method=options(c,'method',['auto','exact','numeric'].map(k=>[k,k]))
  label(a,'ineqTip')
  const d=node('details',a),summary=node('summary',d,t('advanced'));summary.dataset.i='advanced'
  label(d,'whichVars');math(d,'').id='variables'
  label(d,'guess');math(d,'').id='seed'
  method.onchange=()=>{invalidate();if(method.value==='numeric')d.open=true}
 }
}
Object.assign(dictionary,{
 ineqTip:['Separate conditions with ; or use a chain like −2 < x ≤ 1.','Պայմաններն առանձնացրու ; նշանով կամ գրիր շղթայով՝ −2 < x ≤ 1։'],
 realOnly:['Switch to real numbers ℝ for inequalities.','Անհավասարումների համար ընտրիր իրական թվերը՝ ℝ։'],
 conditionSpan:['Condition','Պայման'],noOverlap:['No common solution.','Ընդհանուր լուծում չկա։'],
 intersect:['The result satisfies all conditions at once.','Արդյունքը բոլոր պայմանների լուծումների հատումն է։'],
 region:['All bounds apply together.','Բոլոր սահմանափակումները գործում են միաժամանակ։'],
 ineqSyntax:['Check each condition, for example x^2 <= 4; x <= 1.','Ստուգիր յուրաքանչյուր պայմանը։ Օրինակ՝ x^2 <= 4; x <= 1։'],
 allVars:['Include all variables or clear the unknowns field.','Նշիր բոլոր փոփոխականները կամ դատարկ թող անհայտների դաշտը։'],
 ineqUnsupported:['Unsupported inequality. Coupled variables require linear constraints. Periodic inequalities are not supported.','Այս անհավասարումը դեռ չի լուծվում։ Իրարից կախված փոփոխականների դեպքում պայմանները պետք է գծային լինեն։ Պարբերական անհավասարումները չեն աջակցվում։']
})
