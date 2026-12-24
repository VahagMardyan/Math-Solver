import sympy as s
from ..Engine.engine import Operation, Request
from ..Engine.results import FinalExpression, clipboard_text


class MatrixOperation(Operation):
    def execute(self, request: Request) -> dict:
        return MatrixCalculation(request).run()


def error(key, cell=""):
    return dict(error=key, cell=cell)


class MatrixCalculation:
    """Per-request workspace. No operands or notes survive the request."""

    def __init__(self, request: Request):
        self.req = request.fields
        self.expression = request.parse
        self.op = self.req["op"]
        self.notes = []
        self.cell = ""
        self.B = self.k = None

    def read(self, rows, name):
        values = []
        for i, row in enumerate(rows, 1):
            entries = []
            for j, text in enumerate(row, 1):
                self.cell = f"{name} [{i}, {j}]"
                entries.append(self.number(text))
            values.append(entries)
        return s.Matrix(values)

    def number(self, text):
        value = self.expression(text)
        if value.has(s.nan, s.zoo, s.oo, -s.oo):
            raise ValueError("Non-finite entry")
        return value

    def load(self):
        self.A = self.read(self.req["A"], "A")
        if self.op in {"add", "sub", "mul", "reverse", "had", "kron", "join", "stack",
                       "solveAX", "least", "dot", "cross", "comm"}:
            self.B = self.read(self.req["B"], "B")
        if self.op in {"scale", "divide", "power", "rowScale", "colScale", "rowAdd", "colAdd"}:
            self.cell = "n" if self.op == "power" else "k"
            self.k = self.number(self.req["scalar"])

    def validate(self):
        A, B, k, op = self.A, self.B, self.k, self.op
        m, n = A.shape
        if op in ('det', 'inv', 'trace', 'power', 'adj', 'cofactor', 'minor', 'eigen', 'vectors', 'diag', 'char', 'chol', 'expM', 'comm') and m != n:
            return error('square')
        if op in ('add', 'sub', 'had', 'comm') and A.shape != B.shape:
            return error('same')
        if op == 'mul' and n != B.rows:
            return error('productError')
        if op == 'reverse' and B.cols != m:
            return error('reverseError')
        if op in ('join', 'solveAX', 'least') and m != B.rows:
            return error('rowsError')
        if op == 'stack' and n != B.cols:
            return error('colsError')
        if op == 'divide' and k.is_zero:
            return error('zeroError')
        if op == 'power' and (not k.is_Integer or abs(k) > 100):
            return error('powError')
        if op == 'kron' and m * n * B.rows * B.cols > 576:
            return error('large')
        if op in ('dot', 'cross') and (1 not in A.shape or 1 not in B.shape or len(A) != len(B) or (op == 'cross' and len(A) != 3)):
            return error('vectorError')

    def note(self, key, value="", label=""):
        self.notes.append([key, s.latex(FinalExpression.simplify(value)) if value != "" else "", label])

    @staticmethod
    def basis(vectors):
        if not vectors:
            return s.EmptySet
        return s.Matrix.hstack(*(v if v.cols == 1 else v.T for v in vectors))

    def run(self):
        try:
            self.load()
        except Exception:
            return error("cellError", self.cell)
        invalid = self.validate()
        if invalid:
            return invalid
        op = self.op
        try:
            return self.calculate()
        except Exception:
            if op in ('inv', 'power'):
                return error('singularError')
            if op == 'chol':
                return error('cholError')
            if op == 'diag':
                return error('diagError')
            return error('matrixFail')

    def calculate(self):
        A, B, k = self.A, self.B, self.k
        m, n = A.shape
        op = self.op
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
        special = {
            'rref': self.rref,
            'rowSwap': self.elementary, 'rowScale': self.elementary, 'rowAdd': self.elementary, 'colSwap': self.elementary, 'colScale': self.elementary, 'colAdd': self.elementary,
            'minor': self.minor,
            'solveAX': self.solve,
            'null': self.space, 'column': self.space, 'row': self.space,
            'eigen': self.eigen, 'vectors': self.eigen,
            'diag': self.diagonalize,
            'lu': self.lu,
            'qr': self.qr,
            'chol': self.cholesky,
            'svd': self.svd,
        }
        if op in special:
            return special[op]()
        if op not in simple:
            return error("invalid")
        ans = simple[op]()
        if op == 'det' and m == 2:
            self.notes.append(['detInfo', 'ad-bc=' + s.latex(A[0] * A[3]) + '-(' + s.latex(A[1] * A[2]) + ')'])
        if op == 'least':
            self.note('residual', (A * ans - B).norm())
        if op == 'rank':
            self.note('nullityNote', n - ans)
        return self.output(ans)

    def rref(self):
        A = self.A
        ans, p = A.rref()
        self.note('pivots', s.Tuple(*(i + 1 for i in p)))
        return self.output(ans)

    def elementary(self):
        A = self.A
        k = self.k
        req = self.req
        op = self.op
        use_rows = op.startswith('row')
        work = A.copy() if use_rows else A.T
        i, j = (int(req['i']) - 1, int(req['j']) - 1)
        if not 0 <= i < work.rows:
            return error('indexError')
        if not op.endswith('Scale') and (not 0 <= j < work.rows):
            return error('indexError')
        if op.endswith('Swap'):
            work.row_swap(i, j)
        elif op.endswith('Scale'):
            work[i, :] = k * work[i, :]
        else:
            work[i, :] = work[i, :] + k * work[j, :]
        ans = work if use_rows else work.T
        return self.output(ans)

    def minor(self):
        A = self.A
        req = self.req
        m = self.A.rows
        n = self.A.cols
        i, j = (int(req['i']) - 1, int(req['j']) - 1)
        if not (0 <= i < m and 0 <= j < n):
            return error('indexError')
        ans = A.minor(i, j)
        self.note('signed', (-1) ** (i + j) * ans)
        return self.output(ans)

    def solve(self):
        A = self.A
        B = self.B
        try:
            ans, params = A.gauss_jordan_solve(B)
        except ValueError:
            return error('inconsistent')
        if params.rows:
            self.note('freeParams', params)
        return self.output(ans)

    def space(self):
        A = self.A
        op = self.op
        ans = self.basis({'null': A.nullspace, 'column': A.columnspace, 'row': A.rowspace}[op]())
        self.note('basisNote' if ans != s.EmptySet else 'zeroSpace')
        return self.output(ans)

    def eigen(self):
        A = self.A
        op = self.op
        vals = A.eigenvals()
        ans = s.Matrix([v for v, count in vals.items() for _ in range(count)])
        self.note('multiplicity')
        if op == 'vectors':
            for val, _, V in A.eigenvects():
                self.note('eigBasis', s.Tuple(val, self.basis(V)))
        return self.output(ans)

    def diagonalize(self):
        A = self.A
        P, ans = A.diagonalize()
        self.note('part', P, 'P')
        self.note('part', P.inv(), 'P⁻¹')
        return self.output(ans)

    def lu(self):
        A = self.A
        m = self.A.rows
        L, ans, swaps = A.LUdecomposition()
        self.note('part', L, 'L')
        self.note('part', s.eye(m).permuteFwd(swaps), 'P')
        return self.output(ans)

    def qr(self):
        A = self.A
        ans, R = A.QRdecomposition()
        if not ans.cols:
            return error('zeroMatrix')
        self.note('part', R, 'R')
        return self.output(ans)

    def cholesky(self):
        A = self.A
        ans = A.cholesky()
        return self.output(ans)

    def svd(self):
        A = self.A
        U, ans, V = A.singular_value_decomposition()
        if not ans.cols:
            return error('zeroMatrix')
        self.note('part', U, 'U')
        self.note('part', V.H, 'Vᴴ')
        return self.output(ans)

    def output(self, ans):
        notes, expression = self.notes, self.expression
        ans = FinalExpression.simplify(ans)
        out=dict(notes=notes,result=s.latex(ans),plain=clipboard_text(ans))
        if isinstance(ans,s.MatrixBase):
            out['shape']=list(ans.shape)
            if 0<ans.rows<=12 and 0<ans.cols<=12:
                cells=[[s.latex(a) for a in row] for row in ans.tolist()]
                try:
                    # Reuse only entries whose displayed form parses back exactly.
                    if all(expression(v)==a for row,original in zip(cells,ans.tolist()) for v,a in zip(row,original)):
                        out['reuse']=cells
                except Exception:pass
        return out


class LegacyMatrixOperation(Operation):
    def execute(self, request: Request) -> dict:
        """Old callers pass 'matrix' instead of the matrix editor's 'A' field."""
        from ..Engine.results import result
        A = s.Matrix([[request.parse(v) for v in row]
                      for row in request.fields["matrix"]])
        notes = []
        if request.mode == "det":
            if A.shape == (2, 2):
                notes.append(["detInfo", "ad-bc=" + s.latex(A[0]*A[3]) + "-(" + s.latex(A[1]*A[2]) + ")"])
            value = A.det(method="bareiss")
        elif request.mode == "inv":
            value = A.inv()
        else:
            value = A.rref()[0]
        return result(value, notes)
