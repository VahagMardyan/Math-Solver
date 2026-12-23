const groups=[
 ['Arithmetic','Թվաբանական գործողություններ',[
 ['mul','A × B','A × B'],['reverse','B × A','B × A'],['add','A + B','A + B'],['sub','A − B','A − B'],
 ['trans','Transpose · Aᵀ','Տրանսպոնացում · Aᵀ'],['scale','Scalar · kA','Բազմապատկում թվով · kA'],['divide','A / k','A / k'],['power','Power · Aⁿ','Աստիճան · Aⁿ'],
 ['had','Elementwise · A ⊙ B','Տարր առ տարր · A ⊙ B'],['kron','Kronecker · A ⊗ B','Կրոնեկերի արտադրյալ · A ⊗ B'],['comm','AB − BA','AB − BA'],['squareEach','Square each entry','Տարրերի քառակուսիները']]],
 ['Matrix properties','Մատրիցի բնութագրեր',[
 ['det','Determinant','Դետերմինանտ'],['inv','Inverse · A⁻¹','Հակադարձ մատրից · A⁻¹'],['pinv','Pseudoinverse · A⁺','Կեղծ հակադարձ մատրից · A⁺'],['rank','Rank','Ռանգ'],['trace','Trace','Հետք'],['minor','Minor · Mᵢⱼ','Մինոր · Mᵢⱼ'],['cofactor','Cofactor matrix','Հանրահաշվական լրացումներ'],['adj','Adjugate','Կից մատրից'],['gram','Gram · AᵀA','Գրամի մատրից · AᵀA'],['expM','Matrix exponential · exp(A)','Մատրիցային էքսպոնենտ · exp(A)']]],
 ['Linear systems & spaces','Համակարգեր և տարածություններ',[
 ['solveAX','Solve AX = B','Լուծել AX = B'],['least','Least squares · AX ≈ B','Փոքրագույն քառակուսիներ · AX ≈ B'],['ref','Row echelon form','Աստիճանաձև տեսք'],['rref','Reduced row echelon form','Բերված աստիճանաձև տեսք'],['null','Null space','Միջուկ'],['nullity','Nullity','Միջուկի չափողականություն'],['column','Column space','Սյուների տարածություն'],['row','Row space','Տողերի տարածություն']]],
 ['Spectrum & factorizations','Սպեկտր և վերլուծություններ',[
 ['eigen','Eigenvalues','Սեփական արժեքներ'],['vectors','Eigenvalues & eigenvectors','Սեփական արժեքներ և վեկտորներ'],['char','Characteristic polynomial','Բնութագրիչ բազմանդամ'],['diag','Diagonalize · A = PDP⁻¹','Անկյունագծում · A = PDP⁻¹'],['lu','LU · PA = LU','LU · PA = LU'],['qr','QR · A = QR','QR · A = QR'],['chol','Cholesky · A = LLᴴ','Խոլեցկու մեթոդ · A = LLᴴ'],['svd','SVD · A = UΣVᴴ','SVD · A = UΣVᴴ'],['singular','Singular values','Սինգուլյար արժեքներ']]],
 ['Vectors & norms','Վեկտորներ և նորմեր',[
 ['dot','Dot product','Սկալյար արտադրյալ'],['cross','Cross product','Վեկտորական արտադրյալ'],['frob','Frobenius norm','Ֆրոբենիուսի նորմ'],['one','1-norm','1-նորմ'],['inf','∞-norm','∞-նորմ']]],
 ['Row & column operations','Տողերի և սյուների ձևափոխում',[
 ['rowSwap','Swap rows · Rᵢ ↔ Rⱼ','Փոխել տողերը · Rᵢ ↔ Rⱼ'],['rowScale','Scale row · Rᵢ ← kRᵢ','Բազմապատկել տողը · Rᵢ ← kRᵢ'],['rowAdd','Add rows · Rᵢ ← Rᵢ + kRⱼ','Գումարել տողերը · Rᵢ ← Rᵢ + kRⱼ'],
 ['colSwap','Swap columns · Cᵢ ↔ Cⱼ','Փոխել սյուները · Cᵢ ↔ Cⱼ'],['colScale','Scale column · Cᵢ ← kCᵢ','Բազմապատկել սյունը · Cᵢ ← kCᵢ'],['colAdd','Add columns · Cᵢ ← Cᵢ + kCⱼ','Գումարել սյուները · Cᵢ ← Cᵢ + kCⱼ']]],
 ['Layout & sums','Կառուցվածք և գումարներ',[
 ['join','Join horizontally · [A B]','Միացնել կողք կողքի · [A B]'],['stack','Stack vertically','Միացնել իրար տակ'],['diagonal','Main diagonal','Գլխավոր անկյունագիծ'],['rowSum','Row sums','Տողերի գումարներ'],['colSum','Column sums','Սյուների գումարներ'],['sumAll','Sum of all entries','Բոլոր տարրերի գումար']]]
]
Object.assign(dictionary,{
matrix:['Matrices','Մատրիցներ'],identity:['Identity','Միավոր'],zeros:['Zeros','Զրոներ'],fill:['Fill','Լրացնել'],random:['Random','Պատահական'],ones:['Ones','Մեկեր'],swap:['Swap','Փոխել տեղերը'],nextCell:['Next cell','Հաջորդը'],rows:['Rows','Տողեր'],cols:['Columns','Սյուներ'],cellError:['Check this entry','Ստուգիր այս վանդակը'],square:['A must be square.','A-ն պետք է քառակուսի լինի։'],same:['A and B must have the same dimensions.','A-ի և B-ի չափերը պետք է համընկնեն։'],productError:['Columns of A must equal rows of B.','A-ի սյուների քանակը պետք է հավասար լինի B-ի տողերի քանակին։'],reverseError:['Columns of B must equal rows of A.','B-ի սյուների քանակը պետք է հավասար լինի A-ի տողերի քանակին։'],rowsError:['Both matrices need the same number of rows.','Տողերի քանակները պետք է համընկնեն։'],colsError:['Both matrices need the same number of columns.','Սյուների քանակները պետք է համընկնեն։'],zeroError:['Cannot divide by zero.','Զրոյի վրա բաժանել հնարավոր չէ։'],powError:['Use an integer from −100 to 100.','Ընտրիր ամբողջ թիվ −100-ից 100 միջակայքում։'],large:['Kronecker product exceeds 576 entries.','Կրոնեկերի արտադրյալը գերազանցում է 576 տարրը։'],vectorError:['Use two row or column vectors of equal length. Cross product requires length 3.','Ընտրիր հավասար երկարության երկու վեկտոր։ Վեկտորական արտադրյալի համար պետք է 3 բաղադրիչ։'],singularError:['A has no inverse.','A-ն հակադարձ մատրից չունի։'],cholError:['Use a positive definite Hermitian matrix.','Ընտրիր դրական որոշյալ հերմիտյան մատրից։'],diagError:['Could not diagonalize this matrix.','Չհաջողվեց անկյունագծել մատրիցը։'],matrixFail:['Could not compute this operation exactly.','Չհաջողվեց ճշգրիտ հաշվարկել։'],indexError:['Select a valid row and column.','Ընտրիր գոյություն ունեցող տող և սյուն։'],inconsistent:['AX = B has no exact solution. Try least squares.','AX = B համակարգը լուծում չունի։ Փորձիր փոքրագույն քառակուսիների մեթոդը։'],zeroMatrix:['The reduced factorization has no nonzero components.','Վերլուծությունը ոչ զրոյական բաղադրիչներ չունի։'],
residual:['Residual norm','Մնացորդի նորմ'],nullityNote:['Nullity','Միջուկի չափողականություն'],pivots:['Pivot columns (from 1)','Հենակետային սյուներ՝ սկսած 1-ից'],signed:['Cofactor','Հանրահաշվական լրացում'],freeParams:['Free parameters','Ազատ պարամետրեր'],basisNote:['Basis vectors are columns.','Բազիսի վեկտորները գրված են սյուներով։'],zeroSpace:['Only the zero vector. The basis is empty.','Միայն զրոյական վեկտորը։ Բազիսը դատարկ է։'],multiplicity:['Repeated according to algebraic multiplicity.','Հաշվի է առնված հանրահաշվական պատիկությունը։'],eigBasis:['Eigenvalue and basis columns','Սեփական արժեք և բազիսի սյուներ'],part:['Factor','Բաղադրիչ'],reuse:['Use result','Օգտագործել արդյունքը'],singleA:['Uses A','Օգտագործվում է A-ն'],pairAB:['Uses A and B','Օգտագործվում են A-ն և B-ն']
})
const binaryOps='mul reverse add sub had kron comm solveAX least join stack dot cross'.split(' ')
const defaults=()=>({A:[['1','2'],['3','4']],B:[['2','0'],['1','3']],scalar:'2',op:'mul',active:'A',i:1,j:2})
let mx={...defaults(),A:[['',''],['','']],B:[['',''],['','']],scalar:''}
function mxSetup(reset=false){
 if(reset){
  const op=mx.op;mx=defaults();mx.op=op
  if(['cross','dot'].includes(op)){mx.A=[['1'],['2'],['3']];mx.B=[['4'],['5'],['6']]}
  if(['svd','expM','diag','vectors'].includes(op))mx.A=[['2','1'],['1','2']]
  if(op==='chol')mx.A=[['4','2'],['2','5']]
  if(['solveAX','least'].includes(op))mx.B=[['5'],['11']]
 }
 if(mode()!=='matrix')mx.op=mode()
 if(!binaryOps.includes(mx.op))mx.active='A'
 mxDraw()
}
function mxDraw(){
 const root=$('config'),e=$('expr'),a=$('extra')
 for(const box of [root,e,a])box.replaceChildren()
 const op=node('select',root);op.id='mxOp'
 for(const [en,hy,items] of groups){
  const g=node('optgroup',op);g.label=lang==='en'?en:hy
  for(const [id,name,arm] of items)g.append(new Option(lang==='en'?name:arm,id))
 }
 op.value=mx.op
 op.onchange=()=>{invalidate();mx.op=op.value;$('mode').value='matrix';mxSetup()}
 function button(parent,title,fn,id){
  const b=node('button',parent,title);b.onclick=fn;if(id)b.id=id;return b
 }
 const tabs=node('div',root);tabs.className='row mxTabs'
 for(let name of ['A','B']){
  let M=mx[name]
  const b=button(tabs,name+'  '+M.length+'×'+M[0].length,()=>{mx.active=name;mxDraw()},'mx'+name)
  b.classList.toggle('chosen',name===mx.active)
 }
 button(tabs,'A ⇄ B',()=>{invalidate();[mx.A,mx.B]=[mx.B,mx.A];mxDraw()},'swap').title=t('swap')
 const name=mx.active,M=mx[name],r=M.length,c=M[0].length
 function replace(rows,cols,fn){
  invalidate();mx[name]=Array.from({length:rows},(_,i)=>Array.from({length:cols},(_,j)=>fn(i,j)));mxDraw()
 }
 const tools=node('div',root);tools.className='row mxTools'
 function count(parent,max,val,fn,id,desc){
  const sel=node('select',parent);sel.id=id;sel.setAttribute('aria-label',desc)
  for(let i=1;i<=max;i++)sel.add(new Option(i,i))
  sel.value=val;sel.onchange=()=>fn(+sel.value);return sel
 }
 node('b',tools,name)
 const keep=(i,j)=>M[i]?.[j]??''
 count(tools,12,r,n=>replace(n,c,keep),'mxRows',t('rows'))
 node('span',tools,'×')
 count(tools,12,c,n=>replace(r,n,keep),'mxCols',t('cols'))
 const fill=node('select',tools);fill.id='mxFill'
 for(let k of ['fill','clear','zeros','ones','identity','random'])fill.add(new Option(t(k),k))
 fill.onchange=()=>{
  const k=fill.value
  if(k==='fill')return
  replace(r,k==='identity'?r:c,(i,j)=>k==='clear'?'':k==='random'?String(Math.floor(Math.random()*10)):k==='identity'?String(+(i===j)):k==='zeros'?'0':'1')
 }
 e.className='matrix';e.style.gridTemplateColumns='repeat('+c+',minmax(65px,1fr))'
 const cells=[]
 for(let i=0;i<r;i++)for(let j=0;j<c;j++){
  const f=math(e,M[i][j]);cells.push(f)
  f.setAttribute('aria-label',name+' '+(i+1)+', '+(j+1))
  f.addEventListener('input',()=>M[i][j]=f.value)
  f.addEventListener('focus',()=>{field=f})
 }
 field=cells[0]
 const row=node('div',a);row.className='row mxBottom'
 node('small',row,t(binaryOps.includes(mx.op)?'pairAB':'singleA'))
 button(row,t('nextCell')+' ›',()=>{const f=cells[(cells.indexOf(field)+1)%cells.length];f.focus();f.select()},'mxNext')
 if(['scale','divide','power','rowScale','colScale','rowAdd','colAdd'].includes(mx.op)){
  const bar=node('div',a);bar.className='row';node('b',bar,mx.op==='power'?'n':'k')
  const f=math(bar,mx.scalar);f.id='mxK';f.addEventListener('input',()=>mx.scalar=f.value)
 }
 if(mx.op==='minor'||/^(row|col)(Swap|Scale|Add)$/.test(mx.op)){
  const bar=node('div',a);bar.className='row'
  const dim=mx.op.startsWith('row')?mx.A.length:mx.A[0].length
  for(let [key,max] of [['i',mx.op==='minor'?mx.A.length:dim],['j',dim]]){
   if(key==='j'&&mx.op.endsWith('Scale'))continue
   mx[key]=Math.min(mx[key],max);node('b',bar,key)
   count(bar,max,mx[key],v=>{invalidate();mx[key]=v},'mx'+key,key)
  }
 }
}
function mxResult(d){
 const box=$('answer')
 if(d.cell)node('div',box,d.cell)
 const part={lu:'U',qr:'Q',diag:'D',svd:'Σ',chol:'L',solveAX:'X',least:'X'}[mx.op]
 if(d.shape)box.prepend(Object.assign(document.createElement('small'),{textContent:(part?part+' · ':'')+d.shape.join(' × ')}))
 if(d.reuse){
  const row=node('div',$('notes'));row.className='row mxReuse';node('small',row,t('reuse'))
  for(const key of ['A','B']){
   const b=node('button',row,'→ '+key);b.id='use'+key
   b.onclick=()=>{mx[key]=d.reuse.map(r=>r.slice());mx.active=key;invalidate();mxDraw();$('panel').scrollIntoView({block:'nearest'})}
  }
 }
}
