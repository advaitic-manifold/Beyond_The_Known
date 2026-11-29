/**
 * Limits how many frames may be queued on the GPU. Without this, a device slower than
 * the display keeps accepting work and the whole page grows steadily less responsive.
 */
export function createFrameGate(maxInFlight: number, whenDone: () => Promise<unknown>) {
  let inFlight = 0;
  const release = () => { inFlight--; };
  return {
    open: () => inFlight < maxInFlight,
    submitted() {
      inFlight++;
      whenDone().then(release, release);
    },
  };
}
