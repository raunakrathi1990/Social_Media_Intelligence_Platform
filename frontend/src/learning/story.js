export const STORY_SENTENCE =
  'The camera is excellent in daylight and the design is beautiful, but low-light shots are poor, the battery is disappointing, and I am not sure the expensive price is worth it.';

export const STORY_TOKENS = STORY_SENTENCE.toLowerCase()
  .replace(/[^\w\s-]/g, '')
  .split(/\s+/)
  .filter(Boolean);

/** Focus tokens used in math diagrams (subset of the Mixed review). */
export const FOCUS_TOKENS = [
  'camera',
  'excellent',
  'beautiful',
  'poor',
  'battery',
  'disappointing',
  'expensive',
  'price',
  'worth',
];

/**
 * Deterministic 4-d toy embeddings so Q·Kᵀ demos stay offline and explainable.
 * Rough polarity: positive words lean +x, negative lean −x, product nouns lean +y.
 */
export const EMBEDDINGS = {
  camera: [0.2, 0.9, 0.1, 0.0],
  excellent: [0.95, 0.15, 0.05, 0.1],
  beautiful: [0.85, 0.25, 0.1, 0.05],
  poor: [-0.9, 0.1, 0.05, 0.0],
  battery: [0.1, 0.85, -0.05, 0.1],
  disappointing: [-0.88, 0.2, 0.0, 0.05],
  expensive: [-0.55, 0.35, 0.2, 0.1],
  price: [0.05, 0.7, 0.15, 0.05],
  worth: [0.45, 0.4, 0.2, 0.15],
};

/** Simple projection matrices (4×3) for Q, K, V toy walkthrough. */
export const W_Q = [
  [1.0, 0.1, 0.0],
  [0.05, 1.0, 0.1],
  [0.0, 0.05, 1.0],
  [0.1, 0.0, 0.2],
];
export const W_K = [
  [0.95, 0.05, 0.05],
  [0.1, 0.9, 0.05],
  [0.0, 0.1, 0.95],
  [0.05, 0.05, 0.15],
];
export const W_V = [
  [0.8, 0.1, 0.1],
  [0.1, 0.85, 0.05],
  [0.05, 0.1, 0.9],
  [0.1, 0.05, 0.2],
];

export function matVec(matrix, vec) {
  return matrix[0].map((_, j) =>
    matrix.reduce((sum, row, i) => sum + row[j] * vec[i], 0),
  );
}

export function dot(a, b) {
  return a.reduce((sum, v, i) => sum + v * b[i], 0);
}

export function softmax(xs) {
  const peak = Math.max(...xs);
  const exps = xs.map((x) => Math.exp(x - peak));
  const total = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / total);
}

export function qkvFor(token) {
  const x = EMBEDDINGS[token];
  if (!x) return null;
  return {
    x,
    q: matVec(W_Q, x),
    k: matVec(W_K, x),
    v: matVec(W_V, x),
  };
}

export function attentionRow(queryToken, keyTokens = FOCUS_TOKENS) {
  const q = qkvFor(queryToken)?.q;
  if (!q) return null;
  const dk = q.length;
  const scores = keyTokens.map((t) => {
    const k = qkvFor(t)?.k;
    return k ? dot(q, k) / Math.sqrt(dk) : 0;
  });
  const weights = softmax(scores);
  const values = keyTokens.map((t) => qkvFor(t)?.v || [0, 0, 0]);
  const mixed = values[0].map((_, j) =>
    weights.reduce((sum, w, i) => sum + w * values[i][j], 0),
  );
  return { scores, weights, mixed, keyTokens };
}

export const LEARNING_PAGES = [
  {
    id: 'learning-agenda',
    label: 'Agenda & outcomes',
    slides: '1–3',
    title: 'Transformers, Attention & Generative Autoencoders',
    bridge:
      'Same Mixed review for every page — we will follow how this sentence is embedded, attended to, encoded, and eventually generated from.',
  },
  {
    id: 'learning-why',
    label: 'Why transformers',
    slides: '4',
    title: 'Why transformers?',
    bridge:
      'Same review — first ask why a sequential RNN struggles when “excellent” and “disappointing” sit far apart in one sentence.',
  },
  {
    id: 'learning-qkv',
    label: 'Query, Key, Value',
    slides: '5',
    title: 'Query, Key, Value',
    bridge:
      'Same review — each token asks a question (Q), advertises a label (K), and offers content (V).',
  },
  {
    id: 'learning-sdp',
    label: 'Scaled dot-product',
    slides: '6',
    title: 'Scaled dot-product attention',
    bridge:
      'Same review — now each token finds the words that matter with softmax(QKᵀ / √dₖ) V.',
  },
  {
    id: 'learning-mha',
    label: 'Self-attention & multi-head',
    slides: '7',
    title: 'Self-attention and multi-head',
    bridge:
      'Same review — one head may chase polarity words; another may chase product nouns.',
  },
  {
    id: 'learning-pe',
    label: 'Positional encoding',
    slides: '8',
    title: 'Positional encoding',
    bridge:
      'Same review — without position, “excellent … but … disappointing” could shuffle and attention would not notice.',
  },
  {
    id: 'learning-encdec',
    label: 'Encoder vs decoder',
    slides: '9',
    title: 'Encoder vs decoder',
    bridge:
      'Same review — an encoder may read the whole critique at once; a decoder may only see the past while writing the next word.',
  },
  {
    id: 'learning-block',
    label: 'One transformer block',
    slides: '10',
    title: 'One transformer block',
    bridge:
      'Same review — embeddings plus position flow through attention, residual norms, and an MLP, stacked N times.',
  },
  {
    id: 'learning-apps',
    label: 'Applications',
    slides: '11',
    title: 'Transformer applications',
    bridge:
      'Same review — BERT might classify it, GPT might continue it, T5 might summarise it, ViT would need image patches instead.',
  },
  {
    id: 'learning-ae',
    label: 'Autoencoder',
    slides: '12',
    title: 'Autoencoder architecture',
    bridge:
      'Same review — compress the document into a bottleneck latent, then reconstruct the wording.',
  },
  {
    id: 'learning-vae',
    label: 'VAE & ELBO',
    slides: '13–15',
    title: 'From autoencoder to VAE',
    bridge:
      'Same review — a plain AE stores a point; a VAE stores a distribution so we can sample new reviews nearby.',
  },
  {
    id: 'learning-wrap',
    label: 'Takeaways',
    slides: '16',
    title: 'Takeaways and mini-challenge',
    bridge:
      'Same review threaded the whole day — attention, position, masks, compression, and samplable latents.',
  },
];

export function learningIndex(pageId) {
  return LEARNING_PAGES.findIndex((p) => p.id === pageId);
}

export function isLearningPage(pageId) {
  return String(pageId || '').startsWith('learning-');
}

export function formatVec(v, digits = 2) {
  return '[' + v.map((x) => x.toFixed(digits)).join(', ') + ']';
}
