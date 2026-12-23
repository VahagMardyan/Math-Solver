# Math Solver 1.1.0 architecture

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
| Algebra | Expression transforms, simultaneous variable substitution, function calls and complex numbers |
| Guide | Searchable examples, calculator definitions and rendered formulas for both platforms |
| Calculus | Derivative, integral, limit and ODE strategies and their input forms |
| Relations | Forms, equation strategies, numerical fallback, inequalities and linear regions |
| Matrices | Matrix editor and per-request matrix calculations |
| Graph | Canvas, gestures, expression validation and cached sampling |
| Statistics | Counting, descriptive statistics, distributions, regression, charts and formula reference |
| UI | Application startup, mode registry, input strategies, keyboard, shared formula rendering and result display |
| Languages | Translator and UTF-8 JSON dictionaries |
| Vendor | Offline Pyodide, MathLive, fonts, jStat and their licenses |

The JavaScript statistics lab computes locally. Each view owns its controls and captures one mode's state. `StatisticsLab` caches inputs by mode. Its views share rendering helpers from `widgets.js`. Python's exact counting and summary functions are separate from the JavaScript numeric models.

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

- [ModeRegistry](assets/UI/modes.js) accepts new forms before the calculator mounts. [Editor](assets/UI/editor.js) delegates input to native desktop or MathLive strategies.
- [DistributionFactory](assets/Statistics/distributions.js) registers builders for the probability laws. A builder returns the density or mass, CDF, survival function, moments and domain. `Distribution` provides shared interval and quantile algorithms. Add controls in `lab-data.js`, parameter limits in `distribution-view.js`, reference formulas in `formulas.js` and labels in both catalogs.
- To add a language, copy a catalog to `Languages/<code>.json`, translate its values and add an option to the language selector in [index.html](assets/index.html). The application uses those options to load the catalogs. English is the fallback for missing keys.

## Verification

Run the [test commands](README.md#tests) from the project root. Browser tests load only bundled resources, emulate the WebView origin and apply the Java asset path rules. They also exercise the desktop form and the worker with the bundled SymPy version. Rebuild and test the APK on Android before publishing.
