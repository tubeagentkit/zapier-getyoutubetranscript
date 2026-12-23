const { BASE_URL } = require('../api');

// Same rule as the server (app/lib/mediaTranscript/download.ts): these links go to the captions endpoint, not speech-to-text.
const YOUTUBE_HOST = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i;

const isYouTube = (link) => {
  try {
    return YOUTUBE_HOST.test(new URL(link).hostname);
  } catch (e) {
    return false;
  }
};

// One output shape for every kind of link, so later Zap steps map the same fields either way.
const fromFileRecord = (record) => ({
  id: record.transcript_id,
  transcript_id: record.transcript_id,
  status: record.status,
  source: 'file',
  title: record.title,
  language: record.language,
  duration_seconds: record.duration_seconds,
  credits_charged: record.credits_charged,
  text: record.text,
  video_id: null,
  video_url: null,
  finished_at: record.finished_at,
});

const fromCaptions = (data, credits) => ({
  id: data.video_id,
  transcript_id: null,
  status: 'done',
  source: 'youtube',
  title: data.title,
  language: data.language_code,
  duration_seconds: null,
  credits_charged: credits,
  text: data.transcript,
  video_id: data.video_id,
  video_url: `https://www.youtube.com/watch?v=${data.video_id}`,
  finished_at: data.fetched_at || null,
});

const perform = async (z, bundle) => {
  const { link, file, title, language } = bundle.inputData;
  const target = (file || link || '').trim();
  if (!target) throw new z.errors.Error('Give a link or map a file from an earlier step.', 'BAD_REQUEST', 400);

  // YouTube: the video's own captions come back at once.
  if (!file && isYouTube(target)) {
    const params = { v: target };
    if (language) params.language = language;
    const response = await z.request({ url: `${BASE_URL}/transcript`, params });
    // The API states what the call cost (1 for captions) in X-Credits-Charged.
    const header = response.getHeader('x-credits-charged');
    return fromCaptions(response.data.data, header ? Number(header) : 1);
  }

  // Any other file: speech-to-text takes longer than Zapier's 30 seconds, so the step waits for our callback.
  const body = { url: target, callback_url: z.generateCallbackUrl() };
  if (title) body.title = title;
  if (language) body.language = language;
  const response = await z.request({ url: `${BASE_URL}/files/transcribe`, method: 'POST', body });
  const started = response.data.data;
  return { id: started.transcript_id, transcript_id: started.transcript_id, status: started.status, source: 'file' };
};

// Called with the record our server POSTs to the callback address when the transcript is finished or failed.
const performResume = async (z, bundle) => {
  const record = bundle.cleanedRequest || {};
  if (record.status === 'failed') {
    const error = record.error || {};
    throw new z.errors.Error(error.message || 'The transcript could not be made.', error.code || 'FAILED', 400);
  }
  return fromFileRecord(record);
};

module.exports = {
  key: 'get_transcript',
  noun: 'Transcript',
  display: {
    label: 'Get Transcript',
    description: 'Turns an audio or video file into text: a link to the file, a file from an earlier step, or a YouTube link.',
  },
  operation: {
    inputFields: [
      {
        key: 'link',
        label: 'Link',
        required: false,
        helpText: 'A direct https link to an audio or video file (MP3, M4A, WAV, MP4, MOV, WebM and more), or a YouTube video link. A web page or a Google Drive share page will not work: use the File field for files from Drive, Dropbox or email.',
      },
      {
        key: 'file',
        label: 'File',
        type: 'file',
        required: false,
        helpText: 'An audio or video file from an earlier step (for example Google Drive, Dropbox or a Gmail attachment). Used instead of Link when both are set.',
      },
      { key: 'title', label: 'Title', required: false, helpText: 'A name for the transcript. Recommended for files from earlier steps, whose links carry no readable name.' },
      { key: 'language', label: 'Language', required: false, helpText: 'Language code, for example en, es or de. Leave empty to detect it.' },
    ],
    perform,
    performResume,
    sample: {
      id: '0826c6a6-e526-4480-b5db-bea7e60b8c6c',
      transcript_id: '0826c6a6-e526-4480-b5db-bea7e60b8c6c',
      status: 'done',
      source: 'file',
      title: 'Team call 12 December',
      language: 'en',
      duration_seconds: 1820,
      credits_charged: 93,
      text: 'Welcome everyone, let us start with the roadmap...',
      video_id: null,
      video_url: null,
      finished_at: '2026-12-23T06:58:11.579Z',
    },
    outputFields: [
      { key: 'transcript_id', label: 'Transcript ID' },
      { key: 'status', label: 'Status' },
      { key: 'source', label: 'Source (file or youtube)' },
      { key: 'title', label: 'Title' },
      { key: 'language', label: 'Language' },
      { key: 'duration_seconds', label: 'Duration (seconds)', type: 'integer' },
      { key: 'credits_charged', label: 'Credits Charged', type: 'integer' },
      { key: 'text', label: 'Transcript Text' },
      { key: 'video_id', label: 'YouTube Video ID' },
      { key: 'video_url', label: 'YouTube Video URL' },
      { key: 'finished_at', label: 'Finished At', type: 'datetime' },
    ],
  },
};
