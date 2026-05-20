# wxyc-alexa-skill

Custom Alexa skill exposing WXYC 89.3 FM's Icecast stream through the Alexa AudioPlayer interface. Published to the Skills Store under "WXYC Radio".

See [`README.md`](./README.md) for layout, local dev, and the publishing checklist. This file captures the things a future agent would otherwise have to discover by reading source.

## Invariants

- **Stream URL is `https://audio-mp3.ibiblio.org/wxyc.mp3`.** This URL is mirrored across `website`, `dj-site`, and `wxyc-ios-64`. If WXYC ever moves off Icecast, change it in *all four places* — there is no shared config. The HLS feed at `https://hls.wxyc.org/live/live.m3u8` (used by iOS) is the next-best Alexa-compatible fallback.
- **Invocation name is `w x y c radio` (lowercase, space-separated letters).** This is the published Alexa convention for callsign invocations; do not "fix" it. Saying *"Alexa, play WXYC Radio"* maps to it.
- **Skill category is `MUSIC_AND_AUDIO` and the AUDIO_PLAYER interface is declared.** Removing either breaks playback at certification time.
- **Track navigation intents (Next/Previous/Loop/Shuffle/Repeat) are no-ops by design.** WXYC is a live broadcast, so honoring them would be lying. The handler responds with a spoken message instead.

## Cert / publishing gotchas

- **Icecast doesn't answer `HEAD`.** The Alexa cert team probes the stream URL automatically; if a reviewer manually `curl -I`s it they'll see a 400. The skill description and `testingInstructions` in `skill.json` call this out — keep that note current.
- **Privacy policy URL must load HTTPS, 200.** `skill.json` references `https://wxyc.org/privacy` (currently live). A `termsOfUseUrl` field is intentionally omitted because `wxyc.org/terms` does not exist; if WXYC ever publishes a terms-of-use page, add the field back to `skill.json` then.
- **Icon assets must be opaque.** Amazon rejects transparent-background icons. The `assets/images/` directory expects `en-US_smallIcon.png` (108×108) and `en-US_largeIcon.png` (512×512). Not yet committed — see README task list.
- **Example phrases must literally work.** The three phrases in `publishingInformation.examplePhrases` are tested verbatim by the cert team. Don't add ones that only work in some session states.

## Why no streaming-availability check on launch

The skill streams a single fixed URL. There is no per-request library lookup, no LML call, no auth — the Lambda is pure request → directive. If you find yourself wanting to add an HTTP fetch in the handler, stop and re-read `lambda/index.js`: it's deliberately short.

If WXYC ever wants song-now-playing metadata in the Alexa app card, the source would be the dj-site flowsheet feed (`api.wxyc.org/flowsheet`), not the Icecast stream. Adding that requires a `LATEST` poll in the AudioPlayer.PlaybackNearlyFinished handler and a token refresh strategy — non-trivial and not currently planned.

## Tests

- `lambda/tests/handler.test.js` uses `node:test` with synthesized request envelopes — no network, no SDK mocks. Covers Launch, PlayStream, Resume, StartOver, Pause/Stop/Cancel, Next/Previous/Loop (no-op), Help, PlaybackStarted, and PlaybackController.PlayCommandIssued.
- Run with `cd lambda && npm test`.
- These tests verify the *handler shape* (directive type, stream URL, token, playBehavior). They don't verify that Icecast is up — for that, the README has a `curl` recipe.

## Deployment

- ASK CLI v2 via `ask deploy` (uses `ask-resources.json`, `lambda-deployer`, region `us-east-1`).
- The Lambda lives in the developer's own AWS account — there is no WXYC-org AWS deployment of this skill. If publishing under the WXYC Amazon Developer org account, the AWS account hosting the Lambda must be linked to that developer account, not Jake's personal one.

## Cross-references

- WXYC org map: [`../CLAUDE.md`](../CLAUDE.md).
- Stream URL canonical refs:
  - `website/components/audioplayers/AudioPlayerStream.js`
  - `dj-site/src/widgets/NowPlaying/index.tsx`
  - `wxyc-ios-64/Shared/Core/Sources/Core/Models and Services/RadioStation.swift`
