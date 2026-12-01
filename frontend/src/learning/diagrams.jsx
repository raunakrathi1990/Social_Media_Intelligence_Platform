import React, { useEffect, useMemo, useState } from 'react';
import {
  FOCUS_TOKENS,
  EMBEDDINGS,
  STORY_TOKENS,
  attentionRow,
  formatVec,
  qkvFor,
} from './story.js';

export function StageControls({ stage, max, onStage, labels }) {
  return (
    <div className="stageBar">
      <button type="button" className="btn secondary" onClick={() => onStage(0)}>
        Reset
      </button>
      <button
        type="button"
        className="btn secondary"
        disabled={stage <= 0}
        onClick={() => onStage(Math.max(0, stage - 1))}
      >
        Back
      </button>
      <button
        type="button"
        className="btn primary"
        disabled={stage >= max}
        onClick={() => onStage(Math.min(max, stage + 1))}
      >
        {stage >= max ? 'Done' : 'Step'}
      </button>
      <div className="stagePills">
        {(labels || []).map((label, i) => (
          <button
            type="button"
            key={label}
            className={'stagePill' + (stage === i ? ' on' : '')}
            onClick={() => onStage(i)}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TokenStrip({ tokens = STORY_TOKENS, active, onSelect, dim }) {
  return (
    <div className={'tokenStrip' + (dim ? ' dim' : '')}>
      {tokens.map((t, i) => (
        <button
          type="button"
          key={t + i}
          className={
            'storyTok' +
            (active === t || active === i ? ' on' : '') +
            (FOCUS_TOKENS.includes(t) ? ' focus' : '')
          }
          onClick={() => onSelect && onSelect(t, i)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/** Full Mixed sentence with visual overlays for attention / AE / VAE stages. */
export function SentenceBoard({
  query,
  onPick,
  weights,
  weightMap: weightMapProp,
  rawScores,
  scaledScores,
  mode = 'pick',
  caption,
  accent = '#4169dc',
  visibleUntil = null,
  maskedTokens = null,
  orderTokens = null,
  showArcs = false,
  badgeFor,
}) {
  const tokens = orderTokens || STORY_TOKENS;
  const weightMap = useMemo(() => {
    if (weightMapProp) return weightMapProp;
    const map = {};
    if (weights) {
      FOCUS_TOKENS.forEach((t, i) => {
        map[t] = weights[i] || 0;
      });
    }
    return map;
  }, [weights, weightMapProp]);
  const scoreMap = useMemo(() => {
    const map = {};
    const src = scaledScores || rawScores;
    if (src) {
      FOCUS_TOKENS.forEach((t, i) => {
        map[t] = src[i] || 0;
      });
    }
    return map;
  }, [rawScores, scaledScores]);
  const maxAbs = Math.max(0.01, ...Object.values(scoreMap).map((v) => Math.abs(v)));
  const focusIndex = Object.fromEntries(FOCUS_TOKENS.map((t, i) => [t, i]));
  const maskSet = useMemo(() => new Set(maskedTokens || []), [maskedTokens]);

  return (
    <div className="sentenceBoard">
      {caption && <div className="sentenceCaption">{caption}</div>}
      <div className="sentenceCanvas" aria-label="Mixed review sentence">
        {tokens.map((t, i) => {
          const isFocus = FOCUS_TOKENS.includes(t);
          const isQuery = t === query;
          const w = weightMap[t] || 0;
          const s = scoreMap[t];
          let style = {};
          let badge = null;
          let extraClass = '';
          if (mode === 'embed' && isFocus) {
            style = { background: isQuery ? accent : '#eef2ff', color: isQuery ? '#fff' : '#3158c7' };
            badge = 'x';
          }
          if ((mode === 'dots' || mode === 'scale') && isFocus && s !== undefined) {
            const intensity = 0.12 + (Math.abs(s) / maxAbs) * 0.75;
            style = {
              background: s >= 0 ? `rgba(65,105,220,${intensity})` : `rgba(223,98,106,${intensity})`,
              color: intensity > 0.45 ? '#fff' : '#24344a',
            };
            badge = s.toFixed(2);
          }
          if ((mode === 'softmax' || mode === 'head') && isFocus) {
            const intensity = 0.1 + w * 0.9;
            const rgb = accent === '#16a078' ? '22,160,120' : '65,105,220';
            style = {
              background: `rgba(${rgb},${intensity})`,
              color: w > 0.18 ? '#fff' : '#24344a',
              transform: `scale(${0.92 + w * 0.55})`,
              zIndex: Math.round(w * 100),
            };
            badge = `${(w * 100).toFixed(0)}%`;
          }
          if (mode === 'mix' && isFocus) {
            style = {
              background: isQuery ? '#111c2d' : `rgba(22,160,120,${0.12 + w * 0.85})`,
              color: isQuery || w > 0.2 ? '#fff' : '#1d5c48',
            };
            badge = isQuery ? 'out' : `${(w * 100).toFixed(0)}%`;
          }
          if (mode === 'pe') {
            style = {
              background: `hsla(${210 + (i % 8) * 12}, 70%, ${88 - (i % 6) * 4}%, 1)`,
              color: '#24344a',
              borderColor: '#c5d2f5',
            };
            badge = `p${i}`;
          }
          if (mode === 'causal') {
            const past = visibleUntil === null || i <= visibleUntil;
            style = past
              ? { background: '#d9ebe4', color: '#1d5c48', borderColor: '#b7e0d3' }
              : { background: '#f3d9dc', color: '#8a3a42', borderColor: '#e8b4b8', opacity: 0.55 };
            badge = past ? 'see' : 'mask';
            if (i === visibleUntil) extraClass += ' cursor';
          }
          if (mode === 'ae') {
            const masked = maskSet.has(t);
            style = masked
              ? { background: '#111c2d', color: '#fff', borderColor: '#111c2d' }
              : { background: '#eef2ff', color: '#3158c7', borderColor: '#c5d2f5' };
            badge = masked ? '[MASK]' : 'ok';
          }
          if (mode === 'vae') {
            style = {
              background: `rgba(217,154,43,${0.15 + w * 0.8})`,
              color: w > 0.25 ? '#fff' : '#7a5a14',
              borderColor: '#f0d3a8',
            };
            badge = w ? `${(w * 100).toFixed(0)}%` : '·';
          }
          if (mode === 'flow') {
            const active = visibleUntil === null || i <= visibleUntil;
            style = active
              ? { background: accent, color: '#fff', borderColor: accent }
              : { background: '#f0f2f5', color: '#9aa4b2' };
          }
          if (badgeFor) badge = badgeFor(t, i) ?? badge;
          return (
            <button
              type="button"
              key={t + i}
              className={
                'sentWord' +
                (isFocus ? ' focus' : '') +
                (isQuery ? ' query' : '') +
                (isFocus && onPick ? ' pickable' : '') +
                extraClass
              }
              style={style}
              disabled={
                !onPick ||
                (mode !== 'causal' && mode !== 'pe' && mode !== 'flow' && mode !== 'ae' && mode !== 'vae' && !isFocus)
              }
              onClick={() => onPick && (mode === 'causal' || mode === 'pe' || mode === 'flow' || mode === 'ae' || mode === 'vae' || isFocus) && onPick(t, i)}
              title={onPick ? `Select “${t}”` : t}
            >
              <span>{t}</span>
              {badge !== null && <small>{badge}</small>}
            </button>
          );
        })}
      </div>
      {(showArcs || mode === 'softmax' || mode === 'head') && weights && query && (
        <svg className="attnArcs" viewBox="0 0 900 90" role="img" aria-label="Attention arcs">
          {FOCUS_TOKENS.map((t, i) => {
            if (t === query) return null;
            const qi = focusIndex[query] ?? 0;
            const x1 = 50 + qi * 95;
            const x2 = 50 + i * 95;
            const w = weights[i] || 0;
            return (
              <path
                key={t}
                className="attnArc"
                d={`M ${x1} 78 Q ${(x1 + x2) / 2} ${12 + (1 - w) * 50} ${x2} 78`}
                style={{
                  stroke: accent,
                  strokeWidth: 1.2 + w * 10,
                  opacity: 0.25 + w * 0.75,
                }}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function AllToAllGlance() {
  const [query, setQuery] = useState('excellent');
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setQuery((q) => {
        const i = FOCUS_TOKENS.indexOf(q);
        return FOCUS_TOKENS[(i + 1) % FOCUS_TOKENS.length];
      });
    }, 1100);
    return () => clearInterval(id);
  }, [playing]);
  const weights = FOCUS_TOKENS.map((t) => (t === query ? 0.22 : 0.78 / (FOCUS_TOKENS.length - 1)));
  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Every token looks at every token</h4>
        <p>Fully parallel attention on the Mixed review · cost grows as O(n²)</p>
      </div>
      <div className="peControls">
        <button type="button" className={'btn ' + (playing ? 'primary' : 'secondary')} onClick={() => setPlaying(true)}>
          Play scan
        </button>
        <button type="button" className={'btn ' + (!playing ? 'primary' : 'secondary')} onClick={() => setPlaying(false)}>
          Pause
        </button>
      </div>
      <SentenceBoard
        query={query}
        onPick={(t) => {
          setPlaying(false);
          setQuery(t);
        }}
        mode="softmax"
        weights={weights}
        showArcs
        caption={`Source “${query}” glances at every focus word at once — including distant “disappointing” without waiting for an RNN step.`}
      />
      <p className="diagramNote">
        Click any focus word to freeze the scan. This is why transformers beat sequential RNNs on long Mixed reviews.
      </p>
    </div>
  );
}

export function QkvDiagram() {
  const [token, setToken] = useState('excellent');
  const [stage, setStage] = useState(0);
  const pack = qkvFor(token);
  const labels = ['Embedding x', 'Project Q', 'Project K', 'Project V'];
  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Library analogy on one token</h4>
        <p>Query = question · Key = shelf label · Value = book contents</p>
      </div>
      <SentenceBoard
        query={token}
        onPick={(t) => {
          setToken(t);
          setStage(0);
        }}
        mode="embed"
        caption={`Selected word in the Mixed review: “${token}”. Click another focus word to switch.`}
      />
      <StageControls stage={stage} max={3} onStage={setStage} labels={labels} />
      {pack && (
        <div className="qkvGrid">
          <div className={'qkvCard' + (stage >= 0 ? ' show' : '')}>
            <b>x · embedding</b>
            <div className="miniBars">
              {pack.x.map((v, i) => (
                <i key={i} style={{ height: `${18 + Math.abs(v) * 28}px`, background: v >= 0 ? '#4169dc' : '#df626a' }} />
              ))}
            </div>
            <code>{formatVec(pack.x)}</code>
            <small>Learned vector for “{token}”</small>
          </div>
          <div className={'qkvCard q' + (stage >= 1 ? ' show' : '')}>
            <b>q = x W_Q</b>
            <div className="miniBars">
              {pack.q.map((v, i) => (
                <i key={i} style={{ height: `${18 + Math.abs(v) * 28}px`, background: '#4169dc' }} />
              ))}
            </div>
            <code>{formatVec(pack.q)}</code>
            <small>What am I looking for?</small>
          </div>
          <div className={'qkvCard k' + (stage >= 2 ? ' show' : '')}>
            <b>k = x W_K</b>
            <div className="miniBars">
              {pack.k.map((v, i) => (
                <i key={i} style={{ height: `${18 + Math.abs(v) * 28}px`, background: '#16a078' }} />
              ))}
            </div>
            <code>{formatVec(pack.k)}</code>
            <small>What do I advertise?</small>
          </div>
          <div className={'qkvCard v' + (stage >= 3 ? ' show' : '')}>
            <b>v = x W_V</b>
            <div className="miniBars">
              {pack.v.map((v, i) => (
                <i key={i} style={{ height: `${18 + Math.abs(v) * 28}px`, background: '#d99a2b' }} />
              ))}
            </div>
            <code>{formatVec(pack.v)}</code>
            <small>What do I hand over if picked?</small>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScaledDotProductDiagram() {
  const [query, setQuery] = useState('camera');
  const [stage, setStage] = useState(0);
  const row = useMemo(() => attentionRow(query), [query]);
  const labels = ['Embeddings', 'Dots Q·K', 'Scale √dₖ', 'Softmax', 'Mix V'];
  const dk = 3;
  const rawScores = row ? row.scores.map((s) => s * Math.sqrt(dk)) : [];
  const ranked = row
    ? row.keyTokens
        .map((t, i) => ({ t, w: row.weights[i], s: row.scores[i], raw: rawScores[i] }))
        .sort((a, b) => b.w - a.w)
    : [];
  const modes = ['embed', 'dots', 'scale', 'softmax', 'mix'];
  const captions = [
    'Click any highlighted word to choose the query. Blue = current query embedding.',
    `Raw Q·K dots from “${query}” to every focus word. Darker blue = stronger match.`,
    `Same matches after dividing by √${dk}. Softmax will read these scaled scores.`,
    `Softmax turns scaled scores into a share of attention on the sentence. Bigger / brighter = more weight. Arcs show who “${query}” listens to.`,
    `Mix V: “${query}” becomes a blend of the words it attended to. Green intensity = contribution into the new vector.`,
  ];

  function pick(t) {
    setQuery(t);
    setStage(0);
  }

  return (
    <div className="diagramPanel sdpPanel">
      <div className="diagramHead">
        <h4>Attention(Q, K, V) = softmax(QKᵀ / √dₖ) V</h4>
        <p>Everything is drawn on the fixed Mixed sentence · Softmax only (FDP slides)</p>
      </div>
      <StageControls stage={stage} max={4} onStage={setStage} labels={labels} />
      {row && (
        <>
          <SentenceBoard
            query={query}
            onPick={pick}
            mode={modes[stage]}
            weights={row.weights}
            rawScores={rawScores}
            scaledScores={row.scores}
            caption={captions[stage]}
          />

          {stage === 0 && (
            <div className="stageViz">
              <div className="vizTitle">Embedding cards for focus words</div>
              <div className="embedRow">
                {FOCUS_TOKENS.map((t) => (
                  <button
                    type="button"
                    key={t}
                    className={'embedChip' + (t === query ? ' query' : '')}
                    onClick={() => pick(t)}
                  >
                    <b>{t}</b>
                    <div className="miniBars">
                      {EMBEDDINGS[t].map((v, i) => (
                        <i
                          key={i}
                          style={{
                            height: `${18 + Math.abs(v) * 28}px`,
                            background: v >= 0 ? '#4169dc' : '#df626a',
                          }}
                        />
                      ))}
                    </div>
                    <code>{formatVec(EMBEDDINGS[t], 1)}</code>
                  </button>
                ))}
              </div>
            </div>
          )}

          {stage === 1 && (
            <div className="stageViz">
              <div className="vizTitle">
                Dot math for query <b>{query}</b> · q · k
              </div>
              <div className="dotStory">
                {ranked.map(({ t, raw }) => {
                  const q = qkvFor(query).q;
                  const k = qkvFor(t).k;
                  return (
                    <div key={t} className={'dotCard' + (t === query ? ' self' : '')}>
                      <div className="dotHead">
                        <span>
                          <b>{query}</b> → <b>{t}</b>
                        </span>
                        <strong>{raw.toFixed(2)}</strong>
                      </div>
                      <div className="dotEq">
                        {q.map((qi, i) => (
                          <span key={i}>
                            {qi.toFixed(2)}×{k[i].toFixed(2)}
                            {i < q.length - 1 ? ' + ' : ''}
                          </span>
                        ))}
                      </div>
                      <div className="dotTrack">
                        <i style={{ width: `${Math.min(100, Math.max(4, ((raw + 1) / 3) * 100))}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {stage === 2 && (
            <div className="stageViz">
              <div className="vizTitle">Scale keeps Softmax from saturating</div>
              <div className="scaleCompare">
                {ranked.map(({ t, raw, s }) => (
                  <div key={t} className="scaleRow">
                    <b>{t}</b>
                    <div className="scalePair">
                      <span className="before">
                        raw {raw.toFixed(2)}
                        <i style={{ width: `${Math.min(100, Math.max(3, ((raw + 1) / 3) * 100))}%` }} />
                      </span>
                      <em>÷ √{dk}</em>
                      <span className="after">
                        {s.toFixed(2)}
                        <i style={{ width: `${Math.min(100, Math.max(3, ((s + 0.5) / 2) * 100))}%` }} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="diagramNote">
                Softmax reads the scaled column, not the raw dots. Same ranking, safer magnitudes.
              </p>
            </div>
          )}

          {stage === 3 && (
            <div className="stageViz">
              <div className="vizTitle">Softmax on the sentence</div>
              <div className="softVisual">
                <div className="softPie" style={{ '--n': ranked.length }}>
                  {ranked.map(({ t, w }, i) => (
                    <div
                      key={t}
                      className="softSlice"
                      style={{
                        '--w': w,
                        '--i': i,
                        background: `hsla(${214 - i * 18}, 72%, ${42 + i * 4}%, ${0.35 + w})`,
                        flexGrow: Math.max(w, 0.02),
                      }}
                      title={`${t}: ${(w * 100).toFixed(1)}%`}
                    >
                      <b>{t}</b>
                      <span>{(w * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
                <div className="softBars sentenceSoft">
                  {ranked.map(({ t, w, s }) => (
                    <div key={t} className={'softBar' + (t === query ? ' self' : '')}>
                      <span>
                        {t}
                        {t === query ? ' (self)' : ''}
                      </span>
                      <div className="softTrack">
                        <i style={{ width: `${w * 100}%` }} />
                      </div>
                      <b>{(w * 100).toFixed(1)}%</b>
                      <small>from score {s.toFixed(2)}</small>
                    </div>
                  ))}
                </div>
              </div>
              <div className="softExplain">
                <p>
                  Softmax does three things on the scaled row for “{query}”: make every weight positive with{' '}
                  <code>exp(score)</code>, divide by the total so weights sum to <b>100%</b>, then paint that share back
                  onto the Mixed sentence above.
                </p>
                <ol className="stepList">
                  <li>
                    Largest share right now:{' '}
                    <b>
                      {ranked[0]?.t} {(ranked[0]?.w * 100).toFixed(1)}%
                    </b>
                  </li>
                  <li>Arcs above: thicker = more Softmax weight from the query word.</li>
                  <li>Word chips grow and brighten with Softmax — not with raw vocabulary size.</li>
                </ol>
              </div>
            </div>
          )}

          {stage === 4 && (
            <div className="stageViz">
              <div className="vizTitle">
                New vector for “{query}” = weighted sum of values
              </div>
              <div className="mixFlow">
                {ranked
                  .filter((x) => x.w > 0.03)
                  .map(({ t, w }) => (
                    <div key={t} className="mixChip" style={{ opacity: 0.45 + w }}>
                      <b>{t}</b>
                      <span>v · {(w * 100).toFixed(0)}%</span>
                      <code>{formatVec(qkvFor(t).v, 2)}</code>
                    </div>
                  ))}
                <span className="mixPlus">→</span>
                <div className="mixChip out">
                  <b>{query}′</b>
                  <span>mixed output</span>
                  <code>{formatVec(row.mixed, 2)}</code>
                </div>
              </div>
              <p className="diagramNote">
                Softmax chose how much of each word’s value to pour into “{query}”. The sentence highlight shows those
                donors in green; the query chip is the blended result.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function MultiHeadDiagram() {
  const [query, setQuery] = useState('camera');
  const [stage, setStage] = useState(0);
  const [concatStep, setConcatStep] = useState(0);
  const polarityKeys = ['excellent', 'beautiful', 'poor', 'disappointing'];
  const nounKeys = ['camera', 'battery', 'price', 'worth'];
  const head1 = useMemo(() => attentionRow(query, polarityKeys), [query]);
  const head2 = useMemo(() => attentionRow(query, nounKeys), [query]);
  const labels = ['Self-attention', 'Head 1 polarity', 'Head 2 nouns', 'Concat + W_O'];

  const mapFrom = (row, keys) => {
    const map = {};
    FOCUS_TOKENS.forEach((t) => {
      map[t] = 0;
    });
    if (!row) return map;
    keys.forEach((t, i) => {
      map[t] = row.weights[i];
    });
    return map;
  };

  const fullSelf = useMemo(() => attentionRow(query), [query]);
  const h1Map = useMemo(() => mapFrom(head1, polarityKeys), [head1]);
  const h2Map = useMemo(() => mapFrom(head2, nounKeys), [head2]);
  const h1Vec = head1?.mixed || [0, 0, 0];
  const h2Vec = head2?.mixed || [0, 0, 0];
  const concatVec = [...h1Vec, ...h2Vec];
  // Toy W_O: average the two heads into one 3-d output for the demo.
  const projected = h1Vec.map((v, i) => 0.55 * v + 0.45 * h2Vec[i]);
  const topNoun = head2
    ? head2.keyTokens
        .map((t, i) => ({ t, w: head2.weights[i] }))
        .sort((a, b) => b.w - a.w)[0]
    : null;
  const topPolarity = head1
    ? head1.keyTokens
        .map((t, i) => ({ t, w: head1.weights[i] }))
        .sort((a, b) => b.w - a.w)[0]
    : null;

  function pickQuery(t) {
    setQuery(t);
    setConcatStep(0);
  }

  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Self-attention & multi-head on the Mixed review</h4>
        <p>Same sentence · two heads ask different questions · then we glue their answers</p>
      </div>
      <StageControls
        stage={stage}
        max={3}
        onStage={(s) => {
          setStage(s);
          setConcatStep(0);
        }}
        labels={labels}
      />
      {stage === 0 && fullSelf && (
        <>
          <SentenceBoard
            query={query}
            onPick={pickQuery}
            mode="softmax"
            weights={fullSelf.weights}
            showArcs
            caption={`Self-attention: “${query}” builds Q, K, V from this same review and Softmax-mixes every focus word.`}
          />
          <p className="diagramNote">
            One head already mixes the whole critique. Multi-head splits that job: Head 1 watches feelings, Head 2 watches
            product parts.
          </p>
        </>
      )}
      {stage === 1 && head1 && (
        <>
          <div className="headQuestion blue">
            <b>Head 1 asks:</b> <span>“How does this review <em>feel</em> about “{query}”?”</span>
          </div>
          <SentenceBoard
            query={query}
            onPick={pickQuery}
            mode="head"
            weightMap={h1Map}
            weights={FOCUS_TOKENS.map((t) => h1Map[t])}
            showArcs
            caption={`Only feeling words are allowed as keys: excellent, beautiful, poor, disappointing. Other words stay dark.`}
          />
          <div className="softBars sentenceSoft">
            {head1.keyTokens.map((t, i) => (
              <div key={t} className="softBar">
                <span>{t}</span>
                <div className="softTrack">
                  <i style={{ width: `${head1.weights[i] * 100}%` }} />
                </div>
                <b>{(head1.weights[i] * 100).toFixed(0)}%</b>
              </div>
            ))}
          </div>
          <div className="softExplain">
            <p>
              Head 1’s Softmax cannot look at <b>battery</b> or <b>price</b> in this toy demo — those are reserved for Head
              2. Top feeling for “{query}”: <b>{topPolarity?.t}</b> ({((topPolarity?.w || 0) * 100).toFixed(0)}%).
            </p>
          </div>
        </>
      )}
      {stage === 2 && head2 && (
        <>
          <div className="headQuestion green">
            <b>Head 2 asks:</b> <span>“Which <em>product parts</em> should “{query}” link to?”</span>
          </div>
          <div className="headCompare">
            <div className="headCompareCard">
              <span className="tag blue">Head 1 already did</span>
              <h4>Feelings</h4>
              <p>excellent · beautiful · poor · disappointing</p>
              <small>Answer shape: sentiment about the query</small>
            </div>
            <div className="headCompareCard on">
              <span className="tag green">Head 2 now</span>
              <h4>Product nouns</h4>
              <p>camera · battery · price · worth</p>
              <small>Answer shape: which parts of the phone matter</small>
            </div>
          </div>
          <SentenceBoard
            query={query}
            onPick={pickQuery}
            mode="head"
            accent="#16a078"
            weightMap={h2Map}
            weights={FOCUS_TOKENS.map((t) => h2Map[t])}
            showArcs
            caption={`Green arcs = Head 2 Softmax. Feeling words are ignored here on purpose — this head only matches nouns.`}
          />
          <div className="nounWhy">
            <div>
              <h4>Why nouns?</h4>
              <ol className="stepList">
                <li>
                  The Mixed review talks about several parts: <b>camera</b>, <b>battery</b>, <b>price</b>, and whether it is{' '}
                  <b>worth</b> it.
                </li>
                <li>
                  Head 2’s keys are only those nouns. Softmax says how much “{query}” should borrow content from each part.
                </li>
                <li>
                  Right now the strongest noun link is <b>{topNoun?.t}</b> at {((topNoun?.w || 0) * 100).toFixed(0)}% — that
                  becomes most of Head 2’s output vector.
                </li>
              </ol>
            </div>
            <div className="softBars sentenceSoft">
              {head2.keyTokens.map((t, i) => (
                <div key={t} className={'softBar' + (t === topNoun?.t ? ' self' : '')}>
                  <span>
                    {t}
                    {t === query ? ' (self)' : ''}
                  </span>
                  <div className="softTrack alt">
                    <i style={{ width: `${head2.weights[i] * 100}%` }} />
                  </div>
                  <b>{(head2.weights[i] * 100).toFixed(0)}%</b>
                  <small>noun key for “{query}”</small>
                </div>
              ))}
            </div>
          </div>
          <div className="headOutput">
            <div className="vizTitle">Head 2 output = Softmax-weighted sum of noun values</div>
            <div className="mixFlow">
              {head2.keyTokens
                .map((t, i) => ({ t, w: head2.weights[i], v: qkvFor(t).v }))
                .filter((x) => x.w > 0.05)
                .map(({ t, w, v }) => (
                  <div key={t} className="mixChip" style={{ opacity: 0.4 + w }}>
                    <b>{t}</b>
                    <span>value × {(w * 100).toFixed(0)}%</span>
                    <div className="miniBars">
                      {v.map((x, i) => (
                        <i key={i} style={{ height: `${14 + Math.abs(x) * 26}px`, background: '#16a078' }} />
                      ))}
                    </div>
                  </div>
                ))}
              <span className="mixPlus">→</span>
              <div className="mixChip out greenOut">
                <b>h₂(“{query}”)</b>
                <span>Head 2 vector</span>
                <div className="miniBars">
                  {h2Vec.map((x, i) => (
                    <i key={i} style={{ height: `${14 + Math.abs(x) * 26}px`, background: '#6ee1bd' }} />
                  ))}
                </div>
                <code>{formatVec(h2Vec)}</code>
              </div>
            </div>
            <p className="diagramNote">
              This vector is <em>not</em> the final answer yet. It only encodes “which product parts matter for “{query}”.
              Head 1 has a separate feeling vector. Next step glues them.
            </p>
          </div>
        </>
      )}
      {stage === 3 && head1 && head2 && (
        <>
          <div className="concatSteps">
            {[
              'Show both head answers',
              'Concatenate [h₁ | h₂]',
              'Project with W_O',
              'Read the merged meaning',
            ].map((label, i) => (
              <button
                key={label}
                type="button"
                className={'stagePill' + (concatStep === i ? ' on' : '')}
                onClick={() => setConcatStep(i)}
              >
                {i + 1}. {label}
              </button>
            ))}
          </div>

          {concatStep === 0 && (
            <>
              <div className="dualSentence">
                <SentenceBoard
                  query={query}
                  mode="head"
                  weightMap={h1Map}
                  weights={FOCUS_TOKENS.map((t) => h1Map[t])}
                  caption={`Head 1 answer for “${query}”: feeling mix (top = ${topPolarity?.t}).`}
                />
                <SentenceBoard
                  query={query}
                  mode="head"
                  accent="#16a078"
                  weightMap={h2Map}
                  weights={FOCUS_TOKENS.map((t) => h2Map[t])}
                  caption={`Head 2 answer for “${query}”: noun mix (top = ${topNoun?.t}).`}
                />
              </div>
              <div className="headsMerge">
                <div className="headCard">
                  <b>h₁ feeling vector</b>
                  <div className="miniBars">
                    {h1Vec.map((x, i) => (
                      <i key={i} style={{ height: `${16 + Math.abs(x) * 28}px`, background: '#4169dc' }} />
                    ))}
                  </div>
                  <code>{formatVec(h1Vec)}</code>
                  <small>From polarity Softmax × values</small>
                </div>
                <div className="headCard">
                  <b>h₂ noun vector</b>
                  <div className="miniBars">
                    {h2Vec.map((x, i) => (
                      <i key={i} style={{ height: `${16 + Math.abs(x) * 28}px`, background: '#16a078' }} />
                    ))}
                  </div>
                  <code>{formatVec(h2Vec)}</code>
                  <small>From noun Softmax × values</small>
                </div>
                <div className="headCard tip">
                  <b>Still two answers</b>
                  <p>
                    Multi-head means we keep both views side by side. We do not average them yet — we stack them, then let
                    W_O learn how to blend.
                  </p>
                </div>
              </div>
            </>
          )}

          {concatStep === 1 && (
            <>
              <div className="vizTitle">
                Concatenate = put Head 1’s numbers first, Head 2’s numbers second
              </div>
              <div className="concatVisual">
                <div className="concatBlock h1">
                  <span>h₁</span>
                  {h1Vec.map((x, i) => (
                    <em key={`a${i}`}>{x.toFixed(2)}</em>
                  ))}
                </div>
                <strong>+</strong>
                <div className="concatBlock h2">
                  <span>h₂</span>
                  {h2Vec.map((x, i) => (
                    <em key={`b${i}`}>{x.toFixed(2)}</em>
                  ))}
                </div>
                <strong>=</strong>
                <div className="concatBlock full">
                  <span>[h₁ | h₂]</span>
                  {concatVec.map((x, i) => (
                    <em key={`c${i}`} className={i < 3 ? 'from1' : 'from2'}>
                      {x.toFixed(2)}
                    </em>
                  ))}
                </div>
              </div>
              <p className="diagramNote">
                Length grows: if each head outputs 3 numbers, concat has 6. Nothing is mixed yet — just taped together for
                token “{query}”.
              </p>
              <div className="shapeStrip">
                <span>head out n×dᵥ</span>
                <span>→ concat</span>
                <span>n×(h·dᵥ) = n×6 here</span>
              </div>
            </>
          )}

          {concatStep === 2 && (
            <>
              <div className="vizTitle">W_O compresses the long concat back to one model-sized vector</div>
              <div className="woFunnel">
                <div className="concatBlock full">
                  <span>concat</span>
                  {concatVec.map((x, i) => (
                    <em key={`d${i}`} className={i < 3 ? 'from1' : 'from2'}>
                      {x.toFixed(2)}
                    </em>
                  ))}
                </div>
                <div className="woArrow">× W_O</div>
                <div className="mixChip out">
                  <b>out(“{query}”)</b>
                  <span>after projection</span>
                  <div className="miniBars">
                    {projected.map((x, i) => (
                      <i key={i} style={{ height: `${16 + Math.abs(x) * 28}px`, background: '#6ee1bd' }} />
                    ))}
                  </div>
                  <code>{formatVec(projected)}</code>
                </div>
              </div>
              <div className="softExplain">
                <p>
                  In a real transformer, W_O is a learned matrix. In this toy UI we show the idea as a blend:{' '}
                  <code>0.55·h₁ + 0.45·h₂</code> per dimension — feelings and nouns both survive in one vector for “
                  {query}”.
                </p>
              </div>
            </>
          )}

          {concatStep === 3 && (
            <>
              <SentenceBoard
                query={query}
                onPick={pickQuery}
                mode="mix"
                weightMap={Object.fromEntries(
                  FOCUS_TOKENS.map((t) => [t, (h1Map[t] || 0) * 0.5 + (h2Map[t] || 0) * 0.5]),
                )}
                caption={`Merged meaning for “${query}”: blue-ish feelings + green-ish parts → one contextual token ready for the next layer.`}
              />
              <div className="mergeStory">
                <div>
                  <h4>In plain words</h4>
                  <ol className="stepList">
                    <li>
                      Head 1 said the feelings that matter near “{query}” (top: <b>{topPolarity?.t}</b>).
                    </li>
                    <li>
                      Head 2 said the product parts that matter (top: <b>{topNoun?.t}</b>).
                    </li>
                    <li>Concat kept both answers. W_O folded them into a single vector.</li>
                    <li>
                      That vector replaces the old “{query}” embedding for the next block — still one word in the Mixed
                      review, but now richer.
                    </li>
                  </ol>
                </div>
                <div className="mergeCard">
                  <b>Why not one head?</b>
                  <p>
                    One Softmax over all words forces a single compromise. Two heads can specialise: one tracks sentiment
                    words, one tracks product nouns, then W_O learns how to use both.
                  </p>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function peVector(pos, dims = 8) {
  const vals = [];
  for (let i = 0; i < dims; i += 1) {
    const angle = pos / 10000 ** ((Math.floor(i / 2) * 2) / dims);
    vals.push(i % 2 === 0 ? Math.sin(angle) : Math.cos(angle));
  }
  return vals;
}

export function PositionalDiagram() {
  const [stage, setStage] = useState(0);
  const [peStep, setPeStep] = useState(0);
  const [selectedPos, setSelectedPos] = useState(() => STORY_TOKENS.indexOf('excellent'));
  const [comparePos, setComparePos] = useState(() => STORY_TOKENS.indexOf('disappointing'));
  const labels = ['Original sentence', 'Shuffle bag', 'Add PE pattern'];
  const shuffledTokens = useMemo(() => {
    const copy = [...STORY_TOKENS];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = (i * 5 + 2) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, []);

  const word = STORY_TOKENS[selectedPos] || STORY_TOKENS[0];
  const other = STORY_TOKENS[comparePos] || STORY_TOKENS[1];
  const peA = peVector(selectedPos);
  const peB = peVector(comparePos);
  const emb = EMBEDDINGS[word] || [0.2, 0.2, 0.2, 0.2];
  // Pad / trim embedding to 8 dims for the add demo.
  const emb8 = [...emb, ...emb].slice(0, 8);
  const summed = emb8.map((v, i) => v + peA[i]);
  const angle0 = selectedPos / 10000 ** (0 / 8);

  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Positional encoding on the Mixed review</h4>
        <p>PE(pos, 2i) = sin · PE(pos, 2i+1) = cos · then add to the word embedding</p>
      </div>
      <StageControls
        stage={stage}
        max={2}
        onStage={(s) => {
          setStage(s);
          setPeStep(0);
        }}
        labels={labels}
      />
      {stage === 0 && (
        <SentenceBoard
          mode="pe"
          caption="Original order: “excellent” comes before “but”, and “disappointing” comes later. Meaning depends on that order."
        />
      )}
      {stage === 1 && (
        <>
          <SentenceBoard
            mode="pe"
            orderTokens={shuffledTokens}
            caption="Shuffle the bag. Without PE, self-attention treats this as equally valid — praise and complaint can swap places."
          />
          <p className="diagramNote">
            Attention is permutation-equivariant: shuffle tokens and the outputs shuffle the same way unless position is
            injected.
          </p>
        </>
      )}
      {stage === 2 && (
        <>
          <div className="concatSteps">
            {[
              'Pick a word → get pos',
              'Build sin/cos pattern',
              'Compare two positions',
              'Add PE to embedding',
            ].map((label, i) => (
              <button
                key={label}
                type="button"
                className={'stagePill' + (peStep === i ? ' on' : '')}
                onClick={() => setPeStep(i)}
              >
                {i + 1}. {label}
              </button>
            ))}
          </div>

          <SentenceBoard
            mode="pe"
            query={word}
            onPick={(_, i) => {
              if (peStep === 2 && i !== selectedPos) setComparePos(i);
              else setSelectedPos(i);
            }}
            caption={
              peStep === 0
                ? `Click a word. “${word}” sits at position index pos = ${selectedPos} (0-based from the start of the review).`
                : peStep === 1
                  ? `Position ${selectedPos} (“${word}”) gets its own sin/cos fingerprint — shown below.`
                  : peStep === 2
                    ? `Compare pos ${selectedPos} (“${word}”) with pos ${comparePos} (“${other}”). Different places → different PE.`
                    : `Final trick: embedding(word) + PE(pos) → the vector attention actually sees.`
            }
          />

          {peStep === 0 && (
            <div className="peExplain">
              <div className="pePosCard">
                <small>SELECTED WORD</small>
                <b>{word}</b>
                <span>
                  position index <strong>pos = {selectedPos}</strong>
                </span>
              </div>
              <ol className="stepList">
                <li>Count from the left of the Mixed review starting at 0.</li>
                <li>
                  Example: “the” is p0, “camera” is p1, “excellent” is p
                  {STORY_TOKENS.indexOf('excellent')}.
                </li>
                <li>
                  PE does not look at the letters of “{word}”. It only looks at <b>{selectedPos}</b>.
                </li>
                <li>That is why a shuffle without PE loses “excellent … but … disappointing”.</li>
              </ol>
            </div>
          )}

          {peStep === 1 && (
            <div className="peExplain">
              <div className="softExplain">
                <p>
                  Formula for even / odd dimensions (here d = 8 toy dims):
                </p>
                <code className="learnEq">
                  PE({selectedPos}, 2i) = sin({selectedPos} / 10000^(2i/8))
                  {'  '}·{'  '}
                  PE({selectedPos}, 2i+1) = cos({selectedPos} / 10000^(2i/8))
                </code>
                <p>
                  First angle for pos {selectedPos}: {selectedPos} / 10000^0 = {angle0.toFixed(4)} → sin ={' '}
                  {Math.sin(angle0).toFixed(3)}, cos = {Math.cos(angle0).toFixed(3)}.
                </p>
              </div>
              <div className="vizTitle">PE fingerprint for “{word}” at pos {selectedPos}</div>
              <div className="peWave">
                {peA.map((v, i) => (
                  <div key={i} className="peWaveCol">
                    <div className="peWaveTrack">
                      <i
                        style={{
                          height: `${Math.abs(v) * 70 + 6}px`,
                          background: v >= 0 ? '#4169dc' : '#df626a',
                        }}
                      />
                    </div>
                    <small>
                      dim {i}
                      <br />
                      {i % 2 === 0 ? 'sin' : 'cos'}
                    </small>
                    <b>{v.toFixed(2)}</b>
                  </div>
                ))}
              </div>
              <p className="diagramNote">
                Read this like a barcode for place in the sentence. Same word elsewhere would get a different barcode.
              </p>
            </div>
          )}

          {peStep === 2 && (
            <div className="peExplain">
              <div className="peCompareGrid">
                <div className="peCompareCard">
                  <span className="tag blue">
                    pos {selectedPos}
                  </span>
                  <h4>
                    {word}
                  </h4>
                  <div className="peWave compact">
                    {peA.map((v, i) => (
                      <div key={i} className="peWaveCol">
                        <div className="peWaveTrack">
                          <i
                            style={{
                              height: `${Math.abs(v) * 58 + 4}px`,
                              background: v >= 0 ? '#4169dc' : '#df626a',
                            }}
                          />
                        </div>
                        <b>{v.toFixed(1)}</b>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="peCompareCard">
                  <span className="tag green">
                    pos {comparePos}
                  </span>
                  <h4>
                    {other}
                  </h4>
                  <div className="peWave compact">
                    {peB.map((v, i) => (
                      <div key={i} className="peWaveCol">
                        <div className="peWaveTrack">
                          <i
                            style={{
                              height: `${Math.abs(v) * 58 + 4}px`,
                              background: v >= 0 ? '#16a078' : '#df626a',
                            }}
                          />
                        </div>
                        <b>{v.toFixed(1)}</b>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <ol className="stepList">
                <li>Click another word in the sentence to change the second position.</li>
                <li>
                  Distance in the review ≈ {Math.abs(selectedPos - comparePos)} tokens (
                  {selectedPos} → {comparePos}).
                </li>
                <li>
                  The barcodes differ, so attention can tell “excellent” (early praise) from “disappointing” (later
                  complaint) even if the rest of the math is bag-of-words-like.
                </li>
              </ol>
            </div>
          )}

          {peStep === 3 && (
            <div className="peExplain">
              <div className="vizTitle">
                What the model actually feeds attention for “{word}”
              </div>
              <div className="peAddRow">
                <div className="peAddCard">
                  <small>WORD EMBEDDING</small>
                  <b>x(“{word}”)</b>
                  <div className="miniBars">
                    {emb8.map((v, i) => (
                      <i
                        key={i}
                        style={{ height: `${12 + Math.abs(v) * 30}px`, background: '#8490a1' }}
                      />
                    ))}
                  </div>
                  <code>{formatVec(emb8, 2)}</code>
                  <span>meaning of the word</span>
                </div>
                <strong>+</strong>
                <div className="peAddCard pe">
                  <small>POSITION PATTERN</small>
                  <b>PE({selectedPos})</b>
                  <div className="miniBars">
                    {peA.map((v, i) => (
                      <i
                        key={i}
                        style={{
                          height: `${12 + Math.abs(v) * 30}px`,
                          background: v >= 0 ? '#4169dc' : '#df626a',
                        }}
                      />
                    ))}
                  </div>
                  <code>{formatVec(peA, 2)}</code>
                  <span>where it sits</span>
                </div>
                <strong>=</strong>
                <div className="peAddCard out">
                  <small>INPUT TO ATTENTION</small>
                  <b>x + PE</b>
                  <div className="miniBars">
                    {summed.map((v, i) => (
                      <i
                        key={i}
                        style={{ height: `${12 + Math.abs(v) * 22}px`, background: '#6ee1bd' }}
                      />
                    ))}
                  </div>
                  <code>{formatVec(summed, 2)}</code>
                  <span>meaning + place</span>
                </div>
              </div>
              <div className="softExplain">
                <p>
                  Without the blue/red PE bars, “{word}” is only a meaning vector. With PE added, the same word at another
                  index would produce a different sum — so Softmax Q·K can depend on order.
                </p>
              </div>
              <p className="diagramNote">
                Alternatives in real models: learned absolute (BERT, GPT-2), relative bias (T5), RoPE (Llama), ALiBi.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function CausalMaskDiagram() {
  const defaultQuery = 'camera';
  const [query, setQuery] = useState(defaultQuery);
  const [stage, setStage] = useState(0);
  const labels = ['Same review', 'What each can see', 'Different results'];

  const qPos = STORY_TOKENS.indexOf(query);
  const queryPos = qPos >= 0 ? qPos : 1;

  const encoderRow = useMemo(() => attentionRow(query, FOCUS_TOKENS), [query]);
  const pastFocus = useMemo(
    () => FOCUS_TOKENS.filter((t) => STORY_TOKENS.indexOf(t) <= queryPos),
    [queryPos],
  );
  const futureFocus = useMemo(
    () => FOCUS_TOKENS.filter((t) => STORY_TOKENS.indexOf(t) > queryPos),
    [queryPos],
  );
  const decoderRow = useMemo(
    () => (pastFocus.length ? attentionRow(query, pastFocus) : null),
    [query, pastFocus],
  );

  const encMap = useMemo(() => {
    const map = {};
    FOCUS_TOKENS.forEach((t) => {
      map[t] = 0;
    });
    if (!encoderRow) return map;
    encoderRow.keyTokens.forEach((t, i) => {
      map[t] = encoderRow.weights[i];
    });
    return map;
  }, [encoderRow]);

  const decMap = useMemo(() => {
    const map = {};
    FOCUS_TOKENS.forEach((t) => {
      map[t] = 0;
    });
    if (!decoderRow) return map;
    decoderRow.keyTokens.forEach((t, i) => {
      map[t] = decoderRow.weights[i];
    });
    return map;
  }, [decoderRow]);

  const nextWord = STORY_TOKENS[queryPos + 1] || '⟨end⟩';
  const encTop = encoderRow
    ? encoderRow.keyTokens
        .map((t, i) => ({ t, w: encoderRow.weights[i] }))
        .sort((a, b) => b.w - a.w)
        .slice(0, 3)
    : [];
  const decTop = decoderRow
    ? decoderRow.keyTokens
        .map((t, i) => ({ t, w: decoderRow.weights[i] }))
        .sort((a, b) => b.w - a.w)
        .slice(0, 3)
    : [];

  const seesComplaint =
    futureFocus.includes('disappointing') ||
    futureFocus.includes('poor') ||
    STORY_TOKENS.indexOf('disappointing') > queryPos;

  const encoderVerdict = futureFocus.some((t) => ['disappointing', 'poor', 'expensive'].includes(t))
    ? 'Mixed / cautious — future complaint words are visible'
    : 'Local context only';
  const decoderVerdict = pastFocus.some((t) => ['excellent', 'beautiful'].includes(t))
    && !pastFocus.some((t) => ['disappointing', 'poor'].includes(t))
      ? 'Still sounds positive — complaint words are still in the future'
      : pastFocus.some((t) => ['disappointing', 'poor', 'expensive'].includes(t))
        ? 'Complaint already in the past — generation can react to it'
        : 'Very little context yet';

  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Encoder vs decoder on the same Mixed review</h4>
        <p>Same tokens · different mask · different usable result</p>
      </div>
      <StageControls stage={stage} max={2} onStage={setStage} labels={labels} />

      {stage === 0 && (
        <>
          <SentenceBoard
            mode="embed"
            query={query}
            onPick={setQuery}
            caption={`Same example for both models. Click a focus word (now “${query}” at pos ${queryPos}) to compare encoder vs decoder on that token.`}
          />
          <div className="resultPair">
            <div className="resultCard">
              <span className="tag blue">ENCODER GOAL</span>
              <h4>Understand the whole review</h4>
              <p>
                Output a contextual vector for “{query}” (or a [CLS] summary) used for classification / retrieval — not the
                next word.
              </p>
            </div>
            <div className="resultCard">
              <span className="tag green">DECODER GOAL</span>
              <h4>Predict / write the next token</h4>
              <p>
                At “{query}”, the training target is the following word <b>“{nextWord}”</b>. Future words must stay hidden
                or the model would cheat.
              </p>
            </div>
          </div>
        </>
      )}

      {stage === 1 && encoderRow && (
        <>
          <div className="dualSentence">
            <div>
              <div className="headQuestion blue">
                <b>Encoder sees:</b> <span>every focus word, including the future</span>
              </div>
              <SentenceBoard
                query={query}
                onPick={setQuery}
                mode="head"
                weightMap={encMap}
                weights={FOCUS_TOKENS.map((t) => encMap[t])}
                showArcs
                caption={`Bidirectional Softmax for “${query}”. Future keys like ${futureFocus.slice(0, 3).join(', ') || '∅'} stay available.`}
              />
            </div>
            <div>
              <div className="headQuestion green">
                <b>Decoder sees:</b> <span>only past + current (causal mask)</span>
              </div>
              <SentenceBoard
                mode="causal"
                visibleUntil={queryPos}
                query={query}
                onPick={(t) => FOCUS_TOKENS.includes(t) && setQuery(t)}
                caption={`Red words after “${query}” are masked. Softmax below cannot use them.`}
              />
              {decoderRow && (
                <div className="softBars sentenceSoft" style={{ marginTop: 10 }}>
                  {decoderRow.keyTokens.map((t, i) => (
                    <div key={t} className="softBar">
                      <span>{t}</span>
                      <div className="softTrack alt">
                        <i style={{ width: `${decoderRow.weights[i] * 100}%` }} />
                      </div>
                      <b>{(decoderRow.weights[i] * 100).toFixed(0)}%</b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="softExplain">
            <p>
              Hidden from the decoder at “{query}”: <b>{futureFocus.join(', ') || 'nothing'}</b>. Visible past focus
              keys: <b>{pastFocus.join(', ') || 'only itself'}</b>.
            </p>
          </div>
        </>
      )}

      {stage === 2 && (
        <>
          <SentenceBoard
            mode="causal"
            visibleUntil={queryPos}
            query={query}
            onPick={(t) => FOCUS_TOKENS.includes(t) && setQuery(t)}
            caption={`Result check for token “${query}”. Encoder may already “know” the later complaint; the decoder at this index may not.`}
          />
          <div className="resultPair">
            <div className="resultCard strong">
              <span className="tag blue">ENCODER RESULT</span>
              <h4>Contextual embedding for “{query}”</h4>
              <p>
                Top mixed keys:{' '}
                {encTop.map((x) => `${x.t} ${(x.w * 100).toFixed(0)}%`).join(' · ')}
              </p>
              <div className="verdict">{encoderVerdict}</div>
              <small>
                Typical product use: classify this Mixed review as mixed/positive — future words like disappointing are
                allowed in the representation.
              </small>
            </div>
            <div className="resultCard strong">
              <span className="tag green">DECODER RESULT</span>
              <h4>Next-token decision after “{query}”</h4>
              <p>
                Legal keys only:{' '}
                {decTop.map((x) => `${x.t} ${(x.w * 100).toFixed(0)}%`).join(' · ') || 'self'}
              </p>
              <div className="verdict">{decoderVerdict}</div>
              <small>
                Training target at this index: predict <b>“{nextWord}”</b>. If {seesComplaint ? 'complaint words are still ahead' : 'more context is ahead'}, the decoder must not peek — otherwise generation would leak the ending.
              </small>
            </div>
          </div>
          <div className="mergeCard" style={{ marginTop: 12 }}>
            <b>Same sentence, different answer type</b>
            <p>
              Encoder answers “what does this review mean about “{query}”?” using the whole critique. Decoder answers
              “what word comes right after “{query}”?” using only the left context. That is why BERT-style PulseIQ
              classification and GPT-style writing need different masks on identical text.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export function BlockPipeline() {
  const [query, setQuery] = useState('camera');
  const [stage, setStage] = useState(0);
  const stages = ['Embed + PE', 'Multi-head attn', 'Add & Norm', 'Feed-forward', 'After block'];
  const pack = qkvFor(query);
  const attn = useMemo(() => attentionRow(query), [query]);
  const x0 = pack?.x || [0, 0, 0, 0];
  // Toy PE nudge from position.
  const pos = Math.max(0, STORY_TOKENS.indexOf(query));
  const pe3 = [Math.sin(pos / 3), Math.cos(pos / 5), Math.sin(pos / 7)];
  const xEmbed = [x0[0] + pe3[0] * 0.15, x0[1] + pe3[1] * 0.15, x0[2] + pe3[2] * 0.15];
  const xAttn = attn?.mixed || xEmbed;
  const xRes1 = xEmbed.map((v, i) => 0.55 * v + 0.45 * (xAttn[i] || 0));
  const xFfn = xRes1.map((v, i) => Math.tanh(v * 1.25) * (i === 0 ? 1.05 : 0.95));
  const xOut = xRes1.map((v, i) => 0.5 * v + 0.5 * xFfn[i]);

  const stageVec = [xEmbed, xAttn, xRes1, xFfn, xOut][stage];
  const weightMap = useMemo(() => {
    const map = {};
    FOCUS_TOKENS.forEach((t) => {
      map[t] = 0;
    });
    if (!attn) return map;
    if (stage === 0) {
      map[query] = 1;
      return map;
    }
    attn.keyTokens.forEach((t, i) => {
      // Attention stage shows full mix; later stages keep mix but fade toward query.
      const mix = attn.weights[i];
      map[t] = stage >= 3 ? mix * 0.65 + (t === query ? 0.35 : 0) : mix;
    });
    return map;
  }, [attn, stage, query]);

  const beforeRead =
    'Local embedding of “' +
    query +
    '” (+ tiny PE). Almost no Mixed-review context yet — “disappointing” is not inside this vector.';
  const afterAttn =
    attn &&
    `Attention mixed in ${attn.keyTokens
      .map((t, i) => ({ t, w: attn.weights[i] }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 3)
      .map((x) => `${x.t} ${(x.w * 100).toFixed(0)}%`)
      .join(', ')}. “${query}” now carries other words’ values.`;
  const afterBlock =
    'Same token slot “' +
    query +
    '”, richer vector. A classifier on this output can use cross-sentence evidence; the string of the review is unchanged.';

  const captions = [
    beforeRead,
    afterAttn,
    'Residual: keep some of the original embed, add attention result, then LayerNorm (toy blend shown).',
    'FFN is position-wise: each token MLP runs alone. Length stays the same; features get non-linearly reshaped.',
    afterBlock,
  ];

  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>One transformer block — before vs after on the Mixed review</h4>
        <p>Same example token · watch the representation change · sentence text stays fixed</p>
      </div>
      <StageControls stage={stage} max={4} onStage={setStage} labels={stages} />
      <SentenceBoard
        query={query}
        onPick={setQuery}
        mode={stage === 0 ? 'embed' : 'mix'}
        weightMap={weightMap}
        caption={captions[stage]}
      />

      <div className="blockCompare">
        <div className="resultCard">
          <span className="tag blue">BEFORE THIS STEP</span>
          <h4>
            {stage === 0 ? 'Raw token' : stages[stage - 1]}
          </h4>
          <div className="miniBars">
            {(stage === 0 ? x0.slice(0, 3) : [xEmbed, xAttn, xRes1, xFfn][stage - 1]).map((v, i) => (
              <i key={i} style={{ height: `${16 + Math.abs(v) * 28}px`, background: '#8490a1' }} />
            ))}
          </div>
          <code>{formatVec(stage === 0 ? x0.slice(0, 3) : [xEmbed, xAttn, xRes1, xFfn][stage - 1])}</code>
        </div>
        <div className="resultCard strong">
          <span className="tag green">AFTER THIS STEP</span>
          <h4>{stages[stage]}</h4>
          <div className="miniBars">
            {stageVec.map((v, i) => (
              <i key={i} style={{ height: `${16 + Math.abs(v) * 28}px`, background: '#16a078' }} />
            ))}
          </div>
          <code>{formatVec(stageVec)}</code>
        </div>
      </div>

      <div className="pipeRow" style={{ marginTop: 12 }}>
        {stages.map((label, i) => (
          <React.Fragment key={label}>
            <button type="button" className={'pipeNode' + (stage === i ? ' on' : '')} onClick={() => setStage(i)}>
              {label}
            </button>
            {i < stages.length - 1 && <span className="pipeArrow">→</span>}
          </React.Fragment>
        ))}
      </div>

      {stage === 1 && attn && (
        <div className="softExplain">
          <p>
            Result difference: before attention, “{query}” cannot use “disappointing”. After attention Softmax, those
            complaint / praise values are already inside the vector even though the written word is still “{query}”.
          </p>
        </div>
      )}
      {stage === 4 && (
        <div className="resultPair">
          <div className="resultCard">
            <span className="tag blue">IF WE STOPPED AT EMBED</span>
            <h4>Weak for this Mixed review</h4>
            <p>
              A probe on x(“{query}”) mostly knows the local noun, not that the later battery clause is disappointing.
            </p>
          </div>
          <div className="resultCard strong">
            <span className="tag green">AFTER ONE BLOCK</span>
            <h4>Ready for classification / next block</h4>
            <p>
              out(“{query}”) ≈ {formatVec(xOut)}. Stack N blocks to deepen that mixing. Decoder blocks would add a causal
              mask + cross-attention on top of this same skeleton.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AutoencoderDiagram() {
  const [stage, setStage] = useState(0);
  const labels = ['Input review', 'Mask / compress', 'Bottleneck z', 'Reconstruct'];
  const maskWords = ['excellent', 'disappointing', 'price'];
  const reconWeights = useMemo(() => {
    const map = {};
    STORY_TOKENS.forEach((t) => {
      map[t] = maskWords.includes(t) ? 0.85 : 0.25;
    });
    return map;
  }, []);
  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>Autoencoder over the Mixed review</h4>
        <p>Input x → Encoder → Latent z → Decoder → x̂</p>
      </div>
      <StageControls stage={stage} max={3} onStage={setStage} labels={labels} />
      {stage === 0 && (
        <SentenceBoard mode="embed" caption="Full critique enters as x. The AE must compress this document through a bottleneck." />
      )}
      {stage === 1 && (
        <SentenceBoard
          mode="ae"
          maskedTokens={maskWords}
          caption="Denoising view (BERT MLM style): hide excellent / disappointing / price and force the model to use context."
        />
      )}
      {stage === 2 && (
        <div className="aeStage">
          <div className="aeFlow">
            <div className="aeBox wide">Mixed review x</div>
            <span>→</span>
            <div className="aeBox">Encoder</div>
            <span>→</span>
            <div className="aeBox bottle pulse">z bottleneck</div>
            <span>→</span>
            <div className="aeBox">Decoder</div>
          </div>
          <p className="diagramNote">
            z is a point in latent space — great for compression, weak for sampling brand-new reviews in the gaps.
          </p>
        </div>
      )}
      {stage === 3 && (
        <>
          <SentenceBoard
            mode="vae"
            weightMap={reconWeights}
            caption="Reconstruction x̂ restores the masked sentiment words from context. Loss = how far x̂ is from x."
          />
          <div className="aeFlow">
            <div className="aeBox bottle">z</div>
            <span>→</span>
            <div className="aeBox">Decoder</div>
            <span>→</span>
            <div className="aeBox wide">Reconstruction x̂</div>
          </div>
        </>
      )}
    </div>
  );
}

export function VaeDiagram() {
  const [stage, setStage] = useState(0);
  const [sample, setSample] = useState(0);
  const labels = ['AE point fails', 'Encode μ, σ', 'Sample ε', 'Decode new review'];
  const variants = [
    {
      label: 'nearby praise',
      weights: { excellent: 0.9, beautiful: 0.8, camera: 0.6, disappointing: 0.15, poor: 0.1, price: 0.3 },
      text: 'The camera is excellent … design is beautiful … (softer complaint)',
    },
    {
      label: 'nearby complaint',
      weights: { excellent: 0.2, beautiful: 0.2, disappointing: 0.9, poor: 0.85, battery: 0.7, expensive: 0.75 },
      text: '… shots are poor, battery is disappointing, expensive price …',
    },
    {
      label: 'balanced latent',
      weights: { excellent: 0.55, beautiful: 0.5, disappointing: 0.55, poor: 0.45, price: 0.5, worth: 0.55 },
      text: 'A smooth sample between praise and complaint — possible because z ~ distribution.',
    },
  ];
  const current = variants[sample % variants.length];
  const weightMap = useMemo(() => {
    const map = {};
    STORY_TOKENS.forEach((t) => {
      map[t] = current.weights[t] || 0.12;
    });
    return map;
  }, [current]);

  return (
    <div className="diagramPanel">
      <div className="diagramHead">
        <h4>VAE on the Mixed review</h4>
        <p>z = μ + σ ⊙ ε · ε ~ N(0, I) · ELBO = reconstruction − KL</p>
      </div>
      <StageControls stage={stage} max={3} onStage={setStage} labels={labels} />
      {stage === 0 && (
        <>
          <SentenceBoard
            mode="embed"
            caption="A plain AE stores one point z for this review. Gaps between clusters decode to noise — no principled new samples."
          />
          <div className="compareTwo tight">
            <div>
              <h3>AE problem</h3>
              <ul className="learnList">
                <li>Latent space unstructured</li>
                <li>Gaps decode to noise</li>
                <li>Cannot sample new reviews safely</li>
              </ul>
            </div>
            <div>
              <h3>VAE fix</h3>
              <ul className="learnList">
                <li>Encode a distribution (μ, σ)</li>
                <li>KL keeps q(z|x) near N(0, I)</li>
                <li>Sample z → decode new text</li>
              </ul>
            </div>
          </div>
        </>
      )}
      {stage === 1 && (
        <>
          <SentenceBoard mode="embed" caption="Encoder reads the Mixed review and outputs μ and σ — a cloud, not a single point." />
          <div className="vaeFlow">
            <div className="aeBox wide">Mixed review x</div>
            <span>→</span>
            <div className="aeBox">q(z|x)</div>
            <span>→</span>
            <div className="aeBox bottle">μ</div>
            <div className="aeBox bottle">σ</div>
          </div>
        </>
      )}
      {stage === 2 && (
        <>
          <div className="vaeFlow">
            <div className="aeBox bottle">μ</div>
            <span>+</span>
            <div className="aeBox bottle">σ</div>
            <span>⊙</span>
            <div className="aeBox sample">ε ~ N(0,I)</div>
            <span>→</span>
            <div className="aeBox bottle pulse">z</div>
          </div>
          <p className="diagramNote">
            Reparameterisation keeps randomness in ε so gradients still reach μ and σ. β &gt; 1 regularises more; β &lt; 1 sharpens reconstruction.
          </p>
        </>
      )}
      {stage === 3 && (
        <>
          <div className="peControls">
            {variants.map((v, i) => (
              <button
                key={v.label}
                type="button"
                className={'btn ' + (sample === i ? 'primary' : 'secondary')}
                onClick={() => setSample(i)}
              >
                Sample: {v.label}
              </button>
            ))}
          </div>
          <SentenceBoard
            mode="vae"
            weightMap={weightMap}
            caption={`Decoded sample (“${current.label}”): ${current.text}`}
          />
          <div className="vaeFlow">
            <div className="aeBox bottle">z</div>
            <span>→</span>
            <div className="aeBox">Decoder</div>
            <span>→</span>
            <div className="aeBox wide">New review x̂</div>
          </div>
        </>
      )}
    </div>
  );
}
