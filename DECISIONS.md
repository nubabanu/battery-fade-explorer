# Decisions

Each entry: what was chosen, why, and what was rejected.

## Checks and CI

### pre-commit runs the checks

One file, `.pre-commit-config.yaml`, lists every check with a pinned version. The same hooks run locally before each commit and in CI on every push (job `pre-commit` in `.github/workflows/ci.yml`), so a check cannot pass in one place and fail in the other. Rejected: a Makefile or a script, which runs only when someone remembers it, and pre-commit.ci, which needs a GitHub App with write access to the repository.

### Basic file checks (pre-commit-hooks)

`check-yaml` and `check-toml` stop config files that would not parse, `check-merge-conflict` stops leftover conflict markers, `check-added-large-files` stops a file over 500 kB from being committed by accident, and two fixers remove trailing spaces and add the final newline, so diffs show only real changes. No hook touches `backend/data/`: those files are written by code and must stay byte for byte as it wrote them.

### ruff check and ruff format

One fast tool for lint, import order and formatting. Ruff did not run here before. The settings are ruff's default rules and lines up to 120 characters, as in the other repositories; formatting changed only the layout (the syntax tree of every file is the same). `Callable` and `Sequence` now come from `collections.abc` instead of `typing`, and `re.M` is spelled `re.MULTILINE`: the same objects under their current names. Rejected: flake8, isort and black, three tools for what ruff does alone.

### mypy --strict, vulture and import-linter

`mypy --strict` checks `backend/app/`, `backend/tests/` and `scripts/prepare_data.py` in CI (`ci.yml` job `backend`). `vulture` enforces the zero-dead-code rule automatically, and `import-linter` enforces both top-down layering (`app.main` -> `app.backtest` -> `app.fade | app.data`) and mutual independence between the pure estimation rules in `app.fade` and the CSV loader in `app.data`. Rejected: running `mypy` inside pre-commit's isolated virtualenv without FastAPI and Pydantic installed.

### typos

Finds misspelled words in code, comments and the README. It knows a list of common misspellings and flags nothing else, so most names and units pass. It only reports: a German word or a name that looks like a misspelling would otherwise be "corrected" in place. Rejected: codespell, which does the same with a longer list of exceptions to keep.

### actionlint

