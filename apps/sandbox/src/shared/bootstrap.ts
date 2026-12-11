import { loadAndInstallAllRegions } from '@telixon/core/all-lazy';

export async function bootstrapResources(onError?: (message: string) => void): Promise<boolean> {
  try {
    await loadAndInstallAllRegions();
    return true;
  } catch (err) {
    const message: string = err instanceof Error ? err.message : 'Unknown error';
    onError?.(message);
    return false;
  }
}
