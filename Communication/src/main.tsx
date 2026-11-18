import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk';
import { speechVocabulary } from './speechVocabulary';
import { readSpeechConfidence } from './speechConfidence';
import { formatTranscript } from './formatTranscript';
import './style.css';

type Language = 'fr' | 'en';

type Message = {
  text: string;
  language: Language;
  inputMethod: 'voice' | 'keyboard';
  timestamp: string;
};

const embedded =
  new URLSearchParams(window.location.search).get('embedded') === '1'
  && window.parent !== window;

const parentOrigin = 'http://127.0.0.1:8001';

const labels = {
  fr: {
    title: 'Comment pouvons-nous vous aider ?',
    intro: 'Parlez en français ou en anglais, ou utilisez le clavier.',
    mic: 'Parler',
    stop: 'Arrêter',
    keyboard: 'Clavier',
    send: 'Envoyer',
    clear: 'Effacer',
    placeholder: 'Votre question…',
    ready: 'Prêt à vous écouter',
    listening: 'Je vous écoute…',
    connecting: 'Connexion au microphone…',
    empty: 'Aucune parole reconnue. Réessayez.',
    sent: 'Message transmis au module de démonstration.',
    history: 'Messages envoyés',
    export: 'Exporter les messages',
    reset: 'Nouvelle session',
    hide: 'Fermer',
    position: 'Recentrer',
    language: 'Langue de saisie',
    auto: 'Automatique',
    notice: 'Prototype de communication · Aucun conseiller virtuel connecté',
    privacy: 'Le microphone transmet votre voix à Azure pendant l’écoute. Les messages restent en mémoire jusqu’à la fin de cette session.',
    drag: 'Déplacer le clavier',
    space: 'Espace'
  },
  en: {
    title: 'How can we help you?',
    intro: 'Speak French or English, or use the keyboard.',
    mic: 'Speak',
    stop: 'Stop',
    keyboard: 'Keyboard',
    send: 'Send',
    clear: 'Clear',
    placeholder: 'Your question…',
    ready: 'Ready to listen',
    listening: 'Listening…',
    connecting: 'Connecting to microphone…',
    empty: 'No speech recognized. Please try again.',
    sent: 'Message sent to the demo module.',
    history: 'Sent messages',
    export: 'Export messages',
    reset: 'New session',
    hide: 'Close',
    position: 'Centre',
    language: 'Input language',
    auto: 'Automatic',
    notice: 'Communication prototype · No virtual advisor connected',
    privacy: 'Your microphone sends audio to Azure while listening. Messages stay in memory until this session ends.',
    drag: 'Move keyboard',
    space: 'Space'
  }
};

