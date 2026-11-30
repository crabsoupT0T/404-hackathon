import { useRouterState } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";

const TARGET = 78.5;
const MIN = 70;
const MAX = 90;

type Mode = "home" | "lost";

function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

function clampFreq(value: number) {
  return Math.min(MAX, Math.max(MIN, Math.round(value * 10) / 10));
}

const SCRIPT = [
  { at: 0, text: "NOW: Hello?" },
  { at: 1.2, text: "LATER: You finally heard me." },
  { at: 3, text: "NOW: Who are you?" },
  { at: 4, text: "LATER: You." },
  { at: 6, text: "NOW: That's impossible." },
  { at: 7.2, text: "LATER: I used to think so too." },
  { at: 9, text: "NOW: You're me?" },
  { at: 11, text: "LATER: Not the you you're looking at. The you who survived all of this." },
  { at: 15, text: "NOW: Then tell me. Did we make it?" },
  { at: 18, text: "LATER: That's the first mistake. You keep asking whether you became successful." },
  { at: 22, text: "LATER: You should have asked whether you became someone you respected." },
  { at: 26, text: "NOW: What did I do wrong?" },
  { at: 27.2, text: "LATER: You kept waiting. Ready. Confident. The right moment." },
  { at: 33, text: "LATER: You called it preparation. Sometimes it was fear." },
  { at: 37.2, text: "NOW: Can I change it?" },
  { at: 39, text: "LATER: You already can. Stop waiting for your future self to save you." },
  { at: 43, text: "LATER: Become someone your future self will thank you for." },
  { at: 46.2, text: "— static —" },
  { at: 47.2, text: "NOW: Will I hear you again?" },
  { at: 48.4, text: "LATER: I hope not. If you hear me again, you didn't listen." },
  { at: 52.4, text: "— loud static —" },
  { at: 53.4, text: "NOW: I heard you." },
];

function corrupt(freq: string) {
  const glyphs = "▓▒░01";
  return freq
    .split("")
    .map((char, index) => (index % 2 === 0 ? glyphs[index % glyphs.length] : char))
    .join("");
}

