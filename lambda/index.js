const Alexa = require('ask-sdk-core');

const STREAM_URL = 'https://audio-mp3.ibiblio.org/wxyc.mp3';
const STATION_NAME = 'WXYC';
const STATION_LONG_NAME = 'WXYC 89.3 FM';
const STATION_TAGLINE = 'freeform student radio from UNC Chapel Hill';
const STREAM_TOKEN = 'wxyc-live-stream';

const ART_URL = 'https://wxyc.org/logo-512.png';
const BACKGROUND_URL = 'https://wxyc.org/logo-1200.png';

function playStream(handlerInput, { speakIntro = true } = {}) {
  const builder = handlerInput.responseBuilder.addAudioPlayerPlayDirective(
    'REPLACE_ALL',
    STREAM_URL,
    STREAM_TOKEN,
    0,
    null,
    {
      title: STATION_LONG_NAME,
      subtitle: STATION_TAGLINE,
      art: { sources: [{ url: ART_URL }] },
      backgroundImage: { sources: [{ url: BACKGROUND_URL }] },
    },
  );

  if (speakIntro) {
    builder.speak(`Now playing ${STATION_LONG_NAME}, ${STATION_TAGLINE}.`);
  }

  return builder.getResponse();
}

const LaunchRequestHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
  },
  handle(handlerInput) {
    return playStream(handlerInput);
  },
};

const PlayStreamIntentHandler = {
  canHandle(handlerInput) {
    if (Alexa.getRequestType(handlerInput.requestEnvelope) !== 'IntentRequest') return false;
    const name = Alexa.getIntentName(handlerInput.requestEnvelope);
    return name === 'PlayStreamIntent'
      || name === 'AMAZON.ResumeIntent'
      || name === 'AMAZON.StartOverIntent';
  },
  handle(handlerInput) {
    return playStream(handlerInput, { speakIntro: false });
  },
};

const StopHandler = {
  canHandle(handlerInput) {
    if (Alexa.getRequestType(handlerInput.requestEnvelope) !== 'IntentRequest') return false;
    const name = Alexa.getIntentName(handlerInput.requestEnvelope);
    return name === 'AMAZON.PauseIntent'
      || name === 'AMAZON.StopIntent'
      || name === 'AMAZON.CancelIntent';
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder.addAudioPlayerStopDirective().getResponse();
  },
};

const UnsupportedNavigationHandler = {
  canHandle(handlerInput) {
    if (Alexa.getRequestType(handlerInput.requestEnvelope) !== 'IntentRequest') return false;
    const name = Alexa.getIntentName(handlerInput.requestEnvelope);
    return [
      'AMAZON.LoopOnIntent',
      'AMAZON.LoopOffIntent',
      'AMAZON.NextIntent',
      'AMAZON.PreviousIntent',
      'AMAZON.RepeatIntent',
      'AMAZON.ShuffleOnIntent',
      'AMAZON.ShuffleOffIntent',
    ].includes(name);
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder
      .speak(`${STATION_NAME} is a live broadcast, so track navigation isn't available.`)
      .getResponse();
  },
};

const HelpHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.HelpIntent';
  },
  handle(handlerInput) {
    const speech = `To listen to ${STATION_LONG_NAME}, say: Alexa, play ${STATION_NAME}. To stop, say: Alexa, stop.`;
    return handlerInput.responseBuilder
      .speak(speech)
      .reprompt(`Say "play ${STATION_NAME}" to start the stream.`)
      .getResponse();
  },
};

const FallbackHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.FallbackIntent';
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder
      .speak(`Sorry, I didn't catch that. Say: play ${STATION_NAME}, to start the stream.`)
      .reprompt(`Say "play ${STATION_NAME}" to start the stream.`)
      .getResponse();
  },
};

const AudioPlayerEventHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope).startsWith('AudioPlayer.');
  },
  handle(handlerInput) {
    const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
    if (requestType === 'AudioPlayer.PlaybackFailed') {
      console.error('Playback failed:', JSON.stringify(handlerInput.requestEnvelope.request));
    }
    return handlerInput.responseBuilder.getResponse();
  },
};

const PlaybackControllerHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope).startsWith('PlaybackController.');
  },
  handle(handlerInput) {
    const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
    if (requestType === 'PlaybackController.PlayCommandIssued') {
      return playStream(handlerInput, { speakIntro: false });
    }
    if (requestType === 'PlaybackController.PauseCommandIssued') {
      return handlerInput.responseBuilder.addAudioPlayerStopDirective().getResponse();
    }
    return handlerInput.responseBuilder.getResponse();
  },
};

const SystemExceptionHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'System.ExceptionEncountered';
  },
  handle(handlerInput) {
    console.error('System exception:', JSON.stringify(handlerInput.requestEnvelope.request));
    return handlerInput.responseBuilder.getResponse();
  },
};

const SessionEndedHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'SessionEndedRequest';
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder.getResponse();
  },
};

const ErrorHandler = {
  canHandle() {
    return true;
  },
  handle(handlerInput, error) {
    console.error('Unhandled error:', error);
    return handlerInput.responseBuilder
      .speak(`Sorry, there was a problem starting ${STATION_NAME}. Please try again.`)
      .getResponse();
  },
};

exports.handler = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    LaunchRequestHandler,
    PlayStreamIntentHandler,
    StopHandler,
    UnsupportedNavigationHandler,
    HelpHandler,
    FallbackHandler,
    AudioPlayerEventHandler,
    PlaybackControllerHandler,
    SystemExceptionHandler,
    SessionEndedHandler,
  )
  .addErrorHandlers(ErrorHandler)
  .lambda();
