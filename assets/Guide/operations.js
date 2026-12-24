const tex = String.raw
const basis = tex`L_i(x)=\prod_{j\ne i}\frac{x-x_j}{x_i-x_j}`
const definitions = {
  primeFactors: ['360', 'N=\\pm\\prod_{i=1}^r p_i^{e_i},\\quad e_i\\ge 1'],
  completeSquare: ['x^2+6x+5', 'p(x)=ax^2+bx+c,\\quad a\\ne0', 'p(x)=a(x+\\frac{b}{2a})^2+c-\\frac{b^2}{4a}'],
  partialFractions: ['1/(x^2-1)', 'Q=\\prod_i q_i^{m_i},\\quad \\deg A_{ij}<\\deg q_i', '\\frac{P}{Q}=S+\\sum_i\\sum_{j=1}^{m_i}\\frac{A_{ij}}{q_i^j}'],
  polyDivide: ['(x^3+2x+1) ÷ (x-1)', 'P=DQ+R,\\quad D\\ne0', 'R=0\\;\\lor\\;\\deg R<\\deg D'],
  implicit: ['x^2+y^2=1', 'F(x,y)=0,\\quad \\frac{dy}{dx}=-\\frac{F_x}{F_y},\\quad F_y\\ne0'],
  cauchy: ["y''+y=0, y(0)=0, y'(0)=1", "y^{(n)}=f(x,y,\\ldots,y^{(n-1)})", 'y^{(k)}(x_0)=b_k,\\quad 0\\le k<n'],
  odeSystem: ["y'=z; z'=-y", "y_i'=f_i(x,y_1,\\ldots,y_m),\\quad 1\\le i\\le m"],
  taylor: ['exp(x), a=1', 'T_N(x)=\\sum_{k=0}^N\\frac{f^{(k)}(a)}{k!}(x-a)^k'],
  maclaurin: ['sin(x), a=0', 'T_N(x)=\\sum_{k=0}^N\\frac{f^{(k)}(0)}{k!}x^k'],
  laurent: ['exp(x)/x', 'f(z)=\\sum_{k=-\\infty}^{\\infty} c_k(z-a)^k', 'c_k=\\frac{1}{2\\pi i}\\oint_C\\frac{f(w)}{(w-a)^{k+1}}\\,dw'],
  fourier: ['x, [−π, π]', 'L=b-a,\\quad \\omega=\\frac{2\\pi}{L}',
    'a_k=\\frac{2}{L}\\int_a^b f(x)\\cos(k\\omega x)\\,dx',
    'b_k=\\frac{2}{L}\\int_a^b f(x)\\sin(k\\omega x)\\,dx',
    'u_k(x)=a_k\\cos(k\\omega x)+b_k\\sin(k\\omega x)',
    'S_N(x)=\\frac{a_0}{2}+\\sum_{k=1}^N u_k(x)'],
  powerSeries: ['aₙ = 1/n', 'S(x)=\\sum_{n=m}^{\\infty}a_n(x-c)^n', '\\frac1R=\\limsup_{n\\to\\infty}\\sqrt[n]{|a_n|}'],
  convergence: ['Σ 1/n²', 'S_N=\\sum_{n=m}^N a_n', '\\lim_{N\\to\\infty} S_N=S,\\quad |S|<\\infty'],
  summation: ['Σ 1/n², n=1…∞', 'S_N=\\sum_{n=m}^N a_n=a_m+\\cdots+a_N', 'S=\\lim_{N\\to\\infty} S_N'],
  product: ['Π n, n=1…5', 'P_N=\\prod_{n=m}^N a_n=a_m\\cdots a_N', 'P=\\lim_{N\\to\\infty} P_N'],
  'interp.linear': ['(0,0), (1,1), (2,4)', 'P_i(x)=y_i+\\frac{y_{i+1}-y_i}{x_{i+1}-x_i}(x-x_i)'],
  'interp.lagrange': ['Lᵢ(x)', basis, 'P(x)=\\sum_{i=0}^n y_iL_i(x)'],
  'interp.newton': ['f[x₀,…,xₖ]', 'd_{ij}=f[x_i,\\ldots,x_j],\\quad d_{ii}=y_i',
    'd_{ij}=\\frac{d_{i+1,j}-d_{i,j-1}}{x_j-x_i},\\quad j>i',
    'P(x)=\\sum_{k=0}^n d_{0k}\\prod_{j=0}^{k-1}(x-x_j)'],
  'interp.forward': ['Δyᵢ', 't=\\frac{x-x_0}{h},\\quad \\Delta y_i=y_{i+1}-y_i', 'P(x)=\\sum_{k=0}^n \\binom{t}{k}\\Delta^k y_0'],
  'interp.backward': ['∇yᵢ', 't=\\frac{x-x_n}{h},\\quad \\nabla y_i=y_i-y_{i-1}', 'P(x)=\\sum_{k=0}^n\\binom{t+k-1}{k}\\nabla^k y_n'],
  'interp.hermite': ['(xᵢ, yᵢ, y′ᵢ)', basis, "h_i(x)=(1-2(x-x_i)L_i'(x_i))L_i(x)^2",
    "g_i(x)=(x-x_i)L_i(x)^2", "H(x)=\\sum_i(y_ih_i(x)+y_i'g_i(x))"],
  'interp.spline': ['Sᵢ(x)', 't=x-x_i,\\quad x_i\\le x\\le x_{i+1}', 'S_i(x)=a_i+b_it+c_it^2+d_it^3',
    'S_i(x_i)=y_i,\\quad S_i(x_{i+1})=y_{i+1}',
    'S_{i-1}^{(k)}(x_i)=S_i^{(k)}(x_i),\\quad k=1,2', "S_0''(x_0)=S_{n-1}''(x_n)=0"]
}

export const operationExamples = Object.entries(definitions).map(([key, [sample, ...lines]]) => {
  const method = key.startsWith('interp.') && key.slice(7)
  return [sample, key, method ? 'interpolation' : key, method || 'example', lines]
})

export function operationRows(request, t) {
  if (!request) return []
  const keys = request.mode === 'interpolation'
    ? [request.method, request.compare].filter(Boolean).map(method => 'interp.' + method)
    : [request.mode]
  return keys.filter(key => Object.hasOwn(definitions, key)).map(key => [t(key), ...definitions[key].slice(1)])
}
