// Symbolic reference for the offline analysis tools. Only the selected kind
// and the UI language enter here. A row contains a label and one or more equations.
const LabFormulas=(()=>{
 const L=String.raw
 const laws={
  normal:{
   pdf:L`f(x)=\frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-\mu)^2}{2\sigma^2}}`,
   params:L`\mu\in\mathbb R,\quad \sigma>0`, support:L`x\in\mathbb R`,
   cdf:L`F(x)=\Phi\!\left(\frac{x-\mu}{\sigma}\right)`,
   mean:L`\mu`, variance:L`\sigma^2`, quant:L`Q(q)=\mu+\sigma\Phi^{-1}(q)`,
   mgf:L`M_X(t)=e^{\mu t+\sigma^2 t^2/2}`,
   symbols:['Phi']
  },
  uniform:{
   pdf:L`f(x)=\begin{cases}\frac{1}{U-L}&L\le x\le U\\0&x<L\ \lor\ x>U\end{cases}`,
   params:L`L,U\in\mathbb R,\quad L<U`, support:L`L\le x\le U`,
   cdf:L`F(x)=\begin{cases}0&x<L\\\frac{x-L}{U-L}&L\le x\le U\\1&x>U\end{cases}`,
   mean:L`\frac{L+U}{2}`, variance:L`\frac{(U-L)^2}{12}`, quant:L`Q(q)=L+q(U-L)`,
   mgf:L`M_X(t)=\frac{e^{tU}-e^{tL}}{t(U-L)},\quad t\ne0`
  },
  exponential:{
   pdf:L`f(x)=\begin{cases}\lambda e^{-\lambda x}&x\ge0\\0&x<0\end{cases}`,
   params:L`\lambda>0`, support:L`x\ge 0`,
   cdf:L`F(x)=\begin{cases}1-e^{-\lambda x}&x\ge0\\0&x<0\end{cases}`,
   mean:L`\frac{1}{\lambda}`, variance:L`\frac{1}{\lambda^2}`, quant:L`Q(q)=-\frac{\ln(1-q)}{\lambda}`,
   mgf:L`M_X(t)=\frac{\lambda}{\lambda-t},\quad t<\lambda`
  },
  student:{
   pdf:L`f(x)=\frac{\Gamma(\frac{\nu+1}{2})}{\sqrt{\nu\pi}\,\Gamma(\frac{\nu}{2})}\left(1+\frac{x^2}{\nu}\right)^{-\frac{\nu+1}{2}}`,
   params:L`\nu>0`, support:L`x\in\mathbb R`,
   cdf:[L`z=\frac{\nu}{\nu+x^2},\quad h=\frac12 I_z\!\left(\frac\nu2,\frac12\right)`,
        L`F(x)=\begin{cases}h&x<0\\1-h&x\ge0\end{cases}`],
   mean:L`0,\quad \nu>1`, variance:L`\frac{\nu}{\nu-2},\quad \nu>2`,
   infinite:L`1<\nu\le 2`, quant:L`Q(q)=F_{t_\nu}^{-1}(q)`, symbols:['Gamma','B','I']
  },
  chi2:{
   pdf:L`f(x)=\frac{x^{\nu/2-1}e^{-x/2}}{2^{\nu/2}\Gamma(\nu/2)},\quad x>0`,
   params:L`\nu>0`, support:L`x\ge0`,
   cdf:L`F(x)=P\!\left(\frac\nu2,\frac{x}{2}\right),\quad x>0`,
   mean:L`\nu`, variance:L`2\nu`, quant:L`Q(q)=2 P^{-1}(\nu/2,q)`,
   mgf:L`M_X(t)=(1-2t)^{-\nu/2},\quad t<\frac12`,
   symbols:['Gamma','P']
  },
  fisher:{
   pdf:L`f(x)=\frac{(\nu_1/\nu_2)^{\nu_1/2}\,x^{\nu_1/2-1}}{B(\frac{\nu_1}{2},\frac{\nu_2}{2})\left(1+\frac{\nu_1 x}{\nu_2}\right)^{(\nu_1+\nu_2)/2}}`,
   params:L`\nu_1>0,\quad \nu_2>0`, support:L`x\ge0`,
   cdf:[L`z=\frac{\nu_1 x}{\nu_1 x+\nu_2},\quad x>0`,L`F(x)=I_z\!\left(\frac{\nu_1}{2},\frac{\nu_2}{2}\right)`],
   mean:L`\frac{\nu_2}{\nu_2-2},\quad \nu_2>2`,
   variance:L`\frac{2\nu_2^2(\nu_1+\nu_2-2)}{\nu_1(\nu_2-2)^2(\nu_2-4)},\;\nu_2>4`,
   infinite:L`2<\nu_2\le4`,
   quant:[L`w=I_q^{-1}\!\left(\frac{\nu_1}{2},\frac{\nu_2}{2}\right)`,L`Q(q)=\frac{\nu_2 w}{\nu_1(1-w)}`],
   symbols:['Gamma','B','I']
  },
  gamma:{
   pdf:L`f(x)=\frac{x^{k-1}e^{-x/\theta}}{\Gamma(k)\,\theta^k},\quad x>0`,
   params:L`k>0,\quad\theta>0`, support:L`x\ge0`,
   cdf:L`F(x)=P(k,x/\theta),\quad x>0`,
   mean:L`k\theta`, variance:L`k\theta^2`, quant:L`Q(q)=\theta P^{-1}(k,q)`,
   mgf:L`M_X(t)=(1-\theta t)^{-k},\quad t<1/\theta`,
   symbols:['Gamma','P']
  },
  beta:{
   pdf:L`f(x)=\frac{x^{\alpha-1}(1-x)^{\beta-1}}{B(\alpha,\beta)},\;0<x<1`,
   params:L`\alpha>0,\quad\beta>0`, support:L`0\le x\le1`,
   cdf:L`F(x)=I_x(\alpha,\beta),\quad 0\le x\le1`,
   mean:L`\frac{\alpha}{\alpha+\beta}`,variance:L`\frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}`,
   quant:L`Q(q)=I_q^{-1}(\alpha,\beta)`,mgf:L`M_X(t)={}_1F_1(\alpha\,;\alpha+\beta\,;t)`,
   symbols:['Gamma','B','I','Kummer']
  },
  lognormal:{
   pdf:L`f(x)=\frac{1}{x\sigma\sqrt{2\pi}}\,e^{-\frac{(\ln x-\mu)^2}{2\sigma^2}}`,
   params:L`\ln X\sim N(\mu,\sigma^2),\quad\sigma>0`, support:L`x>0`,
   cdf:L`F(x)=\Phi\!\left(\frac{\ln x-\mu}{\sigma}\right),\quad x>0`,
   mean:L`e^{\mu+\sigma^2/2}`, variance:L`(e^{\sigma^2}-1)e^{2\mu+\sigma^2}`,
   quant:L`Q(q)=e^{\mu+\sigma\Phi^{-1}(q)}`, raw:L`m_r=e^{r\mu+r^2\sigma^2/2}`, symbols:['Phi']
  },
  bernoulli:{
   pmf:L`P(X=k)=\begin{cases}1-p&k=0\\p&k=1\\0&k\notin\{0,1\}\end{cases}`,
   params:L`0\le p\le1`, support:L`k\in\{0,1\}`,
   cdf:L`F(x)=\begin{cases}0&x<0\\1-p&0\le x<1\\1&x\ge1\end{cases}`,
   mean:L`p`, variance:L`p(1-p)`, quant:L`Q(q)=\begin{cases}0&q\le1-p\\1&q>1-p\end{cases}`,
   mgf:L`M_X(t)=1-p+pe^t`
  },
  binomial:{
   pmf:L`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}`,
   params:L`n\in\mathbb Z_{\ge0},\quad 0\le p\le1`, support:L`k=0,1,\ldots,n`,
   cdf:[L`m=\min(n,\lfloor x\rfloor)`,L`F(x)=\sum_{k=0}^{m}\binom{n}{k}p^k(1-p)^{n-k}`],
   mean:L`np`,variance:L`np(1-p)`,mgf:L`M_X(t)=(1-p+pe^t)^n`,symbols:['choose']
  },
  poisson:{
   pmf:L`P(X=k)=e^{-\lambda}\frac{\lambda^k}{k!}`,
   params:L`\lambda\ge 0`,support:L`k=0,1,2,\ldots`,
   cdf:L`F(x)=e^{-\lambda}\sum_{k=0}^{\lfloor x\rfloor}\frac{\lambda^k}{k!}`,
   mean:L`\lambda`,variance:L`\lambda`,mgf:L`M_X(t)=e^{\lambda(e^t-1)}`
  },
  geometric:{
   pmf:L`P(X=k)=p(1-p)^{k-1}`,
   params:L`0<p\le1`,support:L`k=1,2,\ldots`,
   cdf:L`F(x)=\begin{cases}0&x<1\\1-(1-p)^{\lfloor x\rfloor}&x\ge1\end{cases}`,
   mean:L`\frac1p`,variance:L`\frac{1-p}{p^2}`,
   quant:[L`Q(q)=\left\lceil\frac{\ln(1-q)}{\ln(1-p)}\right\rceil,\quad p<1`,L`Q(q)=1,\quad p=1`],
   mgf:[L`M_X(t)=\frac{pe^t}{1-(1-p)e^t}`,L`(1-p)e^t<1`]
  },
  hyper:{
   pmf:L`P(X=k)=\frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}`,
   params:[L`N,K,n\in\mathbb Z,\quad N\ge1`,L`0\le K\le N,\quad 0\le n\le N`],
   support:[L`l=\max(0,n+K-N)`,L`u=\min(K,n)`,L`k=l,l+1,\ldots,u`],
   cdf:[L`m=\min(u,\lfloor x\rfloor)`,L`F(x)=\sum_{k=l}^{m}\frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}`],
   mean:L`\frac{nK}{N}`,variance:[L`\frac{nK(N-K)(N-n)}{N^2(N-1)},\;N>1`,
    L`\sigma_X^2=0,\quad N=1`],
   mgf:L`M_X(t)=\sum_{k=l}^{u}e^{tk}P(X=k)`, symbols:['choose']
  }
 }
 const lines=value=>Array.isArray(value)?value:[value]
 const prefix=(name,value)=>[name+lines(value)[0],...lines(value).slice(1)]

 function distribution(id){
  const T=bilingual, d=laws[id], discrete=!!d.pmf
  const lead=[t(discrete?'pmass':'density'),d.pmf||d.pdf]
  const defs={
   Phi:[T('Standard normal CDF','Ստանդարտ նորմալ բաշխման ֆունկցիա'),L`\Phi(z)=\frac{1}{\sqrt{2\pi}}\int_{-\infty}^{z}e^{-u^2/2}\,du`],
   Gamma:[T('Gamma function','Գամմա ֆունկցիա'),L`\Gamma(s)=\int_0^\infty u^{s-1}e^{-u}\,du,\quad s>0`],
   P:[T('Regularized gamma function','Կանոնավորված գամմա ֆունկցիա'),L`P(s,z)=\frac{1}{\Gamma(s)}\int_0^z u^{s-1}e^{-u}\,du`,L`P(s,z)=q\ \iff\ z=P^{-1}(s,q)`],
   B:[T('Beta function','Բետա ֆունկցիա'),L`B(a,b)=\frac{\Gamma(a)\Gamma(b)}{\Gamma(a+b)}`],
   I:[T('Regularized beta function','Կանոնավորված բետա ֆունկցիա'),L`I_z(a,b)=\frac{\int_0^z u^{a-1}(1-u)^{b-1}\,du}{B(a,b)}`,L`I_z(a,b)=q\ \iff\ z=I_q^{-1}(a,b)`],
   Kummer:[T('Confluent hypergeometric function','Կոնֆլուենտ հիպերերկրաչափական ֆունկցիա'),L`{}_1F_1(a\,;b\,;t)=\sum_{j=0}^\infty\frac{(a)_j\,t^j}{(b)_j\,j!}`,L`(a)_j=\frac{\Gamma(a+j)}{\Gamma(a)}`],
   choose:[T('Binomial coefficient','Բինոմական գործակից'),L`\binom{n}{k}=\frac{n!}{k!(n-k)!}`]
  }
  const varianceSymbol=['hyper','fisher'].includes(id)?L`\sigma_X^2=`:L`\operatorname{Var}(X)=`
  const main=[
   [T('Parameters','Պարամետրեր'),...lines(d.params)],
   [T('Range of the variable','Փոփոխականի արժեքների տիրույթ'),...lines(d.support)],
   [t('cdf'),...lines(d.cdf)],
   [T('Expected value','Մաթեմատիկական սպասում'),L`E[X]=`+d.mean],
   [T('Variance','Դիսպերսիա'),...prefix(varianceSymbol,d.variance)],
   [T('Standard deviation','Ստանդարտ շեղում'),L`\sigma_X=\sqrt{\operatorname{Var}(X)}`],
   [T('Quantile · 0 < q < 1','Քվանտիլ · 0 < q < 1'),...lines(d.quant||L`Q(q)=\min\{k\in\mathbb Z:F(k)\ge q\}`)]
  ]
  const [parameters,support,cdf,,variance]=main
  if(d.infinite)variance.push(varianceSymbol+L`+\infty,\quad `+d.infinite)
  if(id==='poisson')parameters.push(L`\lambda=0\ \Rightarrow\ P(X=0)=1`)
  if(id==='geometric')parameters.push(L`p=1\ \Rightarrow\ P(X=1)=1`)
  if(id==='binomial')parameters.push(L`p=0\ \Rightarrow\ P(X=0)=1`,L`p=1\ \Rightarrow\ P(X=n)=1`)
  if(['gamma','chi2','lognormal','fisher'].includes(id))cdf.push(L`F(x)=0,\quad x\le0`)
  if(id==='beta')cdf.push(L`F(x)=0,\quad x<0`,L`F(x)=1,\quad x>1`)
  if(['binomial','poisson','hyper'].includes(id))cdf.push(id==='hyper'?L`F(x)=0,\quad x<l`:L`F(x)=0,\quad x<0`)

  if(['beta','gamma','chi2','fisher'].includes(id)){
   support.push(L`f(0)=\lim_{x\to 0^+}f(x)`)
   if(id==='beta')support.push(L`f(1)=\lim_{x\to 1^-}f(x)`)
  }
  if(['gamma','chi2','lognormal','fisher','beta'].includes(id))support.push(
    id==='beta'?L`x\notin[0,1]\ \Rightarrow\ f(x)=0`:id==='lognormal'?L`x\le0\ \Rightarrow\ f(x)=0`:L`x<0\ \Rightarrow\ f(x)=0`)
  const probabilities=[
   [t('cdf'),discrete?L`F(x)=\sum_{k\le x}P(X=k)`:L`F(x)=\int_{-\infty}^{x} f(u)\,du`],
   [T('Interval','Միջակայք'),discrete?L`P(a\le X\le b)=F(b)-F(a-1)`:L`P(a\le X\le b)=F(b)-F(a)`,
    discrete?L`P(a\le X\le b)=\sum_{k=a}^{b}P(X=k)`:L`P(a\le X\le b)=\int_a^b f(x)\,dx`,
    discrete?L`a,b\in\mathbb Z,\quad a\le b`:L`a\le b`],
   [T('Left tail','Ձախ պոչ'),L`P(X\le b)=F(b)`],
   [T('Right tail','Աջ պոչ'),discrete?L`P(X\ge a)=1-F(a-1),\quad a\in\mathbb Z`:L`P(X\ge a)=1-F(a)`],
   [T('Point probability','Հավանականությունը կետում'),discrete?L`P(X=k)=F(k)-F(k-1)`:L`P(X=a)=0`],
   [T('Survival function','Գոյատևման ֆունկցիա'),L`S(x)=P(X>x)=1-F(x)`],
   [T('Quantile','Քվանտիլ'),L`Q(q)=\inf\{x:F(x)\ge q\},\;0<q<1`],
   [T('Random sample','Պատահական ընտրանք'),L`U_i\sim U(0,1),\quad X_i=Q(U_i)`]
  ]
  const moments=[
   [T('Expectation of a function','Ֆունկցիայի մաթեմատիկական սպասում'),discrete?L`E[g(X)]=\sum_k g(k)P(X=k)`:L`E[g(X)]=\int_{-\infty}^\infty g(x)f(x)\,dx`],
   [t('rawMoment'),L`m_r=E[X^r]`,...(d.raw?[d.raw]:[])],
   [t('centralMoment'),L`\mu_r=E[(X-E[X])^r]`],
   [T('Variance','Դիսպերսիա'),L`\operatorname{Var}(X)=m_2-m_1^2=\mu_2`],
   [t('standardMoment'),L`\gamma_r=\frac{\mu_r}{\sigma_X^r},\quad \sigma_X>0`],
   [t('skew'),L`\gamma_3=\frac{\mu_3}{\sigma_X^3}`],
   [t('kurt'),L`\gamma_4=\frac{\mu_4}{\sigma_X^4}`],
   [t('excess'),L`\gamma_4-3`],
   [T('Characteristic function','Բնութագրիչ ֆունկցիա'),L`\varphi_X(t)=E[e^{itX}]`]
  ]
  if(d.mgf)moments.push([T('Moment generating function','Մոմենտներ ծնող ֆունկցիա'),L`M_X(t)=E[e^{tX}],\quad M_X(0)=1`,...lines(d.mgf),L`m_r=M_X^{(r)}(0)`])
  const groups={
   main:[T('Distribution','Բաշխում'),main],
   probability:[T('Probabilities','Հավանականություններ'),probabilities],
   moments:[T('Moments','Մոմենտներ'),moments,T('For moments that exist.','Գոյություն ունեցող մոմենտների համար։')]
  }
  if(d.symbols)groups.symbols=[T('Notation','Նշանակումներ'),d.symbols.map(k=>defs[k])]
  return {lead,groups,discrete}
 }

 function statistics(kind){
  const T=bilingual, weighted=kind==='weights', freq=kind==='freq'
  const mu=weighted?L`\mu`:L`\bar x`
  // The frequency calculator expands counts into individual observations.
  // Write the sums directly in terms of the counts instead.
  const avg=term=>(weighted?L`\sum_i p_i `:freq?L`\frac1n\sum_i f_i `:L`\frac1n\sum_{i=1}^n `)+term
  const total=term=>(freq?L`\sum_i f_i `:L`\sum_{i=1}^n `)+term
  const mean=[t('mean'),mu+'='+avg('x_i')]
  const variance=L`\sigma^2=`+avg('(x_i-'+mu+')^2')
  const median=[t('median'),L`\operatorname{Med}(X)=Q(1/2)`]
  const summary=[
   [t('n'),weighted?L`n=|\{x:P(X=x)>0\}|`:freq?L`n=\sum_i f_i,\quad f_i\in\mathbb Z_{\ge0}`:L`n=\sum_{v:c(v)>0}c(v)`],
   mean,
   median,
   [t('modes'),weighted?L`P(X=x)=\sum_{i:x_i=x}p_i`:freq?L`c(x)=\sum_{i:x_i=x}f_i`:L`c(x)=\sum_{i=1}^n \mathbf{1}_{\{x_i=x\}}`,
    weighted?L`\operatorname{Mo}(X)=\arg\max_x P(X=x)`:L`\operatorname{Mo}(X)=\arg\max_x c(x)`],
   [t('variance'),variance],
   [t('sd'),L`\sigma=\sqrt{\sigma^2}`]
  ]
  if(weighted)summary.unshift([t('weighted'),L`p_i\ge0,\quad\sum_i p_i=1`])
  else {
   median.push(L`\operatorname{Med}(X)=\begin{cases}x_{(m+1)}&n=2m+1\\\frac{x_{(m)}+x_{(m+1)}}{2}&n=2m\end{cases}`)
   summary.push(
    [t('sampleVar'),L`s^2=`+(freq?L`\frac{\sum_i f_i(x_i-\bar x)^2}{n-1}`:L`\frac{\sum_{i=1}^n(x_i-\bar x)^2}{n-1}`),L`s^2=\frac{n}{n-1}\sigma^2,\quad n>1`],
    [t('sampleSD'),L`s=\sqrt{s^2}`],
    [t('se'),L`\mathrm{SE}(\bar x)=\frac{s}{\sqrt n}`],
    [t('ci'),L`\bar x\pm t_{1-\alpha/2,\,n-1}\frac{s}{\sqrt n}`,L`T\sim t_{n-1},\quad P(T\le t_{q,n-1})=q`],
    [t('sum'),'S='+total('x_i')],
    [t('sumSq'),'S_2='+total('x_i^2')],
    [t('geomMean'),freq?L`G=\left(\prod_{i:f_i>0} x_i^{f_i}\right)^{1/n}`:L`G=\left(\prod_{i=1}^n x_i\right)^{1/n}`,L`x_i\ge0`],
    [t('harmMean'),freq?L`H=\frac{n}{\sum_{i:f_i>0} f_i/x_i},\quad x_i>0`:L`H=\frac{n}{\sum_{i=1}^n 1/x_i},\quad x_i>0`]
   )
  }
  summary.push([t('rms'),L`\mathrm{RMS}=\sqrt{`+avg('x_i^2')+'}'])
  const centralTerm='(x_i-'+mu+')^k'
  const moments=[
   [t('rawMoment'),'m_k='+avg('x_i^k')],
   [t('centralMoment'),L`\mu_k=`+avg(centralTerm)],
   [t('standardMoment'),L`\gamma_k=\frac{\mu_k}{\sigma^k},\quad \sigma>0`],
   [t('skew'),L`\gamma_3=\frac{\mu_3}{\sigma^3}`],
   [t('kurt'),L`\gamma_4=\frac{\mu_4}{\sigma^4}`],
   [t('excess'),L`\gamma_4-3=\frac{\mu_4}{\sigma^4}-3`]
  ]
  const quantile=weighted?
   [L`F(x)=\sum_{i:x_i\le x}p_i`,L`Q(q)=\min\{x_i:p_i>0,\ F(x_i)\ge q\}`]:
   [L`x_{(1)}\le \cdots \le x_{(n)},\quad 0\le q\le1`,
    L`h=1+(n-1)q,\quad j=\lfloor h\rfloor`,L`r=h-j,\quad l=\min(j+1,n)`,L`Q(q)=(1-r)x_{(j)}+r x_{(l)}`]
  const spread=[
   [t('lo'),weighted?L`x_{\min}=\min_{i:p_i>0}x_i`:L`x_{\min}=x_{(1)}`],
   [t('hi'),weighted?L`x_{\max}=\max_{i:p_i>0}x_i`:L`x_{\max}=x_{(n)}`],
   [t('range'),L`R=x_{\max}-x_{\min}`],
   [T('Quantiles','Քվանտիլներ'),...quantile],
   [t('q1'),L`Q_1=Q(1/4)`],
   [t('q3'),L`Q_3=Q(3/4)`],
   [t('iqr'),L`\mathrm{IQR}=Q_3-Q_1`],
   [t('percentile'),L`P_r=Q(r/100),\quad 0\le r\le100`],
   [t('meanDev'),L`D=`+avg('|x_i-'+mu+'|')],
   [t('cv'),L`\mathrm{CV}=\frac{\sigma}{|`+mu+L`|}\cdot100\%,\quad `+mu+L`\ne0`]
  ]
  const charts=[
   [t('ecdf'),weighted?L`F(x)=\sum_{i:x_i\le x}p_i`:L`F_n(x)=`+avg(L`\mathbf{1}_{\{x_i\le x\}}`)]
  ]
  if(weighted)charts.unshift([t('weighted'),L`P(X=x)=\sum_{i:x_i=x}p_i`])
  else{
   const fences=[L`L=Q_1-1.5\,\mathrm{IQR}`,L`U=Q_3+1.5\,\mathrm{IQR}`]
   spread.push(
    [t('mad'),L`\mathrm{MAD}=\operatorname{Med}(|X-\operatorname{Med}(X)|)`],
    [t('outliers'),...fences,L`N_{\mathrm{out}}=`+total(L`\mathbf{1}_{\{x_i<L\ \lor\ x_i>U\}}`)]
   )
   charts.push(
    [T('Automatic bin count','Սյուների թվի ավտոմատ ընտրություն'),L`m=\min(50,\lceil1+\log_2 n\rceil),\quad R>0`,L`R=0\ \Rightarrow\ m=1,\quad h=1`],
    [T('Bin width and edges','Սյան լայնքն ու սահմանները'),L`h=\frac{x_{\max}-x_{\min}}m,\quad R>0`,L`b_j=x_{\min}+jh,\quad j=0,\ldots,m`,L`R=0\ \Rightarrow\ b_j=x_{\min}-1/2+j`],
    [t('hist'),L`B_j=[b_{j-1},b_j),\quad 1\le j<m`,L`B_m=[b_{m-1},b_m]`,L`n_j=`+total(L`\mathbf{1}_{\{x_i\in B_j\}}`)],
    [t('box'),...fences,L`w_L=\min\{x_i:x_i\ge L\}`,L`w_U=\max\{x_i:x_i\le U\}`]
   )
  }
  const groups={}
  let lead=mean
  if(kind==='pair'){
   const pearson=[t('pearson'),L`r=\frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}}`]
   lead=pearson
   groups.paired=[T('Paired data','Զույգ տվյալներ'),[
    [t('meanY'),L`\bar y=\frac1n\sum_{i=1}^n y_i`],
    [T('Centered sums','Կենտրոնացված գումարներ'),L`S_{xx}=\sum_i(x_i-\bar x)^2`,L`S_{yy}=\sum_i(y_i-\bar y)^2`,L`S_{xy}=\sum_i(x_i-\bar x)(y_i-\bar y)`],
    [t('varY'),L`\sigma_Y^2=S_{yy}/n`],
    [t('cov'),L`\operatorname{Cov}(X,Y)=\frac{S_{xy}}n`],
    [t('sampleCov'),L`s_{xy}=\frac{S_{xy}}{n-1},\quad n>1`],
    pearson,
    [T('Average rank for ties','Հավասար արժեքների միջին ռանգ'),L`\ell_i=\sum_j\mathbf{1}_{\{x_j<x_i\}}`,L`c_i=\sum_j\mathbf{1}_{\{x_j=x_i\}}`,L`R_i(x)=\ell_i+\frac{c_i+1}{2}`],
    [t('spearman'),L`\rho_s=r(R(x),R(y))`],
    [t('scatter'),L`\hat y=a_0+a_1 x`],
    [t('slope'),L`a_1=\frac{S_{xy}}{S_{xx}}`],
    [t('intercept'),L`a_0=\bar y-a_1\bar x`],
    [T('Coefficient of determination','Դետերմինացիայի գործակից'),L`R^2=r^2`]
   ]]
  }
  groups.summary=[T('Summary · X','Ամփոփում · X'),summary,
   weighted?T('Only positive masses count toward the number of distinct values.','Տարբեր արժեքների քանակը հաշվելիս ներառվում են միայն դրական հավանականությամբ արժեքները։'):
   T('Ordered values include repetitions. If all observations are distinct and n > 1, no mode is reported.','Դասավորված շարքում կրկնությունները պահպանվում են։ Եթե n > 1 և բոլոր արժեքները տարբեր են, մոդա չի ցուցադրվում։')]
  groups.spread=[T('Position & spread','Դիրք և ցրվածություն'),spread]
  groups.moments=[T('Moments & shape','Մոմենտներ և ձև'),moments]
  groups.charts=[T('Charts','Գրաֆիկներ'),charts]
  return {lead,groups}
 }

 function regression(kind){
  const T=bilingual, polynomial=kind.startsWith('poly')
  const degree=polynomial?Number(kind.slice(4)):1
  const logX=kind==='logFit'||kind==='powerFit', logY=kind==='expFit'||kind==='powerFit'
  const terms=Array.from({length:degree+1},(_,j)=>'a_'+j+(j===0?'':j===1?'x':'x^'+j))
  const curve=polynomial?(degree>3?L`\sum_{j=0}^{`+degree+'}a_jx^j':terms.join('+')):
   ({logFit:L`a_0+a_1\ln x`,expFit:L`a_0e^{a_1 x}`,powerFit:L`a_0 x^{a_1}`})[kind]
  const lead=[T('Model','Մոդել'),L`\hat y(x)=`+curve]
  const coefficients=[]
  if(degree>3)coefficients.push([T('Expanded form','Բացված տեսք'),L`\begin{aligned}\hat y(x)&=`+terms.slice(0,4).join('+')+L`\\&\quad +`+terms.slice(4).join('+')+L`\end{aligned}`])
  if(degree>1){
   coefficients.push(
    [T('Degree and observations','Աստիճանը և դիտարկումների քանակը'),'d='+degree+L`,\quad |\{x_1,\ldots,x_n\}|\ge d+1`],
    [T('Least squares','Փոքրագույն քառակուսիների մեթոդ'),L`\min_{a_0,\ldots,a_d}\sum_{i=1}^n\left(y_i-\sum_{j=0}^d a_jx_i^j\right)^2`],
    [T('Design matrix','Մոդելի մատրից'),L`A_{ij}=x_i^j,\quad j=0,\ldots,d`,L`a=(a_0,\ldots,a_d)^{\mathsf T}`],
    [T('Normal equations','Նորմալ հավասարումներ'),L`A^{\mathsf T}A\,a=A^{\mathsf T}y`],
    [T('Centered and scaled variable','Կենտրոնացված և մասշտաբավորված փոփոխական'),L`s=\max_i |x_i-\bar x|,\quad z_i=\frac{x_i-\bar x}{s}`],
    [T('QR factorization','QR վերլուծություն'),L`Z_{ij}=z_i^j,\quad Z=QR,\quad Q^{\mathsf T}Q=I`,L`Rb=Q^{\mathsf T}y`],
    [T('Original coefficients','Սկզբնական փոփոխականի գործակիցներ'),L`a_j=\sum_{k=j}^{d}\binom{k}{j}\frac{b_k(-\bar x)^{k-j}}{s^k}`]
   )
  }else{
   const transform=[T('Variables','Փոփոխականներ'),(logX?L`u_i=\ln x_i`:'u_i=x_i')+L`,\quad `+(logY?L`v_i=\ln y_i`:'v_i=y_i')]
   if(logX||logY)transform.push([logX?'x_i>0':'',logY?'y_i>0':''].filter(Boolean).join(L`,\quad `))
   coefficients.push(
    transform,
    [T('Least squares','Փոքրագույն քառակուսիների մեթոդ'),L`\hat v_i=b_0+b_1u_i`,L`\min_{b_0,b_1}\sum_{i=1}^n(v_i-b_0-b_1u_i)^2`],
    [T('Means','Միջիններ'),L`\bar u=\frac1n\sum_i u_i,\quad\bar v=\frac1n\sum_i v_i`],
    [T('Slope in the fitted coordinates','Թեքությունը ընտրված կոորդինատներում'),L`b_1=\frac{\sum_i(u_i-\bar u)(v_i-\bar v)}{\sum_i(u_i-\bar u)^2}`],
    [t('intercept'),L`b_0=\bar v-b_1\bar u`],
    [T('Model coefficients','Մոդելի գործակիցներ'),logY?L`a_0=e^{b_0},\quad a_1=b_1`:L`a_0=b_0,\quad a_1=b_1`]
   )
  }
  coefficients.push([T('Prediction','Կանխատեսում'),L`\hat y_*=\hat y(x_*)`+(logX?L`,\quad x_*>0`:'')])
  const scores=[
   [t('residuals'),L`e_i=y_i-\hat y(x_i)`],
   [T('Sum of squared errors','Սխալների քառակուսիների գումար'),L`\mathrm{SSE}=\sum_{i=1}^n e_i^2`],
   [T('Total sum of squares','Շեղումների քառակուսիների ընդհանուր գումար'),L`\mathrm{SST}=\sum_{i=1}^n(y_i-\bar y)^2`],
   [T('Coefficient of determination','Դետերմինացիայի գործակից'),L`R^2=1-\frac{\mathrm{SSE}}{\mathrm{SST}},\quad \mathrm{SST}>0`],
   [t('adjusted'),L`R_{\mathrm{adj}}^2=1-(1-R^2)\frac{n-1}{n-d-1}`,'d='+degree+L`,\quad n>d+1`],
   [T('Mean squared error','Սխալների քառակուսիների միջին'),L`\mathrm{MSE}=\frac{\mathrm{SSE}}{n}`],
   [T('Root mean squared error','Միջին քառակուսային սխալ'),L`\mathrm{RMSE}=\sqrt{\frac1n\sum_{i=1}^n e_i^2}`],
   [T('Mean absolute error','Միջին բացարձակ սխալ'),L`\mathrm{MAE}=\frac1n\sum_{i=1}^n |e_i|`]
  ]
  return {lead,groups:{
   coefficients:[T('Coefficients','Գործակիցներ'),coefficients],
   scores:[T('Fit quality','Մոդելի գնահատում'),scores,logY?T('Scores use the original Y values.','Ցուցանիշները հաշվվում են սկզբնական Y արժեքներով։'):'']
  }}
 }
 return {distribution,statistics,regression}
})()

