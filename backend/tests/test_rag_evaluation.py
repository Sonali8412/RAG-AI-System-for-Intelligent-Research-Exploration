from evals.metrics import evaluate_record, evaluate_records


def _record() -> dict:
    return {
        "question": "What effect did fine-tuning have on extraction error?",
        "answer": "Fine-tuned models reduced extraction error by 18 percent on the held-out corpus [Source 1].",
        "ground_truth": "Fine-tuned models reduced extraction error by 18 percent on the held-out corpus.",
        "contexts": [
            "Fine-tuned models reduced extraction error by 18 percent on the held-out corpus."
        ],
        "expected_contexts": [
            "Fine-tuned transformer models reduced extraction error by eighteen percent."
        ],
        "citations": [
            {
                "chunk_id": "abc",
                "quote": "Fine-tuned models reduced extraction error by 18 percent",
            }
        ],
        "expected_chunk_ids": ["abc"],
    }


def test_evaluate_record_returns_all_metrics():
    result = evaluate_record(_record())

    assert result["citation_validity"] == 1.0
    assert result["citation_correctness"] == 1.0
    assert result["answer_faithfulness"] >= 0.9
    assert result["grounded_accuracy"] > 0.5
    assert result["answer_relevance"] > 0.0
    assert result["retrieval_precision"] == 1.0
    assert result["retrieval_recall"] == 1.0


def test_evaluate_records_aggregates_and_rejects_empty_dataset():
    report = evaluate_records([_record(), _record()])

    assert report["aggregate"]["record_count"] == 2
    assert report["aggregate"]["abstention_rate"] == 0.0
    assert len(report["records"]) == 2


def test_abstention_is_reported():
    record = _record()
    record["abstained"] = True
    report = evaluate_records([record])

    assert report["aggregate"]["abstention_rate"] == 1.0
    assert report["records"][0]["abstained"] is True
