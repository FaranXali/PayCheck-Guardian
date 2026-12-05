export interface IncomingShareContent {
  title: string;
  text: string;
  url: string;
  imageFile: File | null;
  unsupportedFileName: string;
  unsupportedFileType: string;
  readError: boolean;
}

interface RawSwSharePayload {
  title?: string;
  text?: string;
  url?: string;
  fileName?: string;
  fileType?: string;
  fileBase64?: string;
  unsupportedFile?: boolean;
  readError?: boolean;
  empty?: boolean;
}

const UPI_OR_WEB_URL_PATTERN = /(upi:\/\/[^\s"'<>]+|upiglobal:\/\/[^\s"'<>]+|https?:\/\/[^\s"'<>]+)/i;

function base64ToFile(base64: string, fileName: string, fileType: string): File | null {
  try {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], fileName || 'shared-qr.png', {
      type: fileType || 'image/png',
    });
  } catch {
    return null;
  }
}

export function clearShareUrlFromHistory(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      (window.location.search || window.location.pathname === '/share-target')
    ) {
      window.history.replaceState({}, '', '/');
    }
  } catch {
    // Ignore history API errors in restricted environments.
  }
}

export function hasIncomingShareParams(
  search: string,
  pathname = '/',
): boolean {
  const params = new URLSearchParams(search);
  return (
    params.has('share') ||
    params.has('text') ||
    params.has('url') ||
    params.has('title') ||
    pathname === '/share-target'
  );
}

/**
 * Fetches and immediately clears a transient Web Share Target payload from the
 * service worker (or direct GET query params). Never writes shared data to storage.
 */
export async function consumeIncomingShare(
  search: string,
  pathname = '/',
): Promise<IncomingShareContent | null> {
  if (!hasIncomingShareParams(search, pathname)) {
    return null;
  }

  const params = new URLSearchParams(search);
  const shareId = params.get('share');

  if (shareId) {
    clearShareUrlFromHistory();
    try {
      const response = await fetch(
        `/_share-payload?id=${encodeURIComponent(shareId)}`,
        { cache: 'no-store' },
      );
      if (!response.ok) {
        return {
          title: '',
          text: '',
          url: '',
          imageFile: null,
          unsupportedFileName: '',
          unsupportedFileType: '',
          readError: false,
        };
      }
      const raw = (await response.json()) as RawSwSharePayload;
      const imageFile =
        !raw.unsupportedFile && raw.fileBase64
          ? base64ToFile(
              raw.fileBase64,
              raw.fileName || 'shared-qr.png',
              raw.fileType || 'image/png',
            )
          : null;

      return {
        title: (raw.title ?? '').trim(),
        text: (raw.text ?? '').trim(),
        url: (raw.url ?? '').trim(),
        imageFile,
        unsupportedFileName: raw.unsupportedFile ? raw.fileName ?? '' : '',
        unsupportedFileType: raw.unsupportedFile ? raw.fileType ?? '' : '',
        readError: Boolean(raw.readError),
      };
    } catch {
      return {
        title: '',
        text: '',
        url: '',
        imageFile: null,
        unsupportedFileName: '',
        unsupportedFileType: '',
        readError: true,
      };
    }
  }

  const title = (params.get('title') ?? '').trim();
  const text = (params.get('text') ?? '').trim();
  const url = (params.get('url') ?? '').trim();
  clearShareUrlFromHistory();

  return {
    title,
    text,
    url,
    imageFile: null,
    unsupportedFileName: '',
    unsupportedFileType: '',
    readError: false,
  };
}

export function combineSharedText(
  title: string,
  text: string,
  url: string,
): string {
  const parts: string[] = [];
  const pushUnique = (candidate: string) => {
    const trimmed = candidate.trim();
    if (!trimmed) return;
    if (parts.some((existing) => existing.includes(trimmed))) return;
    parts.push(trimmed);
  };

  pushUnique(title);
  pushUnique(text);
  pushUnique(url);

  return parts.join('\n').trim();
}

export function extractLinkFromSharedText(sharedText: string): string | null {
  const match = sharedText.match(UPI_OR_WEB_URL_PATTERN);
  if (!match) return null;
  return match[1].replace(/[.,;!?)]+$/, '');
}
