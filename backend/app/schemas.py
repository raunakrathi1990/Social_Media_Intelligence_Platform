from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=2, max_length=1000)
    topic: str = "General"

class TweetOut(BaseModel):
    id: int
    external_id: str
    text: str
    author: str
    source: str
    topic: str
    created_at: datetime
    sentiment: str
    confidence: float
    probabilities: dict
    model_name: str
    attention: dict
    class Config:
        from_attributes = True

class AnalyzeOut(BaseModel):
    sentiment: str
    confidence: float
    probabilities: dict
    model_name: str
    tokens: list[str]
    attention: list[list[float]]
