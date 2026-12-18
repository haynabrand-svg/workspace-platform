"use client";

import { useEffect, useRef, useState } from "react";

type SpeechResultEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

type Props = {
  onTranscriptChange: (transcript: string) => void;
  onRecordingReady: (recording: Blob | null) => void;
  initialTranscript?: string;
};

const MAX_RECORDING_BYTES = 5 * 1024 * 1024;

export default function VoiceNoteRecorder({
  onTranscriptChange,
  onRecordingReady,
  initialTranscript = "",
}: Props) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState(initialTranscript);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [language, setLanguage] = useState("fr-FR");
  const [message, setMessage] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef(initialTranscript);
  const recordingUrlRef = useRef("");

  useEffect(() => () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
    recognitionRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
  }, []);

  function updateTranscript(value: string) {
    transcriptRef.current = value;
    setTranscript(value);
    onTranscriptChange(value);
  }

  async function startRecording() {
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("Audio recording is not supported in this browser. Try a recent version of Chrome or Edge.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (blob.size > MAX_RECORDING_BYTES) {
          setMessage("This recording is larger than the 5 MB per-file limit. Please make a shorter recording.");
          onRecordingReady(null);
          return;
        }
        if (blob.size) {
          const url = URL.createObjectURL(blob);
          if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
          recordingUrlRef.current = url;
          setRecordingUrl(url);
          onRecordingReady(blob);
          setMessage("Recording ready. Review it and save your note.");
        }
      };
      recorderRef.current = recorder;
      recorder.start(500);
      setRecording(true);
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = "";
      setRecordingUrl("");
      onRecordingReady(null);

      const speechConstructor = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
      if (speechConstructor) {
        const recognition = new speechConstructor();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event) => {
          let finalText = "";
          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const result = event.results[index];
            if (result.isFinal) finalText += result[0].transcript;
          }
          if (finalText.trim()) {
            const currentTranscript = transcriptRef.current;
            const next = currentTranscript + (currentTranscript && !currentTranscript.endsWith(" ") ? " " : "") + finalText.trim();
            updateTranscript(next);
          }
        };
        recognition.onerror = (event) => {
          setMessage(event.error === "not-allowed"
            ? "Microphone access for transcription was denied. The audio is still being recorded; you can type the note yourself."
            : "Live transcription stopped. Your audio recording can still be saved.");
          setTranscribing(false);
        };
        recognition.onend = () => setTranscribing(false);
        recognitionRef.current = recognition;
        try {
          recognition.start();
          setTranscribing(true);
        } catch {
          setMessage("Live transcription could not start. The audio recording is still active.");
        }
      } else {
        setMessage("This browser does not support live speech recognition. You can still record audio and type the note.");
      }
    } catch {
      setMessage("Microphone permission was not granted. Allow microphone access and try again.");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  function stopRecording() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setTranscribing(false);
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    setRecording(false);
  }

  function clearRecording() {
    if (recording) stopRecording();
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    recordingUrlRef.current = "";
    setRecordingUrl("");
    onRecordingReady(null);
    updateTranscript("");
    setMessage("");
  }

  return (
    <section className="voice-note-panel" aria-label="Voice note recorder">
      <div className="voice-note-heading">
        <div><strong>Voice note</strong><p>Record your voice and turn speech into editable text.</p></div>
        <label className="voice-note-language">Transcription language
          <select value={language} onChange={(event) => setLanguage(event.target.value)} disabled={recording}>
            <option value="fr-FR">French</option>
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="ar-SA">Arabic</option>
            <option value="zh-CN">Chinese</option>
          </select>
        </label>
      </div>
      <div className="voice-note-controls">
        {!recording ? <button type="button" className="voice-note-start" onClick={() => void startRecording()}>● Start recording</button> : <button type="button" className="voice-note-stop" onClick={stopRecording}>■ Stop recording</button>}
        {recordingUrl && <button type="button" className="voice-note-clear" onClick={clearRecording}>Discard recording</button>}
        {recording && <span className="voice-note-live" role="status">● Recording{transcribing ? " · transcribing" : ""}</span>}
      </div>
      {recordingUrl && <audio className="voice-note-audio" controls src={recordingUrl}>Audio preview is not supported by this browser.</audio>}
      <label className="voice-note-transcript">Transcription (you can edit this after recording)
        <textarea value={transcript} onChange={(event) => updateTranscript(event.target.value)} rows={3} placeholder="Your recognized words will appear here. You can also type them yourself." />
      </label>
      <p className="voice-note-help">Live transcription uses your browser&apos;s speech recognition when available. Browser and language support varies. Audio stays attached to your private note; each recording is limited to 5 MB.</p>
      {message && <p className="voice-note-message" role="status">{message}</p>}
    </section>
  );
}
