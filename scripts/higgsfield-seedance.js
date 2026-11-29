// Seedance 2.5 text-to-video through the official Higgsfield SDK.
// Run: npm run higgsfield:example   (makes one billable generation)
//
// HF_CREDENTIALS ("key-id:key-secret") is read from .env.local at runtime
// and passed straight to the SDK. It is never printed or logged.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });
const { config, higgsfield, HiggsfieldError, TimeoutError, NotEnoughCreditsError, AuthenticationError, ValidationError, BadInputError } = require('@higgsfield/client/v2');

const MODEL = 'bytedance/seedance-2.5/text-to-video';
const INPUT = { prompt: 'A cinematic scene at sunset', duration: 5, resolution: '720p', aspect_ratio: '16:9' };

function fail(message) {
  console.error(`Not completed: ${message}`);
  process.exitCode = 1;
}

(async () => {
  const credentials = process.env.HF_CREDENTIALS || '';
  if (!/^[^:\s]+:[^:\s]+$/.test(credentials)) {
    return fail('HF_CREDENTIALS in .env.local is missing or not in key-id:key-secret format.');
  }
  config({ credentials });

  console.log(`Submitting ${MODEL} with ${JSON.stringify(INPUT)}; waiting for it to finish...`);
  let result;
  try {
    result = await higgsfield.subscribe(MODEL, { input: INPUT, withPolling: true });
  } catch (err) {
    if (err instanceof AuthenticationError) return fail('Higgsfield rejected the API credentials.');
    if (err instanceof NotEnoughCreditsError) return fail('not enough Higgsfield balance or credits.');
    if (err instanceof ValidationError || err instanceof BadInputError) return fail(`the request was refused: ${JSON.stringify(err.message)}`);
    if (err instanceof TimeoutError) return fail('still not finished when the SDK stopped polling (it may have been canceled). Check the Higgsfield console.');
    if (err instanceof HiggsfieldError) return fail(`${err.name}: ${err.message}`);
    return fail(err.message);
  }

  const request = result && result.request_id ? ` (request ${result.request_id})` : '';
  switch (result && result.status) {
    case 'completed':
      if (!result.video || !result.video.url) return fail(`completed but no video URL was returned${request}.`);
      console.log(`Completed${request}.`);
      console.log(`Video URL: ${result.video.url}`);
      return;
    case 'nsfw':
      return fail(`moderated: Higgsfield's content filter rejected the request or result${request}. Not charged.`);
    case 'failed':
      return fail(`generation failed${request}${result.error ? `: ${result.error}` : ''}. Not charged.`);
    case 'canceled':
      return fail(`the request was canceled${request}.`);
    default:
      return fail(`unexpected status "${result && result.status}"${request}.`);
  }
})();
