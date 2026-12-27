/** Whether the share menu accepts this file. On phones, it can save images to the photos. */
export function canShareFile(file: File): boolean {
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

/** Address to show or download a file. Release it once it is no longer used. */
export function createFileUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function releaseFileUrl(url: string): void {
  URL.revokeObjectURL(url);
}
