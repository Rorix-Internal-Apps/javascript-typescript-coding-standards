/**
 * A unified diff of two texts, with `context` unchanged lines around each change.
 * ponytail: the LCS table is O(lines²); fine for source files, switch to Myers' algorithm if huge files show up.
 */
export function unifiedDiff(before: string, after: string, file: string, context = 2): string {
  const a = before.split('\n');
  const b = after.split('\n');
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
    }
  }

  // ' ' keep, '-' remove, '+' add; `old` is the line number in the original file.
  const ops: { op: ' ' | '-' | '+'; line: string; old: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      ops.push({ op: ' ', line: a[i]!, old: i + 1 });
      i++;
      j++;
    }
    // On a tie, remove first: a replaced line reads `-old` then `+new`.
    else if (i < a.length && (j === b.length || lcs[i + 1]![j]! >= lcs[i]![j + 1]!)) {
      ops.push({ op: '-', line: a[i]!, old: i + 1 });
      i++;
    }
    else {
      ops.push({ op: '+', line: b[j]!, old: i + 1 });
      j++;
    }
  }

  // Group changes whose context windows touch into hunks.
  const hunks: [number, number][] = [];
  ops.forEach((o, k) => {
    if (o.op === ' ') return;
    const start = Math.max(0, k - context);
    const end = Math.min(ops.length - 1, k + context);
    const previous = hunks.at(-1);
    if (previous && start <= previous[1] + 1) previous[1] = end;
    else hunks.push([start, end]);
  });

  const out = [`--- ${file}`, `+++ ${file} (fixed)`];
  for (const [start, end] of hunks) {
    out.push(`@@ line ${String(ops[start]!.old)} @@`);
    for (let k = start; k <= end; k++) out.push(`${ops[k]!.op}${ops[k]!.line}`);
  }
  return out.join('\n');
}
