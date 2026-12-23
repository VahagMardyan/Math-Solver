// Offline numeric engine. No DOM dependencies. Distribution parameters are explicit.
const Probability=(()=>{
 const j=typeof jStat==='undefined'?require('./jstat.min.js'):jStat
 const {abs,exp,log,log1p,expm1,sqrt,floor,ceil,min,max,PI}=Math
 const clip=p=>max(0,min(1,p))
 const lg=j.gammaln
 function check(ok,id='checkFields'){if(!ok)throw new Error(id)}
 function number(v){
  const a=String(v).trim().replace(/−/g,'-').split('/')
  check(a.length<=2&&a.every(z=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(z.trim())),'badNumber')
  const n=Number(a[0])/(a.length===1?1:Number(a[1]))
  check(Number.isFinite(n),'badNumber')
  return n
 }
 function list(v){
  const parts=String(v).trim().split(/[,;\s]+/).filter(Boolean)
  check(parts.length>0,'dataEmpty');check(parts.length<=10000,'dataLimit')
  return parts.map(number)
 }
 function nat(v,lo=0,hi=2000){check(Number.isInteger(v)&&v>=lo&&v<=hi,'integerRange');return v}
 function fact(n,k=1){
  nat(n);nat(k,1)
  let a=1n
  for(let i=n;i>0;i-=k)a*=BigInt(i)
  return a
 }
 function choose(n,k){
  check(k>=0&&k<=n,'kRange')
  k=min(k,n-k)
  let a=1n
  for(let i=1;i<=k;i++)a=a*BigInt(n-k+i)/BigInt(i)
  return a
 }
 function counting(op,inputs){
  if(op==='multinomial'){
   const counts=list(inputs[0]);counts.forEach(k=>nat(k))
   return fact(sum(counts))/counts.reduce((v,k)=>v*fact(k),1n)
  }
  const a=inputs.map(number),[n,k,r]=a
  if(['classic','union','inter','conditional','bayes','atleast','total','comp','indep','binProb'].includes(op)){
   const prob=p=>{check(p>=0&&p<=1,'probRange');return p}
   if(op==='classic'){check(nat(k,1,1e12)>=nat(n,0,1e12),'kRange');return n/k}
   if(op==='atleast'){prob(n);nat(k,1,1e9);return -expm1(k*log1p(-n))}
   if(op==='binProb'){nat(n,0,1000);nat(k);check(k<=n,'kRange');prob(r);return model('binomial',[n,r]).pdf(k)}
   a.forEach(prob)
   if(op==='comp')return 1-n
   if(op==='indep')return n*k
   if(op==='inter'){check(n>0,'undefinedProb');return n*k}
   if(op==='union'){check(r<=min(n,k)&&r>=n+k-1-1e-14,'badIntersection');return clip(n+k-r)}
   if(op==='conditional'){check(k>0,'undefinedProb');check(n<=k,'badIntersection');return n/k}
   const total=n*k+(1-n)*r
   if(op==='total')return total
   check(total>0,'undefinedProb');return n*k/total
  }
  nat(n);if(k!==undefined)nat(k)
  switch(op){
   case 'factorial':return fact(n)
   case 'double':return fact(n,2)
   case 'multi':return fact(n,k)
   case 'subfact':{
    let a=1n,b=0n
    for(let i=2;i<=n;i++)[a,b]=[b,BigInt(i-1)*(a+b)]
    return n===0?a:b
   }
   case 'perm':check(k<=n,'kRange');return fact(n)/fact(n-k)
   case 'permRep':return BigInt(n)**BigInt(k)
   case 'comb':return choose(n,k)
   case 'combRep':return n===0?(k===0?1n:0n):choose(n+k-1,k)
   case 'circle':return fact(nat(n,1)-1)
   case 'catalan':return choose(2*n,n)/BigInt(n+1)
   case 'fall':return k>n?0n:fact(n)/fact(n-k)
   case 'rise':{let a=1n;for(let i=0;i<k;i++)a*=BigInt(n+i);return a}
  }
  throw Error('checkFields')
 }
 function sum(a){
  let s=0,c=0
  for(const v of a){let y=v-c,t=s+y;c=(t-s)-y;s=t}
  return s
 }
 // Regularized incomplete gamma. Compute the small tail directly.
 function gamma(a,x,upper=false){
  if(x<=0)return upper?1:0
  if(x===Infinity)return upper?0:1
  const f=exp(a*log(x)-x-lg(a))
  if(x<a+1){
   let t=1/a,s=t
   for(let i=1;i<=4096;i++){t*=x/(a+i);s+=t;if(abs(t)<1e-15*s)break}
   return clip(upper?1-s*f:s*f)
  }
  let b=x+1-a,c=1e290,d=1/b,h=d
  for(let i=1;i<=4096;i++){
   const z=i*(a-i);b+=2
   d=1/((b+z*d)||1e-290);c=b+z/c||1e-290
   h*=c*d;if(abs(c*d-1)<1e-14)break
  }
  return clip(upper?h*f:1-h*f)
 }
 const Phi=z=>abs(z)<5?.5*(1+j.erf(z/Math.SQRT2)):z<0?gamma(.5,z*z/2,true)/2:1-gamma(.5,z*z/2,true)/2
 const norm=z=>exp(-z*z/2)/sqrt(2*PI)
 const lchoose=(n,k)=>lg(n+1)-lg(k+1)-lg(n-k+1)
 function model(kind,p){
  const [a,b,c]=p
  check(p.every(Number.isFinite),'badNumber')
  let pdf,cdf,sf,mean,variance,domain,discrete=false,low=-Infinity,high=Infinity
  function finite(start,end,logp){
   discrete=true;low=start;high=end
   const mass=Array.from({length:end-start+1},(_,i)=>exp(logp(i+start)))
   const total=sum(mass);check(total>0,'checkFields')
   const left=[],right=[]
   let s=0
   for(let i=0;i<mass.length;i++){mass[i]/=total;left.push(clip(s+=mass[i]))}
   s=0
   for(let i=mass.length-1;i>=0;i--){right[i]=clip(s);s+=mass[i]}
   pdf=x=>mass[x-start]??0
   cdf=x=>x<start?0:x>=end?1:left[floor(x)-start]
   sf=x=>x<start?1:x>=end?0:right[floor(x)-start]
  }
  switch(kind){
   case 'normal':
   case 'lognormal':{
    check(b>0,'positiveParam')
    if(kind==='normal'){
     mean=a;variance=b*b;domain=[a-4*b,a+4*b]
     pdf=x=>norm((x-a)/b)/b;cdf=x=>Phi((x-a)/b);sf=x=>Phi((a-x)/b)
    }else{
     low=0;mean=exp(a+b*b/2);variance=expm1(b*b)*mean*mean
     domain=[0,exp(a+2.6*b)]
     pdf=x=>x<=0?0:norm((log(x)-a)/b)/(x*b)
     cdf=x=>x<=0?0:Phi((log(x)-a)/b);sf=x=>x<=0?1:Phi((a-log(x))/b)
    }
    break
   }
   case 'uniform':
    check(a<b,'uniformOrder');low=a;high=b;mean=(a+b)/2;variance=(b-a)**2/12
    domain=[a-(b-a)*.15,b+(b-a)*.15];pdf=x=>x<a||x>b?0:1/(b-a)
    cdf=x=>clip((x-a)/(b-a));sf=x=>clip((b-x)/(b-a));break
   case 'exponential':
    check(a>0,'positiveParam');low=0;mean=1/a;variance=mean*mean
    domain=[0,6/a];pdf=x=>x<0?0:a*exp(-a*x);cdf=x=>x<=0?0:-expm1(-a*x);sf=x=>x<=0?1:exp(-a*x);break
   case 'student':{
    check(a>0,'positiveParam')
    mean=a>1?0:null;variance=a>2?a/(a-2):a>1?Infinity:null
    domain=[-6,6]
    const base=exp(lg((a+1)/2)-lg(a/2))/sqrt(a*PI)
    pdf=x=>base*(1+x*x/a)**(-(a+1)/2)
    cdf=x=>{const t=.5*j.ibeta(a/(a+x*x),a/2,.5);return x<0?t:1-t}
    sf=x=>cdf(-x);break
   }
   case 'chi2':
   case 'gamma':{
    const k=kind==='gamma'?a:a/2,theta=kind==='gamma'?b:2
    check(k>0&&theta>0,'positiveParam')
    low=0;mean=k*theta;variance=k*theta*theta
    domain=[max(0,mean-5*sqrt(variance)),mean+5*sqrt(variance)]
    pdf=x=>x<0?0:x===0?(k===1?1/theta:k>1?0:Infinity):exp((k-1)*log(x/theta)-x/theta-lg(k))/theta
    cdf=x=>gamma(k,x/theta);sf=x=>gamma(k,x/theta,true);break
   }
   case 'beta':{
    check(a>0&&b>0,'positiveParam')
    low=0;high=1;mean=a/(a+b);variance=mean*(1-mean)/(a+b+1)
    domain=[0,1];const lb=lg(a+b)-lg(a)-lg(b)
    pdf=x=>x<0||x>1?0:x===0?(a===1?b:a>1?0:Infinity):x===1?(b===1?a:b>1?0:Infinity):exp(lb+(a-1)*log(x)+(b-1)*log1p(-x))
    cdf=x=>x<=0?0:x>=1?1:j.ibeta(x,a,b)
    sf=x=>x<=0?1:x>=1?0:j.ibeta(1-x,b,a);break
   }
   case 'fisher':{
    check(a>0&&b>0,'positiveParam')
    low=0;mean=b>2?b/(b-2):null;variance=b>4?2*b*b*(a+b-2)/(a*(b-2)**2*(b-4)):b>2?Infinity:null
    domain=[0,6];const lb=lg((a+b)/2)-lg(a/2)-lg(b/2)
    pdf=x=>x<0?0:x===0?(a===2?1:a>2?0:Infinity):exp(lb+a/2*log(a/b)+(a/2-1)*log(x)-(a+b)/2*log1p(a*x/b))
    cdf=x=>x<=0?0:j.ibeta(a*x/(a*x+b),a/2,b/2)
    sf=x=>x<=0?1:j.ibeta(b/(a*x+b),b/2,a/2);break
   }
   case 'bernoulli':
   case 'binomial':{
    const n=kind==='bernoulli'?1:nat(a,0,1000),q=kind==='bernoulli'?a:b
    check(q>=0&&q<=1,'probRange')
    mean=n*q;variance=mean*(1-q)
    finite(0,n,k=>q===0||q===1?(k===mean?0:-Infinity):lchoose(n,k)+k*log(q)+(n-k)*log1p(-q));break
   }
   case 'poisson':
    check(a>=0&&a<=1000,'checkFields');low=0;mean=variance=a;discrete=true
    pdf=x=>x<0||!Number.isInteger(x)?0:a===0?+(x===0):exp(x*log(a)-a-lg(x+1))
    cdf=x=>x<0?0:x>10000?1:gamma(floor(x)+1,a,true)
    sf=x=>x<0?1:x>10000?0:gamma(floor(x)+1,a);break
   case 'geometric':
    check(a>0&&a<=1,'geoRange');low=1;discrete=true
    mean=1/a;variance=(1-a)/a**2
    pdf=x=>x>=1&&Number.isInteger(x)?a*(1-a)**(x-1):0
    cdf=x=>x<1?0:-expm1(floor(x)*log1p(-a));sf=x=>x<1?1:exp(floor(x)*log1p(-a));break
   case 'hyper':{
    const N=nat(a,1,10000),K=nat(b,0,10000),n=nat(c,0,10000)
    check(K<=N&&n<=N,'hyperRange')
    mean=n*K/N;variance=N===1?0:mean*(1-K/N)*(N-n)/(N-1)
    finite(max(0,n-N+K),min(K,n),k=>lchoose(K,k)+lchoose(N-K,n-k)-lchoose(N,n));break
   }
   default:throw Error('checkFields')
  }
  if(discrete){
   const span=max(4,4.5*sqrt(variance))
   domain=[max(low,floor(mean-span))-.7,min(high,ceil(mean+span))+.7]
  }
  check(domain.every(Number.isFinite)&&domain[1]>domain[0],'checkFields')
  function interval(l,r){
   if(discrete){l=ceil(l);r=floor(r);if(r<l)return 0;l--}
   if(r<=l)return 0
   return clip(cdf(l)>.5?sf(l)-sf(r):cdf(r)-cdf(l))
  }
  function quantile(q){
   check(q>0&&q<1,'quantRange')
   if(q===.5){
    if(kind==='student')return 0
    if(kind==='normal'||kind==='uniform')return mean
    if(kind==='lognormal')return exp(a)
    if(kind==='beta'&&a===b)return .5
   }
   if(kind==='geometric')return a===1?1:Math.max(1,Math.ceil(Math.log1p(-q)/Math.log1p(-a)-1e-13))
   let [l,r]=domain,step=r-l
   for(let i=0;i<90&&cdf(l)>=q;i++)l-=step*=2
   step=domain[1]-domain[0]
   for(let i=0;i<90&&cdf(r)<q;i++)r+=step*=2
   if(discrete){
    l=floor(l);r=ceil(r)
    while(r-l>1){let mid=floor((l+r)/2);if(cdf(mid)>=q*(1-2e-14))r=mid;else l=mid}
    return max(low,min(high,r))
   }
   if(low!==-Infinity)l=max(l,low)
   if(high!==Infinity)r=min(r,high)
   for(let i=0;i<110;i++){let mid=(l+r)/2;if(mid===r||mid===l)break;if(cdf(mid)>=q)r=mid;else l=mid}
   return (l+r)/2
  }
  return {pdf,cdf,sf,mean,variance,discrete,domain,interval,quantile,low,high}
 }
 const average=a=>sum(a)/a.length
 function quant(a,q){
  const i=(a.length-1)*q,k=floor(i)
  return a[k]+(i-k)*(a[min(k+1,a.length-1)]-a[k])
 }
 function ranks(a){
  let ix=a.map((_,i)=>i).sort((i,j)=>a[i]-a[j]),result=[]
  for(let i=0;i<a.length;){
   let k=i+1
   while(k<a.length&&a[ix[k]]===a[ix[i]])k++
   for(let h=i;h<k;h++)result[ix[h]]=(i+k+1)/2
   i=k
  }
  return result
 }
 function paired(x,y){
  const xm=average(x),ym=average(y)
  const xx=sum(x.map(v=>(v-xm)**2)),yy=sum(y.map(v=>(v-ym)**2))
  const xy=sum(x.map((v,i)=>(v-xm)*(y[i]-ym)))
  const slope=xx?xy/xx:null,intercept=xx?ym-slope*xm:null
  const r=xx&&yy?max(-1,min(1,xy/sqrt(xx*yy))):null
  return {slope,intercept,pearson:r,r2:r==null?null:r*r,cov:xy/x.length,sampleCov:x.length>1?xy/(x.length-1):null}
 }
 function stats(data,kind,aux,order=3,pct=90,bins=0,level=95){
  let x=list(data),y=null,w=null
  if(kind!=='raw'){
   let z=list(aux);check(z.length===x.length,'pairSize')
   if(kind==='pair')y=z
   if(kind==='freq'){
    z.forEach(v=>nat(v,0,10000));check(sum(z)>0&&sum(z)<=10000,'dataLimit')
    x=x.flatMap((v,i)=>Array(z[i]).fill(v))
   }
   if(kind==='weights'){
    check(z.every(v=>v>=0)&&abs(sum(z)-1)<1e-9,'weightsError')
    w=z.map(v=>v/sum(z))
   }
  }
  nat(order,0,20);nat(bins,0,100);check(pct>=0&&pct<=100,'percentRange')
  check([...x,...(y||[])].every(v=>abs(v)<=1e12),'dataRange')
  const n=x.length
  const pairs=new Map()
  x.forEach((v,i)=>{if(!w||w[i]>0)pairs.set(v,(pairs.get(v)||0)+(w?w[i]:1))})
  const counts=[...pairs.entries()].sort((a,b)=>a[0]-b[0])
  const a=x.slice().sort((a,b)=>a-b)
  const lo=counts[0][0],hi=counts[counts.length-1][0]
  const ev=fn=>sum(x.map((v,i)=>fn(v)*(w?w[i]:1)))/(w?1:n)
  const mean=lo===hi?lo:ev(v=>v)
  const centered=k=>ev(v=>(v-mean)**k)
  const variance=centered(2),sd=sqrt(variance)
  const sampleVar=n>1&&!w?variance*n/(n-1):null
  const quantile=q=>{
   if(!w)return quant(a,q)
   let s=0
   for(const [v,p] of counts)if((s+=p)>=q-1e-14)return v
   return hi
  }
  const median=quantile(.5),q1=quantile(.25),q3=quantile(.75),iqr=q3-q1
  const peak=max(...counts.map(v=>v[1]))
  const modes=counts.filter(([v,f])=>f===peak).map(z=>z[0])
  const desc={n:w?counts.length:n,mean,median,modes:!w&&peak===1&&n>1?[]:modes,variance,sd,
    lo,hi,range:hi-lo,q1,q3,iqr,percentile:quantile(pct/100),meanDev:ev(v=>abs(v-mean)),
    rms:sqrt(ev(v=>v*v)),skew:sd?centered(3)/sd**3:null,
    kurt:sd?centered(4)/variance**2:null,excess:sd?centered(4)/variance**2-3:null,
    cv:mean!==0?100*sd/abs(mean):null,rawMoment:ev(v=>v**order),
    centralMoment:order===1?0:centered(order),standardMoment:sd?ev(v=>((v-mean)/sd)**order):null}
  if(!w){
   const se=n>1?sqrt(sampleVar/n):null
   Object.assign(desc,{sum:sum(x),sumSq:sum(x.map(v=>v*v)),sampleVar,sampleSD:n>1?sqrt(sampleVar):null,se,
    geomMean:lo>0?exp(average(x.map(log))):lo===0?0:null,harmMean:lo>0?1/average(x.map(v=>1/v)):null,
    mad:quant(x.map(v=>abs(v-median)).sort((a,b)=>a-b),.5),
    outliers:x.filter(v=>v<q1-1.5*iqr||v>q3+1.5*iqr).length})
   if(n>1){
    const margin=se*model('student',[n-1]).quantile(.5+level/200)
    desc.ci=[mean-margin,mean+margin]
   }
  }
  if(y){
   const fit=paired(x,y),ym=average(y)
   Object.assign(desc,fit,{spearman:paired(ranks(x),ranks(y)).pearson,meanY:ym,varY:average(y.map(v=>(v-ym)**2))})
  }
  let total=0
  const cdf=counts.map(([v,f])=>[v,total+=w?f:f/n])
  cdf[cdf.length-1][1]=1
  const nb=hi===lo?1:bins||min(50,ceil(Math.log2(n)+1)),dx=hi===lo?1:(hi-lo)/nb,origin=hi===lo?lo-.5:lo
  const hist=Array.from({length:nb},(_,i)=>[origin+(i+.5)*dx,0])
  for(let [v,f] of counts)hist[min(nb-1,max(0,floor((v-origin)/dx)))][1]+=f
  return {x,y,w,a,desc,counts,cdf,hist,dx}
 }
 return {model,stats,counting,number,list,check,nat,sum}
})()
if(typeof module!=='undefined')module.exports=Probability