function humanPath(path: string) {
  const words = path.replace(/^\//, "").replace(/[-_/]+/g, " ").trim();
  return words || "an empty address";
}

type Lang = "en" | "hi" | "es";
type Intent = "empty" | "contact" | "about" | "home" | "unpublished" | "channel" | "unknown";

function intentOf(path: string): Intent {
  const words = humanPath(path).toLowerCase();
  if (!words || words === "an empty address") return "empty";
  if (/contact|mail|hello|reach|email/.test(words)) return "contact";
  if (/about|who|team|studio/.test(words)) return "about";
  if (/help|search|find|home|index|start/.test(words)) return "home";
  if (/blog|post|news|article|page/.test(words)) return "unpublished";
  if (/\d/.test(words)) return "channel";
  return "unknown";
}

const MEANT: Record<Lang, Record<Intent, string>> = {
  en: {
    empty: "an empty address",
    contact: "a way to reach someone",
    about: "who is still here",
    home: "the way home",
    unpublished: "a page that was never published",
    channel: "a channel. The one that answers is 78.5",
    unknown: "a page this site never kept",
  },
  hi: {
    empty: "एक खाली पता",
    contact: "किसी तक पहुँचने का रास्ता",
    about: "जो अभी भी यहाँ है",
    home: "घर वापसी",
    unpublished: "एक पेज जो कभी छपा ही नहीं",
    channel: "एक चैनल। जो जवाब देता है वह 78.5 है",
    unknown: "एक पेज जो इस साइट पर कभी रहा ही नहीं",
  },
  es: {
    empty: "una dirección vacía",
    contact: "una forma de contactar a alguien",
    about: "quién sigue aquí",
    home: "el camino a casa",
    unpublished: "una página que nunca se publicó",
    channel: "un canal. El que contesta es 78.5",
    unknown: "una página que este sitio nunca guardó",
  },
};

const COPY: Record<
  Lang,
  {
    kickerLost: string;
    kickerHome: string;
    titleLost: string;
    titleHome: string;
    explainLost: string;
    explainHome: string;
    asked: string;
    think: string;
    home: string;
    missing: string;
    tune: string;
    book: string;
    note: string;
    placeholder: string;
    leave: string;
    soundOff: string;
    soundOn: string;
    empty: string;
  }
> = {
  en: {
    kickerLost: "404 · carrier lost",
    kickerHome: "On air · this address exists",
    titleLost: "The last frequency",
    titleHome: "You are still here",
    explainLost:
      "Nothing is published at this address. A later you left 78.5 open. Sound stays off until you turn it on. If you ignore the dial, the button below is the way home.",
    explainHome: "This frequency is still broadcasting. Any other address went silent.",
    asked: "You asked for",
    think: "I think you meant",
    home: "Return to the present",
    missing: "Open a missing path",
    tune: "Tune 78.5",
    book: "Guestbook of the lost",
    note: "Leave a note for the next person",
    placeholder: "A note for whoever gets lost next",
    leave: "Leave",
    soundOff: "Sound off",
    soundOn: "Sound on",
    empty: "no carrier. step the band toward 78.5.",
  },
  hi: {
    kickerLost: "404 · संकेत खो गया",
    kickerHome: "प्रसारण जारी · यह पता मौजूद है",
    titleLost: "आखिरी फ़्रीक्वेंसी",
    titleHome: "आप अभी भी यहाँ हैं",
    explainLost:
      "इस पते पर कुछ प्रकाशित नहीं है। बाद वाला आप 78.5 पर है। आवाज़ तब तक बंद है जब तक आप चालू न करें। डायल छोड़ें तो नीचे का बटन घर का रास्ता है।",
    explainHome: "यह फ़्रीक्वेंसी अभी चल रही है। बाकी पते चुप हैं।",
    asked: "आपने माँगा",
    think: "शायद आप यही चाहते थे",
    home: "वर्तमान पर लौटें",
    missing: "एक खोया पता खोलें",
    tune: "78.5 लगाएँ",
    book: "खोए लोगों की किताब",
    note: "अगले व्यक्ति के लिए नोट छोड़ें",
    placeholder: "अगले खोए हुए के लिए एक नोट",
    leave: "छोड़ें",
    soundOff: "आवाज़ बंद",
    soundOn: "आवाज़ चालू",
    empty: "कोई संकेत नहीं। 78.5 की ओर बढ़ें।",
  },
  es: {
    kickerLost: "404 · señal perdida",
    kickerHome: "Al aire · esta dirección existe",
    titleLost: "La última frecuencia",
    titleHome: "Sigues aquí",
    explainLost:
      "En esta dirección no hay nada publicado. Un tú de después dejó abierto el 78.5. El sonido sigue apagado hasta que lo enciendas. Si ignoras el dial, el botón de abajo es el camino a casa.",
    explainHome: "Esta frecuencia sigue emitiendo. Cualquier otra dirección se calló.",
    asked: "Pediste",
    think: "Creo que buscabas",
    home: "Volver al presente",
    missing: "Abrir una ruta perdida",
    tune: "Sintonizar 78.5",
    book: "Libro de los perdidos",
    note: "Deja una nota para la siguiente persona",
    placeholder: "Una nota para quien se pierda después",
    leave: "Dejar",
    soundOff: "Sonido apagado",
    soundOn: "Sonido encendido",
    empty: "sin señal. avanza hacia 78.5.",
  },
};

const NOTES_KEY = "future-frequency-notes";

function readNotes(): string[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((note): note is string => typeof note === "string").slice(0, 3);
  } catch {
    return [];
  }
}

function statusLabel(distance: number, locked: boolean) {
  if (locked) return "LOCKED";
  if (distance < 1.1) return "HIJACKED";
  if (distance < 2.6) return "INTERCEPT";
  if (distance < 5) return "HANDSHAKE";
  return "SEEKING";
}

type VoiceChain = {
  shape: WaveShaperNode;
  filter: BiquadFilterNode;
  gain: GainNode;
};

