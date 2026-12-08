import type { IncomingMessage, ServerResponse } from 'node:http';
import { Sol } from 'buildsol';

const demoNotice =
  'Aviso simulado de Argon. En la ruta de ejemplo, la temperatura bajó y el viento aumentó respecto al pronóstico inicial. Revisa los valores y la etapa en pantalla.';

let audioRequest: Promise<Buffer> | undefined;
let retryAfter = 0;

function getAudio(apiKey: string) {
  if (!audioRequest) {
    const sol = new Sol({ apiKey, timeoutMs: 15_000, maxRetries: 0 });
    const voiceId = process.env.SOL_VOICE_ID?.trim();
    audioRequest = sol.speech
      .create({ text: demoNotice, output_format: 'mp3', ...(voiceId && { voice_id: voiceId }) })
      .then(({ content }) => {
        if (!content.byteLength) throw new Error('BuildSol returned empty audio');
        return Buffer.from(content);
      })
      .catch((error: unknown) => {
        retryAfter = Date.now() + 30_000;
        audioRequest = undefined;
        throw error;
      });
  }
  return audioRequest;
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    response.writeHead(405).end();
    return;
  }
  if (request.url?.includes('?')) {
    response.writeHead(400).end();
    return;
  }

  const key = process.env.SOL_API_KEY?.trim();
  if (!key || Date.now() < retryAfter) {
    response.writeHead(503, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ code: key ? 'AUDIO_UNAVAILABLE' : 'AUDIO_NOT_CONFIGURED' }));
    return;
  }
  try {
    const audio = await getAudio(key);
    const range = request.method === 'GET' ? request.headers.range : undefined;
    if (range) {
      const match = /^bytes=(\d+)-(\d*)$|^bytes=-(\d+)$/.exec(range);
      const start = match?.[3] ? Math.max(0, audio.length - Number(match[3])) : Number(match?.[1]);
      const end = Math.min(audio.length - 1, match?.[2] ? Number(match[2]) : audio.length - 1);
      if (!Number.isSafeInteger(start) || start > end) {
        response.writeHead(416, { 'Content-Range': `bytes */${audio.length}` }).end();
        return;
      }
      response.writeHead(206, {
        'Content-Type': 'audio/mpeg',
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${audio.length}`,
        'Content-Length': end - start + 1,
      });
      response.end(audio.subarray(start, end + 1));
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': audio.length,
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    });
    response.end(request.method === 'HEAD' ? undefined : audio);
  } catch {
    response.writeHead(502, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ code: 'AUDIO_UNAVAILABLE' }));
  }
}
