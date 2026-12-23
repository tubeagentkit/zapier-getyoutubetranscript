// Live tests against the real API (or a dev server via GYT_BASE_URL). Run with GYT_API_KEY set; skipped otherwise.
const zapier = require('zapier-platform-core');
const App = require('../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

const key = process.env.GYT_API_KEY;
const run = key ? test : test.skip;
const authData = { api_key: key };
const action = App.creates.get_transcript.operation;

run('auth test returns the plan', async () => {
  const result = await appTester(App.authentication.test, { authData });
  expect(result.plan).toBeTruthy();
});

run('bad key asks to reconnect', async () => {
  await expect(appTester(App.authentication.test, { authData: { api_key: 'sk_live_wrong' } })).rejects.toThrow(/invalid|revoked/i);
});

run('a YouTube link returns its captions at once', async () => {
  const r = await appTester(action.perform, { authData, inputData: { link: 'https://youtu.be/jNQXAC9IVRw' } });
  expect(r.source).toBe('youtube');
  expect(r.status).toBe('done');
  expect(r.video_id).toBe('jNQXAC9IVRw');
  expect(r.text.length).toBeGreaterThan(20);
  expect(r.credits_charged).toBe(1);
});

// The test harness's callback address is Zapier's staging echo server, which the API refuses on purpose (it only calls
// hooks.zapier.com). That refusal proves the step reached /files/transcribe with a callback attached.
run('a file link starts a speech-to-text job with a callback', async () => {
  await expect(appTester(action.perform, { authData, inputData: { link: 'https://example.com/episode.mp3' } })).rejects.toThrow(/Zapier callback address/);
});

run('neither link nor file asks for one', async () => {
  await expect(appTester(action.perform, { authData, inputData: {} })).rejects.toThrow(/link or map a file/);
});

test('resume maps a finished record', async () => {
  const record = { transcript_id: 'abc', status: 'done', title: 'Call', language: 'en', duration_seconds: 61, credits_charged: 6, text: 'Hello.', finished_at: '2026-12-23T07:00:00.000Z', error: null };
  const r = await appTester(action.performResume, { authData, cleanedRequest: record });
  expect(r).toMatchObject({ id: 'abc', status: 'done', source: 'file', text: 'Hello.', credits_charged: 6 });
});

test('resume turns a failed record into a step error', async () => {
  const record = { transcript_id: 'abc', status: 'failed', error: { code: 'NO_SPEECH', message: 'No speech was found in this recording. You were not charged.' } };
  await expect(appTester(action.performResume, { authData, cleanedRequest: record })).rejects.toThrow(/No speech was found/);
});

run('transcript ready lists finished transcripts with text', async () => {
  const items = await appTester(App.triggers.transcript_ready.operation.perform, { authData });
  expect(Array.isArray(items)).toBe(true);
  for (const item of items) {
    expect(item.id).toBeTruthy();
    expect(typeof item.text).toBe('string');
  }
});
