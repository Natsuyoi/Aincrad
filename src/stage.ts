import { useEffect, useState } from "react";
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
export function useStage(thread: string, quiet = false) {
  const [tips, set] = useState<Record<string, string>>({});
  function finish({ thread: id, next, stage }: Event) {
    if (!id) return;
    if (!quiet) ping();
    const tip = next
      ? "请汇报「" +
        stage.replace(/完成$/, "") +
        "」的结果和「" +
        next +
        "」的进展。"
      : stage === "已写入并回读成果"
        ? "请列出交付文件、验收结果和复现步骤。"
        : stage === "回复"
          ? "请把刚才的建议整理成可执行的下一步。"
          : "请总结本轮结论，列出尚待确认的事项。";
    set((p) => ({ ...p, [id]: tip }));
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
  return {
    hint: tips[thread] || "",
    finish,
    clear: () => set((p) => ({ ...p, [thread]: "" })),
  };
}
