/**
 * Web: on iPhone, open the share sheet (Save to Files, Numbers, AirDrop…).
 * Elsewhere, fall back to a normal download.
 */
export async function saveFile(name: string, content: string, mimeType: string, _uti?: string) {
  const file = new File([content], name, { type: mimeType });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return; // user closed the share sheet
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
