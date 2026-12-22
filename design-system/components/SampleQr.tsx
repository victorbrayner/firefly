import css from './SampleQr.module.css';

const SIZE = 25;

/* QR code de mentira, até o Mercado Pago gerar o de verdade (etapa 2). */
function drawSample() {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const inFinder = (x: number, y: number) =>
    [
      [0, 0],
      [SIZE - 7, 0],
      [0, SIZE - 7],
    ].some(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8);
  let dots = '';
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++)
      if (random() > 0.52 && !inFinder(x, y) && !(y > 9 && y < 15 && x > 3 && x < 21))
        dots += `M${x} ${y}h1v1h-1z`;
  const finder = (x: number, y: number) =>
    `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return dots + finder(0, 0) + finder(18, 0) + finder(0, 18);
}
const SAMPLE = drawSample();

export function SampleQr() {
  return (
    <svg className={css.qr} viewBox="-2 -2 29 29" role="img" aria-label="QR code de exemplo">
      <rect x="-2" y="-2" width="29" height="29" className={css.paper} />
      <path className={css.ink} fillRule="evenodd" d={SAMPLE} />
      <text
        x="12.5"
        y="13.8"
        fontSize="3.4"
        fontWeight="600"
        textAnchor="middle"
        className={css.ink}
      >
        EXEMPLO
      </text>
    </svg>
  );
}
