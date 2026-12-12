import unittest

from app.risk.engine import calculate_risk, classify_risk


class RiskBoundaries(unittest.TestCase):
    def test_matrix(self):
        for likelihood in range(1, 6):
            for impact in range(1, 6):
                result = calculate_risk(likelihood, impact)
                self.assertEqual(result["score"], likelihood * impact)

    def test_thresholds(self):
        for score, severity in [(4, "Low"), (5, "Medium"), (9, "Medium"),
                                (10, "High"), (15, "High"), (16, "Critical")]:
            self.assertEqual(classify_risk(score), severity)

    def test_invalid(self):
        for pair in [(0, 3), (6, 3), (3, 0), (3, 6)]:
            with self.assertRaises(ValueError):
                calculate_risk(*pair)
