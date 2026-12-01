# PulseIQ — Social Media Intelligence Platform

Enterprise-style full-stack reference application for a Faculty Development Programme on Transformers, Q/K/V attention and alternative attention normalisation.

## What is included
- React + Vite enterprise dashboard: overview, tweet explorer, AI workbench, model lab.
- FastAPI backend with REST endpoints.
- PostgreSQL via Docker Compose; SQLite fallback for local Python development.
- SQLAlchemy persistence for posts, topic, predictions, confidence and token salience.
- Curated demonstration dataset seeded automatically.
- Baseline sentiment inference adapter, with softmax/sparsemax/entmax-style comparison interface.
- CSV export from the browser.
- Docker Compose deployment.

## Important model transparency
This is a runnable application/integration scaffold, **not a trained production sentiment model**. The API runtime intentionally avoids installing PyTorch; the companion Colab notebook provides the training environment. The current `backend/app/inference.py` uses a transparent lexicon baseline and deterministic token-salience heuristic so the full UI/API/database workflow works immediately without downloading a checkpoint. The UI labels the token display as illustrative salience, not learned attention. The three comparison modes are teaching demonstrations, not a fair empirical benchmark.

For the FDP's real Transformer experiment, use the companion Colab notebook to train the BiLSTM + Q/K/V attention variants on TweetEval. Then implement a model adapter in `backend/app/inference.py` that loads the trained PyTorch checkpoint, tokenizer and vocabulary. Do not claim the demo's baseline output is neural-model inference.

## Run with Docker
1. Install Docker Desktop / Docker Engine and Compose.
2. Copy `.env.example` to `.env`; replace the database password.
3. From this directory run:
   ```bash
   docker compose up --build
   ```
4. Open:
   - UI: http://localhost:5173
   - API docs: http://localhost:8000/docs
   - Health: http://localhost:8000/health

The API container waits for PostgreSQL health, creates tables and seeds 20 curated example posts on first startup. Data persists in the named `postgres_data` volume.

## Run without Docker (SQLite)
Backend:
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --reload
```
Frontend in a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Set `VITE_API_URL=http://localhost:8000` if needed. The default Vite config uses that URL.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| GET | `/api/metrics` | Dashboard counts |
| GET | `/api/tweets` | Search/filter stored posts |
| POST | `/api/analyze` | Analyse text without saving |
| POST | `/api/tweets` | Analyse and persist text |
| POST | `/api/analyze/compare` | Compare normalisation demonstrations |
| GET | `/api/models` | Active inference adapter information |

Example:
```bash
curl -X POST http://localhost:8000/api/tweets \\
  -H 'Content-Type: application/json' \\
  -d '{"text":"The new camera is excellent","topic":"Smartphone Launch"}'
```

## Architecture
Browser (React) → FastAPI REST API → inference adapter + SQLAlchemy → PostgreSQL.
The UI does not connect directly to the database. All persistence passes through backend APIs.

## Production hardening required before real deployment
- Replace demo inference with a trained, versioned checkpoint and tokenizer.
- Add authentication/SSO, RBAC, tenant isolation, CSRF strategy and rate limiting.
- Add Alembic migrations, structured logs, metrics, tracing and alerting.
- Add secrets management, TLS, backups, retention/deletion policies and PII review.
- Add request validation, audit logs, model monitoring and reproducible evaluation.
- Use authorised social-platform APIs or consented data sources; do not scrape in violation of terms.
- Add CI/CD, dependency scanning, image scanning and automated integration tests.
- Re-evaluate model quality on a representative, stratified held-out set.

## Sample data
`backend/seed.py` contains 20 fictional/curated demonstration posts. These are not live tweets and are not sourced from real users. The trend chart currently uses a clearly-labelled illustrative series; it is not derived from seeded timestamps.

## Suggested FDP flow (5 hours)
1. 30 min — product architecture and data model.
2. 45 min — sentiment pipeline and API.
3. 60 min — Q/K/V attention notebook and model training.
4. 45 min — compare softmax, sparsemax and entmax; discuss fair evaluation.
5. 45 min — connect inference adapter to FastAPI and persist results.
6. 30 min — dashboard, error analysis and attention visualisation.
7. 25 min — deployment, limitations and production checklist.
