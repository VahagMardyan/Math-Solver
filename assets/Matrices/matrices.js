import { $, node } from '../UI/dom.js'
import { matrixFormulas } from './formulas.js'
const groups = [
  ["matrixGroup.arithmetic",["mul","reverse","add","sub","trans","scale","divide","power","had","kron","comm","squareEach"]],
  ["matrixGroup.matrixProperties",["det","inv","pinv","rank","trace","minor","cofactor","adj","gram","expM"]],
  ["matrixGroup.linearSystemsSpaces",["solveAX","least","ref","rref","null","nullity","column","row"]],
  ["matrixGroup.spectrumFactorizations",["eigen","vectors","char","diag","lu","qr","chol","svd","singular"]],
  ["matrixGroup.vectorsNorms",["dot","cross","frob","one","inf"]],
  ["matrixGroup.rowColumnOperations",["rowSwap","rowScale","rowAdd","colSwap","colScale","colAdd"]],
  ["matrixGroup.layoutSums",["join","stack","diagonal","rowSum","colSum","sumAll"]]
]
const binaryOps='mul reverse add sub had kron comm solveAX least join stack dot cross'.split(' ')
const defaults=()=>({A:[['1','2'],['3','4']],B:[['2','0'],['1','3']],scalar:'2',op:'mul',active:'A',i:1,j:2})
export class MatrixEditor {
  constructor(editor, t) {
    this.editor = editor
    this.t = t
    this.state = {...defaults(),A:[['',''],['','']],B:[['',''],['','']],scalar:''}
  }
  guides() {
    return groups.flatMap(([, ids]) => ids.map(id =>
      [this.t('matrix.' + id), 'guide.matrix', 'matrix', id, [matrixFormulas[id]]]))
  }
  setup(mode, reset = false) {
   let mx = this.state
   if(reset){
    const op=mx.op;mx = this.state = defaults();mx.op=op
    if(['cross','dot'].includes(op)){mx.A=[['1'],['2'],['3']];mx.B=[['4'],['5'],['6']]}
    if(['svd','expM','diag','vectors'].includes(op))mx.A=[['2','1'],['1','2']]
    if(op==='chol')mx.A=[['4','2'],['2','5']]
    if(['solveAX','least'].includes(op))mx.B=[['5'],['11']]
   }
   if(mode!=='matrix')mx.op=mode
   if(!binaryOps.includes(mx.op))mx.active='A'
   this.draw()
  }
  draw() {
   const {state: mx, editor, t} = this
   const {invalidate} = editor
   const root=$('config'),e=$('expr'),a=$('extra')
   for(const box of [root,e,a])box.replaceChildren()
   const op=node('select',root);op.id='mxOp'
   for(const [title,items] of groups){
    const g=node('optgroup',op);g.label=t(title)
    for(const id of items)g.append(new Option(t('matrix.' + id),id))
   }
   op.value=mx.op
   op.onchange=()=>{invalidate();mx.op=op.value;$('mode').value='matrix';this.setup('matrix')}
   function button(parent,title,fn,id){
    const b=node('button',parent,title);b.onclick=fn;if(id)b.id=id;return b
   }
   const tabs=node('div',root);tabs.className='row mxTabs'
   for(let name of ['A','B']){
    let M=mx[name]
    const b=button(tabs,name+'  '+M.length+'×'+M[0].length,()=>{mx.active=name;this.draw()},'mx'+name)
    b.classList.toggle('chosen',name===mx.active)
   }
   button(tabs,'A ⇄ B',()=>{invalidate();[mx.A,mx.B]=[mx.B,mx.A];this.draw()},'swap').title=t('swap')
   const name=mx.active,M=mx[name],r=M.length,c=M[0].length
   function replace(rows,cols,fn){
    invalidate();mx[name]=Array.from({length:rows},(_,i)=>Array.from({length:cols},(_,j)=>fn(i,j)));this.draw()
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
    const f=editor.math(e,M[i][j]);cells.push(f)
    f.setAttribute('aria-label',name+' '+(i+1)+', '+(j+1))
    f.addEventListener('input',()=>M[i][j]=f.value)
    f.addEventListener('focus',()=>{editor.field=f})
   }
   editor.field=cells[0]
   const row=node('div',a);row.className='row mxBottom'
   node('small',row,t(binaryOps.includes(mx.op)?'pairAB':'singleA'))
   button(row,t('nextCell')+' ›',()=>{const f=cells[(cells.indexOf(editor.field)+1)%cells.length];f.focus();f.select()},'mxNext')
   if(['scale','divide','power','rowScale','colScale','rowAdd','colAdd'].includes(mx.op)){
    const bar=node('div',a);bar.className='row';node('b',bar,mx.op==='power'?'n':'k')
    const f=editor.math(bar,mx.scalar);f.id='mxK';f.addEventListener('input',()=>mx.scalar=f.value)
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
  result(d) {
   const {state: mx, editor, t} = this
   const {invalidate} = editor
   const box=$('answer')
   if(d.cell)node('div',box,d.cell)
   const part={lu:'U',qr:'Q',diag:'D',svd:'Σ',chol:'L',solveAX:'X',least:'X'}[mx.op]
   if(d.shape)box.prepend(Object.assign(document.createElement('small'),{textContent:(part?part+' · ':'')+d.shape.join(' × ')}))
   if(d.reuse){
    const row=node('div',$('notes'));row.className='row mxReuse';node('small',row,t('reuse'))
    for(const key of ['A','B']){
     const b=node('button',row,'→ '+key);b.id='use'+key
     b.onclick=()=>{mx[key]=d.reuse.map(r=>r.slice());mx.active=key;invalidate();this.draw();$('panel').scrollIntoView({block:'nearest'})}
    }
   }
  }
}
