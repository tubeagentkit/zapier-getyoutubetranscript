const { version } = require('./package.json');
const { version: platformVersion } = require('zapier-platform-core');
const authentication = require('./authentication');
const { addAuthHeader, handleErrors } = require('./api');
const transcript = require('./creates/transcript');
const transcriptReady = require('./triggers/transcriptReady');

module.exports = {
  version,
  platformVersion,
  authentication,
  // Inputs are passed through as typed; each action already trims and omits empty values itself.
  flags: { cleanInputData: false },
  beforeRequest: [addAuthHeader],
  afterResponse: [handleErrors],
  triggers: { [transcriptReady.key]: transcriptReady },
  searches: {},
  creates: {
    [transcript.key]: transcript,
  },
};
