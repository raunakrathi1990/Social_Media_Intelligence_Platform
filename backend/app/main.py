from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from .database import Base, engine, get_db
from .models import Tweet
from .schemas import AnalyzeRequest, AnalyzeOut, TweetOut
from .inference import analyze, compare_all, LABELS
from .config import settings

Base.metadata.create_all(bind=engine)
app=FastAPI(title="Social Media Intelligence API", version="1.0.0",
            description="FDP reference implementation: sentiment analysis and attention exploration.")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.cors_origins.split(",")],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status":"ok","service":"social-intelligence-api"}

@app.post("/api/analyze", response_model=AnalyzeOut)
def analyze_text(payload: AnalyzeRequest):
    result=analyze(payload.text)
    return result

@app.post("/api/tweets", response_model=TweetOut)
def create_tweet(payload: AnalyzeRequest, db: Session=Depends(get_db)):
    result=analyze(payload.text)
    row=Tweet(external_id="manual-"+str(abs(hash(payload.text))), text=payload.text,
              author="FDP Participant", source="manual", topic=payload.topic,
              sentiment=result["sentiment"], confidence=result["confidence"],
              probabilities=result["probabilities"], model_name=result["model_name"],
              attention={"tokens":result["tokens"],"weights":result["attention"][0]})
    existing=db.query(Tweet).filter(Tweet.external_id==row.external_id).first()
    if existing: return existing
    db.add(row); db.commit(); db.refresh(row)
    return row

@app.get("/api/tweets", response_model=list[TweetOut])
def list_tweets(q: str|None=None, sentiment: str|None=None, topic: str|None=None,
                limit: int=Query(100, ge=1, le=500), db: Session=Depends(get_db)):
    query=db.query(Tweet)
    if q: query=query.filter(Tweet.text.ilike(f"%{q}%"))
    if sentiment in LABELS: query=query.filter(Tweet.sentiment==sentiment)
    if topic: query=query.filter(Tweet.topic==topic)
    return query.order_by(desc(Tweet.id)).limit(limit).all()

@app.get("/api/metrics")
def metrics(db: Session=Depends(get_db)):
    total=db.query(func.count(Tweet.id)).scalar() or 0
    grouped=db.query(Tweet.sentiment,func.count(Tweet.id)).group_by(Tweet.sentiment).all()
    counts={label:0 for label in LABELS}
    counts.update({k:v for k,v in grouped})
    topics=db.query(Tweet.topic,func.count(Tweet.id)).group_by(Tweet.topic).all()
    avg=db.query(func.avg(Tweet.confidence)).scalar() or 0
    return {"total":total,"sentiment":counts,"topics":[{"topic":k,"count":v} for k,v in topics],
            "average_confidence":round(float(avg),3)}

@app.get("/api/models")
def models():
    return {"active":"baseline-softmax","available":["softmax","sparsemax","entmax15"],
            "note":"Baseline adapter is active. Replace with trained PyTorch checkpoint for learned inference."}

@app.post("/api/analyze/compare")
def compare(payload: AnalyzeRequest):
    return compare_all(payload.text)
