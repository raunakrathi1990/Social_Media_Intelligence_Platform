from sqlalchemy import String, Text, Float, DateTime, Integer, JSON, func
from sqlalchemy.orm import Mapped, mapped_column
from .database import Base

class Tweet(Base):
    __tablename__ = "tweets"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    external_id: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    text: Mapped[str] = mapped_column(Text)
    author: Mapped[str] = mapped_column(String(80))
    source: Mapped[str] = mapped_column(String(40), default="sample")
    topic: Mapped[str] = mapped_column(String(80), default="General")
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), server_default=func.now())
    sentiment: Mapped[str] = mapped_column(String(16), index=True)
    confidence: Mapped[float] = mapped_column(Float)
    probabilities: Mapped[dict] = mapped_column(JSON)
    model_name: Mapped[str] = mapped_column(String(80))
    attention: Mapped[dict] = mapped_column(JSON)
