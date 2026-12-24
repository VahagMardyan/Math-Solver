export const criteria = {
  ratio: ['1/2^n', 'L=\\lim_{n\\to\\infty}\\left|\\frac{a_{n+1}}{a_n}\\right|',
    'L<1\\Rightarrow\\sum|a_n|<\\infty', 'L>1\\Rightarrow a_n\\not\\to0'],
  root: ['(2/3)^n', 'L=\\lim_{n\\to\\infty}\\sqrt[n]{|a_n|}',
    'L<1\\Rightarrow\\sum|a_n|<\\infty', 'L>1\\Rightarrow a_n\\not\\to0'],
  integral: ['1/n^2', 'a_n=f(n),\\quad f\\ge0,\\quad f\\downarrow',
    '\\sum_{n=m}^{\\infty}a_n<\\infty\\iff\\int_m^\\infty f(x)\\,dx<\\infty'],
  raabe: ['1/n^2', 'a_n>0,\\quad L=\\lim_{n\\to\\infty}n\\left(\\frac{a_n}{a_{n+1}}-1\\right)',
    'L>1\\Rightarrow\\sum a_n<\\infty', 'L<1\\Rightarrow\\sum a_n=\\infty'],
  leibniz: ['(-1)^n/n', 'a_n=(-1)^n b_n,\\quad b_n\\ge0',
    'b_{n+1}\\le b_n,\\quad \\lim_{n\\to\\infty}b_n=0',
    '\\left|S-S_N\\right|\\le b_{N+1}'],
  comparison: ['1/(n^2+1)', 'a_n\\ge0,\\quad b_n>0,\\quad L=\\lim_{n\\to\\infty}\\frac{a_n}{b_n}',
    '0<L<\\infty\\Rightarrow', '\\sum a_n<\\infty\\iff\\sum b_n<\\infty']
}

const powerLines = ['\\sum_{n=1}^{\\infty}\\frac{1}{n^p}<\\infty\\iff p>1']

export const criterionExamples = Object.entries(criteria).map(([key, [sample, ...lines]]) =>
  [sample, 'test.' + key, 'convergence', key, lines])
criterionExamples.push(['1/n^2', 'test.power', 'convergence', 'auto', powerLines])

export function criterionRow(key, t) {
  if (key === 'power') return [t('test.power'), ...powerLines]
  return Object.hasOwn(criteria, key) ? [t('test.' + key), ...criteria[key].slice(1)] : null
}
