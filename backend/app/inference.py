import math
import re

LABELS = ["negative", "neutral", "positive"]
METHODS = ["softmax", "sparsemax", "entmax15"]
METHOD_LABEL = {"softmax": "Softmax", "sparsemax": "Sparsemax", "entmax15": "Entmax 1.5"}
# Maps lexicon totals into the range where these three normalisers disagree.
EVIDENCE_SCALE = 1.05
NEUTRAL_SCORE = 1.05
LEXICON = {
    "positive": {"excellent": 2.5, "great": 2.0, "love": 2.4, "amazing": 2.5, "good": 1.2, "fast": 1.0, "beautiful": 1.3, "recommend": 1.8, "happy": 1.8, "comfortable": 1.5, "reliable": 1.5, "easy": 1.0, "perfect": 2.2, "impressed": 1.7, "smooth": 1.2, "worth": 1.0, "helpful": 1.0},
    "negative": {"bad": -1.7, "poor": -2.0, "hate": -2.5, "terrible": -2.7, "awful": -2.6, "slow": -1.4, "broken": -2.0, "disappointing": -2.2, "disappointed": -2.0, "issue": -1.0, "problem": -1.1, "worst": -2.7, "expensive": -1.0, "waste": -2.0, "unusable": -2.5, "refund": -1.2},
}
TOKEN_RE = re.compile(r"#[\w]+|@[\w]+|https?://\S+|[a-zA-Z]+(?:'[a-z]+)?|\d+|[^\w\s]")
NEGATIONS = {"not", "no", "never", "hardly", "isn't", "wasn't", "don't", "didn't", "can't"}


def tokenize(text):
    return TOKEN_RE.findall(text.lower())[:60]


def _softmax(xs):
    peak = max(xs)
    exps = [math.exp(max(-30.0, min(30.0, x - peak))) for x in xs]
    total = sum(exps) or 1.0
    return [x / total for x in exps], exps, total


def _sparsemax(xs):
    order = sorted(range(len(xs)), key=lambda i: xs[i], reverse=True)
    ranked = [xs[i] for i in order]
    cumulative = 0.0
    rho = 0
    for j, value in enumerate(ranked, start=1):
        cumulative += value
        if 1 + j * value > cumulative:
            rho = j
    rho = max(rho, 1)
    tau = (sum(ranked[:rho]) - 1.0) / rho
    probs = [max(v - tau, 0.0) for v in xs]
    return probs, tau, rho, [LABELS[i] if i < len(LABELS) else str(i) for i in order]


def _entmax15(xs):
    # p_i = max(0, (α-1) z_i - τ) ^ (1/(α-1)) with α = 1.5.
    beta = 0.5

    def raw(tau):
        return [max(0.0, beta * value - tau) ** 2 for value in xs]

    hi = beta * max(xs)
    lo = hi - 1.0
    for _ in range(32):
        if sum(raw(lo)) >= 1.0:
            break
        lo -= 1.0
    for _ in range(80):
        mid = (lo + hi) / 2.0
        if sum(raw(mid)) > 1.0:
            lo = mid
        else:
            hi = mid
    tau = (lo + hi) / 2.0
    probs = raw(tau)
    total = sum(probs)
    if total <= 0:
        probs = [1.0 / len(xs)] * len(xs)
        total = 1.0
    if abs(total - 1.0) > 1e-8:
        probs = [value / total for value in probs]
    return probs, tau, total


def _token_scores(text):
    tokens = tokenize(text)
    scores = [LEXICON["positive"].get(token, 0) + LEXICON["negative"].get(token, 0) for token in tokens]
    negation = None
    flipped = []
    for index, token in enumerate(tokens):
        if token in NEGATIONS:
            negation = token
            for follow in range(index + 1, min(index + 4, len(tokens))):
                before = scores[follow]
                scores[follow] = before * -0.8
                if before != scores[follow]:
                    flipped.append({"token": tokens[follow], "before": before, "after": scores[follow]})
            break
    return tokens, scores, negation, flipped


def _class_logits(scores):
    positive_total = sum(score for score in scores if score > 0)
    negative_total = sum(-score for score in scores if score < 0)
    logits = [
        EVIDENCE_SCALE * math.log1p(negative_total),
        NEUTRAL_SCORE,
        EVIDENCE_SCALE * math.log1p(positive_total),
    ]
    return logits, positive_total, negative_total


def _word_list(tokens, scores, sign):
    chosen = [(token, score) for token, score in zip(tokens, scores) if (score > 0 if sign > 0 else score < 0)]
    if not chosen:
        return "none", 0.0
    text = ", ".join(f"{token} {score:+.2f}" for token, score in chosen)
    return text, sum(score if sign > 0 else -score for _, score in chosen)


