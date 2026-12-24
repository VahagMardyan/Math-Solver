# Math Solver architecture

## Follow one expression

For `arcsec(2)` in degree mode, the result is 60. The same parser also handles the entries in a matrix, the limits of an integral and the sides of an equation.

1. [UI/app.js](assets/UI/app.js) constructs the translator, mode registry, client and numeric services. [Calculator](assets/UI/calculator.js) owns one screen. The selected form provides a callback that reads its current controls.
2. [SolverClient](assets/Engine/client.js) sends the request to a worker. It owns the loading, ready, busy and failed states. Restarting the worker invalidates outstanding messages.
3. [PythonRuntime](assets/Engine/worker.js) installs the modules listed in [sources.json](assets/Engine/sources.json) in the Pyodide filesystem. It loads the bundled wheels from `Vendor/Pyodide`.
4. [SolverApplication](assets/Engine/application.py) decodes JSON and owns a [MathEngine](assets/Engine/engine.py) and a graph sampler. Both use the same parser instance. The engine selects an `Operation` by mode and passes it a fresh `Request`.
5. [MathParser](assets/Parser/parser.py) normalizes notation, tokenizes, inserts explicit products and sends the expression to an AST visitor. The name `arcsec` resolves to the same specification as `asec`. The evaluator converts the result of the inverse trigonometric function to degrees.
6. [ResultView](assets/UI/results.js) displays the returned fields. [Clipboard](assets/UI/clipboard.js) handles copying. [GraphView](assets/Graph/graph.js) owns the graph viewport and sends sampling requests through the client.

The former top-level Python entry points `assets.mathcore`, `assets.math_engine` and `assets.math_parser` are compatibility imports for local scripts. New code imports the component packages directly. Start the web app with `Windows.cmd` or `python start.py` so ES modules and JSON use the local HTTP server.

## Component ownership

| Directory under assets | Responsibility |
| --- | --- |
| Engine | JSON boundary, worker lifecycle, operation dispatch, shared result formatting |
| Parser | Symbol and function registries, LaTeX, tokenization, AST visitor and evaluation |
| Algebra | Expression transforms, substitution, function calls, complex numbers and polynomial operations |
| Guide | Searchable examples, calculator definitions and rendered formulas for both platforms |
| Calculus | Derivatives, integrals, limits, initial values and coupled differential equations |
| Series | Local expansions, Fourier projections, sums, products and convergence tests |
| Logic | Boolean grammar, truth tables, exact Karnaugh group selection and map rendering |
| Conversion | Integer bases, fixed-width operations and binary32/64 encoding and decoding |
| Interpolation | Editable node table, exact interpolation strategies and extrapolation |
| History | Device-local snapshots, result previews and restoration of calculation inputs |
| Relations | Forms, equation strategies, numerical fallback, inequalities and linear regions |
| Matrices | Matrix editor and per-request matrix calculations |
| Graph | Interactive graphs and sampled comparison curves for series and interpolation |
| Statistics | Counting, descriptive statistics, distributions, regression, charts and formula reference |
| UI | Application startup, mode registry, input strategies, keyboard, shared formula rendering and result display |
| Languages | Translator and UTF-8 JSON dictionaries |
| Vendor | Offline Pyodide, MathLive, fonts, jStat and their licenses |

The JavaScript statistics lab computes locally. Each view owns its controls and captures one mode's state. `StatisticsLab` caches inputs by mode. Its views share rendering helpers from `widgets.js`. Python's exact counting and summary functions are separate from the JavaScript numeric models.

## Series and interpolation

[LocalExpansion](assets/Series/expansions.py) checks both sides of the center and retains integer powers up to the requested degree. Maclaurin fixes the center at zero. Laurent also allows negative powers. Fourier uses the full interval length as the period and projects onto sine and cosine harmonics. [SequenceOperation](assets/Series/sequences.py) shares index binding and validation between sums, products and convergence tests. A per-request evaluator preserves symbolic index-dependent factorials.

