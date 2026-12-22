/** House style: no comma right before a word that starts with the Hebrew "and" (ו). */
const COMMA_VAV = /,(\s*[\u200e\u200f“”״(]?)(?=ו[א-ת])/g;
export const noCommaVav = (s: string) => s.replace(COMMA_VAV, "$1");
