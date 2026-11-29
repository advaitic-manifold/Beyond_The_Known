/**
 * Point-mass thin lens. For a source at angular offset beta from the lens and an
 * Einstein radius thetaE, the lens equation beta = theta - thetaE^2 / theta has two
 * solutions. The background shader applies the same relation per pixel.
 */
export function lensImages(beta: number, thetaE: number) {
  const root = Math.sqrt(beta * beta + 4 * thetaE * thetaE);
  const primary = (beta + root) / 2;
  const secondary = (beta - root) / 2;
  const u = Math.max(Math.abs(beta) / thetaE, 1e-6);
  const magnification = (u * u + 2) / (u * Math.sqrt(u * u + 4));
  return { primary, secondary, magnification };
}
