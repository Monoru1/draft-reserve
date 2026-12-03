# Draft Reserve

Draft Reserve helps coaches compare two Fearless draft plans and check what each leaves for the next game. It runs locally in the browser without accounts or an API.

- [Try the live demo](https://draft-reserve.netlify.app/)
- [Methodology and test walkthrough](CLOUD9-DEMO.md)

## Run locally

Requires Python 3 for the static build. Run `python3 build_static.py` and open `dist/index.html`. The output is self-contained and works offline.

## Verify

`python3 -m unittest -v` checks the reference matching engine. `node test-forecast.js` checks the browser's draft forecast logic. [PyCharm inspection evidence](https://github.com/Monoru1/draft-reserve/actions/runs/47081725828) covers the earlier Python baseline, not the current browser release.

Select **Try a League draft**, then compare Plans A and B. Change **Plan A → Top** from Yone to Aatrox and check that Yone becomes available in Mid next game.

The sample team pools are illustrative; this is not a prediction tool or a full draft-order simulator. Champion names are for identification; no official images, logos or GRID files are shipped.
