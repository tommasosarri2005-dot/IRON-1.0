export const SHARED = 'shared';
export const CANCELLED = 'cancelled';
export const FAILED = 'failed';

async function shareWithSystem(blob, name) {
  const files = [new File([blob], name, { type: blob.type })];
  if (!navigator.canShare?.({ files })) return FAILED;
  try {
    await navigator.share({ files });
    return SHARED;
  } catch (error) {
    return error?.name === 'AbortError' ? CANCELLED : FAILED;
  }
}

function download(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return SHARED;
}

/** Apre il menu di condivisione o, dove non c'è, scarica il file. */
export async function shareFile(blob, name) {
  try {
    const result = await shareWithSystem(blob, name);
    return result === FAILED ? download(blob, name) : result;
  } catch {
    return FAILED;
  }
}
