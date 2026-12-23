# GetYouTubeTranscript for Zapier

Zapier integration for the [GetYouTubeTranscript](https://getyoutubetranscript.com) API, built with the Zapier Platform CLI. In Zapier the app is named **GYT Transcripts**.

Action:

- **Get Transcript**: text from an audio or video file, given a direct link, a file from an earlier Zap step (Google Drive, Dropbox, email attachments), or a YouTube link. YouTube links return the video's captions at once; other files go through speech-to-text, and the step waits for the result through a Zapier callback, so long recordings do not time out.

Trigger:

- **Transcript Ready**: fires when a transcript of one of your files is finished, whether it was started from Zapier, the website or the MCP connector.

Authentication is an API key from [getyoutubetranscript.com/developers](https://getyoutubetranscript.com/developers). See [pricing](https://getyoutubetranscript.com/pricing) for plans and credits.

## Develop

```bash
npm install
GYT_API_KEY=sk_live_... npm test   # live tests against the real API
GYT_BASE_URL=http://localhost:3000/api/v1 GYT_API_KEY=... npm test   # or against a dev server
zapier-platform validate
zapier-platform push
```
