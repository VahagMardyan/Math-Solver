from scipy import stats as st
import json,subprocess, numpy as np
pairs=[
('normal',[1.5,2],st.norm(1.5,2)), ('normal',[0,1],st.norm()),('student',[7],st.t(7)),('student',[100],st.t(100)),('lognormal',[-1,.5],st.lognorm(.5,scale=np.exp(-1))),('uniform',[-1,4],st.uniform(-1,5)),('exponential',[2],st.expon(scale=.5)),('gamma',[.5,2],st.gamma(.5,scale=2)),('gamma',[3,1.5],st.gamma(3,scale=1.5)),('chi2',[3],st.chi2(3)),('beta',[3,4],st.beta(3,4)),('beta',[.5,.5],st.beta(.5,.5)),('fisher',[3,8],st.f(3,8)),('bernoulli',[.3],st.bernoulli(.3)),('binomial',[30,.3],st.binom(30,.3)),('poisson',[7],st.poisson(7)),('geometric',[.1],st.geom(.1)),('hyper',[100,15,20],st.hypergeom(100,15,20))]
xs=[-2,-.5,.1,.6,1,1.5,2,3,5,10,15,30]
qs=[.01,.25,.5,.9,.99]
args=json.dumps([xs,qs,[(a,b) for a,b,d in pairs]])
code="""import { ProbabilityEngine } from './assets/Statistics/probability.js'
import jStat from './assets/Vendor/jStat/jstat.min.js'
const M = new ProbabilityEngine(jStat)
let [xs,qs,ps]="""+args+"""
console.log(JSON.stringify(ps.map(([kind,p])=>{const m=M.model(kind,p);return [xs.map(x=>m.pdf(x)),xs.map(x=>m.cdf(x)),xs.map(x=>m.sf(x)),qs.map(x=>m.quantile(x)),m.mean,m.variance]})))"""
out=json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))
n=0
for (kind,p,d),results in zip(pairs,out):
 ref=[(d.pdf if hasattr(d,'pdf') else d.pmf)(xs),d.cdf(np.floor(xs) if kind=='hyper' else xs),d.sf(np.floor(xs) if kind=='hyper' else xs),d.ppf(qs),d.mean(),d.var()]
 for f,values,expected in zip(['density','cdf','sf','ppf','mean','var'],results,ref):
  for x,y in zip(np.atleast_1d(values),np.atleast_1d(expected)):
   if x is None and not np.isfinite(y):continue
   assert x is not None and np.isclose(x,y,atol=1e-8,rtol=2e-7), (kind,p,f,x,y)
   n+=1
print(n, "SciPy comparisons")