[Interpolation](assets/Interpolation/methods.py) sorts and validates a node table once. It delegates each fit to a method registered by name. The natural cubic spline solves a tridiagonal system for knot curvatures. Piecewise methods extend the outer segment for explicit extrapolation. To add a method, register a new strategy, extend the list in [forms.js](assets/Interpolation/forms.js), and add its label, formulas and tests.

[CurveSampler](assets/Graph/comparison.py) samples the original and approximating expressions on the same grid. Invalid real samples become JSON nulls. [ComparisonChart](assets/Graph/comparison.js) reuses the lab canvas and gesture handling. The graph is a finite preview. Exact evaluations at a requested x use the symbolic expression.

[Operation definitions](assets/Guide/operations.js) provide the runnable guide examples and formula rows shown below answers. Both render through FormulaView. [CalculationHistory](assets/History/history.js) gets its storage from the composition root and stores up to 50 input snapshots and short answer previews. Live statistics views use explicit saving to avoid a record for every keystroke. Restoring a record repopulates its form for editing.

## Specialized inputs and convergence tests

[BooleanAlgebra](assets/Logic/operation.py) adapts the supplied truth table generator. [LogicParser](assets/Logic/truth_table.py) compiles a restricted operator grammar to bit operations. [KarnaughMap](assets/Logic/karnaugh.py) merges adjacent groups, including opposite edges and layers. Memoized covering minimizes term count first and literal count second. The JS view uses the same cell indices to display the table and highlight groups.

[BaseConverter](assets/Conversion/operation.py) dispatches to the integer, IEEE encoder or IEEE decoder strategy. The [word parser](assets/Conversion/words.py) masks intermediate results to the chosen width. Arithmetic right shifts replicate the top bit regardless of the output display setting. Binary32 rounds the exact decimal ratio to nearest with ties to even. Binary64 uses the standard double conversion. The decoder preserves the original bit pattern, including NaN payloads. Nonfinite decimal outputs cross the JSON boundary as strings.

Both modes use literal text input on Windows and Android. Each mode registers its own result view with the UI mode registry. The [digital guide](assets/Guide/digital.js) and [series guide](assets/Series/criteria.js) supply formula rows and runnable examples.

[ConvergenceTests](assets/Series/criteria.py) dispatches manual requests to one criterion. Each returns a verdict with its identifier, any computed value and an optional reason. Auto checks simple power terms and tries applicable tests before consulting SymPy. The fallback is labeled SymPy because the library only returns the conclusion.

## Calculate with variables

[Calculate](assets/Algebra/substitution.py) splits the normalized input at the first semicolon. The assignment reader treats commas and semicolons at depth zero as separators. Each right-hand side is evaluated in the original scope. The parser overlays the resulting bindings on a local symbol table before evaluating calls, so `comb(n,k); n=5, k=3` supplies integers to the counting function. The shared symbol registry stays unchanged. Equation and system modes keep their own syntax.

`FunctionTrace` wraps the evaluator for one calculation. It records each canonical function before the result reaches the UI, even if simplification leaves only a number. The worker sends the registry names and aliases at startup. [FunctionReference](assets/Guide/reference.js) looks up the same definitions for the guide and calculation results. [FormulaView](assets/UI/formula-view.js) renders LaTeX for both the calculator and statistics lab.

## Add a parser function

Start in [catalog.py](assets/Parser/catalog.py). Add a [FunctionSpec](assets/Parser/registry.py) to the appropriate group. Specify aliases, allowed argument counts, angle conversion and optional real-domain constraints. A function's aliases resolve to the same specification. Duplicate names fail during registry construction.

For a new built-in function, add its canonical name, runnable example and LaTeX lines in [functions.json](assets/Guide/functions.json) and its `fn.<name>` label to both language files. [Reference tests](tests/test_substitution.py) check every example and alias against the actual registry.

