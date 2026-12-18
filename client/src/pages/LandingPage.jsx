import { ArrowDownRight, ArrowRight, AudioLines, BookOpenCheck, BrainCircuit, Check, ChevronRight, FileAudio2, Sparkles, WandSparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const structuredData = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'LectNotes',
  url: `${window.location.origin}/`,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  description: 'Turn lecture recordings and notes into summaries, concept maps, flashcards and practice quizzes.',
  featureList: ['Lecture audio transcription', 'Lecture summaries and key ideas', 'Transcript-based concept maps', 'Revision flashcards', 'Practice quizzes'],
});

const features = [
  { number: '01', icon: AudioLines, title: 'Hear the whole picture', description: 'Transcribe classroom recordings into readable notes with multilingual speech support.' },
  { number: '02', icon: BookOpenCheck, title: 'Find the important bits', description: 'A structured summary pulls out key ideas, useful definitions and the details worth revising.' },
  { number: '03', icon: BrainCircuit, title: 'Remember it for longer', description: 'Turn each lecture into active-recall flashcards and quick practice questions.' },
];

export function LandingPage() {
  const { user } = useAuth();
  const startLink = user ? '/app' : '/register';
  return (
    <div className="landing-page">
      
        <title>LectNotes — Make every lecture count</title>
        <meta name="description" content="Turn classroom audio and lecture transcripts into clear summaries, revision flashcards and practice quizzes with LectNotes." />
        <meta property="og:title" content="LectNotes — Make every lecture count" />
        <meta property="og:description" content="Your lecture, organised into notes you can actually revise." />
        <meta property="og:url" content={window.location.origin + '/'} />
        <link rel="canonical" href={window.location.origin + '/'} />
        <script type="application/ld+json">{structuredData}</script>
      
      <header className="site-header">
        <Brand />
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">What you get</a>
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          {user ? <Link to="/app" className="nav-login">Open workspace</Link> : <Link to="/login" className="nav-login">Log in</Link>}
          <Link to={startLink} className="button button-dark button-small">Get started <ArrowUpRightIcon /></Link>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A BETTER WAY TO STUDY</div>
            <h1>Your lecture.<br /><em>Well understood.</em></h1>
            <p className="hero-lede">Turn classroom recordings into clear notes, useful flashcards and focused practice — so you can spend less time rewriting and more time learning.</p>
            <div className="hero-actions">
              <Link to={startLink} className="button button-blue">Start with a lecture <ArrowRight size={17} /></Link>
              <a href="#how-it-works" className="text-link">See how it works <ArrowDownRight size={16} /></a>
            </div>
            <div className="hero-proof"><div className="proof-avatars"><span>V</span><span>A</span><span>N</span></div><span>Made for curious students<br /><strong>and busy classrooms.</strong></span></div>
          </div>
          <div className="hero-visual" aria-label="Illustration of a lecture transformed into study notes">
            <div className="visual-grid" />
            <div className="visual-index">STUDY SYSTEM / 001</div>
            <div className="audio-card">
              <div className="audio-card-top"><span className="live-dot" /> LECTURE RECORDING <span className="audio-time">24:18</span></div>
              <div className="waveform" aria-hidden="true">{Array.from({ length: 44 }, (_, index) => <i key={index} style={{ '--wave': `${18 + ((index * 17 + index * index * 3) % 54)}%` }} />)}</div>
              <div className="audio-card-bottom"><span>Signals & Systems — Week 04</span><span>MP3 AUDIO</span></div>
            </div>
            <div className="transform-arrow"><span><WandSparkles size={17} /></span><i /></div>
            <div className="notes-card">
              <div className="notes-card-top"><span>YOUR STUDY NOTES</span><span className="ready-pill"><Check size={11} /> READY</span></div>
              <h3>Fourier Transform</h3>
              <p>A way to represent a signal as a sum of sinusoidal components.</p>
              <div className="note-rule" />
              <div className="notes-row"><span className="note-number">01</span><span>Time domain ↔ Frequency domain</span></div>
              <div className="notes-row"><span className="note-number">02</span><span>Linearity and time shifting</span></div>
              <div className="notes-row"><span className="note-number">03</span><span>Convolution property</span></div>
              <div className="notes-footer"><span><span className="mini-dot" /> 8 key points found</span><span>VIEW NOTES <ChevronRight size={12} /></span></div>
            </div>
            <div className="floating-flashcard"><span className="flashcard-label">QUICK RECALL / 01</span><strong>What does the Fourier Transform reveal?</strong><span className="flashcard-answer">Tap to reveal answer <ArrowRight size={12} /></span></div>
            <div className="visual-stamp">LESS<br />NOISE.<br /><em>MORE</em><br />LEARNING.</div>
          </div>
          <div className="hero-bottomline"><span>01 / FROM RECORDING TO RECALL</span><span>LESS BUSYWORK. BETTER LEARNING.</span></div>
        </section>

        <section className="feature-section" id="features">
          <div className="section-intro"><div><div className="eyebrow">THE GOOD PARTS</div><h2>Everything you need.<br /><em>Nothing you don't.</em></h2></div><p>One simple workflow that takes you from a lecture you attended to a lesson you can confidently revisit.</p></div>
          <div className="feature-grid">
            {features.map(({ number, icon: Icon, title, description }) => <article className="feature-card" key={number}><div className="feature-card-top"><span>{number} / 03</span><Icon size={21} strokeWidth={1.6} /></div><h3>{title}</h3><p>{description}</p><span className="feature-line" /></article>)}
          </div>
        </section>

        <section className="workflow-section" id="how-it-works">
          <div className="workflow-heading"><div className="eyebrow">A SMALLER STUDY LOOP</div><h2>From listen to <em>learn.</em></h2></div>
          <div className="workflow-steps">
            <div className="workflow-step"><span>01</span><FileAudio2 size={20} /><h3>Bring your lecture</h3><p>Upload a recording or paste notes. LectNotes supports multilingual transcription with automatic language handling.</p></div>
            <div className="workflow-connector"><i /></div>
            <div className="workflow-step"><span>02</span><Sparkles size={20} /><h3>Make sense of it</h3><p>Get a readable transcript, a clear overview and the important concepts in one place.</p></div>
            <div className="workflow-connector"><i /></div>
            <div className="workflow-step"><span>03</span><BrainCircuit size={20} /><h3>Test what stuck</h3><p>Practise with flashcards and quick quizzes generated from your own lecture.</p></div>
          </div>
        </section>

        <section className="cta-section"><div className="cta-orbit" /><div className="eyebrow eyebrow-light">YOUR NEXT LECTURE, SORTED</div><h2>Make time for<br /><em>the actual learning.</em></h2><p>Bring one lecture. Leave with a better way to remember it.</p><Link to={startLink} className="button button-paper">Create your free workspace <ArrowRight size={16} /></Link><span className="cta-footnote">NO CREDIT CARD REQUIRED TO GET STARTED</span></section>
      </main>
      <footer className="site-footer"><Brand /><span>© {new Date().getFullYear()} LECTNOTES. BUILT FOR BETTER RECALL.</span><a href="mailto:hello@lectnote.app">Say hello <ArrowUpRightIcon /></a></footer>
    </div>
  );
}

function ArrowUpRightIcon() {
  return <ArrowRight size={15} className="arrow-up-right" />;
}
