import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BookOpen, ChevronDown, GraduationCap, ShieldCheck } from 'lucide-react';
import './style.css';
import { LearningView, LEARNING_PAGES } from './learning/pages.jsx';
import { isLearningPage } from './learning/story.js';

function App() {
  const [page, setPage] = useState('learning-agenda');
  const meta = LEARNING_PAGES.find((p) => p.id === page) || LEARNING_PAGES[0];
  const learningOpen = isLearningPage(page);

  function go(target) {
    if (isLearningPage(target)) setPage(target);
    else if (target === 'AI Workbench' || target === 'Model Lab') setPage('learning-sdp');
    else setPage('learning-agenda');
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandIcon">
            <GraduationCap size={21} />
          </div>
          <div>
            <b>PulseIQ</b>
            <small>FDP STORYBOOK</small>
          </div>
        </div>
        <div className="workspace">
          <span className="dot" /> Faculty Development <ChevronDown size={14} />
        </div>
        <div className="navLabel">LEARNING</div>
        <button
          className={'navItem ' + (learningOpen ? 'active' : '')}
          onClick={() => setPage('learning-agenda')}
        >
          <GraduationCap size={18} />
          FDP Storybook
          <span className="newTag">FDP</span>
        </button>
        <div className="learnSubnav open">
          {LEARNING_PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={'navSubItem ' + (page === p.id ? 'active' : '')}
              onClick={() => setPage(p.id)}
            >
              <BookOpen size={14} />
              <span>
                <b>{p.label}</b>
                <small>Slides {p.slides}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="sideBottom">
          <div className="secure">
            <ShieldCheck size={17} />
            <span>
              <b>Demo environment</b>
              <small>Storybook only · no live tweets</small>
            </span>
          </div>
          <div className="user">
            <div className="avatar">FD</div>
            <span>
              <b>FDP Participant</b>
              <small>Learning workspace</small>
            </span>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <span className="crumb">Learning</span>
            <span className="slash">/</span>
            <b>{meta.label}</b>
          </div>
          <div className="topRight">
            <span className="live">
              <i /> STORY MODE
            </span>
            <div className="avatar">FD</div>
          </div>
        </header>
        <div className="content">
          <div className="pageHead">
            <div>
              <div className="eyebrow">FDP · TRANSFORMERS & AUTOENCODERS</div>
              <h1>{meta.title}</h1>
              <p>{meta.bridge}</p>
            </div>
            <div className="headActions">
              <button className="btn secondary" onClick={() => setPage('learning-agenda')}>
                <Activity size={16} /> Agenda
              </button>
              <button className="btn primary" onClick={() => setPage('learning-sdp')}>
                <GraduationCap size={16} /> Attention math
              </button>
            </div>
          </div>
          <LearningView pageId={page} onNavigate={go} />
          <footer>
            PulseIQ · Faculty Development Programme storybook{' '}
            <span>Mixed review thread · slides 1–16</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
