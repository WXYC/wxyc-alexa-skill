const test = require('node:test');
const assert = require('node:assert/strict');

const { handler } = require('../index');

const STREAM_URL = 'https://audio-mp3.ibiblio.org/wxyc.mp3';

function envelope(request) {
  return {
    version: '1.0',
    session: {
      new: true,
      sessionId: 'amzn1.echo-api.session.test',
      application: { applicationId: 'amzn1.ask.skill.test' },
      user: { userId: 'amzn1.ask.account.test' },
    },
    context: {
      System: {
        application: { applicationId: 'amzn1.ask.skill.test' },
        user: { userId: 'amzn1.ask.account.test' },
        device: {
          deviceId: 'amzn1.ask.device.test',
          supportedInterfaces: { AudioPlayer: {} },
        },
        apiEndpoint: 'https://api.amazonalexa.com',
      },
      AudioPlayer: { playerActivity: 'IDLE' },
    },
    request,
  };
}

function launchRequest() {
  return envelope({
    type: 'LaunchRequest',
    requestId: 'amzn1.echo-api.request.test',
    timestamp: new Date().toISOString(),
    locale: 'en-US',
  });
}

function intentRequest(name) {
  return envelope({
    type: 'IntentRequest',
    requestId: 'amzn1.echo-api.request.test',
    timestamp: new Date().toISOString(),
    locale: 'en-US',
    intent: { name, confirmationStatus: 'NONE' },
  });
}

function audioPlayerRequest(type) {
  return envelope({
    type,
    requestId: 'amzn1.echo-api.request.test',
    timestamp: new Date().toISOString(),
    locale: 'en-US',
    token: 'wxyc-live-stream',
    offsetInMilliseconds: 0,
  });
}

function invoke(event) {
  return new Promise((resolve, reject) => {
    handler(event, {}, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

test('LaunchRequest emits a Play directive with the WXYC stream URL', async () => {
  const result = await invoke(launchRequest());
  const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Play');
  assert.ok(directive, 'expected an AudioPlayer.Play directive');
  assert.equal(directive.playBehavior, 'REPLACE_ALL');
  assert.equal(directive.audioItem.stream.url, STREAM_URL);
  assert.equal(directive.audioItem.stream.token, 'wxyc-live-stream');
  assert.equal(directive.audioItem.stream.offsetInMilliseconds, 0);
});

test('PlayStreamIntent emits a Play directive without a spoken intro', async () => {
  const result = await invoke(intentRequest('PlayStreamIntent'));
  const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Play');
  assert.ok(directive);
  assert.equal(directive.audioItem.stream.url, STREAM_URL);
  assert.equal(result.response.outputSpeech, undefined);
});

test('AMAZON.ResumeIntent restarts the stream', async () => {
  const result = await invoke(intentRequest('AMAZON.ResumeIntent'));
  const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Play');
  assert.ok(directive);
  assert.equal(directive.audioItem.stream.url, STREAM_URL);
});

test('AMAZON.StartOverIntent restarts the stream', async () => {
  const result = await invoke(intentRequest('AMAZON.StartOverIntent'));
  const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Play');
  assert.ok(directive);
  assert.equal(directive.audioItem.stream.url, STREAM_URL);
});

for (const name of ['AMAZON.PauseIntent', 'AMAZON.StopIntent', 'AMAZON.CancelIntent']) {
  test(`${name} emits a Stop directive`, async () => {
    const result = await invoke(intentRequest(name));
    const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Stop');
    assert.ok(directive, `expected AudioPlayer.Stop for ${name}`);
  });
}

for (const name of ['AMAZON.NextIntent', 'AMAZON.PreviousIntent', 'AMAZON.LoopOnIntent']) {
  test(`${name} responds with the live-broadcast message and no directive`, async () => {
    const result = await invoke(intentRequest(name));
    assert.ok(result.response.outputSpeech.ssml.includes('live broadcast'));
    assert.deepEqual(result.response.directives ?? [], []);
  });
}

test('AMAZON.HelpIntent provides help text and a reprompt', async () => {
  const result = await invoke(intentRequest('AMAZON.HelpIntent'));
  assert.ok(result.response.outputSpeech.ssml.toLowerCase().includes('play'));
  assert.ok(result.response.reprompt.outputSpeech.ssml.toLowerCase().includes('play'));
});

test('AudioPlayer.PlaybackStarted returns an empty response', async () => {
  const result = await invoke(audioPlayerRequest('AudioPlayer.PlaybackStarted'));
  assert.deepEqual(result.response.directives ?? [], []);
  assert.equal(result.response.outputSpeech, undefined);
});

test('PlaybackController.PlayCommandIssued restarts the stream', async () => {
  const result = await invoke(envelope({
    type: 'PlaybackController.PlayCommandIssued',
    requestId: 'amzn1.echo-api.request.test',
    timestamp: new Date().toISOString(),
    locale: 'en-US',
  }));
  const directive = result.response.directives.find((d) => d.type === 'AudioPlayer.Play');
  assert.ok(directive);
  assert.equal(directive.audioItem.stream.url, STREAM_URL);
});
