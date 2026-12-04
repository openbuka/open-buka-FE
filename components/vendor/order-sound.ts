"use client";

let audio: AudioContext | undefined;

function getAudioContext() {
  if (typeof window === "undefined" || !window.AudioContext) return;
  if (!audio || audio.state === "closed") {
    const context = new window.AudioContext();
    audio = context;
    window.addEventListener(
      "pagehide",
      () => {
        if (audio === context) audio = undefined;
        if (context.state !== "closed") void context.close().catch(() => {});
      },
      { once: true },
    );
  }
  return audio;
}

// Call during a user gesture so later order updates can play immediately.
export function unlockOrderSound(): void {
  try {
    const context = getAudioContext();
    if (context && context.state !== "running")
      void context.resume().catch(() => {});
  } catch {
    // Audio can be unavailable even if the browser exposes AudioContext.
  }
}

export async function playOrderSound(): Promise<boolean> {
  try {
    const context = getAudioContext();
    if (!context) return false;
    if (context.state !== "running") {
      if (navigator.userActivation?.isActive === false) return false;
      // A blocked resume can stay pending until the next interaction. Drop this
      // sound instead of playing an old notification when permission arrives.
      let timeout: number | undefined;
      try {
        const resumed = await Promise.race([
          context.resume().then(() => true),
          new Promise<boolean>((resolve) => {
            timeout = window.setTimeout(() => resolve(false), 750);
          }),
        ]);
        if (!resumed || context !== audio) return false;
      } finally {
        window.clearTimeout(timeout);
      }
    }
    if (context.state !== "running") return false;

    const tone = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime;
    tone.frequency.setValueAtTime(660, start);
    tone.frequency.setValueAtTime(880, start + 0.16);
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.08, start + 0.012);
    volume.gain.linearRampToValueAtTime(0, start + 0.14);
    volume.gain.setValueAtTime(0, start + 0.16);
    volume.gain.linearRampToValueAtTime(0.065, start + 0.172);
    volume.gain.linearRampToValueAtTime(0, start + 0.39);
    tone.connect(volume);
    volume.connect(context.destination);
    tone.onended = () => {
      tone.disconnect();
      volume.disconnect();
    };
    tone.start(start);
    tone.stop(start + 0.4);
    return true;
  } catch {
    return false;
  }
}