type Bed = {
  bed: HTMLAudioElement;
  voice: HTMLAudioElement;
  hit: HTMLAudioElement;
  hail: HTMLAudioElement;
  scream: HTMLAudioElement;
  timers: number[];
  ctx: AudioContext;
  voiceChain: VoiceChain;
  hailChain: VoiceChain;
  screamChain: VoiceChain;
};

function driveCurve(amount: number) {
  const samples = 1024;
  const curve = new Float32Array(samples);
  if (amount < 0.04) {
    for (let i = 0; i < samples; i++) curve[i] = (i / (samples - 1)) * 2 - 1;
    return curve;
  }
  const drive = amount * 48;
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    curve[i] = ((1 + drive) * x) / (1 + drive * Math.abs(x));
  }
  return curve;
}

function chainVoice(ctx: AudioContext, element: HTMLAudioElement): VoiceChain {
  const source = ctx.createMediaElementSource(element);
  const shape = ctx.createWaveShaper();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 7400;
  shape.curve = driveCurve(0);
  shape.oversample = "4x";
  element.volume = 1;
  source.connect(shape);
  shape.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  return { shape, filter, gain };
}

function applyTune(bed: Bed, freq: number) {
  const distance = Math.abs(freq - TARGET);
  const near = distance >= 3.2 ? 0 : 1 - distance / 3.2;
  const now = bed.ctx.currentTime;
  const level = Math.pow(near, 1.8);
  const cutoff = 280 + near * near * 7400;
  const curve = driveCurve(1 - near);
  const rate = 0.88 + near * 0.12;
  for (const chain of [bed.voiceChain, bed.hailChain, bed.screamChain]) {
    chain.gain.gain.setTargetAtTime(Math.max(level, 0.0008), now, 0.04);
    chain.filter.frequency.setTargetAtTime(cutoff, now, 0.05);
    chain.shape.curve = curve;
  }
  bed.voice.playbackRate = rate;
  bed.hail.playbackRate = rate;
  bed.scream.playbackRate = rate;
  if (bed.voice.paused && !bed.hit.loop) bed.bed.volume = 0.16 + near * 0.5;
}

function clearCall(bed: Bed) {
  for (const id of bed.timers) window.clearTimeout(id);
  bed.timers = [];
}

function burst(bed: Bed, volume: number) {
  bed.hit.volume = volume;
  bed.hit.currentTime = 0;
  void bed.hit.play();
}

function playCall(bed: Bed, onLine: (text: string) => void) {
  clearCall(bed);
  bed.hail.pause();
  bed.scream.pause();
  bed.voice.pause();
  bed.voice.currentTime = 0;
  bed.bed.volume = 0.06;
  bed.hit.loop = true;
  bed.hit.volume = 1;
  bed.hit.currentTime = 0;
  void bed.hit.play();
  onLine("— static —");
  bed.timers.push(
    window.setTimeout(() => {
      bed.hit.pause();
      bed.hit.loop = false;
      bed.bed.volume = 0.22;
      bed.voice.currentTime = 0;
      void bed.voice.play();
    }, 3000),
  );
  for (const line of SCRIPT) {
    bed.timers.push(window.setTimeout(() => onLine(line.text), (line.at + 3) * 1000));
  }
  bed.timers.push(window.setTimeout(() => burst(bed, 0.4), 49200));
  bed.timers.push(window.setTimeout(() => burst(bed, 0.85), 55400));
  bed.voice.onended = () => {
    if (bed.ctx.state === "closed") return;
    bed.bed.volume = 0.1;
    bed.scream.currentTime = 0;
    void bed.scream.play();
    onLine("LATER: Help. Channel 78.5.");
  };
  bed.scream.onended = () => {
    if (bed.ctx.state === "closed") return;
    bed.bed.volume = 0.55;
    bed.hail.loop = false;
    bed.hail.currentTime = 0;
    void bed.hail.play();
    onLine("LATER: Hello? Are you still there?");
  };
}

