#!/usr/bin/env python3
"""Export FDIC SQLite time_series table to JSON for Next.js client-side charts."""

from __future__ import annotations

import argparse
import json
import sqlite3
from pathlib import Path


def export_to_json(db_path: Path, out_path: Path) -> None:
    if not db_path.exists():
        raise FileNotFoundError(f"Database not found: {db_path}")

    conn = sqlite3.connect(db_path)
    try:
        periods = [
            str(row[0])
            for row in conn.execute(
                "SELECT DISTINCT period FROM time_series ORDER BY period"
            ).fetchall()
        ]

        metrics_by_period: dict[str, dict[str, list[float | None] | list[str]]] = {}
        for period, metric, value in conn.execute(
            "SELECT period, metric, value FROM time_series ORDER BY period, metric"
        ):
            key = str(period)
            if key not in metrics_by_period:
                metrics_by_period[key] = {"names": [], "values": []}
            metrics_by_period[key]["names"].append((metric or "").strip())
            metrics_by_period[key]["values"].append(None if value is None else float(value))
    finally:
        conn.close()

    payload = {
        "periods": periods,
        "metricsByPeriod": metrics_by_period,
    }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")

    print(f"Wrote {out_path}")
    print(f"Periods: {len(periods)}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--db",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "qbp_time_series.db",
        help="Path to qbp_time_series.db",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "public" / "data" / "fdic_qbp_time_series.json",
        help="Output JSON path",
    )
    args = parser.parse_args()

    export_to_json(args.db, args.out)


if __name__ == "__main__":
    main()
