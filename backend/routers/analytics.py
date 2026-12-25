import random
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Query

from models.analytics import AnalyticsResponse, DashboardMetrics, SampleRecord

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _records() -> list[SampleRecord]:
    """Randomized sample telemetry. Replace this with your real detector's output."""
    vectors = ["Face Swap", "Audio Diffusion", "Lip-Sync Mismatch", "Full GAN Synthesis"]
    start = datetime.now(timezone.utc) - timedelta(hours=36)
    records: list[SampleRecord] = []
    for i in range(120):
        is_fake = random.random() < 0.65
        score = random.uniform(0.35, 0.99) if is_fake else random.uniform(0.05, 0.55)
        records.append(SampleRecord(
            id=f"DF-{9042 + i}",
            filename=f"evidence_{i + 1:03d}.{'mp4' if random.random() < 0.5 else 'jpg'}",
            ground_truth="Deepfake" if is_fake else "Authentic",
            predicted_label="Deepfake" if score >= 0.5 else "Authentic",
            confidence_score=round(score, 2),
            anomaly_vector=random.choice(vectors),
            blur_frequency_fft=round(random.uniform(0.8, 9.5), 2),
            temporal_jitter_score=round(random.uniform(0.4, 8.2), 2),
            verdict_timestamp=(start + timedelta(minutes=i * 17)).isoformat(),
        ))
    return records


@router.get("/dashboard", response_model=AnalyticsResponse)
async def dashboard(threshold: float = Query(default=0.5, ge=0, le=1)):
    records = _records()
    tp = fp = fn = tn = 0
    for r in records:
        predicted = r.confidence_score >= threshold
        if r.ground_truth == "Deepfake" and predicted:
            tp += 1
        elif r.ground_truth == "Authentic" and predicted:
            fp += 1
        elif r.ground_truth == "Deepfake":
            fn += 1
        else:
            tn += 1
        r.predicted_label = "Deepfake" if predicted else "Authentic"

    total = len(records)
    accuracy = (tp + tn) / total if total else 0
    precision = tp / (tp + fp) if tp + fp else 0
    recall = tp / (tp + fn) if tp + fn else 0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
    return AnalyticsResponse(
        records=records,
        metrics=DashboardMetrics(
            accuracy=round(accuracy, 3), precision=round(precision, 3), recall=round(recall, 3),
            f1_score=round(f1, 3), deepfakes_caught=tp, false_positives=fp, false_negatives=fn,
            true_positives=tp, true_negatives=tn, total_samples=total, threshold=threshold,
        ),
    )
