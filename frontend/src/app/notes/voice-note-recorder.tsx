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
      setMessage("L’enregistrement audio n’est pas pris en charge par ce navigateur. Essaie une version récente de Chrome ou Edge.");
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
          setMessage("Cet enregistrement dépasse la limite de 5 Mo par fichier. Fais un enregistrement plus court.");
          onRecordingReady(null);
          return;
        }
        if (blob.size) {
          const url = URL.createObjectURL(blob);
          if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
          recordingUrlRef.current = url;
          setRecordingUrl(url);
          onRecordingReady(blob);
          setMessage("Enregistrement prêt. Écoute-le puis enregistre ta note.");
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
            ? "L’accès au microphone pour la transcription a été refusé. L’audio est tout de même enregistré ; tu peux saisir le texte toi-même."
            : "La transcription en direct s’est arrêtée. Tu peux tout de même enregistrer ton audio.");
          setTranscribing(false);
        };
        recognition.onend = () => setTranscribing(false);
        recognitionRef.current = recognition;
        try {
          recognition.start();
          setTranscribing(true);
        } catch {
          setMessage("La transcription en direct n’a pas pu démarrer. L’enregistrement audio continue.");
        }
      } else {
        setMessage("Ce navigateur ne prend pas en charge la reconnaissance vocale en direct. Tu peux tout de même enregistrer l’audio et saisir ta note.");
      }
    } catch {
      setMessage("L’autorisation d’utiliser le microphone n’a pas été accordée. Autorise l’accès au microphone puis réessaie.");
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
    <section className="voice-note-panel" aria-label="Enregistreur de note vocale">
      <div className="voice-note-heading">
        <div><strong>Note vocale</strong><p>Enregistre ta voix et transforme tes paroles en texte modifiable.</p></div>
        <label className="voice-note-language">Langue de transcription
          <select value={language} onChange={(event) => setLanguage(event.target.value)} disabled={recording}>
            <option value="fr-FR">Français</option>
            <option value="en-US">Anglais (États-Unis)</option>
            <option value="en-GB">Anglais (Royaume-Uni)</option>
            <option value="ar-SA">Arabic</option>
            <option value="zh-CN">Chinois</option>
          </select>
        </label>
      </div>
      <div className="voice-note-controls">
        {!recording ? <button type="button" className="voice-note-start" onClick={() => void startRecording()}>● Commencer l’enregistrement</button> : <button type="button" className="voice-note-stop" onClick={stopRecording}>■ Arrêter l’enregistrement</button>}
        {recordingUrl && <button type="button" className="voice-note-clear" onClick={clearRecording}>Supprimer l’enregistrement</button>}
        {recording && <span className="voice-note-live" role="status">● Enregistrement en cours{transcribing ? " · transcription en cours" : ""}</span>}
      </div>
      {recordingUrl && <audio className="voice-note-audio" controls src={recordingUrl}>L’aperçu audio n’est pas pris en charge par ce navigateur.</audio>}
      <label className="voice-note-transcript">Transcription (tu peux la modifier après l’enregistrement)
        <textarea value={transcript} onChange={(event) => updateTranscript(event.target.value)} rows={3} placeholder="Le texte reconnu apparaîtra ici. Tu peux aussi le saisir toi-même." />
      </label>
      <p className="voice-note-help">La transcription en direct utilise la reconnaissance vocale du navigateur lorsqu’elle est disponible. La prise en charge varie selon le navigateur et la langue. Le traitement de la voix peut dépendre du fournisseur du navigateur. L’enregistrement joint à ta note est limité à 5 Mo.</p>
      {message && <p className="voice-note-message" role="status">{message}</p>}
    </section>
  );
}
