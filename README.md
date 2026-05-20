# wxyc-alexa-skill

Custom Alexa skill that streams WXYC 89.3 FM, the freeform student radio station at UNC Chapel Hill.

Once installed, listeners can say:

- *"Alexa, play W X Y C Radio"* — start the live stream
- *"Alexa, stop"* / *"Alexa, pause"* — stop playback
- *"Alexa, resume"* — restart the stream

The skill points the Alexa AudioPlayer interface at the canonical Icecast feed `https://audio-mp3.ibiblio.org/wxyc.mp3` — the same stream the wxyc.org website, dj-site, and iOS app use. Track navigation (next/previous/shuffle/loop) is acknowledged but no-op because the stream is live.

## Layout

```
.
├── lambda/                       # Node 20 Lambda using the ASK SDK v2
│   ├── index.js                  # Request handlers
│   ├── package.json
│   └── tests/handler.test.js     # node:test suite, no network
├── skill-package/                # ASK CLI v2 package
│   ├── skill.json                # Manifest (publishing info, interfaces, privacy/terms URLs)
│   ├── interactionModels/custom/en-US.json
│   └── assets/images/            # 108×108 + 512×512 PNG icons (not yet committed)
├── ask-resources.json            # ASK CLI deployment config (lambda-deployer, us-east-1)
└── .github/workflows/ci.yml      # PR lint + test
```

## Local development

```sh
cd lambda
npm install
npm test                          # node --test, 13 cases, no network
```

The tests synthesize request envelopes and assert that the right `AudioPlayer.Play` / `AudioPlayer.Stop` directives come back. They don't talk to the live stream — that's verified manually via the Alexa simulator.

### Verify the stream is up

```sh
curl -s --max-time 4 -o /dev/null -w "HTTP %{http_code} | %{content_type}\n" \
  https://audio-mp3.ibiblio.org/wxyc.mp3
```

Expect `HTTP 200 | audio/mpeg`. Icecast does not respond to `HEAD`, so a real `GET` (with a short timeout) is the smoke test.

## Deploy

Uses the ASK CLI v2. One-time setup:

```sh
npm install -g ask-cli
ask configure                     # logs in to your AWS + Amazon Developer accounts
```

Then from this directory:

```sh
ask deploy                        # uploads manifest + interaction model + Lambda code
ask dialog --locale en-US         # interactive simulator
```

The Lambda lives in your own AWS account (`us-east-1` per `ask-resources.json`) — Amazon's certification only cares that the endpoint responds within 8s.

## Publishing to the Skills Store

1. **Icon assets** — add 108×108 (`en-US_smallIcon.png`) and 512×512 (`en-US_largeIcon.png`) PNG icons under `skill-package/assets/images/`. Amazon rejects icons with text that isn't the station name and rejects transparent backgrounds. The WXYC station logo on a solid background works.
2. **Privacy + terms URLs** — `skill.json` references `https://wxyc.org/privacy` and `https://wxyc.org/terms`. Confirm both pages exist and load over HTTPS before submitting; cert will block on a 404.
3. **Distribution countries** — currently US/CA/GB/AU/IE/NZ. The Icecast feed is global, so adding more locales is just a manifest change.
4. **Submit** — `ask smapi submit-skill-for-certification --skill-id <id>` or use the Alexa developer console UI.

Cert turnaround is typically 1–3 business days. Expect at least one round of "please clarify the example phrase" feedback on the first submission of any music skill.

## Why "W X Y C Radio" as the invocation name

Alexa requires invocation names to be all-lowercase and recommends multi-word names. For four-letter callsigns, the spec calls for spelling them with spaces (`w x y c`) so the NLU treats each letter as a token. Saying *"Alexa, play WXYC Radio"* maps to that invocation cleanly. Saying *"Alexa, play double-you ex why see radio"* also works because Alexa normalizes both forms.

## Cross-references

- Stream URL provenance: `website/components/audioplayers/AudioPlayerStream.js`, `dj-site/src/widgets/NowPlaying/index.tsx`, `wxyc-ios-64` `RadioStation.swift` — all four use `https://audio-mp3.ibiblio.org/wxyc.mp3`.
- The HLS feed `https://hls.wxyc.org/live/live.m3u8` (used by iOS) is also Alexa-compatible if the Icecast stream ever needs to be replaced; flip `STREAM_URL` in `lambda/index.js` and the manifest's `testingInstructions`.
- WXYC org overview: `../CLAUDE.md`.