def _evidence_steps(tokens, scores, logits, negation, flipped):
    positive_words, positive_total = _word_list(tokens, scores, 1)
    negative_words, negative_total = _word_list(tokens, scores, -1)
    steps = [
        f"Positive evidence {positive_total:.2f} from {positive_words}.",
        f"Negative evidence {negative_total:.2f} from {negative_words}.",
    ]
    if negation:
        if flipped:
            changes = ", ".join(f"{item['token']} {item['before']:+.2f} → {item['after']:+.2f}" for item in flipped)
            steps.append(f"The first negation is \"{negation}\". It multiplies the next tokens by −0.8: {changes}.")
        else:
            steps.append(f"The first negation is \"{negation}\", but none of the next tokens had a lexicon score to flip.")
    steps.extend([
        f"Negative score = {EVIDENCE_SCALE:.2f} × ln(1 + {negative_total:.2f}) = {logits[0]:.4f}.",
        f"Neutral score is the fixed prior {logits[1]:.4f}. It wins only when both emotional totals are weak.",
        f"Positive score = {EVIDENCE_SCALE:.2f} × ln(1 + {positive_total:.2f}) = {logits[2]:.4f}.",
        "Softmax, sparsemax and entmax all receive these same three scores.",
    ])
    return steps


def _finish(probs):
    rounded = [round(value, 4) for value in probs]
    # Keep a displayed distribution that still sums to 1 after rounding.
    drift = round(1 - sum(rounded), 4)
    if drift and rounded:
        winner = max(range(len(rounded)), key=lambda i: rounded[i])
        rounded[winner] = round(rounded[winner] + drift, 4)
    return rounded


def _support(rounded):
    kept = [label for label, value in zip(LABELS, rounded) if value > 0]
    zeroed = [label for label, value in zip(LABELS, rounded) if value == 0]
    return kept, zeroed


def _token_weights(scores, method):
    salience = [abs(score) + 0.12 for score in scores] or [1.0]
    if method == "sparsemax":
        weights, _, _, _ = _sparsemax(salience)
    elif method == "entmax15":
        weights, _, _ = _entmax15(salience)
    else:
        weights, _, _ = _softmax(salience)
    weights = _finish(weights)
    return weights


def _token_note(tokens, weights, method):
    ranked = sorted(((token, weight) for token, weight in zip(tokens, weights) if weight > 0), key=lambda item: item[1], reverse=True)
    shown = ", ".join(f"{token} {weight * 100:.1f}%" for token, weight in ranked[:6]) or "none"
    zeros = len(weights) - len(ranked)
    name = METHOD_LABEL[method]
    if zeros:
        return f"The same {name} rule is applied to token salience, |lexicon score| + 0.12. {len(ranked)} tokens stay above 0 ({shown}). The other {zeros} are exactly 0."
    return f"The same {name} rule is applied to token salience, |lexicon score| + 0.12. All {len(weights)} tokens stay above 0. Largest: {shown}."


def _softmax_steps(logits, rounded):
    # Recompute exp from the centered softmax so the printed quotient matches the stored probability.
    probs, _, _ = _softmax(logits)
    peak = max(logits)
    shifted = [value - peak for value in logits]
    exps = [math.exp(value) for value in shifted]
    total = sum(exps)
    steps = [f"Subtract the largest score {peak:.4f} before exp so the powers stay numerically stable. This does not change the result."]
    for label, value, exp_value in zip(LABELS, shifted, exps):
        steps.append(f"exp({value:.4f}) = {exp_value:.4f} for {label}.")
    steps.append("Denominator = " + " + ".join(f"{value:.4f}" for value in exps) + f" = {total:.4f}.")
    for label, exp_value, prob, stored in zip(LABELS, exps, probs, rounded):
        steps.append(f"{label} = {exp_value:.4f} / {total:.4f} = {prob:.4f}, stored as {stored:.4f}.")
    return steps


def _sparsemax_steps(logits, rounded):
    _, tau, rho, _ = _sparsemax(logits)
    order = sorted(range(3), key=lambda i: logits[i], reverse=True)
    ranked = ", ".join(f"{LABELS[i]} {logits[i]:.4f}" for i in order)
    steps = [
        f"Sort the scores high to low: {ranked}.",
        f"The largest support size is ρ = {rho}. A class stays in the support only while 1 + ρ × its score exceeds the sum of the scores in that support.",
        f"τ = (sum of the top {rho} scores − 1) / {rho} = {tau:.4f}.",
    ]
    for label, score, stored in zip(LABELS, logits, rounded):
        gap = score - tau
        if gap <= 0:
            steps.append(f"{label}: {score:.4f} − {tau:.4f} = {gap:.4f} ≤ 0, so the probability is 0.")
        else:
            steps.append(f"{label}: {score:.4f} − {tau:.4f} = {gap:.4f}, stored as {stored:.4f}.")
    return steps, tau


