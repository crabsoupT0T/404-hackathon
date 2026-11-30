# Future Frequency

haX.baby 404 Hackathon, Transmission #002. Solo. World: Haunted / “The Last Transmission,” bent into a call from a later you.

A missing URL is a station that went quiet. **78.5** is the last frequency that still answers. The page you typed does not exist. The way home does.

## Shipping check

| Item | Status |
|---|---|
| Public live site URL | https://404-hackathon-sigma.vercel.app/ returns **200**. |
| Verified HTTP 404 on that same host | `https://404-hackathon-sigma.vercel.app/this-does-not-exist` and `https://404-hackathon-sigma.vercel.app/a/b/c` both return **404**. |
| Public repository + runnable README | [github.com/crabsoupT0T/404-hackathon](https://github.com/crabsoupT0T/404-hackathon) |
| Short project story | Below. |
| Honest AI disclosure and asset credits | Below. |
| 60-second walkthrough | Optional. Shot list at the bottom. |

Checked on the live host:

```bash
curl -I https://404-hackathon-sigma.vercel.app/
curl -I https://404-hackathon-sigma.vercel.app/this-does-not-exist
curl -I https://404-hackathon-sigma.vercel.app/a/b/c
```

`/` is **HTTP/2 200**. The other two are **HTTP/2 404**. Real files (`/favicon.svg`, the mp3s) stay **200**.

## Project story

The lost destination is not a monster and not a broken game page. It is a frequency your later self kept open because the address you typed was never going to exist. You lock **78.5**. Three seconds of static, then he tells you to stop waiting to be saved by a future you. A scream cuts in, and the call comes back to “are you still there.” Slide off the frequency and his voice fades and distorts, like a station you are leaving. The home button never hides.

Built solo in the sprint as one receiver: a digital dial, a looping analog bed, and that call.

## Stack and 404 routing

TanStack Start, React, Vite, Nitro. Target host is Vercel (`vercel.json`).

- `src/routes/index.tsx` is the only real page. It returns **200**.
- `src/routes/$.tsx` is the splat for every other path, including nested ones. The loader throws `notFound()`, so the document status is **404** and the lost receiver renders.
- Files in `public/` are real assets and are not caught by that route.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:8080/this-does-not-exist`.

```bash
curl -I http://127.0.0.1:8080/
curl -I http://127.0.0.1:8080/this-does-not-exist
curl -I http://127.0.0.1:8080/a/b/c
```

## What a judge can do

- **EN / हि / ES** rewrites the way home. The call stays in English.
- A broken path is guessed (contact, about, a number, or unknown) and offered a working route.
- Sound starts off. Until **78.5**, only the quiet bed plays. On that lock, three seconds of heavy static, then the dialogue, then a scream, then “are you still there.”
- Leaving **78.5** while he is talking fades and distorts the voice.
- Guestbook notes stay in this browser for the next person on this machine.
- Click **RX** three times.
- After one online visit, the service worker keeps a 404 shell for when the network drops.

## Honest AI disclosure and asset credits

| Tool | What it did |
|---|---|
| [ElevenLabs Text to Speech](https://elevenlabs.io/app/speech-synthesis/text-to-speech) | The spoken dialogues. Voice: Roger — Laid-Back, Casual, Resonant. |
| [ElevenLabs Sound Effects](https://elevenlabs.io/app/sound-effects) | The looping analog bed and the distorted radio static. |
| ChatGPT | Wrote the spoken dialogue. ElevenLabs only performed it. |
| Grok (xAI) | The receiver, 404 routing, and this README. |

Other credits:

- TanStack Start, React, and Vite.
- Instrument Serif and IBM Plex Mono, via Google Fonts.
- No found photographs, no one else’s voice, no third-party brand art.

## Optional 60-second walkthrough

1. Open a missing URL. Show the Network panel: document status **404**.
2. Tab to **Return to the present**, then back.
3. Turn sound on. Drag the dial off **78.5** so the voice breaks up, then lock it again.
4. Switch to **हि** and show the same home button.
5. Click **RX** three times.
