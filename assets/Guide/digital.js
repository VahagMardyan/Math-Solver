const ieee = [
  's\\in\\{0,1\\},\\quad f=\\sum_{i=1}^{p}b_i2^{-i}',
  '(p,B)=(23,127),\\;(52,1023)',
  '0<E<2B+1',
  'x=(-1)^s(1+f)2^{E-B}',
  'E=0:\\quad x=(-1)^s f\\,2^{1-B}',
  'E=2B+1,\\ f=0:\\quad \\pm\\infty',
  'E=2B+1,\\ f\\ne0:\\quad\\mathrm{NaN}'
]

const shifts = [
  '0\\le u<2^w,\\quad k\\ge0',
  'u\\gg k=\\left\\lfloor u/2^k\\right\\rfloor',
  'v=u-2^w b_{w-1}',
  '\\mathrm{ASR}(u,k)=\\lfloor v/2^k\\rfloor\\bmod 2^w',
  'u\\ll k=\\mathrm{ASL}(u,k)=2^k u\\bmod 2^w'
]

export const digitalExamples = [
  ['!(a and b) or c', 'boolean', 'boolean', null,
    ['\\neg A=1-A,\\quad A\\land B=AB', 'A\\lor B=A+B-AB', '\\neg(A\\land B)=\\neg A\\lor\\neg B'],
    ['and', 'or', 'not', '&&', '||', '!', '~', '&', '|']],
  ['a ^ b ^ c', 'logic.xor', 'boolean', null, ['A\\oplus B=(A+B)\\bmod 2'], ['xor', '⊕']],
  ['F(A,B,C)=A & B | A & ~B', 'logic.minimize', 'boolean', null,
    ['AB+A\\overline{B}=A', 'F=\\bigvee_{j=1}^{m}P_j'], ['K-map', 'Karnaugh', 'SOP']],
  ['23 (10) → 10111 (2)', 'base.integer', 'baseConverter', 'integer',
    ['N=\\sum_{i=0}^{m-1}d_i b^i,\\quad 0\\le d_i<b', 'u=\\sum_{i=0}^{w-1}b_i2^i', 'v=u-2^w b_{w-1}'],
    ['bin', 'oct', 'dec', 'hex', 'two’s complement']],
  ['5 & 3', 'base.bitwise', 'baseConverter', 'bitwise',
    ['(u\\land v)_i=u_i v_i', '(u\\lor v)_i=\\max(u_i,v_i)',
      '(u\\oplus v)_i=(u_i+v_i)\\bmod 2', '\\overline{u}=2^w-1-u'], ['&', '|', '~', '^']],
  ['4 and 2', 'base.logical', 'baseConverter', 'logical',
    ['T(x)=\\begin{cases}0&x=0\\\\1&x\\ne0\\end{cases}',
      'T(x)\\land T(y)=T(x)T(y)', 'T(x)\\lor T(y)=\\max(T(x),T(y))', '\\neg T(x)=1-T(x)'],
    ['and', 'or', '!', 'not', '&&', '||']],
  ['128 >>> 1', 'base.shifts', 'baseConverter', 'shifts', shifts, ['>>', '<<', '>>>', '<<<', 'ASR', 'ASL']],
  ['-13.25', 'base.encode', 'baseConverter', 'encode', ieee, ['binary32', 'binary64', 'float', 'double']],
  ['0 01111111 1', 'base.decode', 'baseConverter', 'decode', ieee]
]

export function digitalRows(request, t) {
  if (!request || !['boolean', 'baseConverter'].includes(request.mode)) return []
  const keys = request.mode === 'boolean'
    ? ['logic.minimize', 'boolean', 'logic.xor'] : ['base.' + request.format]
  if (request.format === 'integer') {
    if (/[&|~^]|\bxor\b/i.test(request.text.replace(/&&|\|\|/g, ''))) keys.unshift('base.bitwise')
    if (/!|&&|\|\||\b(and|or|not)\b/i.test(request.text)) keys.unshift('base.logical')
    if (/[<>]/.test(request.text)) keys.unshift('base.shifts')
  }
  return keys.map(key => [t(key), ...digitalExamples.find(entry => entry[1] === key)[4]])
}
