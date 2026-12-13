// Profile-based geometry for folded fabric, soft bags, clothing and bodies.
// Rows from bottom to top: height, radius X, radius Z, offset Z, offset X, tone.
export function forms(T) {
  function profile(rows, segments = 20, power = 1, deform = null) {
    const vertices = [],
      colors = [],
      uv = [],
      tri = [];
    const signed = t => Math.sign(t) * Math.pow(Math.abs(t), power);
    const last = rows.length - 1;
    for (let j = 0; j < rows.length; j++) {
      const [y, rx, rz, z = 0, x = 0, tone = 1] = rows[j];
      for (let i = 0; i <= segments; i++) {
        const u = i / segments,
          a = (u - .5) * Math.PI * 2;
        let p = [x + rx * signed(Math.sin(a)), y, z + rz * signed(Math.cos(a)), tone];
        if (deform) deform(p, a, j, u);
        vertices.push(...p.slice(0, 3));
        colors.push(p[3], p[3], p[3]);
        uv.push(u, (y - rows[0][0]) / (rows[last][0] - rows[0][0]));
        const k = j * (segments + 1) + i;
        if (j && i) tri.push(k - segments - 2, k - segments - 1, k, k - segments - 2, k, k - 1);
      }
    }
    let geo = new T.BufferGeometry();
    for (const [key, arr, n] of [
        ['position', vertices, 3],
        ['color', colors, 3],
        ['uv', uv, 2]
      ])
      geo.setAttribute(key, new T.Float32BufferAttribute(arr, n));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    const norm = geo.attributes.normal,
      N = new T.Vector3(),
      other = new T.Vector3();
    for (let j = 0; j <= last; j++) {
      const k = j * (segments + 1);
      N.fromBufferAttribute(norm, k).add(other.fromBufferAttribute(norm, k + segments)).normalize();
      for (let n of [k, k + segments]) norm.setXYZ(n, N.x, N.y, N.z);
    }
    return geo;
  }
  // A continuous surface with compressed seams, a folded edge and uneven corners.
  const packet = profile([
      [-.49, .04, .04, 0, 0, .38],
      [-.48, .44, .44, 0, 0, .52],
      [-.28, .49, .48, 0, 0, .72],
      [.13, .5, .5, 0, 0, .89],
      [.39, .46, .47],
      [.49, .32, .31],
      [.50, .001, .001]
    ], 8, .227,
    (p, a, i) => {
      p[1] += .047 * Math.cos(5 * a + i * .3) + .034 * Math.sin(3 * a);
      p[0] += .009 * Math.sin(3 * a + i)
    });
  const sackGeo = profile([
    [0, .01, .01],
    [.015, .43, .41, 0, 0, .35],
    [.1, .49, .48, 0, 0, .6],
    [.18, .5, .47, 0, 0, .82],
    [.36, .47, .49, .02, 0, .93],
    [.52, .5, .48, 0, .02, .8],
    [.66, .48, .46, 0, .04],
    [.78, .455, .46, 0, .035, .77],
    [.91, .49, .47, 0, .035],
    [.975, .47, .45, .01, .03],
    [.95, .446, .42, .01, .03, .6],
    [.84, .41, .37, 0, .02, .28],
    [.81, .01, .01, 0, 0, .18]
  ], 24, .65, (p, a, i) => {
    const f = .023 * Math.sin(9 * a + i * .7) + .017 * Math.cos(16 * a - i * .3);
    p[0] += f * Math.sin(a);
    p[2] += f * Math.cos(a);
    if (i > 1) p[1] += (i >= 8 ? .066 : .029) * Math.sin(4 * a + i * .07) + .017 * Math.sin(a * 11 + i * .47);
    p[3] *= .92 + f * 4;
  });
  return {
    profile,
    packet,
    sackGeo
  };
}
