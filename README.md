# Draft Reserve

Fearless Draft workbench: find a legal five-role lineup, simulate critical bans, and identify a role bottleneck. Included example data is synthetic. No external API or credentials.

[Open the live Netlify demo](https://draft-reserve.netlify.app/).

## Run

Run `python3 build_static.py` and open `dist/index.html` in a browser. The build is self-contained and does not send data. Run `python3 -m unittest -v` for the Python reference tests.

## Data and scope

GRID data is not included. Anyone permitted to use the official Cloud9 starter kit can pass its local metadata directory to `check_grid.py` for a series audit. The application measures lineup feasibility, not match probabilities.

Status: development prototype. [PyCharm review and build passed in Actions](https://github.com/Monoru1/draft-reserve/actions/runs/47081725828). This project has not been submitted to Cloud9.
