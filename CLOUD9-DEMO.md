# Draft Reserve | Methodology and judge walkthrough

**Track:** Category 2, Macro Scouting & Draft Management System.  
**Demo:** https://draft-reserve.netlify.app/

## Method

The coach enters the team's champion reserves by role, both teams' completed-game picks, and any current standard bans. The click-to-pick interaction was requested by the entrant; Astra assisted with design, code, testing and demo narration. The prototype concept and forecast design were proposed with AI assistance.

The engine models one pool per role and searches for a matching of five distinct champions. In an invalid state, it finds a smallest set of roles sharing too few distinct options. For a valid lineup it tests each additional individual ban to identify which bans would break coverage. For the next-game forecast, completed picks and both sides' proposed picks carry over; current standard bans reset. The result assumes no new standard bans until one is considered in the stress test, and it is not a simulation of live pick order or match outcomes.

## Reproduce the demo

1. Select **Try a League draft**. Plan A leaves no Mid option for Game 2, while Plan B covers all five roles.
2. In **Plan A → Top**, select Aatrox instead of Yone. Yone remains available for Mid in Game 2.
3. In **Plan A opponent picks**, replace Ornn with Yone. Apply: Plan A loses Mid again; Plan B is unchanged.
4. In **Current standard bans**, add Ahri. Both current plans are then flagged, rather than producing a forecast from illegal inputs.

## JetBrains and verification

PyCharm's inspection CLI ran against the initial Python reference implementation using the repository's inspection profile. [The recorded run](https://github.com/Monoru1/draft-reserve/actions/runs/47081725828) ran the Python suite and the static build at that baseline. For the current browser version, run `python3 -m unittest -v` and `node test-forecast.js`. The visual interaction was also checked in Chromium on desktop and a 390 px viewport. Do not equate the prior PyCharm run with inspection of the current UI files.

The demos use illustrative teams, not Cloud9 player data. The local name list is based on the Data Dragon 16.23.1 champion catalog; no Riot artwork or GRID data files are distributed.