def _entmax_steps(logits, rounded):
    probs, tau, _ = _entmax15(logits)
    steps = [
        f"Find the threshold τ that makes the squared clipped values sum to 1. For these scores τ = {tau:.4f}.",
        "Each probability is max(0, 0.5 × score − τ)².",
    ]
    for label, score, prob, stored in zip(LABELS, logits, probs, rounded):
        gap = 0.5 * score - tau
        if gap <= 0:
            steps.append(f"{label}: 0.5 × {score:.4f} − {tau:.4f} = {gap:.4f} ≤ 0, so the probability is 0.")
        else:
            steps.append(f"{label}: (0.5 × {score:.4f} − {tau:.4f})² = {gap:.4f}² = {prob:.4f}, stored as {stored:.4f}.")
    return steps, tau


def _how(method):
    if method == "sparsemax":
        return "Sparsemax projects the three scores onto the probability simplex. It subtracts one threshold τ from every score and sets anything that falls to zero or below to exactly 0. Probability that softmax would have leaked to a weak class stays with the classes that clear τ."
    if method == "entmax15":
        return "Entmax 1.5 sits between softmax and sparsemax. It squares the margin by which 0.5 × score clears a threshold τ. A class below τ becomes exactly 0. A class that only just clears τ keeps a small share, so the result is sparser than softmax and usually softer than sparsemax."
    return "Softmax turns every score into a positive weight with exp, then divides by the total. Exp of any real number is greater than 0, so every class keeps a share and the winner is pulled down."


def _formula(method):
    if method == "sparsemax":
        return "p(class) = max(score − τ, 0), where τ makes the three probabilities sum to 1"
    if method == "entmax15":
        return "p(class) = max(0, 0.5 × score − τ)², where τ makes the three probabilities sum to 1"
    return "p(class) = exp(score) / (exp(negative) + exp(neutral) + exp(positive))"


def analyze(text, method="softmax"):
    if method not in METHOD_LABEL:
        method = "softmax"
    tokens, scores, negation, flipped = _token_scores(text)
    logits, _, _ = _class_logits(scores)
    if method == "sparsemax":
        raw, tau, _, _ = _sparsemax(logits)
        rounded = _finish(raw)
        steps, threshold = _sparsemax_steps(logits, rounded)
    elif method == "entmax15":
        raw, tau, _ = _entmax15(logits)
        rounded = _finish(raw)
        steps, threshold = _entmax_steps(logits, rounded)
    else:
        raw, _, _ = _softmax(logits)
        rounded = _finish(raw)
        steps = _softmax_steps(logits, rounded)
        threshold = None
    kept, zeroed = _support(rounded)
    weights = _token_weights(scores, method)
    winner = max(range(3), key=lambda i: rounded[i])
    explanation = {
        "method": method,
        "title": METHOD_LABEL[method],
        "how": _how(method),
        "formula": _formula(method),
        "logits": {label: round(value, 4) for label, value in zip(LABELS, logits)},
        "evidence_steps": _evidence_steps(tokens, scores, logits, negation, flipped),
        "steps": steps,
        "threshold": None if threshold is None else round(threshold, 4),
        "support": kept,
        "zeroed": zeroed,
        "token_note": _token_note(tokens, weights, method),
        "why": "",
    }
    return {
        "sentiment": LABELS[winner],
        "confidence": rounded[winner],
        "probabilities": {label: value for label, value in zip(LABELS, rounded)},
        "model_name": f"baseline-{method}",
        "tokens": tokens,
        "attention": [weights],
        "explanation": explanation,
    }


def _why(method, rows):
    logits = rows[method]["explanation"]["logits"]
    score_text = ", ".join(f"{label} {logits[label]:.4f}" for label in LABELS)
    sentences = [f"All three methods start from the same class scores: {score_text}."]
    pieces = []
    for name in METHODS:
        row = rows[name]
        zeroed = row["explanation"]["zeroed"]
        confidence = f"{row['confidence'] * 100:.1f}%"
        if zeroed:
            pieces.append(f"{METHOD_LABEL[name]} gives {row['sentiment']} {confidence} and sets {', '.join(zeroed)} to exactly 0")
        else:
            pieces.append(f"{METHOD_LABEL[name]} gives {row['sentiment']} {confidence} and keeps every class above 0")
    sentences.append(". ".join(pieces) + ".")
    current = rows[method]["explanation"]
    if method == "softmax":
        sentences.append("Softmax cannot drop a class to zero, because exp(score) is always positive. The winner is lower here because part of the probability stays with the other classes.")
    elif method == "sparsemax":
        sentences.append(f"Sparsemax subtracts τ = {current['threshold']:.4f} from every score. Classes that do not clear τ lose their probability, and that mass stays with the classes that do.")
    else:
        sentences.append(f"Entmax 1.5 squares the gap above τ = {current['threshold']:.4f}. Classes below τ are 0, and a class that only barely clears τ stays small, which places this result between softmax and sparsemax.")
    return " ".join(sentences)


def compare_all(text):
    rows = {method: analyze(text, method) for method in METHODS}
    for method in METHODS:
        rows[method]["explanation"]["why"] = _why(method, rows)
    return rows
