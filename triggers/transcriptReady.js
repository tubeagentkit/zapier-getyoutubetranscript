const { BASE_URL } = require('../api');

// Zapier polls this and starts the Zap for each id it has not seen. The API sorts finished transcripts by finish time,
// so a long file that finishes after newer short ones is still on the first page.
const perform = async (z) => {
  const response = await z.request({ url: `${BASE_URL}/files`, params: { status: 'done', include_text: 'true', limit: '10' } });
  return response.data.data.transcripts.map((record) => ({
    id: record.transcript_id,
    transcript_id: record.transcript_id,
    title: record.title,
    source: record.source,
    language: record.language,
    duration_seconds: record.duration_seconds,
    credits_charged: record.credits_charged,
    text: record.text,
    created_at: record.created_at,
    finished_at: record.finished_at,
  }));
};

module.exports = {
  key: 'transcript_ready',
  noun: 'Transcript',
  display: {
    label: 'Transcript Ready',
    description: 'Triggers when a transcript of one of your audio or video files is finished, from this app, the website or the MCP connector.',
  },
  operation: {
    type: 'polling',
    perform,
    sample: {
      id: '0826c6a6-e526-4480-b5db-bea7e60b8c6c',
      transcript_id: '0826c6a6-e526-4480-b5db-bea7e60b8c6c',
      title: 'Team call 12 December',
      source: 'upload',
      language: 'en',
      duration_seconds: 1820,
      credits_charged: 93,
      text: 'Welcome everyone, let us start with the roadmap...',
      created_at: '2026-12-23T06:56:54.626Z',
      finished_at: '2026-12-23T06:58:11.579Z',
    },
    outputFields: [
      { key: 'transcript_id', label: 'Transcript ID' },
      { key: 'title', label: 'Title' },
      { key: 'source', label: 'Source (upload or link)' },
      { key: 'language', label: 'Language' },
      { key: 'duration_seconds', label: 'Duration (seconds)', type: 'integer' },
      { key: 'credits_charged', label: 'Credits Charged', type: 'integer' },
      { key: 'text', label: 'Transcript Text' },
      { key: 'created_at', label: 'Started At', type: 'datetime' },
      { key: 'finished_at', label: 'Finished At', type: 'datetime' },
    ],
  },
};
