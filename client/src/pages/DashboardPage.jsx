import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, AudioLines, BookOpen, BookOpenCheck, CheckCircle2, ChevronRight, Clock3, FileAudio2, FileText, Languages, Plus, Sparkles, UploadCloud, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { Spinner } from '../components/Spinner';
import { api } from '../lib/api';

const MAX_AUDIO_BYTES = 200 * 1024 * 1024;
const AUDIO_ACCEPT = '.wav,.mp3,.ogg,.opus,.flac,.aac,.mp4,.m4a,.mkv,.webm,.avi,.mov,audio/*,video/*';

function formatDate(value) {
  if (!value) return 'Just now';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function DashboardPage() {
  const [lectures, setLectures] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [mode, setMode] = useState('audio');
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('auto');
  const [noiseFilter, setNoiseFilter] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const fileInput = useRef(null);
  const [searchParams] = useSearchParams();

  const loadLectures = useCallback(async () => {
    try {
      const result = await api.listLectures(page);
      setLectures((old) => (page === 1 ? result.lectures : [...old, ...result.lectures]));
      setHasMore(result.hasMore);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoadingList(false);
    }
  }, [page]);

  useEffect(() => { loadLectures(); }, [loadLectures]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      document.getElementById('new-lecture')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [searchParams]);

  function selectFile(nextFile) {
    setError('');
    if (!nextFile) return;
    if (nextFile.size > MAX_AUDIO_BYTES) {
      setError('This file is larger than 200 MB. Split the recording into shorter parts and try again.');
      return;
    }
    const extension = nextFile.name.split('.').pop()?.toLowerCase();
    if (!['wav', 'mp3', 'ogg', 'opus', 'flac', 'aac', 'mp4', 'm4a', 'mkv', 'webm', 'avi', 'mov'].includes(extension)) {
      setError('Choose WAV, MP3, OGG, Opus, FLAC, AAC, MP4, M4A, MKV, WebM, AVI or MOV.');
      return;
    }
    setFile(nextFile);
    if (!title.trim()) setTitle(nextFile.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  }

  async function handleGenerate(event) {
    event.preventDefault();
    setError('');
    if (mode === 'audio' && !file) {
      setError('Add an audio file to continue.');
      return;
    }
    if (mode === 'text' && transcript.trim().length < 20) {
      setError('Paste at least 20 characters of lecture notes or transcript.');
      return;
    }

    setProcessing(true);
    try {
      let result;
      if (mode === 'audio') {
        const formData = new FormData();
        formData.append('audio', file);
        formData.append('title', title.trim() || file.name.replace(/\.[^.]+$/, ''));
        formData.append('language', language);
        formData.append('noiseFilter', noiseFilter ? 'true' : 'false');
        setProgress('Transcribing your lecture audio…');
        result = await api.processAudio(formData);
      } else {
        setProgress('Building your study notes…');
        result = await api.processText({ title: title.trim() || 'Pasted lecture notes', language, transcript: transcript.trim() });
      }
      setProgress('Saving your study pack…');
      window.location.assign(`/lectures/${result.lecture.id}`);
    } catch (processError) {
      setError(processError.message);
      setProcessing(false);
      setProgress('');
    }
  }

  const dropHandler = (event) => {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  return (
    <AppLayout>
      <title>Workspace — LectNotes</title><meta name="robots" content="noindex, nofollow" />
      <div className="dashboard-topline"><span>YOUR WORKSPACE / OVERVIEW</span><span className="system-status"><span /> AI STUDY TOOLS READY</span></div>
      <section className="dashboard-heading">
        <div><div className="eyebrow">A FRESH PAGE</div><h1>Good learning<br /><em>starts here.</em></h1><p>Bring a lecture. We’ll help you turn it into something worth remembering.</p></div>
        <div className="dashboard-heading-note"><span className="note-index">NOTE / 001</span><Sparkles size={18} /><p>Listen to understand.<br /><strong>Revise to remember.</strong></p></div>
      </section>

      <section className="create-panel" id="new-lecture">
        <div className="panel-heading"><div><span className="panel-kicker">01 / START WITH YOUR MATERIAL</span><h2>Create a study pack</h2></div><span className="panel-step">NEW LECTURE <Plus size={13} /></span></div>
        <div className="input-mode-tabs" role="tablist" aria-label="Choose input type">
          <button role="tab" aria-selected={mode === 'audio'} className={mode === 'audio' ? 'active' : ''} onClick={() => { setMode('audio'); setError(''); }}><AudioLines size={16} /> Upload audio</button>
          <button role="tab" aria-selected={mode === 'text'} className={mode === 'text' ? 'active' : ''} onClick={() => { setMode('text'); setError(''); }}><FileText size={16} /> Paste transcript</button>
        </div>
        <form onSubmit={handleGenerate}>
          {mode === 'audio' ? (
            <div className={`upload-zone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={dropHandler}>
              <input ref={fileInput} className="sr-only" type="file" accept={AUDIO_ACCEPT} onChange={(event) => selectFile(event.target.files?.[0])} />
              {file ? <>
                <div className="file-icon"><FileAudio2 size={22} /></div>
                <div className="upload-copy"><strong>{file.name}</strong><span>{formatSize(file.size)} · Ready to process</span></div>
                <button className="remove-file" type="button" aria-label="Remove selected file" onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ''; }}><X size={16} /></button>
              </> : <>
                <div className="upload-icon"><UploadCloud size={22} /></div>
                <strong>Drop your lecture recording here</strong>
                <span>or <button type="button" className="inline-link" onClick={() => fileInput.current?.click()}>browse files</button> from your device</span>
                <small>WAV, MP3, OGG, OPUS, FLAC, AAC, MP4, M4A, MKV, WEBM, AVI, MOV <i /> UP TO 200 MB</small>
              </>}
            </div>
          ) : (
            <label className="field-label transcript-field">Lecture transcript or notes<textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} placeholder="Paste your lecture transcript here…\n\nThe more detail you include, the more useful your study pack will be." rows={8} maxLength={100000} /></label>
          )}
          <div className="form-fields-row">
            <label className="field-label">Lecture title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="e.g. Introduction to Neural Networks" /></label>
            <label className="field-label language-field">Lecture language<select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="auto">Auto detect</option><option value="en">English</option><option value="hi">Hindi</option><option value="mr">Marathi (auto-detect)</option></select></label>
          </div>
          {mode === 'audio' && <label className="noise-option"><input type="checkbox" checked={noiseFilter} onChange={(event) => setNoiseFilter(event.target.checked)} /><span><strong>Skip non-speech background noise</strong><small>Uses voice-activity filtering; it may also skip quiet speech.</small></span></label>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="create-form-footer"><span><Languages size={14} /> English & Hindi hints · Marathi auto-detect</span><button type="submit" className="button button-blue" disabled={processing}>{processing ? <><Spinner /> {progress || 'Working…'}</> : <>Generate study pack <ArrowRight size={16} /></>}</button></div>
        </form>
      </section>

      <section className="library-section" id="library">
        <div className="library-heading"><div><span className="panel-kicker">02 / YOUR KNOWLEDGE, KEPT CLOSE</span><h2>Recent lectures <span className="count-bubble">{lectures.length}</span></h2></div><span className="library-caption">YOUR PRIVATE LIBRARY</span></div>
        {loadingList ? <div className="library-loading"><Spinner label="Loading lectures" /> Loading your lectures…</div> : lectures.length ? (
          <div className="lecture-list">{lectures.map((lecture, index) => <Link className="lecture-list-row" to={`/lectures/${lecture.id}`} key={lecture.id}>
            <span className="lecture-row-number">{String(index + 1).padStart(2, '0')}</span>
            <span className="lecture-row-icon"><BookOpen size={17} /></span>
            <span className="lecture-row-info"><strong>{lecture.title}</strong><span>{lecture.overview || 'Open your saved study pack'} </span></span>
            <span className="lecture-row-meta"><span><Clock3 size={13} /> {formatDate(lecture.createdAt)}</span><span><BookOpenCheck size={13} /> {lecture.flashcardCount} cards</span></span>
            <ChevronRight className="lecture-row-arrow" size={18} />
          </Link>)}</div>
        ) : (
          <div className="empty-library"><div className="empty-library-art"><div /><div /><div /></div><div><h3>Your first lecture goes here.</h3><p>Upload a recording or paste notes to make your first study pack. Your library will grow with you.</p></div><button className="text-link" onClick={() => document.getElementById('new-lecture')?.scrollIntoView({ behavior: 'smooth' })}>Create your first study pack <ArrowRight size={15} /></button></div>
        )}
        {hasMore && <button className="button button-outline" onClick={() => setPage((n) => n + 1)}>Load more</button>}
      </section>
      <div className="dashboard-endnote"><span>KEEP GOING / EVERY LECTURE IS A NEW START</span><span>LECTNOTES <span className="tiny-period">●</span></span></div>
    </AppLayout>
  );
}
