<img align="right" src="android/res/drawable-nodpi/icon.png" width="88" height="88" alt="Math app icon">

# Math

Math is an offline calculator and equation solver for Android and Windows. It handles symbolic algebra, calculus, matrices, interactive graphs and statistical analysis. You can switch between English and Armenian at any time.

[Android downloads and release history](Releases/apk/README.md) · [Run on Windows](#windows) · [Build the APK](#build-the-apk).

## Units, constants and currencies

Choose **Unit conversion** and a category. The second keyboard tab highlights the side you are editing and alternates between the source and target after each selection. Use ⇄ to reverse them. **Constants** inserts mathematical expressions and numerical SI values into the calculator.

**Currency conversion** fetches [the Central Bank of Armenia’s latest published rates](https://api.cba.am/exchangerates.asmx?op=ExchangeRatesLatest) on opening the mode if at least an hour has passed since the last request. Manual refresh is available one minute after any request, including a failed one. The app converts through AMD locally, accounting for the number of units in each quote. Only the rate request goes online. The displayed date is the publication date. If the request fails, the app labels the last saved rates. Restoring a calculation uses the same refresh limits. On Windows use the local server in `start.py`, which provides the CBA endpoint.

## Getting started

### Android

Download [Math 2.4.0](Releases/apk/Math-2.4.0.apk) and tap **Install** or **Update** if 2.0.0, 2.1.0 or 2.3.0 is already installed. Earlier versions are in the [APK list](Releases/apk/README.md). Math requires Android 8.0 or later and a current Android System WebView. The APK includes the offline calculation engine. Only fetching new currency rates requires internet access.

**Moving from 1.1.0 or earlier?** Starting with version 2.0.0, Math uses the Android application ID `org.mathsolver.calculator`. It installs alongside the older app and has separate settings and history. Keep the older app installed until you have copied any data you want to keep.

### Windows

Install Python 3.9 or later and use a current version of Chrome or Edge. Clone the repository or extract the full source archive, then double-click [Windows.cmd](Windows.cmd). You can also run the launcher from the project directory.

```powershell
python start.py
```

The launcher opens [127.0.0.1:49327](http://127.0.0.1:49327/) in your browser. Keep the terminal open while you work. Press **Ctrl+C** to stop the local server. The app bundles its math libraries, so you can run it without installing any Python packages.

## Try it

Select an operation and enter an expression, or choose **Example** to load a sample. Open **Function guide** on either platform to search for a name, alias or example and see its formula. On Windows, **F1** opens the guide. On Android, tap an example to insert it.

On Android, tap **Phone keyboard** above the expression to type or paste text such as `exp(x)` or `x**2; x=4`. Tap **Calculate** or use the keyboard's **Go** key. Choose **Math keyboard** to return to visual editing. You can switch while editing, and Math remembers the selection. Boolean algebra, the base converter and the statistics tools already use the phone's keyboard.

Search by part of an operation name in English or Armenian. Try `շարք` or `series`, then clear the search to see every operation. Tap the **∑ Math** logo to return to a blank **Calculate** screen. This clears the current inputs, results, searches and unsaved matrix and statistics data. Your history, language and angle unit stay the same.

| Operation | Input | Result |
| --- | --- | --- |
| Calculate (DEG) | `arcsec(2)` | 60 |
| Calculate | `gamma(5)` | 24 |
| Calculate | `x**2; x=4` | 16 |
| Calculate | `comb(n,k); n=5, k=3` | 10 |
| Calculate | `avg(x,y,z); x=1; y=4; z=7` | 4 |
| Calculate | `count(2,2,5)` | 3 |
| Calculate | `random()` | A real number in $[0,1]$ |
| Calculate | `random(a,b); a=-2, b=5` | A real number in $[-2,5]$ |
| Calculate | `round(-2.5)` | $-3$ |
| Calculate | `mod(max(2,7),min(3,4))` | 1 |
| Derivative | `(1+x**2)exp(-x**2)` | $-2x^3e^{-x^2}$ |
| Interactive graph | `sin(x); cos(x); x/2` | Three curves on the same axes |
| Factor | `x^3-1` | $(x-1)(x^2+x+1)$ |
| Equations & inequalities | `x+y=7;x-y=1` | $x=4,\ y=3$ |
| Equation / inequality | `x^2+5<=9;x<=1` | $x\in[-2,1]$ |
| Integral | `x^2` with bounds `0` and `1` | $\frac{1}{3}$ |
| Complex numbers → Modulus | `3+4i` | $5$ |
| Calculate | `comb(8,3)` | $56$ |

In **Calculate**, put a semicolon after the expression. Separate assignments with commas or semicolons. For example, `comb(n,k); n=max(4,5); k=3` gives 10. Assignments apply simultaneously for one calculation. Unassigned variables stay symbolic. `avg` and `mean` are equivalent. `count` includes repeated values and symbols.

**Symbolic functions.** All registered math functions accept expressions with variables. For example, `x!/(2(x-2)!)` simplifies to `x*(x-1)/2` in **Calculate** and tends to positive infinity in **Limit** with `x → oo`. The derivative of `avg(x,4)` is `1/2`. Calls such as `multifact(n,k)` can stay symbolic until values are supplied. Some results remain unevaluated when no closed form is available.

`random(a,b)` draws uniformly from the closed interval $[a,b]$ with finite real bounds $a\le b$. Equal bounds return that value. Each call draws independently, so use `x+x; x=random()` to reuse a single draw. A plot keeps its draws while you pan or zoom. Calculate again for a fresh draw. `round(x)` returns the nearest integer, with ties away from zero. For example, `round(2.5)` gives 3 and `round(-2.5)` gives −3.

Math simplifies symbolic results before displaying and copying them. It combines like terms inside formulas, matrix entries, solution sets and series coefficients. For example, the second derivative of `x^4/(1+x)^3` is `12*x^2/(x+1)^5`. Requested forms such as partial fractions, expanded polynomials, factorizations and series retain their structure. Large expressions use a lighter pass and an unresolved calculation can remain symbolic. On a phone, swipe a long answer or intermediate formula horizontally to see the rest. Tap outside the history panel to close it.

Direct numeric counting arguments must be integers from 0 to 1000. Plots use the Gamma continuation of factorial between integer points. Individual tools retain their input requirements, including numeric interpolation nodes, integral series bounds and integer conversion inputs.

In equation modes, semicolons separate equations or conditions. Use `*` for explicit multiplication. **RAD** and **DEG** control the angle unit for trigonometric functions, graphs and calculus.

## New in 2.0.0

These operations are available on Android and Windows. Click **Example** in a mode or pick a formula from the bilingual guide to fill in a complete example.

| Operation | Input | Result |
| --- | --- | --- |
| Complete the square | `x^2+6x+5` | $(x+3)^2-4$ |
| Polynomial division | `x^3+2x+1` divided by `x-1` | $Q=x^2+x+3$, $R=4$ |
| Implicit differentiation | `x^2+y^2=1` | $-x/y$ where $y\ne0$ |
| Initial value problem | `y''+y=0` with `y(0)=0;y'(0)=1` | $y=\sin x$ |
| System of differential equations | `y'=z;z'=-y` with the same initial point and `y(0)=0;z(0)=1` | $y=\sin x$, $z=\cos x$ |
| Power series | Coefficient `1/n`, index from 1, center 0 | $R=1$, $x\in[-1,1)$ |
| Sum | `1/n^2` from 1 to ∞ | $\pi^2/6$ |
| Interpolation | Lagrange at `3/2` through (0,0), (1,1), (2,4) | $9/4$ |

**Series.** Taylor, Maclaurin and Laurent use powers through degree 0–30. Fourier accepts 1–20 harmonics on a finite interval. Use **−** and **+** to recompute and compare the curves. Enter the general term for a sum, product or convergence test. For a power series, enter only the coefficient of $(x-c)^n$. The radius calculation uses the root limit when it exists and tests finite endpoints separately. Some expressions have no supported symbolic evaluation.

**Convergence criteria.** Choose Auto, D’Alembert, Cauchy root, Cauchy integral, Raabe, Leibniz or limit comparison. Supply a second term in the comparison field. The result identifies the criterion and shows its limit or integral when available. A manually chosen test may be inconclusive. For example, the ratio limit for `1/n^2` is 1, while Raabe gives 2 and proves convergence. The guide includes conditions and examples.

**Interpolation.** Enter 2–12 distinct real x values with their y values. Select a second method to compare curves. Hermite requires the first derivatives. Newton forward and backward differences require equal spacing. Enable extrapolation to evaluate outside the data range. Piecewise linear and natural cubic spline methods continue the outermost segment.

### Boolean algebra

Enter `!(a and b) or c`, `a ^ b ^ c` or `F(A,B,C)=AB + A'B`. Input letters are case insensitive. A header fixes the order of variables and retains unused inputs. The default order is alphabetical. Supported operators, in decreasing precedence, are negation (`!`, `not`, `~`, postfix prime), AND (`and`, `&&`, `&`, adjacency), XOR (`xor`, `^`) and OR (`or`, `||`, `|`, `+`).

The table supports up to 10 variables and copies as tab-separated values. With up to 6 inputs, the result also includes a minimum sum of products and a Gray-code Karnaugh map. Tap a product to highlight the corresponding cells across the map layers. Superscripts show group membership, including overlaps.

### Base converter and IEEE 754

Choose a source and target base from 2 through 36. Common representations appear alongside the result. Decimal input also accepts `0b`, `0o` and `0x` literals. Enable signed interpretation to read `D8` in base 16 as −40 at 8 bits. Two’s complement controls the representation of negative output in nondecimal bases.

The integer field accepts `&`, `|`, `~`, `^` and shifts with a decimal count. Select a word width of 8, 16, 32, 64 or 128 bits. The logical operators `and` (`&&`), `or` (`||`) and `!` (`not`) produce 0 or 1.

| Input at 8 bits | Binary result | Behavior |
| --- | --- | --- |
| `128 >> 1` | `01000000` | Logical right shift with zero fill |
| `128 >>> 1` | `11000000` | Arithmetic right shift with high-bit replication |
| `129 << 1` and `129 <<< 1` | `00000010` | Left shifts discard overflow and insert zeros |

Use **Decimal → IEEE 754** to inspect the binary32 and binary64 encodings of `-13.25`, signed zero, infinities and NaNs. The reverse direction accepts 32 or 64 bits, hexadecimal words with a `0x` prefix or separate sign, exponent and fraction fields. For example, `0 01111111 1` pads the fraction on the right and yields 1.5. See [IEEE arithmetic and storage formats](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_math.html).

**Other operations.** Use prime factorization for nonzero integers up to $10^{12}$ in absolute value, or decompose a rational expression into partial fractions. Differential equations use x as the independent variable and support first and second derivatives. Systems use two to four functions chosen from y, z, w, u.

**History.** The last 50 calculations are stored locally. Select a record to restore its inputs and angle unit, then edit or recalculate. In the live statistics, probability, counting and regression views, choose **Save to history**. Remove one record with **×** or clear the list with the confirmation button.

## What you can do

- **Algebra and calculus.** Factor and expand expressions, solve equations and systems symbolically or numerically, and work with limits, higher derivatives, repeated integrals and ordinary differential equations.
- **Matrices.** Edit two matrices of up to 12 × 12 entries each. Solve $AX=B$, perform row operations, find eigenvalues and eigenvectors, or compute LU, QR, Cholesky and singular value decompositions. Reuse a result as the next input.
- **Graphs.** Drag to pan, pinch or scroll to zoom, and tap to inspect values. Separate up to seven functions of `x` with semicolons. Try `y=x^2; sin(x); max(x,0)`. Tap a colored number to hide or restore its curve. The legend shows all visible values at the selected x.
- **Infinite bounds.** Enter `-inf` on the left or `inf` on the right, or use both. The symbols `−∞` and `+∞` and the spellings `-oo` and `oo` also work. The selected interval is displayed separately from the finite window on screen. Pan toward an infinite end to explore further.
- **Set the x range.** Enter the left and right bounds in the two boxes under the function. Try `-pi` and `pi`, or `-2` and `1/2`. Press **Apply** or Enter in either box. The range applies to all curves. Home restores the entered range after zooming or panning. Clear both boxes and apply to restore automatic scaling. History keeps the entered bounds. The smaller statistics and comparison plots accept decimal bounds under **Set x range**. Comparison plots show only the available samples.
- **Function analysis.** Try `x^3-3*x` in **Interactive graph**. Below the plot, open a curve's analysis to see its real domain, range, parity, period, signs, derivatives, monotonicity, local extrema, curvature and inflections. The analysis covers the full domain regardless of zoom. A circle marks a zero, triangles mark interior maxima and minima, and diamonds mark inflection points. Tap a marker to see the coordinates. Periodic results repeat with integer `k`. The guide and analysis show the same formulas. Properties that could not be determined exactly are labeled as such.
- **Probability and statistics.** Count arrangements and combinations, calculate conditional probabilities, and analyze observations, frequency tables, probability masses or paired data. Explore 14 distributions and send a random sample directly to **Statistics**.
- **Regression.** Fit polynomials of degrees 1–6, logarithmic, exponential and power models. Compare fit scores, inspect residuals and predict at new inputs. Choose **Multiple X** and paste up to 10,000 spreadsheet rows with 1–100 predictors and Y last. Check the header setting before fitting. Prediction rows use the same column order without Y. Polynomial models use separate powers for each predictor without interactions. Ridge uses standardized predictors and a positive penalty on slopes only. Adjusted R² uses effective degrees of freedom for Ridge. MAPE excludes zero Y values and is undefined if all Y values are zero.
- **Correlations.** Inspect Pearson r, Spearman ρ and Kendall τ-b for each pair or filter by column. Absolute correlations of at least 0.8 between predictors are highlighted for review. Correlation does not imply causation.

### Formula reference

**Calculate** shows the definitions of the functions used in the expression. For example, `gamma(5)` shows the defining integral and $\Gamma(5)=4!=4\cdot3\cdot2\cdot1=24$. Use **LaTeX** to copy a formula. The [offline catalog](assets/Guide/functions.json) covers the registered calculator functions. For further reading, see [SymPy's special function reference](https://docs.sympy.org/latest/modules/functions/special.html).

Choose **Distributions**, **Regression** or **Statistics** to see the general formula before entering any data. For example, **Distributions → Normal** shows the probability density

$$
f(x)=\frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-\mu)^2}{2\sigma^2}}.
$$

Changing $\mu$ or $\sigma$ updates the graph and probabilities while the formula stays symbolic. Open **Formulas** for related equations and use **LaTeX** to copy one.

## How it works

Both platforms use the same [web interface](assets/index.html). On Android, [Main.java](android/Main.java) loads the bundled files in a WebView. On Windows, [start.py](start.py) serves them on the loopback interface. Calculations run on the device.

[worker.js](assets/Engine/worker.js) loads SymPy and mpmath through Pyodide and runs [SolverApplication](assets/Engine/application.py) in a web worker. [Probability and statistics](assets/Statistics/probability.js), [regression](assets/Statistics/regression.js) and the [formula reference](assets/Statistics/formulas.js) run in JavaScript.

See the [architecture and extension guide](ARCHITECTURE.md) for the parser, operation registry, UI modules and offline language files.

## Build the APK

### Windows PowerShell

1. In Android Studio's [SDK Manager](https://developer.android.com/tools/releases/build-tools), install Android SDK Platform 35 and Android SDK Build-Tools 35.0.0. Enable **Show Package Details** to select a specific version. Use JDK 21 with `javac`.
2. Extract your signing backup outside this repository. Use the keystore that signed your installed app. Keep its password out of the command line.
3. Open PowerShell in the project root and replace the example path with the extracted keystore file. [build.ps1](build.ps1) uses `ANDROID_HOME` or `ANDROID_SDK_ROOT`, then the default SDK under `%LOCALAPPDATA%\Android\Sdk`. It uses `JAVA_HOME` or Android Studio's default `jbr` directory.

```powershell
.\build.ps1 -Keystore "C:\Keys\Math\math.jks"
```

For custom tool locations, add `-SdkRoot "C:\Android\Sdk" -JavaHome "C:\Java\jdk-21"`. Set `-BuildToolsVersion` if your installed version differs. Enter the password when [apksigner](https://developer.android.com/tools/apksigner) prompts. After verification, the script writes or replaces `Math.apk` in the project root. It leaves the APKs in `Releases` and the version in [AndroidManifest.xml](android/AndroidManifest.xml) unchanged.

### Linux and WSL

The [build script](build.sh) uses Bash on Linux, Java 21, `zip`, Android SDK Platform 35 and Build Tools 35. Place Eclipse ECJ 3.39.0 at `../ecj.jar` relative to the project root. Set `ANDROID_SDK_ROOT` to your SDK directory and adjust the paths below for your installation.

```bash
export BUILD_TOOLS="$ANDROID_SDK_ROOT/build-tools/35.0.0"
export ANDROID_JAR="$ANDROID_SDK_ROOT/platforms/android-35/android.jar"
export KEYSTORE="$HOME/.android/math.jks"
read -r -s -p "Keystore password: " KEYPASS
echo
export KEYPASS
bash build.sh
unset KEYPASS
```

Keep your signing keystore outside the repository. The script signs and verifies `Math.apk` in the project root. To update an installation in place, keep the same application ID and signing key and increase the version code.

## Tests

Run these commands from the project root. The dependencies in this table are only needed for testing.

| Command | Coverage | Requirements |
| --- | --- | --- |
| `python -m unittest discover` | Symbolic calculations, matrices, inequalities and counting | Python with SymPy |
| `node tests/test_multiple.mjs --full` | Multiple regression and pairwise correlations at full size | Node.js |
| `node tests/test_probability.js` | Probability, descriptive statistics, distributions and regression | Node.js |
| `node tests/test_ui.mjs` | Translation keys, form registry and worker lifecycle | Node.js 18+ |
| `node tests/test_browser.js` | Offline desktop and mobile layouts, Pyodide, mode switching, charts and formulas | Node.js with Playwright and Chromium |
| `python tests/verify_distributions.py` | Numerical comparisons with SciPy | Python with NumPy and SciPy, plus Node.js |
| `python tests/verify_formulas.py` | Formula rendering, language switching and copying on mobile and desktop layouts | Python with Playwright and Chromium |

## Third-party software

The repository includes [Pyodide](assets/Vendor/Pyodide/LICENSE-pyodide.txt), [MathLive](assets/Vendor/MathLive/LICENSE-mathlive.txt), [KaTeX fonts](assets/Vendor/MathLive/LICENSE-katex.txt) and [jStat](assets/Vendor/jStat/LICENSE-jstat.txt). The bundled SymPy and mpmath wheels contain their respective licenses.
