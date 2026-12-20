from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from evals.metrics import evaluate_records
from evals.optional_metrics import run_deepeval, run_ragas

TARGETS = {
    "citation_validity": 0.90,
    "citation_correctness": 0.90,
    "answer_faithfulness": 0.85,
    "grounded_accuracy": 0.85,
}


def _load_dataset(path: Path) -> list[dict[str, Any]]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(payload, dict):
        payload = payload.get("records", [])
    if not isinstance(payload, list):
        raise ValueError("Dataset must be a list or an object with a 'records' list.")
    return [record for record in payload if isinstance(record, dict)]


def _target_status(aggregate: dict[str, Any]) -> dict[str, bool]:
    return {
        name: float(aggregate.get(name, 0.0)) >= target
        for name, target in TARGETS.items()
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate curated RAG outputs.")
    parser.add_argument(
        "--dataset",
        type=Path,
        default=Path("evals/sample_dataset.json"),
        help="Path to a JSON list of evaluation records.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("evals/latest_report.json"),
        help="Path for the generated report.",
    )
    parser.add_argument(
        "--with-optional",
        action="store_true",
        help="Also run RAGAS and DeepEval adapters when installed.",
    )
    parser.add_argument(
        "--fail-on-target",
        action="store_true",
        help="Return a non-zero exit code when any target is missed.",
    )
    args = parser.parse_args()

    records = _load_dataset(args.dataset)
    report = evaluate_records(records)
    report["targets"] = TARGETS
    report["target_status"] = _target_status(report["aggregate"])

    if args.with_optional:
        report["ragas"] = run_ragas(records)
        report["deepeval"] = run_deepeval(records)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")

    aggregate = report["aggregate"]
    print(f"Evaluated {aggregate['record_count']} records")
    for name, target in TARGETS.items():
        value = aggregate.get(name, 0.0)
        print(f"{name}: {value:.3f} (target {target:.2f})")
    print(f"Report: {args.out}")

    if args.fail_on_target and not all(report["target_status"].values()):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
