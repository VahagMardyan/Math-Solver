Object.assign(dictionary,{
 counting:['Probability & counting','Հավանականություն և կոմբինատորիկա'],statistics:['Statistics','Վիճակագրություն'],distributions:['Distributions','Բաշխումներ'],regression:['Regression','Ռեգրեսիա'],
 copy:['Copy','Պատճենել'],copied:['Copied','Պատճենվեց'],copyAll:['Copy table','Պատճենել աղյուսակը'],copyFail:['Select the text to copy','Ընտրիր տեքստը և պատճենիր'],
 checkFields:['Check the parameter values.','Ստուգիր պարամետրերը։'],badNumber:['Enter a finite number or a fraction such as 1/3.','Գրիր թիվ կամ կոտորակ, օրինակ՝ 1/3։'],
 integerRange:['Use integers within the indicated range.','Մուտքագրիր ամբողջ թվեր նշված սահմաններում։'],kRange:['The selected count cannot exceed the total.','Ընտրված քանակը չի կարող գերազանցել ընդհանուր քանակը։'],
 probRange:['Probabilities must be between 0 and 1.','Հավանականությունները պետք է լինեն 0-ից 1 միջակայքում։'],badIntersection:['The intersection is inconsistent with the supplied probabilities.','Հատման հավանականությունը չի համապատասխանում նշված հավանականություններին։'],undefinedProb:['The conditioning event has zero probability.','Պայմանավորող պատահույթի հավանականությունը զրո է։'],
 positiveParam:['Scale and shape parameters must be positive.','Մասշտաբի և ձևի պարամետրերը պետք է դրական լինեն։'],uniformOrder:['The lower bound must be smaller than the upper bound.','Ստորին սահմանը պետք է փոքր լինի վերինից։'],geoRange:['Use 0 < p ≤ 1.','Պետք է լինի 0 < p ≤ 1։'],hyperRange:['K and n must not exceed N.','K-ն ու n-ը չպետք է գերազանցեն N-ը։'],quantRange:['Use 0 < q < 1.','Պետք է լինի 0 < q < 1։'],
 percentRange:['Percentile must be within 0–100.','Պրոցենտիլը պետք է լինի 0–100 միջակայքում։'],pairSize:['Enter the same number of values in both lists.','Երկու շարքերում արժեքների քանակը պետք է համընկնի։'],dataEmpty:['Enter data first.','Նախ մուտքագրիր տվյալները։'],dataLimit:['Use 1–10,000 observations.','Մուտքագրիր 1–10 000 դիտարկում։'],dataRange:['Use values with magnitude up to 10¹².','Թվերի բացարձակ արժեքը չպետք է գերազանցի 10¹²-ը։'],weightsError:['Probabilities must be nonnegative and sum to 1.','Հավանականությունները պետք է ոչ բացասական լինեն և գումարով տան 1։'],
 fitCount:['Add more pairs for this degree.','Այս աստիճանի համար ավելացրու կետեր։'],fitRank:['Use more distinct X values or a lower degree.','Ավելացրու տարբեր X արժեքներ կամ փոքրացրու աստիճանը։'],positiveX:['This model needs X > 0.','Այս մոդելի համար պետք է X > 0։'],positiveY:['This model needs Y > 0.','Այս մոդելի համար պետք է Y > 0։'],
 poly1:['Linear','Գծային'],poly2:['Quadratic','Քառակուսային'],poly3:['Cubic','Խորանարդային'],poly4:['Polynomial · 4','Բազմանդամային · 4'],poly5:['Polynomial · 5','Բազմանդամային · 5'],poly6:['Polynomial · 6','Բազմանդամային · 6'],logFit:['Logarithmic','Լոգարիթմական'],expFit:['Exponential','Ցուցչային'],powerFit:['Power','Աստիճանային'],
 raw:['Observations','Դիտարկումներ'],freq:['Frequency table','Հաճախականություններ'],weights:['Discrete X and P(X)','Դիսկրետ X և P(X)'],pair:['Paired X and Y','Զույգեր՝ X և Y'],
 n:['Count','Քանակ'],mean:['Mean','Միջին'],median:['Median','Մեդիան'],modes:['Mode','Մոդա'],variance:['Population variance · σ²','Համակցության դիսպերսիա · σ²'],sd:['Population SD · σ','Համակցության ստանդարտ շեղում · σ'],sampleVar:['Sample variance · s²','Ուղղված ընտրանքային դիսպերսիա · s²'],sampleSD:['Sample SD · s','Ընտրանքային ստանդարտ շեղում · s'],se:['Standard error of mean','Միջինի ստանդարտ սխալ'],lo:['Minimum','Նվազագույն'],hi:['Maximum','Առավելագույն'],range:['Range','Թափք'],q1:['Lower quartile · Q₁','Ստորին քառորդական · Q₁'],q3:['Upper quartile · Q₃','Վերին քառորդական · Q₃'],iqr:['Interquartile range','Միջքառորդական լայնք'],percentile:['Percentile','Պրոցենտիլ'],meanDev:['Mean absolute deviation','Միջին բացարձակ շեղում'],rms:['Root mean square','Միջին քառակուսային'],skew:['Skewness','Ասիմետրիա'],kurt:['Kurtosis','Կուրտոզիս'],excess:['Excess kurtosis','Էքսցես'],cv:['Coefficient of variation · %','Վարիացիայի գործակից · %'],
 rawMoment:['Raw moment','Սկզբնական մոմենտ'],centralMoment:['Central moment','Կենտրոնական մոմենտ'],standardMoment:['Standardized moment','Ստանդարտացված մոմենտ'],sum:['Sum','Գումար'],sumSq:['Sum of squares','Քառակուսիների գումար'],geomMean:['Geometric mean','Միջին երկրաչափական'],harmMean:['Harmonic mean','Միջին ներդաշնակ'],mad:['Median absolute deviation','Բացարձակ շեղումների մեդիան'],outliers:['Outliers · 1.5 IQR','Արտանետումներ · 1.5 IQR'],ci:['Mean CI · Student t','Միջինի վստահության միջակայք · t'],
 meanY:['Mean of Y','Y-ի միջին'],varY:['Population variance of Y','Y-ի դիսպերսիա'],cov:['Population covariance','Համակցության կովարիացիա'],sampleCov:['Sample covariance','Ընտրանքային կովարիացիա'],pearson:['Pearson r','Պիրսոնի r'],spearman:['Spearman ρ','Սպիրմենի ρ'],slope:['Slope','Թեքություն'],intercept:['Intercept','Ազատ անդամ'],r2:['R²','R²'],adjusted:['Adjusted R²','Ճշգրտված R²'],rmse:['RMSE','RMSE'],mae:['MAE','MAE'],sse:['SSE','SSE'],
 hist:['Histogram','Հիստոգրամ'],ecdf:['Empirical CDF','Էմպիրիկ բաշխման ֆունկցիա'],box:['Box plot','Արկղային գծապատկեր'],scatter:['Scatter plot','Ցրման դիագրամ'],weighted:['Probability mass','Հավանականություններ'],residuals:['Residuals','Մնացորդներ'],fit:['Fitted curve','Ռեգրեսիայի կոր'],
 normal:['Normal','Նորմալ'],uniform:['Uniform','Հավասարաչափ'],exponential:['Exponential','Ցուցչային'],student:['Student t','Ստյուդենտի t'],chi2:['Chi-square · χ²','Խի քառակուսի · χ²'],fisher:['Fisher F','Ֆիշերի F'],gamma:['Gamma','Գամմա'],beta:['Beta','Բետա'],lognormal:['Lognormal','Լոգնորմալ'],bernoulli:['Bernoulli','Բեռնուլիի'],binomial:['Binomial','Բինոմական'],poisson:['Poisson','Պուասոնի'],geometric:['Geometric','Երկրաչափական'],hyper:['Hypergeometric','Հիպերերկրաչափական'],
 between:['P(a ≤ X ≤ b)','P(a ≤ X ≤ b)'],leftTail:['P(X ≤ b)','P(X ≤ b)'],rightTail:['P(X ≥ a)','P(X ≥ a)'],point:['P(X = a)','P(X = a)'],density:['Density · PDF','Խտություն · PDF'],pmass:['Mass · PMF','Հավանականություն · PMF'],cdf:['Cumulative · CDF','Բաշխման ֆունկցիա · CDF'],
 noMode:['No repeated value','Կրկնվող արժեք չկա'],badLimits:['Use a ≤ b.','Պետք է լինի a ≤ b։'],undefinedStat:['Undefined','Սահմանված չէ']
})
// id, English, Armenian, fields, sample, formula
const countRows=[
 ['factorial','Factorial · n!','Ֆակտորիալ · n!',['n'],[6],'n!=1\\cdot2\\cdots n'],
 ['subfact','Subfactorial · !n','Սուբֆակտորիալ · !n',['n'],[6],'!n=n!\\sum_{j=0}^{n}\\frac{(-1)^j}{j!}'],
 ['double','Double factorial · n!!','Կրկնակի ֆակտորիալ · n!!',['n'],[9],'n!!=n(n-2)(n-4)\\cdots'],
 ['multi','Multifactorial · step k','Բազմակի ֆակտորիալ · քայլը k',['n','k'],[10,3],'n!_{(k)}=n(n-k)(n-2k)\\cdots'],
 ['perm','Arrangements · nPk','Կարգավորություններ · nPk',['n','k'],[8,3],'A_n^k=\\frac{n!}{(n-k)!}'],
 ['permRep','Arrangements with repetition','Կարգավորություններ կրկնությամբ',['n','k'],[4,3],'n^k'],
 ['comb','Combinations · nCk','Զուգորդություններ · nCk',['n','k'],[8,3],'C_n^k=\\frac{n!}{k!(n-k)!}'],
 ['combRep','Combinations with repetition','Զուգորդություններ կրկնությամբ',['n','k'],[5,3],'\\binom{n+k-1}{k}'],
 ['multinomial','Multiset permutations','Տեղափոխություններ կրկնությամբ',['n₁, n₂, …'],['2, 3, 1'],'\\frac{(n_1+\\cdots+n_r)!}{n_1!\\cdots n_r!}'],
 ['circle','Circular permutations','Շրջանային տեղափոխություններ',['n'],[6],'(n-1)!'],
 ['rise','Rising factorial','Աճող ֆակտորիալ',['n','k'],[5,3],'\\prod_{j=0}^{k-1}(n+j)'],
 ['fall','Falling factorial','Նվազող ֆակտորիալ',['n','k'],[7,4],'\\prod_{j=0}^{k-1}(n-j)'],
 ['catalan','Catalan number','Կատալանի թիվ',['n'],[5],'\\frac{1}{n+1}\\binom{2n}{n}'],
 ['classic','Equally likely outcomes','Հավասարահնար ելքեր',['m','n'],[3,10],'P(A)=\\frac{m}{n}'],
 ['comp','Complement','Հակադիր պատահույթ',['P(A)'],[.2],'P(\\bar A)=1-P(A)'],
 ['union','Union','Միավորում',['P(A)','P(B)','P(A∩B)'],[.4,.5,.2],'P(A\\cup B)=P(A)+P(B)-P(A\\cap B)'],
 ['indep','Independent events · intersection','Անկախ պատահույթների հատում',['P(A)','P(B)'],[.4,.5],'P(A\\cap B)=P(A)P(B)'],
 ['inter','Multiplication rule','Բազմապատկման կանոն',['P(A)','P(B|A)'],[.6,.3],'P(A\\cap B)=P(A)P(B|A)'],
 ['conditional','Conditional probability','Պայմանական հավանականություն',['P(A∩B)','P(B)'],[.2,.5],'P(A|B)=\\frac{P(A\\cap B)}{P(B)}'],
 ['total','Total probability','Լրիվ հավանականություն',['P(A)','P(B|A)','P(B|Ā)'],[.2,.6,.1],'P(B)=P(A)P(B|A)+P(\\bar A)P(B|\\bar A)'],
 ['bayes','Bayes’ theorem','Բայեսի բանաձև',['P(A)','P(B|A)','P(B|Ā)'],[.2,.6,.1],'P(A|B)=\\frac{P(A)P(B|A)}{P(A)P(B|A)+P(\\bar A)P(B|\\bar A)}'],
 ['atleast','At least one success','Գոնե մեկ հաջողություն',['p','n'],[.2,5],'1-(1-p)^n'],
 ['binProb','Exactly k successes','Ճիշտ k հաջողություն',['n','k','p'],[10,4,.5],'P(X=k)=\\binom nk p^k(1-p)^{n-k}']
]
for(const [id,en,hy] of countRows)dictionary['op_'+id]=[en,hy]
// Distribution controls and default interval. Symbolic forms live in formulas.js.
const distSpecs={
 normal:[[['μ',0,-10,10,.1],['σ',1,.1,6,.1]],[-1,1]],
 uniform:[[['L',0,-10,10,.1],['U',1,-5,15,.1]],[.25,.75]],
 exponential:[[['λ',1,.1,10,.1]],[0,1]],
 student:[[['ν',8,1,100,1]],[-2,2]],
 chi2:[[['ν',5,1,100,1]],[1,8]],
 fisher:[[['ν₁',5,1,100,1],['ν₂',12,1,100,1]],[.5,2]],
 gamma:[[['k',3,.2,15,.1],['θ',1,.1,10,.1]],[1,5]],
 beta:[[['α',2,.2,20,.1],['β',5,.2,20,.1]],[.1,.5]],
 lognormal:[[['μ',0,-3,3,.1],['σ',.6,.1,2,.1]],[.5,2]],
 bernoulli:[[['p',.5,0,1,.01]],[1,1]],
 binomial:[[['n',10,1,100,1],['p',.5,0,1,.01]],[3,7]],
 poisson:[[['λ',4,.1,50,.1]],[2,6]],
 geometric:[[['p',.3,.01,1,.01]],[1,3]],
 hyper:[[['N',50,1,200,1],['K',15,0,200,1],['n',10,0,200,1]],[2,5]]
}
