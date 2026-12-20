from __future__ import annotations

import re
from statistics import mean
from typing import Any

_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does", "for",
    "from", "how", "in", "is", "it", "of", "on", "or", "that", "the", "their",
    "this", "to", "was", "were", "what", "when", "where", "which", "who", "why",
    "with",
}


def _tokens(text: str) -> set[str]:
    return {
        token
        for token in re.findall(r"\b\w+\b", str(text).lower())
        if token not in _STOP_WORDS and len(token) > 1
    }


def _f1(left: str, right: str) -> float:
    left_tokens = _tokens(left)
    right_tokens = _tokens(right)
    if not left_tokens or not right_tokens:
        return 0.0
    overlap = len(left_tokens & right_tokens)
    if overlap == 0:
        return 0.0
    precision = overlap / len(left_tokens)
    recall = overlap / len(right_tokens)
    return 2 * precision * recall / (precision + recall)


def _coverage(text: str, source_tokens: set[str]) -> float:
    tokens = _tokens(text)
    if not tokens:
        return 0.0
    return len(tokens & source_tokens) / len(tokens)


def _retrieval_scores(
    contexts: list[str], expected_contexts: list[str]
) -> tuple[float, float]:
    if not contexts or not expected_contexts:
        return 0.0, 0.0
    relevant = 0
    matched_expected: set[int] = set()
    for context in contexts:
        best_index = -1
        best_score = 0.0
        for index, expected in enumerate(expected_contexts):
            score = _f1(context, expected)
            if score > best_score:
                best_score = score
                best_index = index
        if best_score >= 0.2 and best_index >= 0:
            relevant += 1
            matched_expected.add(best_index)
    precision = relevant / len(contexts)
    recall = len(matched_expected) / len(expected_contexts)
    return precision, recall


def _citation_scores(record: dict[str, Any]) -> tuple[float, float]:
    citations = record.get("citations") or []
    if not citations:
        return 0.0, 0.0
    expected_ids = {str(value) for value in record.get("expected_chunk_ids") or []}
    contexts = [str(value) for value in record.get("contexts") or []]
    expected_contexts = [str(value) for value in record.get("expected_contexts") or []]
    searchable = contexts + expected_contexts
    valid = 0

    for citation in citations:
        if isinstance(citation, dict):
            chunk_id = str(citation.get("chunk_id", "") or "")
            quote = str(citation.get("quote", "") or "").strip().strip('"').strip()
        else:
            chunk_id = str(citation)
            quote = ""

        chunk_ok = not expected_ids or chunk_id in expected_ids
        quote_ok = not quote or any(quote[:200] in text for text in searchable)
        if chunk_ok and quote_ok:
            valid += 1

    precision = valid / len(citations)
    configured_expected = record.get("expected_citation_count")
    expected_count = (
        int(configured_expected)
        if configured_expected is not None
        else (len(expected_ids) or len(citations))
    )
    correctness = valid / max(expected_count, len(citations))
    return precision, correctness


def evaluate_record(record: dict[str, Any]) -> dict[str, Any]:
    question = str(record.get("question", "") or "")
    answer = str(record.get("answer", "") or "")
    ground_truth = str(record.get("ground_truth", "") or "")
    contexts = [str(value) for value in record.get("contexts") or []]
    expected_contexts = [
        str(value) for value in record.get("expected_contexts") or []
    ]

    retrieval_precision, retrieval_recall = _retrieval_scores(
        contexts, expected_contexts
    )
    citation_validity, citation_correctness = _citation_scores(record)
    source_tokens = set().union(*[_tokens(context) for context in contexts]) if contexts else set()
    relevance_scores = [_f1(question, context) for context in contexts]

    return {
        "question": question,
        "retrieval_precision": retrieval_precision,
        "retrieval_recall": retrieval_recall,
        "context_relevance": mean(relevance_scores) if relevance_scores else 0.0,
        "answer_relevance": _f1(question, answer),
        "answer_faithfulness": _coverage(answer, source_tokens),
        "grounded_accuracy": _f1(answer, ground_truth),
        "citation_validity": citation_validity,
        "citation_correctness": citation_correctness,
        "abstained": bool(record.get("abstained", False)),
    }


def evaluate_records(records: list[dict[str, Any]]) -> dict[str, Any]:
    if not records:
        raise ValueError("Evaluation dataset is empty.")

    per_record = [evaluate_record(record) for record in records]
    metric_keys = [key for key in per_record[0] if key not in {"question", "abstained"}]
    aggregate = {
        key: mean(float(item[key]) for item in per_record)
        for key in metric_keys
    }
    aggregate["abstention_rate"] = sum(bool(item["abstained"]) for item in per_record) / len(
        per_record
    )
    aggregate["record_count"] = len(records)
    return {"aggregate": aggregate, "records": per_record}
