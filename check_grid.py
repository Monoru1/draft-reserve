"""Audit a public Cloud9/GRID series from local metadata; do not copy source CSVs."""
import argparse
from collections import Counter
import csv
from pathlib import Path
from reserve import explain, ROLES

def read(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))

def audit(meta, sid):
    games = [g for g in read(meta/"games.csv") if g["title"]=="lol"
             and g["series_id"]==sid and g["finished"]=="True" and g["session_valid"]=="True"]
    games.sort(key=lambda g:int(g["game_number"]))
    if len(games)<2 or [int(g["game_number"]) for g in games]!=list(range(1,len(games)+1)):
        raise ValueError("Need a contiguous League series of at least two valid finished games")
    members = read(meta/"rosters.csv")
    history = []
    seen = set()
    for g in games:
        sides = {side:[r["character_name"] for r in members
                       if r["title"]=="lol" and r["series_id"]==sid
                       and r["game_id"]==g["game_id"] and r["session"]==g["session"]
                       and r["side"]==side and r["participation_status"]=="active"]
                 for side in ("blue","red")}
        if any(len(side)!=5 or not all(side) for side in sides.values()):
            raise ValueError("Missing or incomplete active roster")
        picks = sides["blue"]+sides["red"]
        duplicates = [c for c,n in Counter(picks).items() if n>1]
        if duplicates or seen.intersection(picks):
            raise ValueError("Repeated pick in or between games")
        # Match audit only: role order and availability pools are intentionally synthetic.
        # This check tests exclusion logic; it does not reconstruct a coach's decision.
        offered = {role:[pick, *sorted(seen)] for role,pick in zip(ROLES,sides["blue"])}
        result = explain(offered,history,[])
        assert len(result["fearless_unavailable"])==10*len(history)
        assert list(result["legal_lineup"].values())==sides["blue"]
        print(f"Game {g['game_number']}: {len(seen)} previous picks excluded; 10 new distinct picks")
        seen.update(picks)
        history.append(sides)
    return len(games)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("meta_dir",type=Path)
    p.add_argument("series_id")
    a=p.parse_args()
    print(f"GRID audit: {audit(a.meta_dir,a.series_id)} games passed")
