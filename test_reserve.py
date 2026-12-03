import copy
import json
from itertools import product
from pathlib import Path
import random
import unittest
from reserve import ROLES, explain, lineup

EXAMPLE = json.loads(Path(__file__).with_name("series.json").read_text())

class DraftTests(unittest.TestCase):
    def test_picks_on_both_sides_blocked(self):
        result = explain(**EXAMPLE)
        self.assertIn("Moth", result["fearless_unavailable"])
        self.assertIn("Ash", result["fearless_unavailable"])
        self.assertNotIn("Moth", result["available_by_role"]["jungle"])

    def test_standard_bans_expire(self):
        self.assertIn("Cedar", explain(EXAMPLE["pools"], EXAMPLE["history"], [])["available_by_role"]["mid"])

    def test_critical_denials_are_exact(self):
        result = explain(**EXAMPLE)
        self.assertEqual(result["critical_single_denials"], ["Birch", "Kestrel"])
        self.assertEqual(len(set(result["legal_lineup"].values())), 5)

    def test_shared_pick_cannot_fill_two_roles(self):
        pools = copy.deepcopy(EXAMPLE["pools"])
        pools["top"] = ["Kestrel"]
        self.assertIsNone(explain(pools, EXAMPLE["history"], EXAMPLE["bans"])["legal_lineup"])

    def test_repeated_fearless_pick_rejected(self):
        history = copy.deepcopy(EXAMPLE["history"])
        history[0]["blue"][0] = history[0]["red"][0]
        with self.assertRaises(ValueError):
            explain(EXAMPLE["pools"], history, [])

    def test_matcher_agrees_with_brute_force(self):
        rng = random.Random(26)
        options = list("ABCDEFG")
        for _ in range(250):
            pools = {r: rng.sample(options, rng.randrange(5)) for r in ROLES}
            ban = set(rng.sample(options, rng.randrange(3)))
            remaining = [set(pools[r]) - ban for r in ROLES]
            oracle = any(len(set(m)) == 5 for m in product(*remaining))
            found = lineup(pools, ban)
            self.assertEqual(found is not None, oracle)
            if found:
                self.assertEqual(len(set(found.values())), 5)
                self.assertTrue(all(found[r] in pools[r] and found[r] not in ban for r in ROLES))

if __name__ == "__main__":
    unittest.main()
