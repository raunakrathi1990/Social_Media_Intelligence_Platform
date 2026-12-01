# Architecture and data flow

## Runtime components
1. React SPA: dashboard and user interactions.
2. FastAPI: validation, inference routing, CRUD-style endpoints and metrics.
3. Inference adapter: deterministic demo baseline by default; replaceable by a trained PyTorch checkpoint.
4. SQLAlchemy: database access layer.
5. PostgreSQL: durable persistence. SQLite is supported for local development.

## Main data flow
User enters text → React sends JSON to `POST /api/analyze` → FastAPI validates → inference adapter returns class probabilities, token list and token weights → UI renders prediction and salience.

To persist, React calls `POST /api/tweets` → FastAPI runs inference and stores the post and output in PostgreSQL → metrics and explorer endpoints read stored rows.

## Data model
`tweets`: id, external_id, text, author, source, topic, created_at, sentiment, confidence, probabilities (JSON), model_name, attention (JSON).

## Important conceptual distinction
The production neural implementation should use the actual model's attention tensor from Q/K/V layers. Token salience from the current lexicon adapter is only an illustrative UI affordance and must not be described as model attention or causal explanation.
