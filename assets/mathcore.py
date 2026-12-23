import ast, json, math, re
import sympy as s

x,y,z=s.symbols('x y z',real=True)
Y=s.Function('y')(x)
latin='abcdefghijklmnopqrstuvwxyz'
greek='αβγδεζηθικλμνξοπρστυφχψω'
alphabet=latin+latin.upper()+greek+greek.upper()
letters={c:s.Symbol(c,real=True) for c in alphabet}
names=dict(letters,pi=s.pi,e=s.E,i=s.I,oo=s.oo,letterE=letters['e'],letterI=letters['i'],letterPi=letters['π'])
greek_codes=dict(zip('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega'.split(),greek))
greek_codes.update({k.capitalize():v.upper() for k,v in greek_codes.items()})
greek_codes.update(varepsilon='ε',varphi='φ',vartheta='θ',varrho='ρ',varpi='π',varsigma='σ')
functions=dict(re=s.re,im=s.im,conj=s.conjugate,arg=s.arg,sinh=s.sinh,cosh=s.cosh,tanh=s.tanh,sin=s.sin,cos=s.cos,tan=s.tan,cot=s.cot,asin=s.asin,acos=s.acos,
               atan=s.atan,sqrt=s.sqrt,ln=s.log,log=s.log,exp=s.exp,abs=s.Abs)
ops={ast.Add:lambda a,b:a+b,ast.Sub:lambda a,b:a-b,ast.Mult:lambda a,b:a*b,
     ast.Div:lambda a,b:a/b,ast.Pow:lambda a,b:a**b}


def combinatoric(name,args):
    if any(not z.is_Integer or z<0 or z>1000 for z in args):raise ValueError()
    v=list(map(int,args))
    if name in ('factorial','fact','subfact','doublefact'):
        n,=v
        if name=='subfact':return s.subfactorial(n)
        return s.Integer(math.factorial(n) if name!='doublefact' else math.prod(range(n,0,-2)))
    n,k=v
    if name=='multifact':
        if not k:raise ValueError()
        return s.Integer(math.prod(range(n,0,-k)))
    return s.Integer(math.comb(n,k) if name=='comb' else math.perm(n,k))

