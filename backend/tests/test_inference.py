from app.inference import analyze, compare_all

def test_prediction_shape():
    r=analyze("I love the excellent camera")
    assert r["sentiment"]=="positive"
    assert abs(sum(r["probabilities"].values())-1)<1e-3

def test_negative_prediction():
    assert analyze("This is terrible and broken")["sentiment"]=="negative"

def test_normalisers_disagree_on_the_same_scores():
    text="The camera is excellent in daylight and the design is beautiful, but low-light shots are poor, the battery is disappointing, and I am not sure the expensive price is worth it."
    rows=compare_all(text)
    logits=[rows[m]["explanation"]["logits"] for m in ("softmax","sparsemax","entmax15")]
    assert logits[0]==logits[1]==logits[2]
    confidences=[rows[m]["confidence"] for m in ("softmax","sparsemax","entmax15")]
    assert len(set(confidences))==3
    assert all(v>0 for v in rows["softmax"]["probabilities"].values())
    assert rows["sparsemax"]["explanation"]["why"]
    assert rows["entmax15"]["explanation"]["threshold"] is not None
