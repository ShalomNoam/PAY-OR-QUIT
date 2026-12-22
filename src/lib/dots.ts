/** Where every dot goes. One dot is one review, so layouts never drop or add any. */
export type Group = { id: string; members: number[] };
export type Box = { id: string; x: number; y: number; w: number; h: number };
export type Scene =
  | { kind: "one"; member: number }
  | { kind: "bars"; groups: Group[] }
  | { kind: "versus"; a: Group[]; b: Group[] };
export type Layout = { at: Map<number, [number, number]>; r: number; boxes: Box[]; /** Where the dots that are not shown wait. */ rest?: [number, number] };

const MAX_STEP = 13;
const BAR_HEAD = 24;

/** The largest dot that lets the longest row fit; `tall` is how many dots are stacked in a column. */
function rowFit(longest: number, W: number, rowH: number) {
  let best = { tall: 1, step: 0 };
  for (let tall = 1; tall <= 40; tall++) {
    const step = Math.min(W / Math.ceil(longest / tall), rowH / tall, MAX_STEP * 1.4);
    if (step > best.step) best = { tall, step };
  }
  return best;
}
function rows(sets: { groups: Group[]; x: number; w: number; fromRight: boolean }[], H: number): Layout {
  const n = Math.max(1, ...sets.map((s) => s.groups.length));
  const h = Math.min(H / n, 120);
  const longest = Math.max(1, ...sets.flatMap((s) => s.groups.map((g) => g.members.length)));
  const { tall, step } = rowFit(longest, Math.min(...sets.map((s) => s.w)), h - BAR_HEAD - Math.min(12, h * 0.15));
  const at: Layout["at"] = new Map();
  const boxes: Box[] = [];
  for (const s of sets)
    s.groups.forEach((g, i) => {
      boxes.push({ id: g.id, x: s.x, y: i * h, w: s.w, h });
      g.members.forEach((m, k) => {
        const dx = (Math.floor(k / tall) + 0.5) * step;
        at.set(m, [s.fromRight ? s.x + s.w - dx : s.x + dx, i * h + BAR_HEAD + ((k % tall) + 0.5) * step]);
      });
    });
  return { at, r: step * 0.41, boxes };
}

export function layout(scene: Scene, W: number, H: number, rtl: boolean): Layout {
  if (scene.kind === "one") {
    // A single large dot on the left, where its English review starts, with room for the text under it.
    const r = 18, p: [number, number] = [r + 2, H * 0.2 + r];
    return { at: new Map([[scene.member, p]]), r, boxes: [{ id: "one", x: 0, y: p[1] + r + 16, w: W, h: H - p[1] - r - 16 }], rest: p };
  }
  if (scene.kind === "bars") return rows([{ groups: scene.groups, x: 0, w: W, fromRight: rtl }], H);
  // Two games grow away from the middle. The first game sits on the reading-start side.
  const w = (W - 20) / 2;
  const left = { x: 0, w, fromRight: true }, right = { x: w + 20, w, fromRight: false };
  return rows([{ groups: scene.a, ...(rtl ? right : left) }, { groups: scene.b, ...(rtl ? left : right) }], H);
}
export const membersOf = (s: Scene) => (s.kind === "one" ? [s.member] : (s.kind === "versus" ? [...s.a, ...s.b] : s.groups).flatMap((g) => g.members));

/** Split dot numbers into groups, keeping their order. */
export function groupBy<T extends string>(items: number[], key: (i: number) => T): Map<T, number[]> {
  const m = new Map<T, number[]>();
  for (const i of items) {
    const k = key(i), list = m.get(k);
    if (list) list.push(i);
    else m.set(k, [i]);
  }
  return m;
}