Checks the workflow files before they are pushed: syntax, `${{ }}` expressions, the inputs of known actions, and every `run:` script through ShellCheck where ShellCheck is installed (as on GitHub's runners). Rejected: finding these errors only when a run fails.

### zizmor

Security checks for the workflows: actions not pinned to a commit, the checkout token left in the workspace, permissions wider than needed, values from outside pasted into shell commands. Rejected: reviewing workflows by eye only; zizmor knows the attacks that have hit real projects and runs on every change.

### gitleaks

Stops a commit that contains a key, a token or a password. Before a commit it reads what is staged; in CI, where nothing is staged, the step "No secret in any commit" reads the whole history (hence `fetch-depth: 0`). GitHub's secret scanning and push protection are on as well, but they act only when a commit reaches GitHub; gitleaks stops it before it leaves the machine. Rejected: the gitleaks GitHub Action, a second copy of the same tool with a version of its own to keep up to date.

### Coverage in the run summary

The tests run under coverage.py (`coverage run -m pytest`, with branch coverage), and `coverage report --format=markdown` writes the table into the run summary, so every run shows what the tests reach. Coverage counts the backend package `app/`. The floor `fail_under = 95` in `backend/.coveragerc` fails the run when coverage drops: 98.7 % on 29 Nov 2026, rounded down to the multiple of 5 at least one point below, so that a small difference between Linux and Windows runs cannot fail it. Rejected: Codecov, a third-party app with a token; coverage comments on pull requests, which need a bot with write access; pytest-cov, a plugin for what one more command does.

### pip-audit

`.github/workflows/pip-audit.yml` installs the packages the way CI installs them for the tests and checks every installed package, the dependencies of the dependencies included, against the Python advisory database: on pull requests, on pushes to `main` and every Monday, because new advisories appear without any change here. Rejected: Dependabot alerts alone, which see only the packages named in the requirement files, and `pypa/gh-action-pip-audit`, a wrapper around the same tool whose last release is from August 2024.

### Actions pinned to commit SHAs

A tag such as `v7` can be moved to other code; a commit SHA cannot. The version stays as a comment, and Dependabot updates both. Every checkout sets `persist-credentials: false`, because no job pushes, and the token of every job may only read the repository (`contents: read`); only the CodeQL job may also write its findings (`security-events: write`). Rejected: tags, which trust the action's owner and everyone who can push to it.

### Dependabot

Once a week, one grouped pull request per ecosystem: GitHub Actions, the pre-commit hooks and pip (`backend/`) and npm (`frontend/`). A release is proposed only when it is seven days old, so a broken or hijacked release is usually withdrawn before it gets here. Its pull requests are never merged automatically: every README figure comes from the backtest, and `backend/tests/test_readme.py` fails a bump that would change one. Rejected: Renovate, which needs an app, and updating by hand, which does not happen.

### CodeQL

GitHub's code scanning for the Python code: injection, path traversal, unsafe deserialisation, weak cryptography. It runs on pushes to `main` and on pull requests, and its findings appear under Security > Code scanning. Rejected: Bandit, which looks at one statement at a time, while CodeQL follows a value from where it enters to where it is used.

### CONTRIBUTING.md

The contributor guide (setup, checks, layout, rules for every change) is `CONTRIBUTING.md`, the file GitHub links when someone opens an issue or a pull request. Rejected: rules spread over the README, where nobody looks for them before a change.

## Fade estimation and backtest design

### Theil-Sen median slope over a 30-discharge window vs ordinary least squares

Lithium-ion capacity curves exhibit both regime shifts (slow early fade followed by accelerated knee degradation on B0005 and B0007) and transient rest-recovery spikes (B0018 around discharges 50 to 60). Ordinary least squares over the whole history lags behind late-stage acceleration, while OLS on a short window is levered by single rest-recovery jumps. Computing the exact pairwise Theil-Sen median slope and Hodges-Lehmann-style median intercept (`median(y_i - m * x_i)`) over `RECENT_WINDOW = 30` discharges costs at most `30 * 29 / 2 = 435` pair slopes in pure Python/NumPy while achieving a ~29.3% breakdown point against isolated recovery spikes.

### Quadratic fit reported beside the two straight lines

The forecasts on the page are straight lines, and a straight line is not how a cell ages. The next polynomial is a least-squares quadratic through the same known discharges (`quadratic_history` in `fade.py`): discharge numbers start at 1, as in the whole-history line, and the checkpoint is the same `known_at(0.5, end_of_life)` used for the published 13.5 and 47. No new dependency. The signed misses are returned as `quadratic_half_life_errors`. Where the curve reaches the threshold, the mean absolute miss is the arithmetic in `test_readme_quadratic_miss_matches_the_committed_series`. B0006's quadratic opens upward and bottoms out above the threshold, so that cell has no end of life on this fit. The average is therefore not taken over all four cells, and it is not a replacement for 13.5 or 47.

Rejected: adding the quadratic to `METHODS`. That would add a third column to the summary table and the chart, which only draw a slope and an intercept, and `summarise` blanks an average when any cell has no forecast, which would remove the published 50 % row. Rejected: forcing the curvature to be negative so B0006 still yields a number; on that boundary the fit is the straight line again. Rejected: fitting discharges past the checkpoint, which uses the future the forecast is not allowed to see.

### Retrospective life-share vs prospective fixed-discharge backtesting

Aligning cells with different lifetimes (`61, 75, 101, 124` discharges) at `40 % .. 90 %` of measured end of life (`backtest.run`) makes cross-cell stage comparisons readable in the summary table, but conditions the evaluation checkpoint `round(share * end_of_life)` on the realized lifetime. `backtest.run_at_discharges` (`GET /api/backtest` fields `fixed_discharge_summary` and `fixed_discharge_rows`) complements that table with prospective fixed-cycle checkpoints (`30, 40, 50, 60, 75, 90` discharges) evaluated strictly on cells that have not yet crossed threshold (`known < end_of_life`), reporting `active_cells` at each horizon as shorter-lived cells drop out.
