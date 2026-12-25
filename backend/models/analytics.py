from pydantic import BaseModel, Field


class SampleRecord(BaseModel):
    id: str
    filename: str
    ground_truth: str
    predicted_label: str
    confidence_score: float = Field(ge=0, le=1)
    anomaly_vector: str
    blur_frequency_fft: float
    temporal_jitter_score: float
    verdict_timestamp: str


class DashboardMetrics(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    deepfakes_caught: int
    false_positives: int
    false_negatives: int
    true_positives: int
    true_negatives: int
    total_samples: int
    threshold: float


class AnalyticsResponse(BaseModel):
    records: list[SampleRecord]
    metrics: DashboardMetrics