function App() {
  const [language, setLanguage] = useState<Language>('fr');
  const [interfaceLanguage, setInterfaceLanguage] = useState<Language>('fr');
  const [mode, setMode] = useState<'auto' | Language>('auto');
  const [text, setText] = useState('');
  const [partial, setPartial] = useState('');
  const [speechConfidence, setSpeechConfidence] = useState<{
    text: string;
    formatted: string;
    percent: number | null;
  } | null>(null);
  const [state, setState] = useState<'idle' | 'connecting' | 'listening'>('idle');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [keyboard, setKeyboard] = useState(false);
  const [shift, setShift] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [messages, setMessages] = useState<Message[]>([]);

  const input = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const recognizer = useRef<SpeechSDK.SpeechRecognizer | null>(null);
  const audio = useRef<SpeechSDK.AudioConfig | null>(null);
  const generation = useRef(0);
  const source = useRef<'voice' | 'keyboard'>('keyboard');
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const selection = useRef({ start: 0, end: 0 });

  const displayLanguage = embedded ? interfaceLanguage : language;
  const t = labels[displayLanguage];
  const busy = state !== 'idle';

  // ARRÊT DU MICROPHONE

  function stop() {
    generation.current++;
    const current = recognizer.current;
    recognizer.current = null;
    if (current) current.close();
    audio.current?.close();
    audio.current = null;
    setState('idle');
    setPartial('');
  }

  useEffect(() => () => {
    generation.current++;
    recognizer.current?.close();
    audio.current?.close();
  }, []);

  // SYNCHRONISATION AVEC L'INTERFACE FR/EN

  useEffect(() => {
    if (!embedded) return;

    const receive = (event: MessageEvent) => {
      if (
        event.origin !== parentOrigin ||
        event.source !== window.parent
      ) return;

      if (
        event.data?.type === 'innova:language' &&
        (event.data.langue === 'fr' || event.data.langue === 'en')
      ) {
        stop();
        setInterfaceLanguage(event.data.langue);
        setLanguage(event.data.langue);
        setMode('auto');
        setNotice('');
        setError('');
      }
    };

    window.addEventListener('message', receive);

    window.parent.postMessage(
      { type: 'innova:ready' },
      parentOrigin
    );

    return () => window.removeEventListener('message', receive);
  }, []);

  // POSITION DU CLAVIER

  function centre() {
    const rect = panel.current?.getBoundingClientRect();
    setPosition({
      x: Math.max(8, (window.innerWidth - (rect?.width ?? 700)) / 2),
      y: Math.max(8, window.innerHeight - (rect?.height ?? 330) - 16)
    });
  }

  useEffect(() => {
    if (keyboard) centre();
  }, [keyboard, language]);

  useEffect(() => {
    const resize = () => {
      if (keyboard) centre();
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [keyboard]);

  // RECONNAISSANCE VOCALE DE JAD

  async function start() {
    setError('');
    setNotice('');
    setPartial('');
    setSpeechConfidence(null);
    setState('connecting');

    const run = ++generation.current;

    try {
      const response = await fetch('/api/speech-token', {
        method: 'POST',
        signal: AbortSignal.timeout(15000)
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);
      if (run !== generation.current) return;

      const config = SpeechSDK.SpeechConfig.fromAuthorizationToken(
        data.token,
        data.region
      );

      const locale = language === 'fr' ? 'fr-CA' : 'en-CA';
      config.speechRecognitionLanguage = locale;
      config.outputFormat = SpeechSDK.OutputFormat.Detailed;

      const mic = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();
      audio.current = mic;

      const rec = mode === 'auto'
        ? SpeechSDK.SpeechRecognizer.FromConfig(
            config,
            SpeechSDK.AutoDetectSourceLanguageConfig.fromLanguages([
              'fr-CA', 'en-CA'
            ]),
            mic
          )
        : new SpeechSDK.SpeechRecognizer(config, mic);

      recognizer.current = rec;

      const phraseList = SpeechSDK.PhraseListGrammar.fromRecognizer(rec);
      phraseList.addPhrases(speechVocabulary);

      rec.recognizing = (_, event) => {
        if (run === generation.current) {
          setPartial(event.result.text);
        }
      };

      setState('listening');

      rec.recognizeOnceAsync(result => {
        if (run !== generation.current) return;

        if (result.reason === SpeechSDK.ResultReason.RecognizedSpeech) {
          let resultLanguage = language;

          if (mode === 'auto') {
            const detected =
              SpeechSDK.AutoDetectSourceLanguageResult.fromResult(result).language;

            if (detected) {
              resultLanguage = detected.startsWith('fr') ? 'fr' : 'en';
              setLanguage(resultLanguage);
            }
          }

          const formatted = formatTranscript(result.text, resultLanguage);

          setSpeechConfidence({
            text: result.text,
            formatted,
            percent: readSpeechConfidence(
              result.properties.getProperty(
                SpeechSDK.PropertyId.SpeechServiceResponse_JsonResult
              )
            )
          });

          setText(previous => {
            const next = [previous, formatted].filter(Boolean).join(' ');
            selection.current = { start: next.length, end: next.length };
            return next;
          });

          source.current = 'voice';
          setNotice('');

        } else if (result.reason === SpeechSDK.ResultReason.Canceled) {
          setError(
            displayLanguage === 'fr'
              ? 'Reconnaissance interrompue. Vérifie le microphone, ses autorisations et Azure.'
              : 'Recognition cancelled. Check microphone permissions and Azure.'
          );
        } else {
          setError(t.empty);
        }

        stop();

      }, () => {
        if (run === generation.current) {
          setError(
            displayLanguage === 'fr'
              ? 'Impossible d’utiliser le microphone. Vérifie ses autorisations et Azure.'
              : 'Could not use the microphone. Check permissions and Azure.'
          );
          stop();
        }
      });

    } catch (cause) {
      if (run === generation.current) {
        setError(
          cause instanceof Error
            ? cause.message
            : displayLanguage === 'fr'
              ? 'Erreur de connexion'
              : 'Connection error'
        );
        stop();
      }
    }
  }

  // SAISIE DU TEXTE

  function changeText(value: string) {
    setText(value);
    setSpeechConfidence(null);
    source.current = 'keyboard';
    setNotice('');
  }

  function remember() {
    if (input.current) {
      selection.current = {
        start: input.current.selectionStart,
        end: input.current.selectionEnd
      };
    }
  }

  // CLAVIER TACTILE ORIGINAL DE JAD

  function key(value: string) {
    const { start, end } = selection.current;

    const left = value === '⌫' && start === end
      ? Math.max(0, start - 1)
      : start;

    const insert = value === '⌫'
      ? ''
      : shift ? value.toUpperCase() : value;

    changeText(text.slice(0, left) + insert + text.slice(end));

    const cursor = left + insert.length;
    selection.current = { start: cursor, end: cursor };

    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(cursor, cursor);
    });
  }

  // ENVOI DES QUESTIONS

  function send() {
    if (!text.trim() || busy) return;

    const message: Message = {
      text: text.trim(),
      language,
      inputMethod: source.current,
      timestamp: new Date().toISOString()
    };

    setMessages(previous => [...previous, message]);

    window.dispatchEvent(
      new CustomEvent<Message>('innova:message', {
        detail: message
      })
    );

    // Transmission vers l'interface principale

    if (embedded) {
      window.parent.postMessage({
        type: 'innova:message',
        message
      }, parentOrigin);
    }

    setText('');
    setSpeechConfidence(null);
    selection.current = { start: 0, end: 0 };
    setNotice(t.sent);
    source.current = 'keyboard';
  }

  // EXPORTATION DES MESSAGES

  function exportMessages() {
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify(messages, null, 2)],
        { type: 'application/json' }
      )
    );

    const link = document.createElement('a');
    link.href = url;
    link.download = 'innova-messages.json';
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // RÉINITIALISATION DE LA SESSION

  function resetSession() {
    stop();
    setMessages([]);
    setText('');
    setSpeechConfidence(null);
    setNotice('');
    setError('');
    selection.current = { start: 0, end: 0 };
    source.current = 'keyboard';
  }

  const rows = [
    '1234567890',
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
    ...(language === 'fr' ? ['éèêàâçùîô'] : []),
    ".,?!'-"
  ];

  return (
    <main
      lang={displayLanguage}
      className={embedded ? 'embedded' : undefined}
    >
      {!embedded && (
        <header>
          <div className="brand">
            INNOVA
            <span>uOttawa · Prototype</span>
          </div>

          <div className="languages" aria-label="Interface language">
            <button
              aria-pressed={language === 'fr'}
              onClick={() => {
                stop();
                setLanguage('fr');
                if (mode !== 'auto') setMode('fr');
              }}
            >
              FR
            </button>

            <button
              aria-pressed={language === 'en'}
              onClick={() => {
                stop();
                setLanguage('en');
                if (mode !== 'auto') setMode('en');
              }}
            >
              EN
            </button>
          </div>
        </header>
      )}

      <section className="workspace">
        <div className="eyebrow">CRX / COMMUNICATION</div>

        <h1>{t.title}</h1>

        <p className="intro">{t.intro}</p>

        <div className="card">
          <div className="status" role="status">
            <span className={busy ? 'dot active' : 'dot'} />

            {state === 'connecting'
              ? t.connecting
              : state === 'listening'
                ? t.listening
                : t.ready}
          </div>

          <label className="mode">
            {t.language}

            <select
              value={mode}
              disabled={busy}
              onChange={e => {
                const value = e.target.value as typeof mode;
                setMode(value);
                if (value !== 'auto') setLanguage(value);
              }}
            >
              <option value="auto">{t.auto} · FR / EN</option>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>

          <textarea
            ref={input}
            value={text}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            disabled={busy}
            onSelect={remember}
            onChange={e => {
              changeText(e.target.value);
              selection.current = {
                start: e.target.selectionStart,
                end: e.target.selectionEnd
              };
            }}
          />

          {partial && (
            <p className="partial" aria-live="polite">
              {partial}
            </p>
          )}

          {speechConfidence && (
            <aside className="confidence" role="status">
              <div className="confidence-heading">
                <strong>
                  {displayLanguage === 'fr'
                    ? 'Confiance de transcription'
                    : 'Transcription confidence'}
                </strong>

                <b>
                  {speechConfidence.percent === null
                    ? displayLanguage === 'fr'
                      ? 'Non disponible'
                      : 'Unavailable'
                    : `${speechConfidence.percent} %`}
                </b>
              </div>

              {speechConfidence.percent !== null && (
                <meter
                  min={0}
                  max={100}
                  value={speechConfidence.percent}
                  aria-label={displayLanguage === 'fr'
                    ? 'Confiance de transcription'
                    : 'Transcription confidence'}
                />
              )}

              <p>
                {displayLanguage === 'fr'
                  ? 'Transcription brute Azure :'
                  : 'Raw Azure transcript:'}
                {' '}« {speechConfidence.text} »
              </p>

              {speechConfidence.formatted !== speechConfidence.text && (
                <small>
                  {displayLanguage === 'fr'
                    ? 'Ponctuation ou typographie ajustée dans le champ de saisie. Le score concerne le texte brut.'
                    : 'Punctuation or typography adjusted in the input field. The score applies to the raw text.'}
                </small>
              )}

              <small>
                {displayLanguage === 'fr'
                  ? 'Estimation du moteur vocal, pas un pourcentage de mots corrects. Vérifiez le texte avant l’envoi.'
                  : 'Speech engine estimate, not a percentage of correct words. Review the text before sending.'}
              </small>
            </aside>
          )}

          <div className="actions">
            <button
              className={busy ? 'primary recording' : 'primary'}
              onClick={busy ? stop : start}
            >
              {busy ? '■' : '●'} {busy ? t.stop : t.mic}
            </button>

            <button
              disabled={busy}
              aria-expanded={keyboard}
              onClick={() => setKeyboard(!keyboard)}
            >
              {t.keyboard}
            </button>

            <button
              disabled={busy || !text}
              onClick={() => {
                changeText('');
                selection.current = { start: 0, end: 0 };
              }}
            >
              {t.clear}
            </button>

            <button
              className="send"
              disabled={busy || !text.trim()}
              onClick={send}
            >
              {t.send} ↗
            </button>
          </div>

          {error && (
            <p className="error" role="alert">{error}</p>
          )}

          {notice && (
            <p className="success" role="status">{notice}</p>
          )}

          <p className="privacy">{t.privacy}</p>
        </div>

        <section className="history">
          <div className="history-heading">
            <h2>
              {t.history} <span>{messages.length}</span>
            </h2>

            <button
              disabled={!messages.length}
              onClick={exportMessages}
            >
              {t.export}
            </button>

            <button onClick={resetSession}>
              {t.reset}
            </button>
          </div>

          {messages.map((message, index) => (
            <article key={index}>
              <small>
                {message.language.toUpperCase()}
                {' · '}
                {message.inputMethod}
                {' · '}
                {new Date(message.timestamp).toLocaleTimeString(language)}
              </small>

              <p>{message.text}</p>
            </article>
          ))}
        </section>

        <footer>{t.notice}</footer>
      </section>

      {keyboard && (
        <div
          ref={panel}
          className="keyboard"
          style={{ left: position.x, top: position.y }}
          aria-label={t.keyboard}
        >
          <div className="keyboard-heading">
            <div
              className="handle"
              onPointerDown={e => {
                e.currentTarget.setPointerCapture(e.pointerId);

                drag.current = {
                  id: e.pointerId,
                  x: e.clientX,
                  y: e.clientY,
                  left: position.x,
                  top: position.y
                };
              }}
              onPointerMove={e => {
                const d = drag.current;

                if (!d || d.id !== e.pointerId) return;

                const r = panel.current!.getBoundingClientRect();

                setPosition({
                  x: Math.min(
                    Math.max(0, d.left + e.clientX - d.x),
                    Math.max(0, window.innerWidth - r.width)
                  ),
                  y: Math.min(
                    Math.max(0, d.top + e.clientY - d.y),
                    Math.max(0, window.innerHeight - r.height)
                  )
                });
              }}
              onPointerUp={() => drag.current = null}
              onPointerCancel={() => drag.current = null}
            >
              ⠿ {t.drag}
            </div>

            <button onClick={centre}>{t.position}</button>

            <button onClick={() => setKeyboard(false)}>
              {t.hide} ×
            </button>
          </div>

          <div className="keys">
            {rows.map((row, index) => (
              <div className="key-row" key={index}>
                {[...row].map(letter => (
                  <button
                    disabled={busy}
                    key={letter}
                    onPointerDown={e => e.preventDefault()}
                    onClick={() => key(letter)}
                  >
                    {shift ? letter.toUpperCase() : letter}
                  </button>
                ))}
              </div>
            ))}

            <div className="key-row">
              <button
                disabled={busy}
                aria-pressed={shift}
                onClick={() => setShift(!shift)}
              >
                ⇧
              </button>

              <button
                className="space"
                disabled={busy}
                onPointerDown={e => e.preventDefault()}
                onClick={() => key(' ')}
              >
                {t.space}
              </button>

              <button
                disabled={busy}
                aria-label={displayLanguage === 'fr'
                  ? 'Effacer un caractère'
                  : 'Backspace'}
                onPointerDown={e => e.preventDefault()}
                onClick={() => key('⌫')}
              >
                ⌫
              </button>

              <button
                disabled={busy || !text.trim()}
                onClick={send}
              >
                {t.send} ↗
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App/>);