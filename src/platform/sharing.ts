/** A file ready to be shared or downloaded. */
export interface SavedFile {
  file: File;
  /** Address to show or download it. Release it once the file is no longer used. */
  url: string;
  canShare: boolean;
}

export function prepareFile(file: File): SavedFile {
  return { file, url: URL.createObjectURL(file), canShare: canShareFile(file) };
}

export function releaseFile({ url }: SavedFile): void {
  URL.revokeObjectURL(url);
}

/** Whether the share menu accepts this file. On phones, it can save images to the photos. */
function canShareFile(file: File): boolean {
  return navigator.canShare?.({ files: [file] }) ?? false;
}

/** False when sharing failed. Closing the menu is not a failure. */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError";
  }
}
