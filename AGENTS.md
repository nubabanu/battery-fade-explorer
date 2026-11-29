# AGENTS.md

How to work on this repository, for people and coding agents alike. Why each tool
and setting is there: [DECISIONS.md](DECISIONS.md).

## Set up, test, lint

```bash
python -m venv backend/.venv && . backend/.venv/bin/activate  # Python 3.13
pip install -r backend/requirements-dev.txt
pip install pre-commit==4.7.0 && pre-commit install           # hooks run before every commit
(cd backend && pytest -q)                                     # test_readme.py checks the README against the backtest
(cd backend && coverage run -m pytest -q && coverage report)  # with coverage, as in CI
(cd frontend && npm ci && npm run test:ci && npm run build)
pre-commit run --all-files                                    # every hook, as CI runs them
```

## Rules for every change

- Every number in the README comes from the backtest (`backend/app/backtest.py`) on `backend/data/capacity.csv`; `backend/tests/test_readme.py` checks them. Never type a number by hand.
- Result files are written by the code. Never edit one by hand; run the code again.
- No dead code: no unused functions, arguments, settings or commented-out code.
- Write like a person: comments say why, not what. No section banners, no emoji, no docstrings that repeat the signature, no "robust", "seamless" or "leverage".
- A new dependency, tool, limit or threshold gets a short entry in DECISIONS.md: why, and which alternative was rejected.
- Commits are authored as `Zuhal Karadavut <94466074+zuhalsicim@users.noreply.github.com>`, with no co-author and no "generated with" lines.
