from datetime import datetime, timezone, timedelta
from app.database import Base, engine, SessionLocal
from app.models import Tweet
from app.inference import analyze

SAMPLES=[
("The new camera is excellent and the photos look amazing.","@techfan","Smartphone Launch"),
("Battery life is disappointing. I expected much better.","@dailyuser","Smartphone Launch"),
("The update installed this morning. I will test it tonight.","@mira_k","App Update"),
("Customer support was helpful and resolved my issue quickly.","@sam_reviews","Customer Experience"),
("The app keeps crashing after login. Very frustrating.","@pixelpilot","App Update"),
("Delivery arrived on time and the packaging was good.","@homebuyer","Customer Experience"),
("The price is expensive but performance is smooth.","@gadgettalk","Smartphone Launch"),
("Not impressed with the latest redesign. Navigation feels confusing.","@uxwatch","App Update"),
("Great experience overall, easy setup and reliable connection.","@ravi_tech","Customer Experience"),
("The service was okay. Nothing special, nothing terrible.","@reviewdesk","Customer Experience"),
("I love the new display, but the battery drains too fast.","@screenlover","Smartphone Launch"),
("Refund process was slow and the product arrived broken.","@buyer_22","Customer Experience"),
("The feature is available now in version 4.2.","@productnews","App Update"),
("Absolutely fantastic support team. They were patient and helpful.","@nisha","Customer Experience"),
("Worst update so far. The app is nearly unusable.","@mobileuser","App Update"),
("Camera quality is good in daylight, but low-light shots are poor.","@photo_enthusiast","Smartphone Launch"),
("I bought it yesterday and have not formed an opinion yet.","@newcustomer","Smartphone Launch"),
("Fast delivery, beautiful design, and a perfect fit.","@stylefeed","Customer Experience"),
("There is an issue with notifications after the latest update.","@androidfan","App Update"),
("This is not a bad phone; the screen is actually excellent.","@techreview","Smartphone Launch")
]
def seed():
    Base.metadata.create_all(bind=engine)
    db=SessionLocal()
    try:
        if db.query(Tweet).count(): return
        now=datetime.now(timezone.utc)
        for i,(txt,author,topic) in enumerate(SAMPLES):
            r=analyze(txt)
            db.add(Tweet(external_id=f"demo-{i+1:03d}",text=txt,author=author,source="curated-demo",
                topic=topic,created_at=now-timedelta(hours=i*5),sentiment=r["sentiment"],
                confidence=r["confidence"],probabilities=r["probabilities"],model_name=r["model_name"],
                attention={"tokens":r["tokens"],"weights":r["attention"][0]}))
        db.commit()
    finally: db.close()
if __name__=="__main__": seed()