function stopBed(bed: Bed) {
  clearCall(bed);
  bed.bed.pause();
  bed.voice.pause();
  bed.hit.pause();
  bed.hail.pause();
  bed.scream.pause();
  void bed.ctx.close();
}

function startBed(freq: number): Bed {
  const ctx = new AudioContext();
  const voice = new Audio("/future-self.mp3");
  const hail = new Audio("/still-there.mp3");
  const scream = new Audio("/help-channel.mp3");
  const bed: Bed = {
    bed: new Audio("/radio-bed.mp3"),
    voice,
    hit: new Audio("/radio-static.mp3"),
    hail,
    scream,
    timers: [],
    ctx,
    voiceChain: chainVoice(ctx, voice),
    hailChain: chainVoice(ctx, hail),
    screamChain: chainVoice(ctx, scream),
  };
  bed.bed.loop = true;
  bed.hail.loop = false;
  bed.scream.loop = false;
  bed.hit.loop = false;
  applyTune(bed, freq);
  void ctx.resume();
  void bed.bed.play();
  return bed;
}

export function Receiver({ mode }: { mode: Mode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const reduced = useReducedMotion();
  const audio = useRef<Bed | null>(null);
  const callWaiting = useRef(false);
  const callStarted = useRef(false);
  const [panic, setPanic] = useState(false);
  const [freq, setFreq] = useState(72.2);
  const [muted, setMuted] = useState(true);
  const [heard, setHeard] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [pokes, setPokes] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const inputId = useId();
  const shown = freq.toFixed(1);
  const distance = Math.abs(freq - TARGET);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "hi" ? "hi" : lang === "es" ? "es" : "en";
  }, [lang]);

  useEffect(() => {
    const start = window.setTimeout(() => setPanic(true), 5000);
    const end = window.setTimeout(() => setPanic(false), 7800);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(end);
    };
  }, []);

  useEffect(() => {
    if (mode !== "lost") return;
    setNotes(readNotes());
  }, [mode]);

  function pushLine(text: string) {
    setHeard((prev) => (prev.includes(text) ? prev : [...prev, text]));
  }

  function beginCall(bed: Bed | null) {
    if (callStarted.current) return;
    callStarted.current = true;
    setLocked(true);
    if (!bed) {
      callWaiting.current = true;
      setHeard(SCRIPT.map((line) => line.text));
      return;
    }
    playCall(bed, pushLine);
  }

  useEffect(() => {
    if (Math.abs(freq - TARGET) >= 0.15) return;
    beginCall(audio.current);
  }, [freq]);

  useEffect(() => {
    if (reduced || locked) {
      setGlitch(false);
      return;
    }
    const id = window.setInterval(() => {
      setGlitch(true);
      window.setTimeout(() => setGlitch(false), 90);
    }, 1400);
    return () => window.clearInterval(id);
  }, [reduced, locked]);

  useEffect(() => {
    const bed = audio.current;
    if (!bed) return;
    applyTune(bed, freq);
  }, [freq]);

  useEffect(() => {
    return () => {
      const bed = audio.current;
      if (!bed) return;
      clearCall(bed);
      stopBed(bed);
    };
  }, []);

  function tune(next: number) {
    setFreq(clampFreq(next));
  }

  function toggleSound() {
    if (!muted) {
      const bed = audio.current;
      if (bed) {
        stopBed(bed);
      }
      audio.current = null;
      setMuted(true);
      return;
    }
    const next = startBed(freq);
    audio.current = next;
    if (callWaiting.current || Math.abs(freq - TARGET) < 0.15) {
      callWaiting.current = false;
      callStarted.current = false;
      beginCall(next);
    }
    setMuted(false);
  }

  function leaveNote(event: FormEvent) {
    event.preventDefault();
    const note = draft.trim().slice(0, 140);
    if (!note) return;
    const next = [note, ...notes].slice(0, 3);
    setNotes(next);
    setDraft("");
    localStorage.setItem(NOTES_KEY, JSON.stringify(next));
  }

  const lost = mode === "lost";
  const text = COPY[lang];
  const intent = intentOf(pathname);
  const meant = MEANT[lang][intent];
  const heardPath = humanPath(pathname);

  return (
    <main className={panic ? "station is-panic" : "station"}>
      <section className="station-copy">
        <div className="langs" role="group" aria-label="Language">
          {(
            [
              ["en", "EN"],
              ["hi", "हि"],
              ["es", "ES"],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="kicker">{lost ? text.kickerLost : text.kickerHome}</p>
        <h1>{lost ? text.titleLost : text.titleHome}</h1>
        <p className="explain">{lost ? text.explainLost : text.explainHome}</p>
        {lost ? (
          <p className="path">
            {text.asked} “{heardPath}”. {text.think} {meant}.
          </p>
        ) : null}
        <div className="offer">
          {lost ? (
            <a className="escape" href="/">
              {text.home}
            </a>
          ) : (
            <a className="escape" href="/this-does-not-exist">
              {text.missing}
            </a>
          )}
          {lost && intent === "channel" ? (
            <button type="button" className="escape ghost" onClick={() => tune(TARGET)}>
              {text.tune}
            </button>
          ) : null}
        </div>
        {lost ? (
          <section className="book">
            <h2>{text.book}</h2>
            <form onSubmit={leaveNote}>
              <label className="sr-only" htmlFor={inputId}>
                {text.note}
              </label>
              <input
                id={inputId}
                maxLength={140}
                value={draft}
                placeholder={text.placeholder}
                onChange={(event) => setDraft(event.target.value)}
              />
              <button type="submit">{text.leave}</button>
            </form>
            <ul className="notes">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </section>

      <section className="station-set" aria-label="Digital receiver">
        <div className={`terminal${glitch ? " is-glitch" : ""}${locked ? " is-locked" : ""}`}>
          <p className="term-bar">
            <span>RX-04 // UNAUTHORIZED</span>
            <button
              type="button"
              className="rx"
              onClick={() => setPokes((count) => count + 1)}
            >
              RX
            </button>
          </p>
          <p className="freq" aria-hidden="true">
            {panic ? "HELP" : glitch ? corrupt(shown) : shown}
            <small>{panic ? "BREACH" : "MHz"}</small>
          </p>
          <p className="term-status">
            <span>{panic ? "INTRUSION" : statusLabel(distance, locked)}</span>
            <span>{panic ? "help / help" : locked ? "root@later" : "uid unknown"}</span>
          </p>
          <label className="fader">
            <span className="sr-only">Tuning frequency</span>
            <input
              type="range"
              min={MIN}
              max={MAX}
              step={0.1}
              value={freq}
              aria-valuetext={`${shown} megahertz`}
              onChange={(event) => tune(Number(event.target.value))}
            />
          </label>
          <div className="stepper">
            <button type="button" onClick={() => tune(freq - 1)}>
              −1
            </button>
            <button type="button" onClick={() => tune(freq - 0.1)}>
              −0.1
            </button>
            <button type="button" onClick={() => tune(freq + 0.1)}>
              +0.1
            </button>
            <button type="button" onClick={() => tune(freq + 1)}>
              +1
            </button>
          </div>
        </div>
        <div className="presets">
          <button type="button" onClick={() => tune(72)}>
            Static
          </button>
          <button type="button" onClick={() => tune(76.4)}>
            Near
          </button>
          <button type="button" aria-pressed={locked} onClick={() => tune(TARGET)}>
            78.5
          </button>
        </div>
        <ul className="log" aria-live="polite">
          {heard.length === 0 ? (
            <li>{"> "}{text.empty}</li>
          ) : (
            heard.map((text) => (
              <li key={text} className={text.includes("I heard you") ? "locked" : undefined}>
                {"> "}
                {text}
              </li>
            ))
          )}
        </ul>
        {pokes >= 3 ? (
          <p className="secret">I heard you looking. I already knew you would.</p>
        ) : null}
      </section>

      <button type="button" className="mute" onClick={toggleSound} aria-pressed={!muted}>
        {muted ? text.soundOff : text.soundOn}
      </button>
    </main>
  );
}
