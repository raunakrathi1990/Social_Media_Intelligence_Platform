import React from 'react';
import {
  LEARNING_PAGES,
  STORY_SENTENCE,
  learningIndex,
} from './story.js';
import {
  AllToAllGlance,
  AutoencoderDiagram,
  BlockPipeline,
  CausalMaskDiagram,
  MultiHeadDiagram,
  PositionalDiagram,
  QkvDiagram,
  ScaledDotProductDiagram,
  SentenceBoard,
  VaeDiagram,
} from './diagrams.jsx';

function StoryChrome({ meta }) {
  return (
    <div className="storyChrome">
      <div className="storyChip">
        <span className="storyChipLabel">STORY THREAD · SLIDES {meta.slides}</span>
        <p>{STORY_SENTENCE}</p>
      </div>
      <p className="storyBridge">{meta.bridge}</p>
    </div>
  );
}

function NavFooter({ pageId, onNavigate }) {
  const idx = learningIndex(pageId);
  const prev = idx > 0 ? LEARNING_PAGES[idx - 1] : null;
  const next = idx >= 0 && idx < LEARNING_PAGES.length - 1 ? LEARNING_PAGES[idx + 1] : null;
  return (
    <div className="learnNav">
      <button
        type="button"
        className="btn secondary"
        disabled={!prev}
        onClick={() => prev && onNavigate(prev.id)}
      >
        ← {prev ? prev.label : 'Start'}
      </button>
      <span className="learnProgress">
        {idx + 1} / {LEARNING_PAGES.length}
      </span>
      <button
        type="button"
        className="btn primary"
        disabled={!next}
        onClick={() => next && onNavigate(next.id)}
      >
        {next ? next.label : 'End'} →
      </button>
    </div>
  );
}

function Eq({ children }) {
  return <code className="learnEq">{children}</code>;
}

function CrossLink({ onNavigate, target, children }) {
  return (
    <button type="button" className="crossLink" onClick={() => onNavigate(target)}>
      {children}
    </button>
  );
}

function AgendaPage({ onNavigate }) {
  return (
    <>
      <section className="panel">
        <div className="panelHead">
          <div>
            <h3>Hands-on Faculty Development Program</h3>
            <p>Python · PyTorch · Google Colab · no GPU required</p>
          </div>
          <span className="subtlePill">SLIDES 1–3</span>
        </div>
        <p className="learnLead">
          Today we follow one Mixed product review through attention, transformers, and generative autoencoders — the same
          sentence on every Learning page.
        </p>
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>SESSION</th>
                <th>CONCEPTS</th>
                <th>HANDS-ON LAB</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1 · Attention & QKV</td>
                <td>Why attention, Q/K/V, scaled dot-product</td>
                <td>Attention in NumPy + heatmap</td>
              </tr>
              <tr>
                <td>2 · Self-attention & position</td>
                <td>Multi-head, positional encoding</td>
                <td>Order-blindness test, PE plots</td>
              </tr>
              <tr>
                <td>3 · Encoder / Decoder</td>
                <td>Blocks, masks, cross-attention</td>
                <td>Build a block; train a sorter</td>
              </tr>
              <tr>
                <td>4 · Applications</td>
                <td>BERT, GPT, T5, ViT</td>
                <td>HF pipelines, BERT attention maps</td>
              </tr>
              <tr>
                <td>5 · Autoencoders</td>
                <td>Bottleneck, reconstruction, denoising</td>
                <td>MNIST AE, latent-space plot</td>
              </tr>
              <tr>
                <td>6 · VAE</td>
                <td>ELBO, reparameterisation, sampling</td>
                <td>MNIST VAE, traversal, β sweep</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panelHead">
          <div>
            <h3>Learning outcomes</h3>
            <p>By the end, participants can:</p>
          </div>
        </div>
        <ul className="learnList">
          <li>Explain Q, K, V and compute scaled dot-product attention by hand</li>
          <li>Show why self-attention needs positional information</li>
          <li>Contrast encoder, decoder and encoder–decoder models, with one example each</li>
          <li>Build and train a small transformer in PyTorch</li>
          <li>Explain why a VAE can generate and a plain autoencoder cannot</li>
        </ul>
        <div className="linkRow">
          <CrossLink onNavigate={onNavigate} target="learning-why">
            Start the story → Why transformers
          </CrossLink>
          <CrossLink onNavigate={onNavigate} target="learning-sdp">
            Jump to scaled dot-product →
          </CrossLink>
        </div>
      </section>
    </>
  );
}

