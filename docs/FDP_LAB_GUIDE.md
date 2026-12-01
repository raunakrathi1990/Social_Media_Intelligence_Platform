# FDP lab guide — connect the Transformer experiment to the product

## Lab A: Explore the running application
- Open the dashboard and inspect seeded sentiment totals.
- Search for a term in Tweet Explorer.
- Export the visible result set as CSV.

## Lab B: Run inference
- Open AI Workbench.
- Enter a short post and select a topic.
- Run analysis, inspect class probabilities and token salience.
- Save the record and verify it appears in Tweet Explorer.

## Lab C: Understand the service boundary
- Open `/docs`.
- Call `POST /api/analyze`.
- Inspect the response schema.
- Explain why the browser should call an API instead of opening a database connection.

## Lab D: Connect learned Q/K/V attention
- Train the companion Colab notebook.
- Save the selected model checkpoint, vocabulary and tokenisation configuration.
- Replace `analyze()` in `backend/app/inference.py` with a model adapter.
- Return the real per-head attention weights and model version.
- Keep the UI label accurate: learned attention weights are not automatically faithful explanations.

## Lab E: Evaluation
- Use a stratified held-out test set.
- Report macro-F1, per-class precision/recall, confusion matrix and calibration.
- Compare normalisers under identical architecture, seed policy, data, optimiser, training budget and checkpoint selection.
- Repeat with multiple seeds and report variance.
