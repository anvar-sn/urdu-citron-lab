// Deterministic high-contrast vector QR matrix generator for player ID badge
type Props = {
  value: string;
  size?: number;
};

export function QrCodeSvg({ value, size = 210 }: Props) {
  const N = 21;
  const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  // Standard 3 finder patterns (7x7 corners)
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic hash fill for payload modules
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const isReserved = (r: number, c: number) =>
    (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8) || r === 6 || c === 6;

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (isReserved(r, c)) continue;
      seed = Math.imul(seed ^ (r * 31 + c * 17), 1664525) + 1013904223;
      grid[r][c] = ((seed >>> 24) & 1) === 1;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${N + 4} ${N + 4}`}
      className="qr-svg"
      role="img"
      aria-label={`QR ${value}`}
    >
      <rect x={-2} y={-2} width={N + 4} height={N + 4} rx={1.5} fill="#ffffff" />
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0b111c" /> : null
        )
      )}
    </svg>
  );
}
