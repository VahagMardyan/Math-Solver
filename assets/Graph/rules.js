// Both the guide and the results use these criteria.
export const studyRules = {
  domain: ['D_f=\\{x\\in\\mathbb R\\mid f(x)\\in\\mathbb R\\}',
    '\\frac{p(x)}{q(x)}:\\ q(x)\\ne0', '\\sqrt{g(x)}:\\ g(x)\\ge0', '\\ln g(x):\\ g(x)>0'],
  range: ['E_f=\\{f(x)\\mid x\\in D_f\\}',
    'f\\in C[a,b]\\Rightarrow f([a,b])=[\\min_{[a,b]}f,\\max_{[a,b]}f]'],
  parity: ['D_f=-D_f,\\quad f(-x)=f(x)\\quad(+)','D_f=-D_f,\\quad f(-x)=-f(x)\\quad(-)'],
  period: ['T>0,\\quad D_f+T=D_f,\\quad f(x+T)=f(x)'],
  zeros: ['x_0\\in D_f,\\quad f(x_0)=0'],
  positive: ['\\{x\\in D_f\\mid f(x)>0\\}'],
  negative: ['\\{x\\in D_f\\mid f(x)<0\\}'],
  derivative: ["f'(x)=\\lim_{h\\to0}\\frac{f(x+h)-f(x)}{h}"],
  increasing: ["f'(x)>0\\ \\Rightarrow\\ f\\nearrow"],
  decreasing: ["f'(x)<0\\ \\Rightarrow\\ f\\searrow"],
  maxima: ["f':\\ +\\ \\to\\ -\\quad\\Rightarrow\\ (x_0,f(x_0))",
    "f'(x_0)=0,\\ f''(x_0)<0\\ \\Rightarrow\\ \\max_{\\mathrm{loc}}"],
  minima: ["f':\\ -\\ \\to\\ +\\quad\\Rightarrow\\ (x_0,f(x_0))",
    "f'(x_0)=0,\\ f''(x_0)>0\\ \\Rightarrow\\ \\min_{\\mathrm{loc}}"],
  secondDerivative: ["f''(x)=\\frac{d}{dx}f'(x)"],
  convex: ["f''(x)>0\\quad\\Rightarrow\\quad\\cup"],
  concave: ["f''(x)<0\\quad\\Rightarrow\\quad\\cap"],
  inflections: ["f'':\\ +\\ \\to\\ -\\quad\\text{ / }\\quad -\\ \\to\\ +", "P=(x_0,f(x_0))"]
}

export const studyExamples = Object.entries(studyRules).map(([key, rules]) => {
  const example = {domain:'sqrt(4-x^2)', range:'x^2+1', period:'sin(x)', parity:'x^3'}[key] || 'x^3-3*x'
  return [example, 'study.' + key, 'graph', null, rules, ['function analysis ֆունկցիայի վերլուծություն']]
})