For an isolated extension, build a new registry and inject it into an engine. The existing registry remains unchanged.

```python
from assets.Engine.application import default_operations
from assets.Engine.engine import MathEngine
from assets.Parser import DEFAULT_PARSER, FunctionSpec, MathParser

square = FunctionSpec("square", lambda x: x**2, aliases=("sqr",))
parser = MathParser(DEFAULT_PARSER.registry.extend(square))
engine = MathEngine(default_operations(), parser)
assert engine.solve({"mode": "calc", "text": "sqr(3)"})["plain"] == "9"
```

[Parser tests](tests/test_parser.py) exercise this extension across several operations. The parser accepts a defined subset of MathLive notation. Use parentheses for compound arguments. `gamma(x)` is a function call, while `\gamma(x)` means the Greek variable times x. Unregistered letters can form implicit products, so `f(x)` means multiplication unless a function is registered. Only registered calls and supported AST nodes can be evaluated.

## Add a calculation mode

1. Implement `Operation.execute(request)` inside the relevant component. Use `request.expression()` for the main expression and `request.parse(text)` for additional fields. Store mutable working data on a per-request object.
2. Register the strategy in `default_operations()` in [application.py](assets/Engine/application.py). Several modes may share a stateless strategy. For instance, solve and system share a relation solver.
3. Add the same key to [defaultModes](assets/UI/modes.js). A simple mode needs an example. A mode with extra controls supplies a form with `mount({controls, config, extra, example})`. It returns a function that reads the form's values when the user calculates. See [Calculus/forms.js](assets/Calculus/forms.js).
4. Add the mode label and messages to both [English](assets/Languages/en.json) and [Armenian](assets/Languages/hy.json). Use the translator for dynamic text and `data-i` or `data-aria` for static elements.
5. List any new Python module in [sources.json](assets/Engine/sources.json). JavaScript modules use normal relative imports. If a new top-level component directory is introduced, allow it in [Main.java](android/Main.java) and run the packaging tests.

[RepeatedCalculus](assets/Calculus/operations.py) implements the template method for repeated differentiation and integration. The last order becomes the answer. Earlier results appear in descending order. Integral supplies the integration constants in its finish step.

## Extend the JavaScript application

- [ModeRegistry](assets/UI/modes.js) accepts new forms before the calculator mounts. [Editor](assets/UI/editor.js) delegates input to native text or MathLive strategies. Results use MathLive in both modes.
- On Android, [InputSwitch](assets/UI/input-switch.js) saves the keyboard preference and restores focus after switching. The calculator rebuilds the form with its current values or redraws the active matrix. Only edits invalidate a result.
- [ModeSearch](assets/UI/mode-search.js) filters the registry's options by their English and Armenian labels. Selecting a match changes the form. Editing the query preserves the current calculation.
- The logo calls `Calculator.reset()`. It opens a blank Calculate form and asks the matrix editor, statistics lab, keyboard and guide to reset their temporary state. The worker stays loaded unless a calculation is in progress. Saved history and preferences survive the reset.
- [DistributionFactory](assets/Statistics/distributions.js) registers builders for the probability laws. A builder returns the density or mass, CDF, survival function, moments and domain. `Distribution` provides shared interval and quantile algorithms. Add controls in `lab-data.js`, parameter limits in `distribution-view.js`, reference formulas in `formulas.js` and labels in both catalogs.
- To add a language, copy a catalog to `Languages/<code>.json`, translate its values and add an option to the language selector in [index.html](assets/index.html). The application uses those options to load the catalogs. English is the fallback for missing keys.

## Verification

Run the [test commands](README.md#tests) from the project root. Browser tests load only bundled resources, emulate the WebView origin and apply the Java asset path rules. They also exercise the desktop form and the worker with the bundled SymPy version. Rebuild and test the APK on Android before publishing.
