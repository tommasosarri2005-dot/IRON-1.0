/**
 * Curva che passa per tutti i punti senza mai superarli (interpolazione cubica monotona):
 * con una curva normale il grafico mostrerebbe pesi mai registrati.
 * @param {Array<[number, number]>} points ordinati per x
 */
export function smoothPath(points) {
  const count = points.length;
  if (!count) return '';
  const [firstX, firstY] = points[0];
  if (count === 1) return `M${firstX},${firstY}`;
  if (count === 2) return `M${firstX},${firstY}L${points[1][0]},${points[1][1]}`;

  const widths = [];
  const slopes = [];
  for (let i = 0; i < count - 1; i++) {
    widths[i] = points[i + 1][0] - points[i][0] || 1e-6;
    slopes[i] = (points[i + 1][1] - points[i][1]) / widths[i];
  }

  const tangents = [slopes[0]];
  for (let i = 1; i < count - 1; i++) {
    const isPeak = slopes[i - 1] * slopes[i] <= 0;
    const before = 2 * widths[i] + widths[i - 1];
    const after = widths[i] + 2 * widths[i - 1];
    tangents[i] = isPeak ? 0 : (before + after) / (before / slopes[i - 1] + after / slopes[i]);
  }
  tangents[count - 1] = slopes[count - 2];

  let path = `M${firstX.toFixed(1)},${firstY.toFixed(1)}`;
  for (let i = 0; i < count - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const third = widths[i] / 3;
    const control1 = `${(x1 + third).toFixed(1)},${(y1 + tangents[i] * third).toFixed(1)}`;
    const control2 = `${(x2 - third).toFixed(1)},${(y2 - tangents[i + 1] * third).toFixed(1)}`;
    path += `C${control1} ${control2} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }
  return path;
}
