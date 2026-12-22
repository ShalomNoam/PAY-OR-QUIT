/** Splits text at **bold** marks. A mark that is still being written, or was never closed, is left out instead of shown. */
export function boldRuns(s: string): { text: string; bold: boolean }[] {
  const bits = s.replace(/(^|[^*])\*$/, "$1").split("**");
  // An even number of pieces means the last mark has no partner, so what follows it stays plain.
  const open = bits.length % 2 === 0 ? bits.length - 1 : -1;
  return bits.map((text, i) => ({ text, bold: i % 2 === 1 && i !== open })).filter((b) => b.text);
}
