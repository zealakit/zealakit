export type SubtitleCue = {
  startSec: number;
  endSec: number;
  text: string;
};

const HEADER_BLOCK_RE = /^(?:WEBVTT|NOTE|STYLE|REGION)(?:[ \t]|$)/;
const TIME_LINE_RE =
  /^\s*((?:\d{1,}:)?\d{2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d{1,}:)?\d{2}:\d{2}[.,]\d{3})/;

function parseTimestamp(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  const parts = normalized.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  const secStr = parts[parts.length - 1] ?? "";
  const minStr = parts[parts.length - 2] ?? "";
  const hourStr = parts.length === 3 ? (parts[0] ?? "0") : "0";
  const hours = Number(hourStr);
  const minutes = Number(minStr);
  const seconds = Number(secStr);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || !Number.isFinite(seconds)) {
    return null;
  }
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Pure WebVTT (.vtt) and SubRip (.srt) cue parser for scripted in-engine cutscenes.
 */
export function parseSubtitles(raw: string): SubtitleCue[] {
  const blocks = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trimEnd())
      .filter((l) => l.length > 0);
    const firstLine = lines[0];
    if (firstLine === undefined) continue;
    if (HEADER_BLOCK_RE.test(firstLine)) continue;

    const timingIdx = lines.findIndex((line) => TIME_LINE_RE.test(line));
    if (timingIdx < 0) continue;
    const timingLine = lines[timingIdx];
    const match = timingLine !== undefined ? TIME_LINE_RE.exec(timingLine) : null;
    if (!match || !match[1] || !match[2]) continue;
    const startSec = parseTimestamp(match[1]);
    const endSec = parseTimestamp(match[2]);
    if (startSec === null || endSec === null || endSec < startSec) continue;

    const text = lines
      .slice(timingIdx + 1)
      .join("\n")
      .trim();
    if (text.length === 0) continue;
    cues.push({ startSec, endSec, text });
  }

  cues.sort((a, b) => a.startSec - b.startSec);
  return cues;
}

export function activeCueAt(
  cues: readonly SubtitleCue[],
  timeSec: number,
): SubtitleCue | undefined {
  for (const cue of cues) {
    if (timeSec >= cue.startSec && timeSec < cue.endSec) return cue;
  }
  return undefined;
}
