"""Find possible distinct champions for all five roles under Fearless Draft."""
import argparse
import json
from pathlib import Path

ROLES = ("top", "jungle", "mid", "bot", "support")

def lineup(pools, excluded):
    choices = {role: set(pools[role]) - excluded for role in ROLES}
    assignment = {}
    owners = {}
    def place(role, visited):
        for champion in sorted(choices[role]):
            if champion in visited:
                continue
            visited.add(champion)
            previous = owners.get(champion)
            if previous is None or place(previous, visited):
                owners[champion] = role
                assignment[role] = champion
                return True
        return False

    for role in sorted(ROLES, key=lambda x: (len(choices[x]), x)):
        if not place(role, set()):
            return None
    return {role: assignment[role] for role in ROLES}

def explain(pools, history, bans):
    if set(pools) != set(ROLES):
        raise ValueError("Provide exactly top, jungle, mid, bot and support.")
    if any(not isinstance(pools[role], list)
           or any(not isinstance(c, str) or not c or c != c.strip() for c in pools[role])
           for role in ROLES):
        raise ValueError("Role values must be lists of nonempty champion names.")
    if any(set(g) != {"blue", "red"} for g in history):
        raise ValueError("Each completed game needs both teams' picks.")
    if any(len(g[side]) != 5 for g in history for side in ("blue", "red")):
        raise ValueError("Each completed game needs five picks per side.")
    all_picks = [c for g in history for side in ("blue", "red") for c in g[side]]
    if len(all_picks) != len(set(all_picks)):
        raise ValueError("A champion was picked twice in a Fearless series.")
    if set(all_picks) & set(bans):
        raise ValueError("Do not enter prior-game picks again as standard bans.")
    blocked = set(all_picks).union(bans)
    active = {r: sorted(set(pools[r]) - blocked) for r in ROLES}
    valid = lineup(active, set())
    critical = []
    if valid:
        critical = [c for c in sorted(set().union(*map(set, active.values())))
                    if lineup(active, {c}) is None]
    return dict(next_game=len(history)+1, fearless_unavailable=sorted(all_picks),
                standard_bans=sorted(set(bans)), available_by_role=active,
                legal_lineup=valid, critical_single_denials=critical)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    args = parser.parse_args()
    d = json.loads(args.fixture.read_text())
    print(json.dumps(explain(d["pools"], d["history"], d["bans"]), indent=2))

if __name__ == "__main__":
    main()
