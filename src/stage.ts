import { useEffect } from "react";
type Event = { thread: string; stage: string; next?: string };
declare global {
  interface Window {
    phase: { listen: (f: (e: Event) => void) => () => void };
  }
}
let audio: AudioContext | undefined;
function prime() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {}
}
function ping() {
  try {
    prime();
    if (!audio || audio.state !== "running") return;
    const tone = audio.createOscillator(),
      volume = audio.createGain(),
      at = audio.currentTime;
    tone.frequency.value = 830;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(0.022, at + 0.009);
    volume.gain.exponentialRampToValueAtTime(0.00001, at + 0.23);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.24);
  } catch {}
}
export function useStage(quiet=false) {
  function finish({thread}:Event) {
    if(thread&&!quiet)ping();
  }
  useEffect(() => window.phase.listen(finish), [quiet]);
  useEffect(() => {
    if (quiet) return;
    document.addEventListener("pointerdown", prime, { once: true });
    document.addEventListener("keydown", prime, { once: true });
    return () => {
      document.removeEventListener("pointerdown", prime);
      document.removeEventListener("keydown", prime);
    };
  }, [quiet]);
  return { finish };
}