count_names={'factorial','fact','subfact','doublefact','multifact','comb','perm'}
summary_names={'mean','median','variance','stdev','samplevar','samplesd'}
def summary_value(name,args):
    if not args or any(v.is_real is not True or v.is_finite is not True or not v.is_number for v in args):raise ValueError()
    n=len(args)
    if name=='median':
        ordered=sorted(args,key=lambda a:a.evalf(30))
        return (ordered[(n-1)//2]+ordered[n//2])/2
    mean=sum(args)/n
    if name=='mean':return mean
    den=n-int(name in ('samplevar','samplesd'))
    if not den:raise ValueError()
    var=sum((v-mean)**2 for v in args)/den
    return s.sqrt(var) if name in ('stdev','samplesd') else var

def bangs(text):
    # Convert postfix multifactorials and prefix derangements before implicit multiplication.
    out=''
    i=0
    while i<len(text):
        if text[i]!='!':
            out+=text[i];i+=1;continue
        j=i+1
        while j<len(text) and text[j]=='!':j+=1
        step=j-i
        if not out or out[-1] in '+-*/(,':
            if step!=1:raise ValueError()
            if j<len(text) and text[j]=='(':
                out+='subfact';i=j;continue
            m=re.match(r'\d+',text[j:])
            if not m:raise ValueError()
            out+='subfact('+m[0]+')';i=j+len(m[0]);continue
        if out[-1]==')':
            depth=1;k=len(out)-1
            while k and depth:
                k-=1
                if out[k]==')':depth+=1
                elif out[k]=='(':depth-=1
            if depth:raise ValueError()
            for f in sorted(set(functions)|count_names|summary_names,key=len,reverse=True):
                if out[:k].endswith(f):k-=len(f);break
        else:
            m=re.search(r'(?:\d+\.?\d*|\.\d+)$',out)
            if not m:raise ValueError()
            k=m.start()
        out=out[:k]+'multifact('+out[k:]+','+str(step)+')'
        i=j
    return out

def plain(source):
    # Convert the editor's LaTeX subset to fully grouped arithmetic.
    source=source.replace(r'\imaginaryI','i')
    source=source.replace(r'\mathit{\pi}','letterPi')
    source=re.sub(r'\b(?:infinity|inf)\b','oo',source)
    source=re.sub(r'(?<!\\)\b([a-z]+)\b',lambda m:greek_codes.get(m[1],m[1]),source)
    def italic(m):
        return ''.join({'e':'letterE','i':'letterI','π':'letterPi'}.get(c,c) for c in m[1])
    source=re.sub(r'\\mathit\{([A-Za-zΑ-Ωα-ω]+)\}',italic,source)
    source=re.sub(r'\\mathrm\{([a-z]+)\}',r'\1',source)
    source=re.sub(r'\\(?:left|right|mleft|mright|displaystyle|,|!|;|:| )', '',source)
    source=re.sub(r'\\operatorname\{([a-z]+)\}',r'\1',source)
    source=source.replace(r"^{\prime\prime}","''").replace(r"^{\prime}","'").replace(r"\prime","'")
    source=source.replace('**','^')
    tokens=re.findall(r'\\[a-zA-Z]+|[^\s]',source)
    pos=0
    def atom():
        nonlocal pos
        t=tokens[pos]
        pos+=1
        if t=='{':
            out=''
            while tokens[pos]!='}':out+=atom()
            pos+=1
            return '('+out+')'
        if t in (r'\frac',r'\dfrac',r'\tfrac'):
            a,b=atom(),atom()
            return '(('+a+')/('+b+'))'
        if t==r'\sqrt':
            if tokens[pos]=='[':
                pos+=1
                k=''
                while tokens[pos]!=']':k+=atom()
                pos+=1
                return '(('+atom()+')^(1/('+k+')))'
            return 'sqrt('+atom()+')'
        if t.startswith('\\'):
            word=t[1:]
            if word in greek_codes:return greek_codes[word]
            if word in functions or word in count_names or word in summary_names:return word
            return dict(ne='!=',neq='!=',leqslant='<=',geqslant='>=',times='*',cdot='*',div='/',pi='pi',infty='oo',le='<=',ge='>=',
                        leq='<=',geq='>=',arcsin='asin',arccos='acos',arctan='atan')[word]
        return t
    out=''
    while pos<len(tokens):out+=atom()
    return out

def explicit_products(text,table):
    # Match whole function names before constants (exp before e) or variables.
    callable_names=set(functions)|count_names|summary_names
    words=sorted(set(table)|callable_names,key=len,reverse=True)
    pattern=re.compile(r'(?:\d+(?:\.\d*)?|\.\d+)|'+'|'.join(words)+r'|\*\*|[()+*/,-]')
    tokens=[]
    previous=None
    pos=0
    text=''.join(text.split())
    while pos<len(text):
        match=pattern.match(text,pos)
        if not match:raise ValueError('Unexpected symbol')
        token=match.group()
        numeric=token[0].isdigit() or token[0]=='.'
        if previous=='function' and token!='(':raise ValueError('Missing argument')
        if previous in ('number','value') and (numeric or token in words or token=='('):
            if numeric and previous=='number':raise ValueError('Invalid number')
            tokens.append('*')
        tokens.append(token)
        if token in callable_names:previous='function'
        elif token in table or token==')':previous='value'
        elif numeric:previous='number'
        else:previous=None
        pos=match.end()
    return ''.join(tokens)

def parse(text,ode=False,unit='rad',guards=None):
    table=names.copy()
    if ode:
        table.update(y=Y,dy=Y.diff(x),ddy=Y.diff(x,2))
        text=text.replace("y''","ddy").replace("y'","dy")
    text=text.replace('^','**').replace('π','pi').replace('∞','oo').replace('×','*').replace('÷','/').replace('−','-')
    if '!' in text:text=bangs(''.join(text.split()))
    text=explicit_products(text,table)
    def read(n):
        if isinstance(n,ast.Constant) and type(n.value) in (int,float):
            return s.Rational(str(n.value))
        if isinstance(n,ast.Name):return table[n.id]
        if isinstance(n,ast.UnaryOp) and isinstance(n.op,(ast.USub,ast.UAdd)):
            return -read(n.operand) if isinstance(n.op,ast.USub) else read(n.operand)
        if isinstance(n,ast.BinOp):
            a,b=read(n.left),read(n.right)
            if isinstance(n.op,ast.Pow) and b.is_number and abs(complex(b))>10000:raise ValueError()
            if guards is not None:
                if isinstance(n.op,ast.Div):guards.append(s.Ne(b,0))
                if isinstance(n.op,ast.Pow) and b.is_negative:guards.append(s.Ne(a,0))
                if isinstance(n.op,ast.Pow) and b.is_Rational and b.q%2==0:guards.append(a>=0)
            return ops[type(n.op)](a,b)
        if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
            name=n.func.id
            args=[read(a) for a in n.args]
            if name in count_names:return combinatoric(name,args)
            if name in summary_names:return summary_value(name,args)
            if guards is not None:
                if name=='sqrt':guards.append(args[0]>=0)
                if name in ('log','ln'):guards.append(args[0]>0)
            if unit=='deg' and name=='arg':return s.arg(*args)*180/s.pi
            if unit=='deg' and name in ('sin','cos','tan','cot','asin','acos','atan'):
                value,=args
                if name.startswith('a'):return functions[name](value)*180/s.pi
                return functions[name](value*s.pi/180)
            return functions[name](*args)
        raise ValueError()
    return read(ast.parse(text,mode='eval').body)

def relation(t,ode=False,unit='rad'):
    parts=re.split('(<=|>=|=|<|>)',t)
    if len(parts)==1:return s.Eq(parse(t,ode,unit),0,evaluate=False)
    a,op,b=parts
    return {'=':s.Eq,'<':s.Lt,'>':s.Gt,'<=':s.Le,'>=':s.Ge}[op](parse(a,ode,unit),parse(b,ode,unit),evaluate=False)

def clipboard_text(value):
    if isinstance(value,s.MatrixBase):
        return '\n'.join('\t'.join(clipboard_text(v) for v in row) for row in value.tolist())
    value=s.sympify(value)
    text=s.sstr(value).replace('**','^')
    if value.has(s.I):text=re.sub(r'\bI\b','i',text)
    return text

def solve_input(raw):
    req=json.loads(raw)
    mode=req['mode']
    unit=req.get('unit','rad')
    def expression(v):return parse(v,unit=unit)
    if mode=='matrix':return matrix_result(req,expression)
    if len(raw)>18000:raise ValueError()
    text=plain(req['text']).replace('≤','<=').replace('≥','>=').replace('≠','!=')
    notes=[]
    def note(key,*args): notes.append([key,*map(str,args)])
    suffix=''
    if mode in ('system','solve'):
        if any(c in text for c in '<>!'):return inequalities(req,text,unit)
        return equations(req,text,unit)
    if mode=='complex':
        return complex_calc(req,expression(text),unit)
    if mode=='ode':
        ans=s.dsolve(relation(text,True,unit),Y)
        note('odeInfo')
    elif mode in ('det','inv','rref'):
        A=s.Matrix([[expression(plain(v)) for v in row] for row in req['matrix']])
        if mode=='det':
            if A.shape==(2,2):note('detInfo','ad-bc='+s.latex(A[0]*A[3])+'-('+s.latex(A[1]*A[2])+')')
            ans=A.det(method='bareiss')
        elif mode=='inv':ans=A.inv()
        else:ans=A.rref()[0]
    else:
        a=expression(text)
        if mode=='graph':
            if a.free_symbols-{x}:raise ValueError()
            axes=[1,1]
            if unit=='deg':
                if any(v.has(x) for v in a.atoms(s.sin,s.cos,s.tan,s.cot)):axes[0]=60
                if any(v.has(x) for v in a.atoms(s.asin,s.acos,s.atan)):axes[1]=30
            return json.dumps(dict(result=s.latex(a),plain=clipboard_text(a),notes=[],graph=True,axes=axes))
        elif mode=='limit':
            p=expression(plain(req['param']))
            ans=s.limit(a,x,p,dir='-' if p==s.oo else '+')
            if p.is_finite:
                left=s.limit(a,x,p,dir='-')
                if left!=ans:
                    note('left',s.latex(left));note('right',s.latex(ans))
                    return json.dumps(dict(message='dne',notes=notes))
        elif mode=='diff':
            n=int(req['order'])
            if not 1<=n<=1000:raise ValueError()
            v=letters[req['variable']]
            ans=a
            for order in range(1,n+1):
                if ans!=0:
                    ans=s.diff(ans,v)
                if order<n:
                    note('step',s.latex(ans),f'{order} ({v})')
            notes.reverse()
        elif mode=='integral':
            specs=req['limits']
            if not 1<=len(specs)<=12:raise ValueError()
            ans=a
            for i,(var,lo,hi) in enumerate(specs):
                v=letters[var]
                if bool(lo)!=bool(hi):return json.dumps(dict(error='boundsError'))
                if lo:
                    l,r=expression(plain(lo)),expression(plain(hi))
                    if v in l.free_symbols|r.free_symbols:return json.dumps(dict(error='boundsError'))
                    ans=s.integrate(ans,(v,l,r))
                else:ans=s.integrate(ans,v)
                if i<len(specs)-1:
                    note('step',s.latex(ans),f'{i+1} ({var})')
            notes.reverse()
            if not specs[-1][1] and not ans.has(s.Integral):
                if len(specs)==1 and not a.free_symbols-{v}:suffix='+C'
                elif all(item==[specs[0][0],'',''] for item in specs) and not a.free_symbols-{v}:
                    suffix=''.join('+C_{%d}'%(k+1)+(s.latex(v**k) if k else '') for k in range(len(specs)))
                else:note('particular')
            elif any(not q[1] for q in specs):note('particular')
        else:ans={'calc':s.simplify,'factor':s.factor,'expand':s.expand,'trig':s.trigsimp}[mode](a)
    if ans.has(s.Integral,s.Limit,s.ConditionSet,s.Derivative):note('partial')
    if getattr(ans,'is_number',False) and ans.is_finite and not ans.is_Integer:note('approx',s.latex(ans.evalf(10)))
    return json.dumps(dict(result=s.latex(ans)+suffix,plain=clipboard_text(ans)+suffix,notes=notes))

from functools import lru_cache
@lru_cache(4)
def evaluator(expr,unit):
    import cmath
    return s.lambdify(x,parse(plain(expr),unit=unit),[{'arg':lambda v:cmath.phase(v) if v else math.nan,'re':lambda v:v.real,'im':lambda v:v.imag,'conjugate':lambda v:v.conjugate()},'math'])

def sample(expr,start,end,count,unit='rad'):
    fn=evaluator(expr,unit)
    points=[]
    for i in range(count+1):
        try:
            val=float(fn(start+(end-start)*i/count))
            points.append(val if math.isfinite(val) else None)
        except Exception:points.append(None)
    return json.dumps(points)

def matrix_result(req,expression):
    op=req['op']
    def error(key,cell=''):return json.dumps(dict(error=key,cell=cell))
    def read(rows,name):
        nonlocal at
        values=[]
        for i,row in enumerate(rows,1):
            vals=[]
            for j,v in enumerate(row,1):
                at=f'{name} [{i}, {j}]'
                a=expression(plain(v))
                if a.has(s.nan,s.zoo,s.oo,-s.oo):raise ValueError()
                vals.append(a)
            values.append(vals)
        return s.Matrix(values)
    at=''
    binary={'add','sub','mul','reverse','had','kron','join','stack','solveAX','least','dot','cross','comm'}
    try:
        A=read(req['A'],'A')
        if op in binary:B=read(req['B'],'B')
        if op in ('scale','divide','power','rowScale','colScale','rowAdd','colAdd'):
            at='n' if op=='power' else 'k'
            k=expression(plain(req['scalar']))
            if k.has(s.nan,s.zoo,s.oo,-s.oo):raise ValueError()
    except Exception:return error('cellError',at)
    m,n=A.shape
    if op in ('det','inv','trace','power','adj','cofactor','minor','eigen','vectors','diag','char','chol','expM','comm') and m!=n:return error('square')
    if op in ('add','sub','had','comm') and A.shape!=B.shape:return error('same')
    if op=='mul' and n!=B.rows:return error('productError')
    if op=='reverse' and B.cols!=m:return error('reverseError')
    if op in ('join','solveAX','least') and m!=B.rows:return error('rowsError')
    if op=='stack' and n!=B.cols:return error('colsError')
    if op=='divide' and k.is_zero:return error('zeroError')
    if op=='power' and (not k.is_Integer or abs(k)>100):return error('powError')
    if op=='kron' and m*n*B.rows*B.cols>576:return error('large')
    if op in ('dot','cross') and (1 not in A.shape or 1 not in B.shape or len(A)!=len(B) or (op=='cross' and len(A)!=3)):return error('vectorError')
    notes=[]
    def note(key,value='',label=''):
        notes.append([key,s.latex(value) if value!='' else '',label])
    def basis(V):
        if not V:return s.EmptySet
        return s.Matrix.hstack(*(v if v.cols==1 else v.T for v in V))
    simple={
        'add':lambda:A+B,'sub':lambda:A-B,'mul':lambda:A*B,'reverse':lambda:B*A,
        'comm':lambda:A*B-B*A,'scale':lambda:k*A,'divide':lambda:A/k,'power':lambda:A**int(k),
        'trans':lambda:A.T,'had':lambda:A.multiply_elementwise(B),'kron':lambda:s.kronecker_product(A,B),
        'stack':lambda:A.col_join(B),'join':lambda:A.row_join(B),
        'det':lambda:A.det(method='bareiss'),'inv':A.inv,'pinv':A.pinv,'trace':A.trace,
        'rank':A.rank,'nullity':lambda:n-A.rank(),'adj':A.adjugate,'cofactor':A.cofactor_matrix,
        'ref':A.echelon_form,'frob':A.norm,'one':lambda:A.norm(1),'inf':lambda:A.norm(s.oo),
        'gram':lambda:A.T*A,'expM':A.exp,'singular':lambda:s.Matrix(A.singular_values()),
        'dot':lambda:A.dot(B),'cross':lambda:s.Matrix(list(A)).cross(s.Matrix(list(B))),
        'least':lambda:A.pinv()*B,'char':lambda:A.charpoly().as_expr(),
        'diagonal':lambda:s.Matrix([A[i,i] for i in range(min(m,n))]),
        'rowSum':lambda:A*s.ones(n,1),'colSum':lambda:s.ones(1,m)*A,
        'sumAll':lambda:sum(A),'squareEach':lambda:A.applyfunc(lambda v:v**2),
    }
    try:
        if op in simple:
            ans=simple[op]()
            if op=='det' and m==2:notes.append(['detInfo','ad-bc='+s.latex(A[0]*A[3])+'-('+s.latex(A[1]*A[2])+')'])
            if op=='least':note('residual',(A*ans-B).norm())
            if op=='rank':note('nullityNote',n-ans)
        elif op=='rref':
            ans,p=A.rref()
            note('pivots',s.Tuple(*(i+1 for i in p)))
        elif op in ('rowSwap','rowScale','rowAdd','colSwap','colScale','colAdd'):
            use_rows=op.startswith('row')
            work=A.copy() if use_rows else A.T
            i,j=int(req['i'])-1,int(req['j'])-1
            if not 0<=i<work.rows:return error('indexError')
            if not op.endswith('Scale') and not 0<=j<work.rows:return error('indexError')
            if op.endswith('Swap'):work.row_swap(i,j)
            elif op.endswith('Scale'):work[i,:]=k*work[i,:]
            else:work[i,:]=work[i,:]+k*work[j,:]
            ans=work if use_rows else work.T
        elif op=='minor':
            i,j=int(req['i'])-1,int(req['j'])-1
            if not(0<=i<m and 0<=j<n):return error('indexError')
            ans=A.minor(i,j)
            note('signed',(-1)**(i+j)*ans)
        elif op=='solveAX':
            try:ans,params=A.gauss_jordan_solve(B)
            except ValueError:return error('inconsistent')
            if params.rows:note('freeParams',params)
        elif op in ('null','column','row'):
            ans=basis({'null':A.nullspace,'column':A.columnspace,'row':A.rowspace}[op]())
            note('basisNote' if ans!=s.EmptySet else 'zeroSpace')
        elif op in ('eigen','vectors'):
            vals=A.eigenvals()
            ans=s.Matrix([v for v,count in vals.items() for _ in range(count)])
            note('multiplicity')
            if op=='vectors':
                for val,_,V in A.eigenvects():note('eigBasis',s.Tuple(val,basis(V)))
        elif op=='diag':
            P,ans=A.diagonalize()
            note('part',P,'P');note('part',P.inv(),'P⁻¹')
        elif op=='lu':
            L,ans,swaps=A.LUdecomposition()
            note('part',L,'L');note('part',s.eye(m).permuteFwd(swaps),'P')
        elif op=='qr':
            ans,R=A.QRdecomposition()
            if not ans.cols:return error('zeroMatrix')
            note('part',R,'R')
        elif op=='chol':ans=A.cholesky()
        elif op=='svd':
            U,ans,V=A.singular_value_decomposition()
            if not ans.cols:return error('zeroMatrix')
            note('part',U,'U');note('part',V.H,'Vᴴ')
        else:return error('invalid')
    except Exception:
        if op in ('inv','power'):return error('singularError')
        if op=='chol':return error('cholError')
        if op=='diag':return error('diagError')
        return error('matrixFail')
    out=dict(notes=notes,result=s.latex(ans),plain=clipboard_text(ans))
    if isinstance(ans,s.MatrixBase):
        out['shape']=list(ans.shape)
        if 0<ans.rows<=12 and 0<ans.cols<=12:
            cells=[[s.latex(a) for a in row] for row in ans.tolist()]
            try:
                # Reuse only entries whose displayed form parses back exactly.
                if all(expression(plain(v))==a for row,original in zip(cells,ans.tolist()) for v,a in zip(row,original)):
                    out['reuse']=cells
            except Exception:pass
    return json.dumps(out)

def unknowns(req,symbols):
    raw=plain(req.get('variables','')).strip()
    if not raw:return sorted(symbols,key=str)
    vs=[]
    for key in raw.split(','):
        v=letters.get(key,names.get(key))
        if v not in symbols or v in vs:raise ValueError('unknown')
        vs.append(v)
    return vs

def numeric_roots(fs,vs,req,unit,complex_mode):
    if len(fs)<len(vs) or set.union(*(f.free_symbols for f in fs))-set(vs):
        return dict(error='needNumbers')
    n=len(vs)
    try:
        raw=plain(req.get('seed',''))
        if raw:
            start=[parse(u,unit=unit) for u in raw.split(',')]
            if len(start)!=n or any(not a.is_number or not a.is_finite or (not complex_mode and not a.is_real) for a in start):raise ValueError()
            seeds=[start]
        else:
            seeds=[[v*(1+j/7) for j in range(n)] for v in (1,-1,0,3,-3,.3,-.3)]
            if n>1:seeds.extend([[v*(-1)**j*(1+j/5) for j in range(n)] for v in (1,-1)])
            if complex_mode:seeds.extend([[1+sign*(j+1)*s.I for j in range(n)] for sign in (1,-1)])
    except Exception:return dict(error='badSeed')
    roots=[]
    for seed in seeds:
        try:
            sol=list(s.nsolve(fs,vs,seed,prec=35,maxsteps=55,tol=1e-25))
            if not complex_mode and any(abs(complex(v).imag)>1e-10 for v in sol):continue
            if not complex_mode:sol=[s.re(v) for v in sol]
            if any(v.is_finite!=True for v in sol):continue
            residuals=[abs(complex(f.evalf(25,subs=dict(zip(vs,sol))))) for f in fs]
            if not all(math.isfinite(r) and r<1e-10 for r in residuals):continue
            if not any(max(abs(complex(a-b)) for a,b in zip(sol,other))<1e-8 for other in roots):roots.append(sol)
        except Exception:continue
    if not roots:return dict(error='noConvergence')
    vals=[s.Tuple(*(v.evalf(12,chop=True) for v in row)) for row in roots]
    if n==1:vals=[v[0] for v in vals]
    return dict(result=r'\approx '+s.latex(s.FiniteSet(*vals)),plain='≈ '+clipboard_text(s.FiniteSet(*vals)),notes=[['vars',', '.join(map(str,vs))],['localRoots']])

def equations(req,text,unit):
    eqs=[relation(item,unit=unit) for item in text.split(';') if item.strip()]
    if not eqs or any(not isinstance(q,s.Equality) for q in eqs):return json.dumps(dict(error='onlyEq'))
    symbols=set.union(*(q.free_symbols for q in eqs))
    try:vs=unknowns(req,symbols)
    except ValueError:return json.dumps(dict(error='unknownError'))
    if not vs:
        if any(q.lhs.has(s.nan,s.zoo) or q.rhs.has(s.nan,s.zoo) for q in eqs):return json.dumps(dict(error='invalid'))
        return json.dumps(dict(message='identityEq' if all(s.simplify(q.lhs-q.rhs)==0 for q in eqs) else 'contradiction'))
    cm=req.get('domain')=='complex'
    method=req.get('method','auto')
    display=', '.join(map(str,vs))
    fs=[q.lhs-q.rhs for q in eqs]
    if cm:
        repl={v:s.Symbol(str(v)) for v in vs}
        vs=list(repl.values())
        fs=[f.xreplace(repl) for f in fs]
    notes=[['vars',display]]
    def numeric():return json.dumps(numeric_roots(fs,vs,req,unit,cm))
    if method=='numeric':return numeric()
    try:
        if len(vs)==len(fs)==1:
            f,v=fs[0],vs[0]
            if f.is_polynomial(v):
                notes.append(['move',s.latex(s.expand(f))+'=0'])
                if s.factor(f)!=s.expand(f):notes.append(['factor',s.latex(s.factor(f))+'=0'])
            ans=s.solveset(f,v,domain=s.S.Complexes if cm else s.S.Reals)
        else:
            try:ans=s.linsolve(fs,vs)
            except (ValueError, TypeError, s.polys.polyerrors.PolynomialError):ans=None
            if ans is None:ans=s.nonlinsolve(fs,vs)
            if isinstance(ans,s.FiniteSet):
                valid=[]
                for row in ans:
                    if any(not isinstance(v,s.Expr) for v in row):raise ValueError()
                    if not cm and any(v.is_real is False for v in row):continue
                    subs=dict(zip(vs,row))
                    residuals=[s.simplify(f.xreplace(subs)) for f in fs]
                    if any(r.is_zero is not True for r in residuals):
                        if all(r.is_number and r.equals(0) is True for r in residuals):pass
                        else:raise ValueError('Unverified solution')
                    if not any(all(s.simplify(u-v)==0 for u,v in zip(row,old)) for old in valid):
                        valid.append(row)
                ans=s.FiniteSet(*valid)
        if ans.has(s.ConditionSet) or ans.has(s.nan,s.zoo):raise ValueError()
        if isinstance(ans,s.FiniteSet) and any(v in ans.free_symbols for v in vs):notes.append(['parametric'])
        notes.append(['complexDomain' if cm else 'realDomain'])
        return json.dumps(dict(result=s.latex(ans),plain=clipboard_text(ans),notes=notes))
    except Exception:
        if method=='auto':return numeric()
        return json.dumps(dict(error='noExact'))

def complex_calc(req,a,unit):
    op=req.get('operation','rect')
    notes=[]
    if a.has(s.nan,s.zoo,s.oo,-s.oo):return json.dumps(dict(error='undefinedZ'))
    z0=s.simplify(s.expand_complex(a))
    phase=s.arg(z0)
    angle=phase*180/s.pi if unit=='deg' else phase
    if op in ('phase','polar','recip') and z0.is_zero:return json.dumps(dict(error='undefinedZ'))
    if op=='polar':
        ans=s.Tuple(s.Abs(z0),angle)
        notes.append(['polarInfo','',unit.upper()])
    elif op=='roots':
        n=int(req['degree'])
        if not 1<=n<=24:return json.dumps(dict(error='rootRange'))
        if z0.is_zero:ans=s.FiniteSet(0)
        else:
            vals=[s.Abs(z0)**(s.S.One/n)*s.exp(s.I*(phase+2*s.pi*k)/n) for k in range(n)]
            ans=s.FiniteSet(*(s.expand_complex(v) if n<=6 and not z0.free_symbols else v for v in vals))
    else:
        ans={'rect':lambda:z0,'re':lambda:s.re(z0),'im':lambda:s.im(z0),'conj':lambda:s.conjugate(z0),
             'mod':lambda:s.Abs(z0),'phase':lambda:angle,'recip':lambda:s.simplify(1/z0)}[op]()
        if op=='phase':notes.append(['angleInfo','',unit.upper()])
    if not ans.free_symbols and op!='polar':
        approx=ans.evalf(10) if isinstance(ans,s.Expr) else s.FiniteSet(*(v.evalf(10) for v in ans))
        if approx!=ans and ans.has(s.Pow,s.pi,s.exp):notes.append(['approx',s.latex(approx)])
    return json.dumps(dict(result=s.latex(ans),plain=clipboard_text(ans),notes=notes))

def linear_region(conditions,variables):
    # Eliminate from the last coordinate to the first, retaining back-substitution bounds.
    rows=[]
    for q in conditions:
        f=s.expand(q.lhs-q.rhs)
        if not f.is_polynomial(*variables) or s.Poly(f,*variables).total_degree()>1:raise ValueError()
        if q.rel_op=='!=':raise ValueError()
        if q.rel_op in ('>','>='):f=-f
        rows.append((f,q.rel_op in ('<','>')))
        if q.rel_op=='==':rows.append((-f,False))
    bounds=[]
    for v in reversed(variables):
        low,high,other=[],[],[]
        for f,strict in rows:
            a=f.coeff(v)
            if a==0:other.append((f,strict));continue
            b=s.expand(v-f/a)
            if a.is_positive:high.append((b,strict))
            elif a.is_negative:low.append((b,strict))
            else:raise ValueError()
        if len(low)*len(high)+len(other)>300:raise ValueError()
        for l,ls in low:
            for h,hs in high:other.append((s.expand(l-h),ls or hs))
        rows=list(dict.fromkeys(other))
        intervals=[v>l if strict else v>=l for l,strict in low]
        intervals.extend(v<h if strict else v<=h for h,strict in high)
        if intervals:
            if v==variables[0]:
                span=s.Intersection(*(q.as_set() for q in intervals))
                if span==s.S.EmptySet:return s.latex(span)
                if span!=s.S.Reals:bounds.append(s.latex(v)+r'\in '+s.latex(span))
            else:bounds.append(s.latex(s.And(*intervals)))
    for f,strict in rows:
        if not bool(f<0 if strict else f<=0):return s.latex(s.S.EmptySet)
    return r'\quad '.join(reversed(bounds)) or s.latex(s.S.Reals**len(variables))

def inequalities(req,text,unit):
    if req.get('domain')=='complex':return json.dumps(dict(error='realOnly'))
    relations={'<':s.Lt,'>':s.Gt,'<=':s.Le,'>=':s.Ge,'=':s.Eq,'!=':s.Ne}
    groups=[]
    symbols=set()
    for item in text.strip().rstrip(';').split(';'):
        parts=re.split(r'(<=|>=|!=|=|<|>)',item)
        if len(parts)<3 or any(not v.strip() for v in parts[::2]):return json.dumps(dict(error='ineqSyntax'))
        guards=[]
        values=[parse(t,unit=unit,guards=guards) for t in parts[::2]]
        for a in values:symbols.update(a.free_symbols)
        for q in guards:symbols.update(q.free_symbols)
        for i,op in enumerate(parts[1::2]):
            groups.append([relations[op](values[i],values[i+1]),*guards])
    try:
        vs=unknowns(req,symbols)
        if set(vs)!=symbols:return json.dumps(dict(error='allVars'))
    except ValueError:return json.dumps(dict(error='unknownError'))
    notes=[]
    try:
        clean=[]
        for group in groups:
            if s.false in group:return json.dumps(dict(result=s.latex(s.S.EmptySet),notes=[['noOverlap']]))
            clean.append([q for q in group if q!=s.true])
        flat=[q for g in clean for q in g]
        if any(len(q.free_symbols)>1 for q in flat):
            result=linear_region(flat,vs)
            return json.dumps(dict(result=result,notes=[['region']]))
        spans={v:s.S.Reals for v in vs}
        for j,group in enumerate(clean,1):
            part={v:s.S.Reals for v in vs}
            for q in group:
                if not q.free_symbols:
                    if not bool(q.doit()):return json.dumps(dict(result=s.latex(s.S.EmptySet),notes=[]))
                    continue
                v,=q.free_symbols
                if q.rel_op in ('==','!='):
                    sol=s.solveset(q.lhs-q.rhs,v,domain=s.S.Reals)
                    if q.rel_op=='!=':sol=s.S.Reals-sol
                else:
                    f=q.lhs-q.rhs
                    if f.has(s.sin,s.cos,s.tan,s.cot) and s.periodicity(f,v) not in (None,0):
                        raise ValueError()
                    sol=s.solve_univariate_inequality(q,v,relational=False)
                if sol.has(s.ConditionSet):raise ValueError()
                part[v]=part[v].intersect(sol)
            for v,span in part.items():
                spans[v]=spans[v].intersect(span)
                if len(clean)>1 and (span!=s.S.Reals or len(vs)==1):
                    notes.append(['conditionSpan',s.latex(v)+r'\in '+s.latex(span),str(j)])
        if any(span==s.S.EmptySet for span in spans.values()):
            result=s.latex(s.S.EmptySet);notes.append(['noOverlap'])
        elif not vs:return json.dumps(dict(message='identityEq'))
        else:
            result=r'\quad '.join(s.latex(v)+r'\in '+s.latex(spans[v]) for v in vs)
            if len(clean)>1:notes.append(['intersect'])
        plain_result='∅' if result==s.latex(s.S.EmptySet) else '  '.join(str(v)+' ∈ '+s.pretty(spans[v],use_unicode=True) for v in vs)
        return json.dumps(dict(result=result,plain=plain_result,notes=notes))
    except Exception:return json.dumps(dict(error='ineqUnsupported'))
