import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, AudioLines, BookOpen, BookOpenCheck, CheckCircle2, ChevronRight, Clock3, FileAudio2, FileText, Languages, Mic, Plus, Sparkles, Square, UploadCloud, X } from 'lucide-react';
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

function formatDuration(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function DashboardPage() {
  const [lectures, setLectures] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [mode, setMode] = useState('audio');
  const [file, setFile] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingStarting, setRecordingStarting] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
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
  const recorderRef = useRef(null);
  const recorderStreamRef = useRef(null);
  const recorderChunksRef = useRef([]);
  const recorderStartedAtRef = useRef(0);
  const recorderBytesRef = useRef(0);
  const discardRecordingRef = useRef(false);
  const processAudioFileRef = useRef(null);
  const formValuesRef = useRef({});
  formValuesRef.current = { title, language, noiseFilter };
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
    if (!recording) return undefined;
    const timer = window.setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - recorderStartedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => () => {
    discardRecordingRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    recorderStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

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

  async function processAudioFile(audioFile) {
    setError('');
    if (!audioFile) {
      setError('Add an audio file or record a lecture to continue.');
      return;
    }
    if (audioFile.size > MAX_AUDIO_BYTES) {
      setError('This recording is larger than 200 MB. Record a shorter lecture and try again.');
      setProcessing(false);
      setProgress('');
      return;
    }
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioFile, audioFile.name);
      const current = formValuesRef.current;
      formData.append('title', current.title.trim() || audioFile.name.replace(/\.[^.]+$/, ''));
      formData.append('language', current.language);
      formData.append('noiseFilter', current.noiseFilter ? 'true' : 'false');
      setProgress('Transcribing your lecture audio…');
      const result = await api.processAudio(formData);
      setProgress('Saving your study pack…');
      window.location.assign(`/lectures/${result.lecture.id}`);
    } catch (processError) {
      setError(processError.message);
      setProcessing(false);
      setProgress('');
    }
  }

  processAudioFileRef.current = processAudioFile;

  async function startRecording() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setError('Audio recording is not supported in this browser. Upload an audio file instead.');
      return;
    }

    setRecordingStarting(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const supportedTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
      const mimeType = supportedTypes.find((type) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      recorderChunksRef.current = [];
      recorderBytesRef.current = 0;
      discardRecordingRef.current = false;
      recorderRef.current = recorder;
      recorderStreamRef.current = stream;
      recorderStartedAtRef.current = Date.now();
      setRecordingSeconds(0);

      recorder.ondataavailable = (event) => {
        if (!event.data?.size) return;
        recorderBytesRef.current += event.data.size;
        if (recorderBytesRef.current > MAX_AUDIO_BYTES) {
          discardRecordingRef.current = true;
          setError('Recording reached the 200 MB limit. Pause earlier to create a study pack.');
          setRecording(false);
          setRecordingStarting(false);
          setProcessing(false);
          setProgress('');
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        recorderChunksRef.current.push(event.data);
      };

      recorder.onerror = () => {
        discardRecordingRef.current = true;
        setError('The microphone recording stopped unexpectedly. Please try again.');
        setRecording(false);
        setRecordingStarting(false);
        setProcessing(false);
        setProgress('');
        if (recorder.state !== 'inactive') recorder.stop();
      };

      recorder.onstop = async () => {
        const chunks = recorderChunksRef.current;
        recorderChunksRef.current = [];
        recorderRef.current = null;
        recorderStreamRef.current?.getTracks().forEach((track) => track.stop());
        recorderStreamRef.current = null;
        setRecording(false);
        setRecordingStarting(false);

        if (discardRecordingRef.current) {
          setProcessing(false);
          return;
        }

        const recordedType = recorder.mimeType || chunks.find((chunk) => chunk.type)?.type || 'audio/webm';
        const blob = new Blob(chunks, { type: recordedType });
        if (!blob.size) {
          setError('No audio was captured. Check your microphone and try again.');
          setProcessing(false);
          setProgress('');
          return;
        }

        const baseType = recordedType.split(';')[0].toLowerCase();
        const extension = baseType.includes('mp4') ? 'mp4' : baseType.includes('ogg') ? 'ogg' : baseType.includes('wav') ? 'wav' : 'webm';
        const recordedFile = new File([blob], `lecture-recording.${extension}`, { type: baseType });
        await processAudioFileRef.current?.(recordedFile);
      };

      recorder.start(5000);
      setRecording(true);
      setRecordingStarting(false);
      if (!title.trim()) setTitle(`Lecture recording ${new Date().toLocaleDateString('en')}`);
    } catch (recordError) {
      stream?.getTracks().forEach((track) => track.stop());
      recorderStreamRef.current = null;
      setRecordingStarting(false);
      setError(recordError.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser to record a lecture.'
        : 'Could not start the microphone. Upload an audio file instead.');
    }
  }

  function pauseAndGenerate() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    setError('');
    setRecording(false);
    setProcessing(true);
    setProgress('Preparing your recording…');
    recorder.stop();
  }

  async function handleGenerate(event) {
    event.preventDefault();
    setError('');
    if (recording || recordingStarting) return;
    if (mode === 'audio') {
      await processAudioFile(file);
      return;
    }
    if (transcript.trim().length < 20) {
      setError('Paste at least 20 characters of lecture notes or transcript.');
      return;
    }

    setProcessing(true);
    try {
      setProgress('Building your study notes…');
      const result = await api.processText({ title: title.trim() || 'Pasted lecture notes', language, transcript: transcript.trim() });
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
          <button role="tab" aria-selected={mode === 'audio'} className={mode === 'audio' ? 'active' : ''} disabled={recording || recordingStarting || processing} onClick={() => { setMode('audio'); setError(''); }}><AudioLines size={16} /> Upload audio</button>
          <button role="tab" aria-selected={mode === 'text'} className={mode === 'text' ? 'active' : ''} disabled={recording || recordingStarting || processing} onClick={() => { setMode('text'); setError(''); }}><FileText size={16} /> Paste transcript</button>
        </div>
        <form onSubmit={handleGenerate}>
          {mode === 'audio' ? (
            <div className={`upload-zone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`} onDragOver={(event) => { event.preventDefault(); if (!recording && !processing) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { if (recording || processing) { event.preventDefault(); return; } dropHandler(event); }}>
              <input ref={fileInput} className="sr-only" type="file" accept={AUDIO_ACCEPT} disabled={recordingStarting || recording || processing} onChange={(event) => selectFile(event.target.files?.[0])} />
              {recording || (processing && !file) ? <div className="recording-panel" aria-live="polite">
                <div className="recording-status"><span className={recording ? 'recording-pulse' : 'recording-pulse inactive'} />{recording ? 'RECORDING' : 'PROCESSING AUDIO'}<time>{formatDuration(recordingSeconds)}</time></div>
                <strong>{recording ? 'Your lecture is recording' : progress || 'Preparing your study pack…'}</strong>
                <span>{recording ? 'Pause when you’re ready. We’ll transcribe the recording in chunks and build your study pack.' : 'Your recording is being transcribed and turned into study notes.'}</span>
                {recording && <button className="record-button record-button-stop" type="button" onClick={pauseAndGenerate}><Square size={14} fill="currentColor" /> Pause & generate study pack</button>}
              </div> : file ? <>
                <div className="file-icon"><FileAudio2 size={22} /></div>
                <div className="upload-copy"><strong>{file.name}</strong><span>{formatSize(file.size)} · Ready to process</span></div>
                <button className="remove-file" type="button" aria-label="Remove selected file" disabled={processing} onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ''; }}><X size={16} /></button>
              </> : <>
                <div className="upload-icon"><UploadCloud size={22} /></div>
                <strong>Drop your lecture recording here</strong>
                <span>or <button type="button" className="inline-link" disabled={recordingStarting || processing} onClick={() => fileInput.current?.click()}>browse files</button> from your device</span>
                <small>WAV, MP3, OGG, OPUS, FLAC, AAC, MP4, M4A, MKV, WEBM, AVI, MOV <i /> UP TO 200 MB</small>
                <div className="record-divider"><span>OR RECORD NOW</span></div>
                <button className="record-button" type="button" onClick={startRecording} disabled={recordingStarting || processing}>{recordingStarting ? <Spinner /> : <Mic size={15} />}{recordingStarting ? 'Starting microphone…' : 'Record a lecture'}</button>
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
          <div className="create-form-footer"><span><Languages size={14} /> English & Hindi hints · Marathi auto-detect</span><button type="submit" className="button button-blue" disabled={processing || recording || recordingStarting}>{processing ? <><Spinner /> {progress || 'Working…'}</> : recording || recordingStarting ? <>Recording…</> : <>Generate study pack <ArrowRight size={16} /></>}</button></div>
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
