import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, BookOpenCheck, Check, ChevronLeft, ChevronRight, Clipboard, Clock3, Copy, FileAudio2, FileText, Lightbulb, RotateCcw, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { Spinner } from '../components/Spinner';
import { api } from '../lib/api';

const tabs = [
  { id: 'summary', label: 'Summary', icon: Sparkles },
  { id: 'flashcards', label: 'Flashcards', icon: BookOpenCheck },
  { id: 'quiz', label: 'Practice quiz', icon: Check },
  { id: 'transcript', label: 'Transcript', icon: FileText },
];

function timestamp(value, fallback) {
  const parsed = Date.parse(value || '');
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatClock(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function estimateRemainingSeconds(lecture, now) {
  const progress = lecture.processingProgress || {};
  const stage = progress.stage || 'queued';
  if (stage === 'ready' || stage === 'failed') return 0;

  const startedAt = timestamp(progress.startedAt, timestamp(lecture.createdAt, now));
  const stageStartedAt = timestamp(progress.stageStartedAt, startedAt);
  const lastUpdatedAt = timestamp(progress.lastUpdatedAt, stageStartedAt);
  const completed = Math.max(0, Number(progress.completed) || 0);
  const total = Math.max(0, Number(progress.total) || 0);
  const secondsSinceLastUpdate = Math.max(0, (now - lastUpdatedAt) / 1000);

  if (total > completed) {
    const stageElapsed = Math.max(0, (lastUpdatedAt - stageStartedAt) / 1000);
    const baselinePerUnit = stage === 'transcribing' ? 120 : 90;
    const perUnit = completed ? stageElapsed / completed : baselinePerUnit;
    const remainingInStage = completed
      ? perUnit * (total - completed) - secondsSinceLastUpdate
      : perUnit * total - Math.max(0, (now - stageStartedAt) / 1000);
    const estimatedSummarySections = stage === 'transcribing' ? Math.max(1, Math.ceil(total / 6)) : 0;
    return Math.max(0, Math.ceil(remainingInStage + estimatedSummarySections * 90 + 15));
  }

  if (total > 0 && completed >= total) {
    const nextStep = stage === 'transcribing' ? Math.max(1, Math.ceil(total / 6)) * 90 + 15 : 15;
    return Math.max(0, Math.ceil(nextStep - secondsSinceLastUpdate));
  }

  if (stage === 'saving') return Math.max(0, 15 - secondsSinceLastUpdate);

  // Keep a countdown visible during queueing and audio preparation, when the
  // server has not discovered the number of chunks yet. It is replaced by a
  // measured estimate as soon as chunk progress arrives.
  const initialEstimate = lecture.source === 'audio' ? 240 : 120;
  return Math.max(0, Math.ceil(initialEstimate - Math.max(0, (now - startedAt) / 1000)));
}

function TopicFigure({ lecture }) {
  const visual = lecture.visual || {};
  const terms = lecture.importantTerms || [];
  const points = lecture.summary?.keyPoints || [];
  const generatedNodes = Array.isArray(visual.nodes) ? visual.nodes.filter((node) => node?.label && node?.detail) : [];
  const nodes = (generatedNodes.length >= 2 ? generatedNodes : terms.map((term) => ({
    label: term.term,
    relation: 'supports the main topic',
    detail: term.definition,
  }))).slice(0, 4);
  const fallbackNodes = points.slice(0, 4).map((point, index) => ({ label: `Key idea ${index + 1}`, relation: 'supports the main topic', detail: point }));
  const figureNodes = nodes.length >= 2 ? nodes : fallbackNodes;
  if (figureNodes.length < 2) return null;

  const core = visual.core || lecture.title || 'Main lecture idea';
  return (
    <figure className="topic-figure">
      <div className="topic-figure-heading"><div><span className="section-label"><Sparkles size={13} /> VISUAL GUIDE</span><strong>{visual.title || 'How the ideas connect'}</strong></div><span className="topic-figure-type">CONCEPT MAP</span></div>
      <div className="topic-map-art" role="img" aria-label={`${visual.title || 'Concept map'}: ${core} connected to ${figureNodes.map((node) => node.label).join(', ')}`}>
        <div className="topic-map-core"><span>MAIN IDEA</span><strong>{core}</strong></div>
        <div className="topic-map-branches">{figureNodes.map((node, index) => <article className={`topic-map-node tone-${index % 4}`} key={`${node.label}-${index}`}>
          <span className="topic-map-index">IDEA {String(index + 1).padStart(2, '0')}</span>
          <strong>{node.label}</strong>
          <span className="topic-map-relation">{node.relation || 'supports the main topic'}</span>
          <p>{node.detail}</p>
        </article>)}</div>
      </div>
      <figcaption>Figure built from this lecture’s key ideas and terms.</figcaption>
    </figure>
  );
}

function ProcessingStudyPack({ lecture, now }) {
  const progress = lecture.processingProgress || {};
  const stage = progress.stage || 'queued';
  const completed = Math.max(0, Number(progress.completed) || 0);
  const total = Math.max(0, Number(progress.total) || 0);
  const percent = total ? Math.min(100, Math.round((completed / total) * 100)) : null;
  const estimatedLeft = estimateRemainingSeconds(lecture, now);
  const isFinishing = estimatedLeft === 0;
  const title = {
    queued: 'Getting things ready',
    preparing: 'Preparing your audio',
    transcribing: 'Transcribing your lecture',
    summarizing: 'Building your study pack',
    saving: 'Putting the finishing touches on it',
  }[stage] || 'Building your study pack';
  const detail = {
    queued: 'Starting the processing pipeline.',
    preparing: 'Converting the recording and splitting long audio into manageable parts.',
    transcribing: total ? `${completed} of ${total} audio chunks transcribed.` : 'Preparing the first audio chunk.',
    summarizing: total ? `${completed} of ${total} study sections completed.` : 'Preparing the study sections.',
    saving: 'Saving your summary, flashcards, quiz, and visual guide.',
  }[stage] || 'Your lecture is moving through the study pipeline.';

  return (
    <div className="processing-page">
      <div className="processing-panel">
        <div className="processing-icon"><Sparkles size={19} /></div>
        <span className="section-label">YOUR STUDY PACK</span>
        <h2>{title}</h2>
        <p className="processing-lecture-title">{lecture.title}</p>
        <div className="processing-stage-row"><span>{detail}</span>{percent !== null && <strong>{percent}%</strong>}</div>
        <div className={`processing-track ${percent === null ? 'is-indeterminate' : ''}`} role="progressbar" aria-valuenow={percent ?? undefined} aria-valuemin="0" aria-valuemax="100" aria-label={percent === null ? title : `${title}, ${percent}% of this step`}>
          <span style={percent === null ? undefined : { width: `${percent}%` }} />
        </div>
        <div className="processing-time-row">
          <div><Clock3 size={15} /><span>Estimated time remaining</span></div>
          <strong>{isFinishing ? 'Finishing' : formatClock(estimatedLeft)}</strong>
        </div>
        <p className="processing-footnote">The estimate recalculates from completed audio chunks and study sections. When the countdown reaches zero, the app keeps checking and opens your study pack as soon as processing finishes.</p>
      </div>
    </div>
  );
}

export function LecturePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lecture, setLecture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('summary');
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [clockNow, setClockNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setLecture(null);
    api.getLecture(id)
      .then(({ lecture: data }) => active && setLecture(data))
      .catch((loadError) => active && setError(loadError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (lecture?.status !== 'processing') return undefined;
    const remaining = estimateRemainingSeconds(lecture, clockNow);
    const delay = remaining <= 10 ? 1000 : 3000;
    const timer = setTimeout(async () => {
      try {
        const { lecture: status } = await api.getLectureProgress(id);
        if (status.status === 'processing') setLecture((current) => ({ ...current, ...status }));
        else setLecture((await api.getLecture(id)).lecture);
      } catch {
        try {
          setLecture((await api.getLecture(id)).lecture);
        } catch {
          setLecture((current) => ({ ...current }));
        }
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [lecture, id]);

  useEffect(() => {
    if (lecture?.status !== 'processing') return undefined;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lecture?.status]);

  async function handleRetry() {
    try { setLecture((await api.retryLecture(id)).lecture); } catch (e) { setActionMessage(e.message); }
  }

  async function handleRename() {
    const nextTitle = window.prompt('Rename this lecture', lecture.title);
    if (!nextTitle?.trim() || nextTitle.trim() === lecture.title) return;
    try {
      const result = await api.renameLecture(id, nextTitle.trim());
      setLecture(result.lecture);
      setActionMessage('Lecture renamed.');
    } catch (renameError) {
      setActionMessage(renameError.message);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this lecture and its generated study material? This cannot be undone.')) return;
    try {
      await api.deleteLecture(id);
      navigate('/app', { replace: true });
    } catch (deleteError) {
      setActionMessage(deleteError.message);
    }
  }

  async function copyTranscript() {
    try {
      await navigator.clipboard.writeText(lecture.transcript || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setActionMessage('Clipboard access was blocked by your browser.');
    }
  }

  function changeCard(direction) {
    const cards = lecture?.flashcards || [];
    setCardIndex((current) => (current + direction + cards.length) % cards.length);
    setRevealed(false);
  }

  function answerQuiz(index) {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    if (index === lecture.quiz[quizIndex].answerIndex) setQuizScore((score) => score + 1);
  }

  function nextQuiz() {
    if (quizIndex + 1 >= lecture.quiz.length) setQuizFinished(true);
    else {
      setQuizIndex((current) => current + 1);
      setSelectedAnswer(null);
    }
  }

  function resetQuiz() {
    setQuizIndex(0);
    setSelectedAnswer(null);
    setQuizScore(0);
    setQuizFinished(false);
  }

  if (loading) return <AppLayout><div className="detail-loading"><Spinner label="Loading lecture" /><p>Opening your study pack…</p></div></AppLayout>;
  if (error || !lecture) return <AppLayout><div className="detail-error"><h2>We couldn't open this lecture.</h2><p>{error || 'The lecture may have been deleted.'}</p><Link to="/app" className="button button-dark"><ArrowLeft size={15} /> Back to workspace</Link></div></AppLayout>;

  if (lecture.status === 'processing') return <AppLayout><ProcessingStudyPack lecture={lecture} now={clockNow} /></AppLayout>;
  if (lecture.status === 'failed') return <AppLayout><div className="detail-error"><h2>Processing failed.</h2><p>{actionMessage || lecture.error}</p>{lecture.transcript && <button className="button button-dark" onClick={handleRetry}>Retry</button>} <button className="button button-outline" onClick={handleDelete}>Delete</button></div></AppLayout>;

  const cards = lecture.flashcards || [];
  const questions = lecture.quiz || [];
  const currentCard = cards[cardIndex];
  const currentQuestion = questions[quizIndex];
  const createdDate = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(lecture.createdAt));

  return (
    <AppLayout>
      <title>{lecture.title} — LectNotes</title><meta name="robots" content="noindex, nofollow" />
      <div className="detail-topline"><Link to="/app" className="back-workspace"><ArrowLeft size={15} /> All lectures</Link><span>STUDY PACK / {String(id).slice(-6).toUpperCase()}</span></div>
      <section className="detail-heading">
        <div><div className="eyebrow">{lecture.source === 'audio' ? <><FileAudio2 size={12} /> AUDIO LECTURE</> : <><FileText size={12} /> PASTED NOTES</>} <span className="eyebrow-divider">/</span> {createdDate.toUpperCase()}</div><h1>{lecture.title}</h1><p>{lecture.summary?.overview || 'Your lecture study pack is ready.'}</p></div>
        <div className="detail-actions"><button className="button button-outline" onClick={handleRename}>Rename</button><button className="icon-button danger-icon" onClick={handleDelete} title="Delete lecture" aria-label="Delete lecture"><Trash2 size={16} /></button></div>
      </section>
      <div className="detail-stats"><div><span>01 / KEY IDEAS</span><strong>{lecture.summary?.keyPoints?.length || 0}</strong></div><div><span>02 / FLASHCARDS</span><strong>{cards.length}</strong></div><div><span>03 / PRACTICE QUESTIONS</span><strong>{questions.length}</strong></div><div><span>04 / IMPORTANT TERMS</span><strong>{lecture.importantTerms?.length || 0}</strong></div></div>
      <div className="detail-tabs" role="tablist" aria-label="Study pack sections">{tabs.map(({ id: tabId, label, icon: Icon }) => <button key={tabId} role="tab" aria-selected={tab === tabId} className={tab === tabId ? 'active' : ''} onClick={() => setTab(tabId)}><Icon size={15} /> {label}{tabId === 'flashcards' && <span className="tab-count">{cards.length}</span>}</button>)}</div>
      {actionMessage && <div className="inline-notice" role="status">{actionMessage}<button onClick={() => setActionMessage('')} aria-label="Dismiss message">×</button></div>}

      {tab === 'summary' && <div className="summary-layout">
        <section className="summary-main"><div className="section-label"><Sparkles size={15} /> THE BIG PICTURE</div><h2>In a nutshell</h2><p className="overview-copy">{lecture.summary?.overview}</p><TopicFigure lecture={lecture} /><div className="content-divider" /><div className="section-label"><BookOpen size={15} /> WHAT MATTERS</div><h2>Key ideas to remember</h2><div className="key-points-list">{(lecture.summary?.keyPoints || []).map((point, index) => <div className="key-point" key={`${index}-${point}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{point}</p></div>)}</div><div className="content-divider" /><div className="section-label"><Lightbulb size={15} /> BEFORE YOU CLOSE THIS</div><h2>Key takeaways</h2><div className="takeaway-list">{(lecture.summary?.takeaways || []).map((item, index) => <p key={index}><Check size={15} /> {item}</p>)}</div></section>
        <aside className="summary-side"><div className="side-info-card"><span className="side-card-kicker">YOUR STUDY ROUTINE</span><h3>Read it.<br /><em>Recall it.</em><br />Own it.</h3><p>Move through the flashcards, then finish with a quick quiz to see what stuck.</p><button className="button button-dark" onClick={() => setTab('flashcards')}>Start revising <ArrowRight size={15} /></button></div><div className="terms-card"><span className="side-card-kicker">THE VOCABULARY</span><h3>Important terms</h3>{(lecture.importantTerms || []).length ? lecture.importantTerms.map((term, index) => <div className="term-row" key={index}><strong>{term.term}</strong><p>{term.definition}</p></div>) : <p className="muted-copy">No separate terms were identified in this lecture.</p>}</div></aside>
      </div>}

      {tab === 'flashcards' && <section className="flashcards-section"><div className="study-section-heading"><div><div className="section-label"><BookOpenCheck size={15} /> ACTIVE RECALL</div><h2>Put your memory to work.</h2><p>Try to answer before revealing the back of the card.</p></div><span className="study-counter">{cards.length ? String(cardIndex + 1).padStart(2, '0') : '00'} <i>/</i> {String(cards.length).padStart(2, '0')}</span></div>
        {currentCard ? <div className="flashcard-stage"><button className={`flashcard ${revealed ? 'is-revealed' : ''}`} onClick={() => setRevealed((value) => !value)} aria-label={revealed ? 'Show question' : 'Reveal answer'}><span className="flashcard-topline">{revealed ? 'THE ANSWER' : 'QUESTION'} <span>{revealed ? '02 / RECALL' : '01 / THINK'}</span></span><span className="flashcard-center">{revealed ? currentCard.answer : currentCard.question}</span><span className="flashcard-bottomline">{revealed ? 'TAP TO SEE QUESTION AGAIN' : 'TAP TO REVEAL ANSWER'} <RotateCcw size={14} /></span></button><div className="flashcard-controls"><button className="button button-outline" onClick={() => changeCard(-1)}><ChevronLeft size={16} /> Previous</button><span>{revealed ? 'Nice. Ready for the next one?' : 'Take a moment to think.'}</span><button className="button button-dark" onClick={() => changeCard(1)}>Next card <ChevronRight size={16} /></button></div></div> : <div className="empty-study"><BookOpenCheck size={28} /><h3>No flashcards generated</h3><p>This transcript may not have contained enough distinct concepts for cards.</p></div>}
      </section>}

      {tab === 'quiz' && <section className="quiz-section"><div className="study-section-heading"><div><div className="section-label"><Check size={15} /> CHECK YOUR UNDERSTANDING</div><h2>A quick knowledge check.</h2><p>Choose the best answer. The explanation appears after you answer.</p></div><span className="study-counter">{questions.length ? String(Math.min(quizIndex + 1, questions.length)).padStart(2, '0') : '00'} <i>/</i> {String(questions.length).padStart(2, '0')}</span></div>
        {questions.length ? quizFinished ? <div className="quiz-result"><div className="result-icon"><Check size={23} /></div><span className="section-label">QUIZ COMPLETE</span><h3>{quizScore} / {questions.length}</h3><p>{quizScore === questions.length ? 'Excellent recall. You have this down.' : quizScore >= questions.length / 2 ? 'Good work. Review the explanations and try again.' : 'A useful first pass. Revisit the summary and give it another go.'}</p><button className="button button-dark" onClick={resetQuiz}><RotateCcw size={15} /> Try again</button></div> : <div className="quiz-card"><div className="quiz-progress"><span style={{ width: `${((quizIndex + 1) / questions.length) * 100}%` }} /></div><div className="quiz-card-top"><span>QUESTION {String(quizIndex + 1).padStart(2, '0')}</span><span>{quizScore} CORRECT SO FAR</span></div><h3>{currentQuestion.question}</h3><div className="quiz-options">{currentQuestion.options.map((option, index) => <button key={index} className={`quiz-option ${selectedAnswer === index ? 'selected' : ''} ${selectedAnswer !== null && index === currentQuestion.answerIndex ? 'correct' : ''} ${selectedAnswer === index && index !== currentQuestion.answerIndex ? 'incorrect' : ''}`} onClick={() => answerQuiz(index)} disabled={selectedAnswer !== null}><span>{String.fromCharCode(65 + index)}</span>{option}{selectedAnswer !== null && index === currentQuestion.answerIndex && <Check size={17} />}</button>)}</div>{selectedAnswer !== null && <div className="quiz-explanation"><strong>{selectedAnswer === currentQuestion.answerIndex ? 'That’s right.' : 'Not quite — here’s why.'}</strong><p>{currentQuestion.explanation || 'Review the key ideas in your summary.'}</p><button className="button button-dark" onClick={nextQuiz}>{quizIndex + 1 === questions.length ? 'See results' : 'Next question'} <ArrowRight size={15} /></button></div>}</div> : <div className="empty-study"><Check size={28} /><h3>No quiz questions generated</h3><p>Try revisiting the summary or add more lecture detail.</p></div>}
      </section>}

      {tab === 'transcript' && <section className="transcript-section"><div className="study-section-heading"><div><div className="section-label"><Volume2 size={15} /> THE SOURCE MATERIAL</div><h2>Your lecture, in text.</h2><p>Keep the original transcript close while you revise.</p></div><button className="button button-outline" onClick={copyTranscript}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy transcript'}</button></div><article className="transcript-paper"><div className="transcript-paper-head"><span>LECTNOTES / TRANSCRIPT</span><span>{lecture.language?.toUpperCase() || 'AUTO'}</span></div><p>{lecture.transcript}</p><div className="transcript-paper-foot"><span>END OF TRANSCRIPT</span><span>{lecture.transcript?.trim().split(/\s+/).filter(Boolean).length || 0} WORDS</span></div></article></section>}
      <div className="detail-endnote"><span>YOU'VE GOT THIS / ONE CONCEPT AT A TIME</span><Link to="/app">Back to your library <ArrowRight size={14} /></Link></div>
    </AppLayout>
  );
}
