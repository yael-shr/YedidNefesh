import { AppError } from '../utils/responseEnvelope.js';
import { logger } from '../utils/logger.js';

export const extractYoutubeVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;

  const regex =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.trim().match(regex);
  return match ? match[1] : null;
};

export const verifyYoutubeOEmbed = async (youtubeVideoId) => {
  const oembedUrl =
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=` +
    `${youtubeVideoId}&format=json`;

  try {
    const response = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new AppError(
        'הסרטון פרטי, לא קיים או חסום להטמעה ביוטיוב',
        400,
        'UNEMBEDDABLE_VIDEO'
      );
    }

    const data = await response.json();
    if (!data || !data.html) {
      throw new AppError(
        'לא ניתן להטמיע סרטון זה בנגן האתר',
        400,
        'UNEMBEDDABLE_VIDEO'
      );
    }

    return data;
  } catch (err) {
    if (err instanceof AppError) throw err;

    const causeCode = err?.cause?.code || err?.code || '';
    const isLocalSslFilterError =
      causeCode.includes('CERT') ||
      causeCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      causeCode === 'ERR_TLS_CERT_ALTNAME_INVALID';

    if (isLocalSslFilterError && process.env.NODE_ENV !== 'production') {
      logger.warn(
        '⚠️ דילוג על אימות תעודת SSL מקומית מול YouTube oEmbed:',
        { causeCode }
      );
      return { html: '<iframe></iframe>' };
    }

    logger.error(
      '❌ שגיאת תקשורת מול YouTube oEmbed:',
      { error: err?.cause || err }
    );
    throw new AppError(
      'הסרטון פרטי, לא קיים או חסום להטמעה ביוטיוב',
      400,
      'UNEMBEDDABLE_VIDEO'
    );
  }
};