function WhyPage() {
  return (
    <>
      <section className="panel">
        <div className="compareTwo">
          <div>
            <h3>RNN / LSTM limits</h3>
            <ul className="learnList">
              <li>Sequential: no parallelism over time</li>
              <li>Long-range dependencies fade</li>
              <li>Fixed-size hidden state squeezes the context</li>
            </ul>
          </div>
          <div>
            <h3>What attention changes</h3>
            <ul className="learnList">
              <li>Every token looks at every token directly</li>
              <li>Fully parallel on GPUs</li>
              <li>Context = learned, input-dependent weighted mix</li>
            </ul>
          </div>
        </div>
        <p className="diagramNote">Price: compute and memory grow as O(n²) in sequence length.</p>
      </section>
      <AllToAllGlance />
    </>
  );
}

function QkvPage({ onNavigate }) {
  return (
    <>
      <section className="panel">
        <div className="qkvIntro">
          <div>
            <h3>Query</h3>
            <p>What am I looking for?</p>
            <Eq>q = x · W_Q</Eq>
          </div>
          <div>
            <h3>Key</h3>
            <p>What do I advertise for matching?</p>
            <Eq>k = x · W_K</Eq>
          </div>
          <div>
            <h3>Value</h3>
            <p>What do I hand over if picked?</p>
            <Eq>v = x · W_V</Eq>
          </div>
        </div>
        <p className="diagramNote">
          Library analogy: the query is your question, keys are the book labels, values are the book contents. Match query
          to keys → weights → blend the values.
        </p>
      </section>
      <QkvDiagram />
      <section className="panel">
        <div className="linkRow">
          <CrossLink onNavigate={onNavigate} target="learning-sdp">
            Next: turn these vectors into Softmax attention →
          </CrossLink>
        </div>
      </section>
    </>
  );
}

function SdpPage({ onNavigate }) {
  return (
    <>
      <section className="panel">
        <Eq>Attention(Q, K, V) = softmax( Q Kᵀ / √dₖ ) V</Eq>
        <ul className="learnList">
          <li>Score: dot every query with every key → n × n matrix</li>
          <li>Scale by √dₖ: dot products grow with dₖ and saturate the Softmax</li>
          <li>Softmax per row: weights are positive and sum to 1</li>
          <li>Mix: weighted sum of values = the new representation of each token</li>
        </ul>
      </section>
      <ScaledDotProductDiagram />
      <section className="panel">
        <div className="linkRow">
          <CrossLink onNavigate={onNavigate} target="learning-qkv">
            ← Back to Q / K / V
          </CrossLink>
          <CrossLink onNavigate={onNavigate} target="learning-mha">
            Continue to multi-head →
          </CrossLink>
        </div>
      </section>
    </>
  );
}

function MhaPage() {
  return (
    <>
      <section className="panel">
        <ul className="learnList">
          <li>Self-attention: Q, K, V all come from the same sequence</li>
          <li>Each output token is a mix of all tokens&apos; values</li>
          <li>Multi-head: h attentions in smaller subspaces, concatenated, then projected by W_O</li>
          <li>Heads tend to specialise (syntax, coreference, position), with no guarantee</li>
        </ul>
      </section>
      <MultiHeadDiagram />
    </>
  );
}

function PePage() {
  return (
    <>
      <section className="panel">
        <Eq>PE(pos, 2i) = sin(pos / 10000^(2i/d)) · PE(pos, 2i+1) = cos(...)</Eq>
        <ul className="learnList">
          <li>Why: attention is permutation-equivariant. Shuffle the tokens and the outputs shuffle identically</li>
          <li>Sinusoids give each position a unique pattern; relative offsets are easy to learn</li>
        </ul>
      </section>
      <PositionalDiagram />
    </>
  );
}

function EncDecPage() {
  return (
    <>
      <section className="panel">
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>ENCODER</th>
                <th>DECODER</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Attention</td>
                <td>Bidirectional self-attention</td>
                <td>Causal (masked) self-attention + cross-attention</td>
              </tr>
              <tr>
                <td>Sees</td>
                <td>Whole input at once</td>
                <td>Only past tokens (autoregressive)</td>
              </tr>
              <tr>
                <td>Output</td>
                <td>Contextual embeddings</td>
                <td>Next-token probabilities</td>
              </tr>
              <tr>
                <td>Typical tasks</td>
                <td>Classification, NER, retrieval</td>
                <td>Generation, translation output</td>
              </tr>
              <tr>
                <td>Examples</td>
                <td>BERT, RoBERTa</td>
                <td>GPT, Llama (T5, BART use both)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <CausalMaskDiagram />
    </>
  );
}

