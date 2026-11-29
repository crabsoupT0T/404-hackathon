# Future Frequency

A 404 page for the haX.baby 404 hackathon. A missing URL is a dead station. Tune to **78.5** and a later you answers. The way home stays on screen.

## Run

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:8080/this-does-not-exist`. The document status is **404**. `/` is 200.

```bash
curl -I http://127.0.0.1:8080/this-does-not-exist
curl -I http://127.0.0.1:8080/a/b/c
```

## What to try

- **EN / हि / ES** rewrites the way home. The call itself stays in English.
- The broken path is guessed (contact, about, a number, or unknown) and offered as a working route.
- Sound starts off. The mute button is always visible. Static loops. The voice fades and distorts if you leave 78.5.
- Guestbook notes stay in this browser for the next person on this machine.
- Click **RX** three times.
- After one online visit, the service worker keeps a 404 shell for when the network drops.

## Credits and AI

- Design and interaction built with Grok (xAI) during the sprint.
- Voice: ElevenLabs, voice “Roger — Laid-Back, Casual, Resonant”.
- Radio bed and static: ElevenLabs sound effects, cinematic analog and distorted radio.
- Type: Instrument Serif and IBM Plex Mono (Google Fonts).
- No other people, brands, or found photographs.
