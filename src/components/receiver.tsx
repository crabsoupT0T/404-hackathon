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
  timers: number[];
  ctx: AudioContext;
  voiceChain: VoiceChain;
  hailChain: VoiceChain;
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
  for (const chain of [bed.voiceChain, bed.hailChain]) {
    chain.gain.gain.setTargetAtTime(Math.max(level, 0.0008), now, 0.04);
    chain.filter.frequency.setTargetAtTime(cutoff, now, 0.05);
    chain.shape.curve = curve;
  }
  bed.voice.playbackRate = rate;
  bed.hail.playbackRate = rate;
  if (bed.voice.paused) bed.bed.volume = 0.16 + near * 0.5;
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
  bed.bed.volume = 0.22;
  bed.voice.currentTime = 0;
  void bed.voice.play();
  for (const line of SCRIPT) {
    bed.timers.push(window.setTimeout(() => onLine(line.text), line.at * 1000));
  }
  bed.timers.push(window.setTimeout(() => burst(bed, 0.4), 46200));
  bed.timers.push(window.setTimeout(() => burst(bed, 0.85), 52400));
  bed.voice.onended = () => {
    bed.bed.volume = 0.55;
    bed.hail.currentTime = 0;
    void bed.hail.play();
  };
}

function stopBed(bed: Bed) {
  clearCall(bed);
  bed.bed.pause();
  bed.voice.pause();
  bed.hit.pause();
  bed.hail.pause();
  void bed.ctx.close();
}

function startBed(freq: number): Bed {
  const ctx = new AudioContext();
  const voice = new Audio("/future-self.mp3");
  const hail = new Audio("/still-there.mp3");
  const bed: Bed = {
    bed: new Audio("/radio-bed.mp3"),
    voice,
    hit: new Audio("/radio-static.mp3"),
    hail,
    timers: [],
    ctx,
    voiceChain: chainVoice(ctx, voice),
    hailChain: chainVoice(ctx, hail),
  };
  bed.bed.loop = true;
  bed.hail.loop = true;
  bed.hit.loop = false;
  applyTune(bed, freq);
  void ctx.resume();
  void bed.bed.play();
  void bed.hail.play();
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
  const inputId = useId();
  const shown = freq.toFixed(1);
  const distance = Math.abs(freq - TARGET);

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

  return (
    <main className={panic ? "station is-panic" : "station"}>
      <section className="station-copy">
        <p className="kicker">{lost ? "404 · carrier lost" : "On air · this address exists"}</p>
        <h1>{lost ? "The last frequency" : "You are still here"}</h1>
        <p className="explain">
          {lost ? (
            <>
              Nothing is published at this address. The page is missing, and a later version of you
              left one band open. Step the readout toward <strong>78.5</strong>. Turn sound on:
              the analog set stays on, and he keeps asking if you are still there until you lock. If you ignore the
              terminal, the way home is the button below.
            </>
          ) : (
            <>
              This frequency is still broadcasting. Any other address went silent. Step the band
              anyway, or open a missing path and let the signal hijack the screen.
            </>
          )}
        </p>
        {lost ? (
          <p className="path">
            You asked for “{humanPath(pathname)}”. That hour was never scheduled.
          </p>
        ) : null}
        <div>
          {lost ? (
            <a className="escape" href="/">
              Return to the present
            </a>
          ) : (
            <a className="escape" href="/this-does-not-exist">
              Open a missing path
            </a>
          )}
        </div>
        {lost ? (
          <section className="book">
            <h2>Notes from the lost</h2>
            <form onSubmit={leaveNote}>
              <label className="sr-only" htmlFor={inputId}>
                Leave a note for the next person
              </label>
              <input
                id={inputId}
                maxLength={140}
                value={draft}
                placeholder="A note for whoever gets lost next"
                onChange={(event) => setDraft(event.target.value)}
              />
              <button type="submit">Leave</button>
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
              onClick={() => {
                if (locked) setPokes((count) => count + 1);
              }}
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
            <li>{"> no carrier. step the band toward 78.5."}</li>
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
        {muted ? "Sound off" : "Sound on"}
      </button>
    </main>
  );
}
