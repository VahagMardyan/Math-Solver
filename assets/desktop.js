const desktop=['127.0.0.1','localhost'].includes(location.hostname)
Object.assign(dictionary,{
 helper:['Function guide · F1','Ֆունկցիաների ուղեցույց · F1'],screenPad:['On-screen keyboard','Էկրանի ստեղնաշար'],
 helpText:['Click to insert at the cursor. Mode examples open that mode. Enter calculates. Tab moves between fields. Ctrl+A selects the entire field.','Սեղմիր՝ կուրսորի տեղում ավելացնելու համար։ Բաժնի օրինակն ընտրելիս բացվում է այդ բաժինը։ Enter՝ հաշվել, Tab՝ հաջորդ դաշտ, Ctrl+A՝ ընտրել ամբողջ դաշտը։'],
 lookup:['Search functions or examples','Որոնել ֆունկցիա կամ օրինակ'],emptyGuide:['No matches','Ոչինչ չի գտնվել']
})
const examples=[
 ['6!','Factorial','Ֆակտորիալ'],['!6','Subfactorial','Սուբֆակտորիալ'],['9!!','Double factorial','Կրկնակի ֆակտորիալ'],['multifact(10,3)','Multifactorial','Բազմակի ֆակտորիալ'],['perm(8,3)','Arrangements','Կարգավորություններ'],['comb(8,3)','Combinations','Զուգորդություններ'],
 ['mean(2,4,6)','Arithmetic mean','Միջին թվաբանական'],['median(2,4,6)','Median','Մեդիան'],['variance(2,4,6)','Population variance','Համակցության դիսպերսիա'],['stdev(2,4,6)','Population SD','Համակցության ստանդարտ շեղում'],['samplevar(2,4,6)','Sample variance','Ուղղված ընտրանքային դիսպերսիա'],['samplesd(2,4,6)','Sample SD','Ընտրանքային ստանդարտ շեղում'],
 ['x^2+5<=9;x<=1','System of inequalities','Անհավասարումների համակարգ','system'],['-2<x<=1','Chained inequality','Կրկնակի անհավասարում','solve'],
 ['sin(pi/2)','Sine in radians','Սինուս՝ ռադիաններով'],['cos(60)','Cosine in degrees','Կոսինուս՝ աստիճաններով'],
 ['tan(x)','Tangent','Տանգենս'],['cot(x)','Cotangent','Կոտանգենս'],['asin(1/2)','Arcsine','Արկսինուս'],['acos(0)','Arccosine','Արկկոսինուս'],['atan(1)','Arctangent','Արկտանգենս'],
 ['sqrt(x^2+1)','Square root','Քառակուսի արմատ'],['(x+1)^(1/3)','Fractional power','Կոտորակային աստիճան'],['(a+b)/(c-d)','Fraction','Կոտորակ'],
 ['ln(x)','Natural logarithm','Բնական լոգարիթմ'],['log(8,2)','Logarithm of 8 to base 2','8-ի լոգարիթմը 2 հիմքով'],['exp(x)','Exponential','Ցուցչային ֆունկցիա'],['abs(-3)','Absolute value or modulus','Բացարձակ արժեք կամ մոդուլ'],
 ['sinh(x)','Hyperbolic sine','Հիպերբոլական սինուս'],['cosh(x)','Hyperbolic cosine','Հիպերբոլական կոսինուս'],['tanh(x)','Hyperbolic tangent','Հիպերբոլական տանգենս'],
 ['re(3+4i)','Real part','Իրական մաս'],['im(3+4i)','Imaginary part','Կեղծ մաս'],['conj(3+4i)','Complex conjugate','Համալուծ թիվ'],['arg(1+i)','Argument in RAD or DEG','Արգումենտ՝ RAD կամ DEG'],
 ['letterE','Variable e (not Euler’s constant)','e փոփոխական'],['letterI','Variable i','i փոփոխական'],['letterPi','Variable π','π փոփոխական'],
 ['pi','Constant π','π հաստատուն'],['e','Euler’s number','Էյլերի թիվ'],['i','Imaginary unit','Կեղծ միավոր'],['inf','Infinity for limits','Անվերջություն՝ սահմանների համար'],['alpha+beta','Greek letters α + β','Հունական տառեր α + β'],
 ['x^2-5x+6=0','Equation','Հավասարում','solve'],['x^2<=9','Inequality','Անհավասարում','solve'],['x+y+z=6;x*y=2;z=3','System · separate equations with ;','Համակարգ · բաժանիր ; նշանով','system'],
 ['cos(x)=x','Numerical fallback','Մոտավոր լուծում','solve'],['(3+4i)/(1-i)','Complex arithmetic','Կոմպլեքս թվաբանություն','complex'],
 ['x^3-1','Factor','Վերլուծել արտադրիչների','factor'],['(x+y)^3','Expand','Բացել փակագծերը','expand'],['sin(x)^2+cos(x)^2','Trig simplification','Եռանկյունաչափական պարզեցում','trig'],
 ['x^6+sin(x)','Derivative · choose order above','Ածանցյալ · ընտրիր կարգը','diff'],['x+y','Integral · choose bounds below','Ինտեգրալ · նշիր սահմանները','integral'],['sin(x)/x','Limit · x → 0','Սահման · x → 0','limit'],
 ["y''+y=0",'Differential equation','Դիֆերենցիալ հավասարում','ode'],['x*sin(x)','Interactive graph','Ինտերակտիվ գրաֆիկ','graph']
]
function insertText(f,str){
 const start=f.selectionStart,end=f.selectionEnd
 f.setRangeText(str,start,end,'end')
 f.dispatchEvent(new Event('input'))
}
function nativeField(parent,value){
 const f=node('input',parent);f.className='typed';f.spellcheck=false;f.autocomplete='off'
 f.value=value.replace(/\\(sin|cos|tan|sqrt|ln|exp)/g,'$1')
 f.onfocus=()=>field=f
 f.oninput=invalidate
 f.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!busy)$('go').click()}}
 f.insert=v=>insertText(f,v)
 return f
}
function rawKey(k){
 field.focus()
 let a=field.selectionStart,b=field.selectionEnd
 if(k==='AC'){field.select();insertText(field,'');return}
 if(k==='⌫'){field.setSelectionRange(a===b?Math.max(0,a-1):a,b);insertText(field,'');return}
 if('←→↑↓'.includes(k)){
  const p=Math.max(0,k==='←'?a-1:k==='→'?b+1:k==='↑'?0:field.value.length)
  field.setSelectionRange(p,p);return
 }
 const keys={'!n':'!','nPk':'perm()','nCk':'comb()','n!ₖ':'multifact()','a/b':'/','√':'sqrt()','∛':'^(1/3)','ⁿ√':'^(1/)','xⁿ':'^','x²':'^2','π':'pi','∞':'inf','−':'-','×':'*','÷':'/','≤':'<=','≥':'>=','ⅈ':'i','y′':"y'",'y″':"y''"}
 const text=keys[k]??(/^[a-z]{2,}$/.test(k)?k+'()':k)
 insertText(field,text)
 if(text.endsWith('()')||k==='ⁿ√')field.setSelectionRange(a+text.length-1,a+text.length-1)
}
function showGuide(open){
 $('helper').hidden=!open
 document.body.classList.toggle('hasGuide',open)
}
function guide(){
 if(!desktop)return
 $('searchHelp').placeholder=t('lookup')
 const q=$('searchHelp').value.trim().toLowerCase(),box=$('guide')
 box.replaceChildren()
 const all=examples.concat(Lab.guides(),groups.flatMap(g=>g[2].map(([id,en,hy])=>[lang==='en'?en:hy,'Matrices · open operation','Մատրիցներ · բացել գործողությունը','matrix',id])))
 for(const [code,en,hy,m,op] of all){
  if(![code,en,hy,m,op].join(' ').toLowerCase().includes(q))continue
  const b=node('button',box)
  node('code',b,code);node('small',b,(m?'↗ ':'')+(lang==='en'?en:hy))
  b.onclick=()=>{
   if(m){
    if(Lab.isLab(m)){
     $('mode').value=m;setup(true);Lab.open(m,op)
     if(innerWidth<960)showGuide(false)
     return
    }
    if(op)mx.op=op
    $('mode').value=m;setup(true)
    if(!op){field.value=code;field.dispatchEvent(new Event('input'))}
   }else {if(Lab.isLab(mode())){$('mode').value='calc';setup()}insertText(field,code)}
   if(innerWidth<960)showGuide(false)
   field.focus()
  }
 }
 if(!box.children.length)label(box,'emptyGuide')
}
function initDesk(){
 if(!desktop)return
 document.body.classList.add('desktop')
 $('deskTools').hidden=false
 $('helpToggle').onclick=()=>showGuide($('helper').hidden)
 $('closeHelp').onclick=()=>showGuide(false)
 $('padToggle').onclick=()=>document.body.classList.toggle('showPad')
 $('searchHelp').oninput=guide
 document.addEventListener('keydown',e=>{
  if(e.key==='F1'){e.preventDefault();showGuide(true);$('searchHelp').focus()}
  if(e.key==='Escape'&&!$('helper').hidden){showGuide(false);field.focus()}
 })
 showGuide(innerWidth>=960)
 field.focus();field.select()
}
