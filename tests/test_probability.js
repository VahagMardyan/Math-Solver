const assert = require('node:assert/strict')
const jStat = require('../assets/Vendor/jStat/jstat.min.js')

async function run() {
  const {ProbabilityEngine} = await import('../assets/Statistics/probability.js')
  const {Regression} = await import('../assets/Statistics/regression.js')
  const {counting, model, stats} = new ProbabilityEngine(jStat)
  const R = new Regression()
  const close=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol, x+' ≠ '+y)
  for(const [id,v,expected] of [
   ['factorial',[0],1n],['subfact',[0],1n],['subfact',[1],0n],['subfact',[6],265n],['multi',[10,3],280n],
   ['comb',[100,50],100891344545564193334812497256n],['perm',[8,3],336n],['combRep',[5,3],35n],['multinomial',['2,3,1'],60n]
  ])assert.equal(counting(id,v),expected)
  close(counting('bayes',[.2,.6,.1]),.6)
  close(counting('conditional',['1/3','2/3']),.5)
  assert.throws(()=>counting('multi',[6,0]))
  assert.throws(()=>counting('union',[.9,.9,.25]))
  const gaussian=model('normal',[0,1])
  close(gaussian.interval(-1,1),.682689492137086)
  close(gaussian.quantile(.975),1.95996398454)
  close(gaussian.sf(9),1.12858840595e-19,1e-25)
  for(const [kind,p,m,v] of [
   ['normal',[3,2],3,4],['uniform',[0,6],3,3],['exponential',[2],.5,.25],
   ['student',[5],0,5/3],['chi2',[3],3,6],['gamma',[3,2],6,12],['beta',[2,2],.5,.05],
   ['lognormal',[0,1],Math.exp(.5),Math.E*(Math.E-1)],['fisher',[4,8],4/3,20/9],
   ['bernoulli',[.4],.4,.24],['binomial',[10,.3],3,2.1],['geometric',[.5],2,2],
   ['poisson',[3],3,3],['hyper',[50,15,10],3,84/49]
  ]){
   const dist=model(kind,p)
   close(dist.mean,m);close(dist.variance,v)
   for(const q of [.01,.25,.5,.95,.99]){
    const x=dist.quantile(q)
    if(dist.discrete)assert.ok(dist.cdf(x-1)<q+1e-10&&dist.cdf(x)>=q-1e-10)
    else close(dist.cdf(x),q)
    close(dist.cdf(x)+dist.sf(x),1)
   }
  }
  close(model('binomial',[10,.5]).interval(3,7),.890625)
  close(model('binomial',[8,1]).pdf(8),1)
  close(model('poisson',[0]).pdf(0),1)
  close(model('geometric',[1]).cdf(1),1)
  const s=stats('1 2 3 4 5','raw',null,4).desc
  close(s.mean,3);close(s.variance,2);close(s.sampleVar,2.5);close(s.centralMoment,6.8)
  close(s.ci[0],1.03675683852,1e-6)
  assert.equal(stats('3','raw').desc.sampleVar,null)
  assert.equal(stats('1 2','freq','2 2').desc.median,1.5)
  close(stats('0 1','weights','.7 .3').desc.variance,.21)
  close(stats('1 3 2 2','pair','4 1 2 2').desc.spearman,-1)
  assert.throws(()=>stats('1 2','weights','.4 .8'))
  const x=[1,2,3,4,5,6,7,8]
  for(const kind of R.kinds){
   const fn=kind==='logFit'?v=>2+3*Math.log(v):kind==='powerFit'?v=>5*v**1.4:kind==='expFit'?v=>4*Math.exp(v*.3):v=>2*v**Number(kind.slice(-1))-4*v+7
   const r=R.fit(x,x.map(fn),kind)
   close(r.predict(3.5),fn(3.5),1e-7);close(r.r2,1)
  }
  assert.throws(()=>R.fit([1,1],[1,3],'poly1'))
  assert.throws(()=>R.fit([-1,1],[1,2],'logFit'))
  console.log('Probability, statistics, 14 distributions and 9 regression models passed.')
}
run().catch(error => { console.error(error); process.exitCode = 1 })
