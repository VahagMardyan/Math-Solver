<img align="right" src="android/res/drawable-nodpi/icon.png" width="88" height="88" alt="Math app icon">

# Math

Math is an offline calculator and equation solver for Android and Windows. It handles symbolic algebra, calculus, matrices, interactive graphs and statistical analysis. You can switch between English and Armenian at any time.

[Android downloads and release history](Releases/apk/README.md) · [Run on Windows](#windows) · [Build the APK](#build-the-apk)

## Getting started

### Android

Download [Math 1.1.0](Releases/apk/Math-1.1.0.apk) and tap **Install** or **Update**. Earlier versions are in the [APK list](Releases/apk/README.md). Math requires Android 8.0 or later and a current Android System WebView. The APK includes the calculation engine and runs without internet access.

### Windows

Install Python 3.9 or later and use a current version of Chrome or Edge. Clone the repository or extract the full source archive, then double-click [Windows.cmd](Windows.cmd). You can also run the launcher from the project directory.

```powershell
python start.py
```

The launcher opens [127.0.0.1:49327](http://127.0.0.1:49327/) in your browser. Keep the terminal open while you work. Press **Ctrl+C** to stop the local server. The app bundles its math libraries, so you can run it without installing any Python packages.

## Try it

Select an operation and enter an expression, or choose **Example** to load a sample. Open **Function guide** on either platform to search for a name, alias or example and see its formula. On Windows, **F1** opens the guide. On Android, tap an example to insert it.

| Operation | Input | Result |
| --- | --- | --- |
| Calculate (DEG) | `arcsec(2)` | 60 |
| Calculate | `gamma(5)` | 24 |
| Calculate | `x**2; x=4` | 16 |
| Calculate | `comb(n,k); n=5, k=3` | 10 |
| Calculate | `avg(x,y,z); x=1; y=4; z=7` | 4 |
| Calculate | `count(2,2,5)` | 3 |
| Calculate | `mod(max(2,7),min(3,4))` | 1 |
| Factor | `x^3-1` | $(x-1)(x^2+x+1)$ |
| Equations & inequalities | `x+y=7;x-y=1` | $x=4,\ y=3$ |
| Equation / inequality | `x^2+5<=9;x<=1` | $x\in[-2,1]$ |
| Integral | `x^2` with bounds `0` and `1` | $\frac{1}{3}$ |
| Complex numbers → Modulus | `3+4i` | $5$ |
| Calculate | `comb(8,3)` | $56$ |

In **Calculate**, put a semicolon after the expression. Separate assignments with commas or semicolons. For example, `comb(n,k); n=max(4,5); k=3` gives 10. Assignments apply simultaneously for one calculation. Unassigned variables stay symbolic. `avg` and `mean` are equivalent. `count` includes repeated numeric values.

In equation modes, semicolons separate equations or conditions. Use `*` for explicit multiplication. **RAD** and **DEG** control the angle unit for trigonometric functions, graphs and calculus.

## What you can do

- **Algebra and calculus.** Factor and expand expressions, solve equations and systems symbolically or numerically, and work with limits, higher derivatives, repeated integrals and ordinary differential equations.
- **Matrices.** Edit two matrices of up to 12 × 12 entries each. Solve $AX=B$, perform row operations, find eigenvalues and eigenvectors, or compute LU, QR, Cholesky and singular value decompositions. Reuse a result as the next input.
- **Graphs.** Plot a function of `x`, drag to pan, pinch or scroll to zoom, and tap the curve to inspect a value.
- **Probability and statistics.** Count arrangements and combinations, calculate conditional probabilities, and analyze observations, frequency tables, probability masses or paired data. Explore 14 distributions and send a random sample directly to **Statistics**.
- **Regression.** Fit polynomials of degrees 1–6, logarithmic, exponential and power models. Compare fit scores, inspect residuals and predict a value at a new `x`.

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

Use an existing signing keystore and keep it outside the repository. The script signs and verifies `Math.apk` in the project root. An APK signed with a different key requires uninstalling the existing app first.

## Tests

Run these commands from the project root. The dependencies in this table are only needed for testing.

| Command | Coverage | Requirements |
| --- | --- | --- |
| `python -m unittest discover` | Symbolic calculations, matrices, inequalities and counting | Python with SymPy |
| `node tests/test_probability.js` | Probability, descriptive statistics, distributions and regression | Node.js |
| `node tests/test_ui.mjs` | Translation keys, form registry and worker lifecycle | Node.js 18+ |
| `node tests/test_browser.js` | Offline desktop and mobile layouts, Pyodide, mode switching, charts and formulas | Node.js with Playwright and Chromium |
| `python tests/verify_distributions.py` | Numerical comparisons with SciPy | Python with NumPy and SciPy, plus Node.js |
| `python tests/verify_formulas.py` | Formula rendering, language switching and copying on mobile and desktop layouts | Python with Playwright and Chromium |

## Third-party software

The repository includes [Pyodide](assets/Vendor/Pyodide/LICENSE-pyodide.txt), [MathLive](assets/Vendor/MathLive/LICENSE-mathlive.txt), [KaTeX fonts](assets/Vendor/MathLive/LICENSE-katex.txt) and [jStat](assets/Vendor/jStat/LICENSE-jstat.txt). The bundled SymPy and mpmath wheels contain their respective licenses.
