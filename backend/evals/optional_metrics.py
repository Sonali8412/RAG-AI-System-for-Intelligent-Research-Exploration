from __future__ import annotations

from dataclasses import asdict, is_dataclass
from typing import Any


def _json_safe(value: Any) -> Any:
    if is_dataclass(value) and not isinstance(value, type):
        return asdict(value)
    if isinstance(value, dict):
        return {str(key): _json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [_json_safe(item) for item in value]
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)


def run_ragas(records: list[dict[str, Any]]) -> dict[str, Any]:
    try:
        from datasets import Dataset
        from ragas import evaluate
        import ragas.metrics as ragas_metrics
    except Exception as exc:
        return {"available": False, "reason": str(exc)}

    metric_names = [
        "answer_relevancy",
        "faithfulness",
        "context_precision",
        "context_recall",
    ]
    metrics = [
        getattr(ragas_metrics, name)
        for name in metric_names
        if getattr(ragas_metrics, name, None) is not None
    ]
    if not metrics:
        return {"available": False, "reason": "No compatible RAGAS metrics found."}

    dataset = Dataset.from_list(
        [
            {
                "question": str(record.get("question", "") or ""),
                "answer": str(record.get("answer", "") or ""),
                "contexts": [str(value) for value in record.get("contexts") or []],
                "ground_truth": str(record.get("ground_truth", "") or ""),
            }
            for record in records
        ]
    )
    try:
        result = evaluate(dataset, metrics=metrics)
    except Exception as exc:
        return {"available": False, "reason": str(exc)}
    return {"available": True, "result": _json_safe(result)}


def run_deepeval(records: list[dict[str, Any]]) -> dict[str, Any]:
    try:
        from deepeval import evaluate
        from deepeval.metrics import (
            AnswerRelevancyMetric,
            ContextualPrecisionMetric,
            ContextualRecallMetric,
            ContextualRelevancyMetric,
            FaithfulnessMetric,
        )
        from deepeval.test_case import LLMTestCase
    except Exception as exc:
        return {"available": False, "reason": str(exc)}

    test_cases = [
        LLMTestCase(
            input=str(record.get("question", "") or ""),
            actual_output=str(record.get("answer", "") or ""),
            expected_output=str(record.get("ground_truth", "") or ""),
            retrieval_context=[str(value) for value in record.get("contexts") or []],
        )
        for record in records
    ]
    metrics = [
        AnswerRelevancyMetric(),
        FaithfulnessMetric(),
        ContextualPrecisionMetric(),
        ContextualRecallMetric(),
        ContextualRelevancyMetric(),
    ]
    try:
        result = evaluate(test_cases, metrics)
    except Exception as exc:
        return {"available": False, "reason": str(exc)}
    return {"available": True, "result": _json_safe(result)}