function BlockPage() {
  return (
    <>
      <BlockPipeline />
      <section className="panel">
        <p className="diagramNote">
          Residuals + LayerNorm keep deep stacks trainable. A decoder block uses this same pipeline but adds a causal mask
          and (for encoder–decoder models) cross-attention with K/V from the encoder.
        </p>
      </section>
    </>
  );
}

function AppsPage({ onNavigate }) {
  return (
    <>
      <section className="panel">
        <SentenceBoard
          mode="embed"
          query="camera"
          caption="Same Mixed review · different model families do different jobs with these tokens."
        />
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>FAMILY</th>
                <th>MODELS</th>
                <th>ON THIS SENTENCE</th>
                <th>OPEN</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Encoder-only</td>
                <td>BERT, RoBERTa</td>
                <td>Classify positive / mixed / negative</td>
                <td>
                  <button type="button" className="textBtn" onClick={() => onNavigate('learning-encdec')}>
                    Encoder path →
                  </button>
                </td>
              </tr>
              <tr>
                <td>Decoder-only</td>
                <td>GPT, Llama</td>
                <td>Continue or reply using a causal mask</td>
                <td>
                  <button type="button" className="textBtn" onClick={() => onNavigate('learning-encdec')}>
                    See causal mask →
                  </button>
                </td>
              </tr>
              <tr>
                <td>Encoder–decoder</td>
                <td>T5, BART, Whisper</td>
                <td>Summarise the critique in one line</td>
                <td>
                  <button type="button" className="textBtn" onClick={() => onNavigate('learning-block')}>
                    See block stack →
                  </button>
                </td>
              </tr>
              <tr>
                <td>Vision</td>
                <td>ViT, Swin</td>
                <td>Would need product photo patches, same attention math</td>
                <td>
                  <button type="button" className="textBtn" onClick={() => onNavigate('learning-sdp')}>
                    Same Softmax path →
                  </button>
                </td>
              </tr>
              <tr>
                <td>Multimodal</td>
                <td>CLIP</td>
                <td>Match this review text to a product image</td>
                <td>
                  <button type="button" className="textBtn" onClick={() => onNavigate('learning-qkv')}>
                    Shared Q/K idea →
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function AePage({ onNavigate }) {
  return (
    <>
      <AutoencoderDiagram />
      <section className="panel">
        <ul className="learnList">
          <li>The bottleneck forces compression; loss = reconstruction error (MSE or BCE)</li>
          <li>Variants: denoising, sparse, convolutional, undercomplete</li>
          <li>Uses: compression, denoising, anomaly detection, representation learning</li>
          <li>Link: BERT&apos;s masked-language objective is a denoising autoencoder</li>
        </ul>
        <div className="linkRow">
          <CrossLink onNavigate={onNavigate} target="learning-apps">
            Revisit BERT in Applications
          </CrossLink>
          <CrossLink onNavigate={onNavigate} target="learning-vae">
            Why AE cannot freely generate →
          </CrossLink>
        </div>
      </section>
    </>
  );
}

function VaePage() {
  return (
    <>
      <section className="panel" id="vae-problem">
        <div className="panelHead">
          <div>
            <h3>Slide 13 · From autoencoder to VAE</h3>
            <p>Unstructured latents vs samplable distributions</p>
          </div>
        </div>
        <div className="compareTwo">
          <div>
            <h3>Autoencoder problem</h3>
            <ul className="learnList">
              <li>Latent space is unstructured</li>
              <li>Gaps between clusters decode to noise</li>
              <li>No principled way to sample new data</li>
            </ul>
          </div>
          <div>
            <h3>VAE fix</h3>
            <ul className="learnList">
              <li>Encoder outputs a distribution (μ, σ), not a point</li>
              <li>KL term pulls q(z|x) toward N(0, I)</li>
              <li>Sample z ~ N(0, I) → decode → new data</li>
            </ul>
          </div>
        </div>
      </section>
      <section className="panel" id="vae-elbo">
        <div className="panelHead">
          <div>
            <h3>Slide 14 · ELBO and reparameterisation</h3>
          </div>
        </div>
        <Eq>ELBO = E_q[ log p(x|z) ] − KL( q(z|x) ‖ p(z) )</Eq>
        <Eq>z = μ + σ ⊙ ε , ε ~ N(0, I)</Eq>
        <ul className="learnList">
          <li>Reconstruction term: decode what you encoded</li>
          <li>KL term: stay near the prior, so the latent space is smooth and samplable</li>
          <li>Reparameterisation moves the randomness into ε, so gradients reach μ and σ</li>
          <li>β &gt; 1: more regular latent space, blurrier output. β &lt; 1: sharper, less structure</li>
        </ul>
      </section>
      <VaeDiagram />
      <section className="panel" id="vae-compare">
        <div className="panelHead">
          <div>
            <h3>Slide 15 · Autoencoder vs VAE</h3>
          </div>
        </div>
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>ASPECT</th>
                <th>AUTOENCODER</th>
                <th>VAE</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Encoder output</td>
                <td>A point z</td>
                <td>A distribution (μ, σ)</td>
              </tr>
              <tr>
                <td>Loss</td>
                <td>Reconstruction</td>
                <td>Reconstruction + KL</td>
              </tr>
              <tr>
                <td>Latent space</td>
                <td>Unstructured</td>
                <td>Smooth, close to N(0, I)</td>
              </tr>
              <tr>
                <td>Generate new data</td>
                <td>Poor</td>
                <td>Yes: sample z</td>
              </tr>
              <tr>
                <td>Typical use</td>
                <td>Compression, denoising</td>
                <td>Generation, representation learning</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="diagramNote">
          Scales up: latent diffusion compresses images with a VAE, then denoises the latents with a U-Net or transformer.
        </p>
      </section>
    </>
  );
}

function WrapPage({ onNavigate }) {
  return (
    <>
      <section className="panel">
        <ul className="learnList big">
          <li>Attention is a learned, input-dependent weighted average</li>
          <li>Position must be injected</li>
          <li>Encoder vs decoder is about the mask and the role</li>
          <li>AE compresses; VAE makes the latent space samplable</li>
        </ul>
      </section>
      <section className="panel">
        <div className="panelHead">
          <div>
            <h3>Teams of 3–4 · 15 min</h3>
            <p>Mini-challenge prompts from the deck</p>
          </div>
        </div>
        <div className="challengeGrid">
          <div className="challengeCard">
            <b>A. Sorter ablation</b>
            <p>Remove positional embeddings, explain the failure on ordered Mixed-review tokens.</p>
            <CrossLink onNavigate={onNavigate} target="learning-pe">
              Open positional encoding
            </CrossLink>
          </div>
          <div className="challengeCard">
            <b>B. β-VAE sweep</b>
            <p>β in {'{0.1, 1, 4}'}, compare samples near the Mixed latent neighbourhood.</p>
            <CrossLink onNavigate={onNavigate} target="learning-vae">
              Open VAE & ELBO
            </CrossLink>
          </div>
          <div className="challengeCard">
            <b>C. Head hunting</b>
            <p>Find a BERT head that links a pronoun to its referent — then classify our Mixed review.</p>
            <CrossLink onNavigate={onNavigate} target="learning-mha">
              Open multi-head
            </CrossLink>
          </div>
        </div>
      </section>
    </>
  );
}

const PAGE_BODY = {
  'learning-agenda': AgendaPage,
  'learning-why': WhyPage,
  'learning-qkv': QkvPage,
  'learning-sdp': SdpPage,
  'learning-mha': MhaPage,
  'learning-pe': PePage,
  'learning-encdec': EncDecPage,
  'learning-block': BlockPage,
  'learning-apps': AppsPage,
  'learning-ae': AePage,
  'learning-vae': VaePage,
  'learning-wrap': WrapPage,
};

export function LearningView({ pageId, onNavigate }) {
  const meta = LEARNING_PAGES.find((p) => p.id === pageId) || LEARNING_PAGES[0];
  const Body = PAGE_BODY[meta.id] || AgendaPage;
  return (
    <div className="learningView">
      <StoryChrome meta={meta} />
      <Body onNavigate={onNavigate} />
      <NavFooter pageId={meta.id} onNavigate={onNavigate} />
    </div>
  );
}

export { LEARNING_PAGES, STORY_SENTENCE };
