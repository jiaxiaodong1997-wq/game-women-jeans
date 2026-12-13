// Optional Canvas 2D output for WebViews without WebGL. This is a mesh
// rasterizer: it uses the very same camera, instances, lights, articulated
// bodies and geometry as the main game. Only the shading is simplified.
export function softwareRenderer(T) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', {
    alpha: false
  });
  const view = new T.Matrix4(),
    normal = new T.Matrix3(),
    instance = new T.Matrix4(),
    modelView = new T.Matrix4();
  const previous = new T.Matrix4();
  const textures = new WeakMap(),
    colors = new WeakMap();
  let width = 0,
    height = 0,
    screenW = 0,
    screenH = 0,
    ratio = 1,
    dirty = true,
    buffer, pixels, pixelWords, depth, backdrop, staticZ, fx, fy;
  let eyeX, eyeY, eyeZ, near = .05;
  let vtx = new Float32Array(2048 * 8);
  const cut = new Float32Array(4 * 8);
  let map, shade, tw, th, opacity, ground, film, lit;

  function size(w, h) {
    screenW = w;
    screenH = h;
    const scale = Math.min(1.3, Math.sqrt((ratio > 1.25 ? 860000 : 510000) / (w * h)));
    width = canvas.width = Math.round(w * scale);
    height = canvas.height = Math.round(h * scale);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    buffer = context.createImageData(width, height);
    pixels = buffer.data;
    pixelWords = new Uint32Array(pixels.buffer,pixels.byteOffset,width*height);
    depth = new Float32Array(width * height);
    backdrop = new Uint8ClampedArray(pixels.length);
    staticZ = new Float32Array(depth.length);
    dirty = true;
  }

  function sampleMap(m) {
    if (!m) return null;
    if (!textures.has(m)) {
      const c = m.image;
      textures.set(m, c.getContext('2d').getImageData(0, 0, c.width, c.height));
    }
    return textures.get(m);
  }

  function initSurface(m) {
    ground = !!m.uniforms?.tile;
    const tex = sampleMap(ground ? m.uniforms.tile.value : m.map);
    shade = ground ? sampleMap(m.uniforms.shade.value).data : null;
    map = tex?.data;
    tw = tex?.width;
    th = tex?.height;
    opacity = m.opacity;
    film = !!(m.vertexColors && m.map && m.roughness < .4);
    lit = !m.isMeshBasicMaterial && !ground;
    if (!colors.has(m)) {
      const c = m.color?.clone().convertLinearToSRGB() || new T.Color(1, 1, 1);
      colors.set(m, [c.r * 255, c.g * 255, c.b * 255]);
    }
    return colors.get(m);
  }
  // Screen-space derivatives are constant over a triangle. Interpolate reciprocal
  // depth, and recover surface coordinates only for pixels that pass the Z test.
  function triangle(a, b, c, i) {
    const ax = a[b + 0],
      ay = a[b + 1],
      bx = a[c],
      by = a[c + 1],
      cx = a[i],
      cy = a[i + 1];
    const dx1 = bx - ax,
      dy1 = by - ay,
      dx2 = cx - ax,
      dy2 = cy - ay;
    const area = dx1 * dy2 - dx2 * dy1;
    if (area > -.06) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
    const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx))),
      y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    const ux = dy2 / area,
      uy = -dx2 / area,
      vx = -dy1 / area,
      vy = dx1 / area;
    const z0 = a[b + 2],
      z1 = a[c + 2],
      z2 = a[i + 2];
    const U0 = a[b + 3] * z0,
      U1 = a[c + 3] * z1,
      U2 = a[i + 3] * z2,
      V0 = a[b + 4] * z0,
      V1 = a[c + 4] * z1,
      V2 = a[i + 4] * z2;
    const R = a[b + 5],
      G = a[b + 6],
      B = a[b + 7],
      Ru = a[c + 5] - R,
      Rv = a[i + 5] - R,
      Gu = a[c + 6] - G,
      Gv = a[i + 6] - G,
      Bu = a[c + 7] - B,
      Bv = a[i + 7] - B;
    for (let y = y0; y <= y1; y++) {
      let u = (x0 - ax) * ux + (y - ay) * uy,
        v = (x0 - ax) * vx + (y - ay) * vy;
      let j = y * width + x0;
      for (let x = x0; x <= x1; x++, u += ux, v += vx, j++) {
        if (u < -.00002 || v < -.00002 || u + v > 1.00002) continue;
        const w = 1 - u - v,
          iz = z0 * w + z1 * u + z2 * v;
        if (iz <= depth[j]) continue;
        let r = R + Ru * u + Rv * v,
          g = G + Gu * u + Gv * v,
          bv = B + Bu * u + Bv * v,
          alpha = opacity;
        if (map) {
          let tx = (U0 * w + U1 * u + U2 * v) / iz,
            ty = 1 - (V0 * w + V1 * u + V2 * v) / iz;
          let k;
          if (ground) {
            const px = tx * 26 - 17,
              pz = ty * 26 - 11;
            const ambient = shade[4 * ((ty * 832 | 0) * 832 + (tx * 832 | 0))] / 255;
            let X = px / 2.48,
              Z = pz / 2.48;
            k = ((X - Math.floor(X)) * tw | 0) + tw * ((Z - Math.floor(Z)) * th | 0);
            const q = 4 * k,
              light = (.67 + .29 * ambient) * Math.sqrt(ambient);
            let hx = px + (px - eyeX) * 3.2 / eyeY,
              hz = pz + (pz - eyeZ) * 3.2 / eyeY;
            const dx = Math.abs(hx - 3.1 * Math.round(hx / 3.1)),
              dz = Math.abs(hz - 3.5 * Math.round(hz / 3.5));
            let refl = 0;
            if (dx < .79 && dz < .46) refl = (.79 - dx) * (.46 - dz) * 145;
            if (hz < -11 || hz > 15) {
              const t = (hz < -11 ? -11 - eyeZ : 15 - eyeZ) / (pz - eyeZ);
              const xx = eyeX + t * (px - eyeX),
                yy = eyeY * (t - 1);
              if (yy > .66 && yy < 3 && Math.abs(xx) < 7.4 && Math.abs(xx + 1) > .7)
                refl = 60 * Math.min(1, (yy - .66) * 2, (3 - yy) * 2) * Math.min(1, Math.abs(xx - Math.round(xx)) * 14);
            }
            r = map[q] * light + refl * ambient;
            g = map[q + 1] * light + refl * ambient;
            bv = map[q + 2] * light + refl * 1.13 * ambient;
          } else {
            const X = Math.max(0, Math.min(tw - 1, tx * tw | 0)),
              Y = Math.max(0, Math.min(th - 1, ty * th | 0));
            k = 4 * (Y * tw + X);
            r *= map[k] / 255;
            g *= map[k + 1] / 255;
            bv *= map[k + 2] / 255;
            alpha *= map[k + 3] / 255;
            if (film) {
              const shine = Math.max(0, (map[k] - 210) * .78);
              r += shine;
              g += shine;
              bv += shine
            }
          }
        }
        const q = j * 4;
        if (alpha < .999) {
          pixels[q] += (r - pixels[q]) * alpha;
          pixels[q + 1] += (g - pixels[q + 1]) * alpha;
          pixels[q + 2] += (bv - pixels[q + 2]) * alpha;
        } else {
          depth[j] = iz;
          pixels[q] = r;
          pixels[q + 1] = g;
          pixels[q + 2] = bv;
        }
      }
    }
  }

  function project(a, i) {
    const d = 1 / a[i + 2];
    a[i] = a[i] * fx * d + width * .5 - .5;
    a[i + 1] = height * .5 - .5 - a[i + 1] * fy * d;
    a[i + 2] = d;
  }

  function clip(a, b, c) {
    let n = 0,
      cur = a,
      prev = c;
    for (let j = 0; j < 3; j++) {
      const d = vtx[cur + 2],
        last = vtx[prev + 2];
      if ((d < near) !== (last < near)) {
        const t = (near - last) / (d - last);
        for (let k = 0; k < 8; k++) cut[n + k] = vtx[prev + k] + (vtx[cur + k] - vtx[prev + k]) * t;
        n += 8;
      }
      if (d >= near) {
        for (let k = 0; k < 8; k++) cut[n + k] = vtx[cur + k];
        n += 8
      }
      prev = cur;
      cur = j === 0 ? b : c;
    }
    for (let i = 0; i < n; i += 8) project(cut, i);
    if (n >= 24) triangle(cut, 0, 8, 16);
    if (n === 32) triangle(cut, 0, 16, 24);
  }

  function geometry(g, m, base, constant) {
    const e = modelView.multiplyMatrices(view, m).elements,
      z = -e[14];
    const me = m.elements;
    const scale = Math.max(me[0] * me[0] + me[1] * me[1] + me[2] * me[2], me[4] * me[4] + me[5] * me[5] + me[6] * me[6],
      me[8] * me[8] + me[9] * me[9] + me[10] * me[10]);
    const radius = Math.sqrt(scale) * 1.23;
    if (constant && radius < 2 && (z + radius < near || Math.abs(e[12]) > (z + radius) * width / (2 * fx) + radius ||
        Math.abs(e[13]) > (z + radius) * height / (2 * fy) + radius)) return;
    const {
      position,
      normal: norm,
      uv,
      color
    } = g.attributes;
    const pos = position.array,
      N = norm.array,
      U = uv?.array,
      C = color?.array;
    const length = position.count;
    if (vtx.length < length * 8) vtx = new Float32Array(length * 8);
    const nm = normal.getNormalMatrix(m).elements;
    let behind = false,
      front = false;
    for (let i = 0; i < length; i++) {
      const p = i * 3,
        o = i * 8,
        x = pos[p],
        y = pos[p + 1],
        z = pos[p + 2];
      vtx[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      vtx[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      vtx[o + 2] = -e[2] * x - e[6] * y - e[10] * z - e[14];
      if (vtx[o + 2] < near) behind = true;
      else front = true;
      vtx[o + 3] = U ? U[i * 2] : 0;
      vtx[o + 4] = U ? U[i * 2 + 1] : 0;
      let L = 1;
      if (lit) {
        const nx = N[p],
          ny = N[p + 1],
          nz = N[p + 2];
        const a = nm[0] * nx + nm[3] * ny + nm[6] * nz,
          b = nm[1] * nx + nm[4] * ny + nm[7] * nz,
          c = nm[2] * nx + nm[5] * ny + nm[8] * nz;
        const inv = 1 / Math.sqrt(a * a + b * b + c * c + .00000001);
        L = .748 + (.1 * b + .29 * Math.max(0, -.34 * a + .73 * b - .56 * c) + .17 * Math.max(0, .41 * a + .44 * b + .72
          * c)) * inv;
      }
      if (C) {
        vtx[o + 5] = base[0] * L * Math.sqrt(C[p]);
        vtx[o + 6] = base[1] * L * Math.sqrt(C[p + 1]);
        vtx[o + 7] = base[2] * L * Math.sqrt(C[p + 2]);
      } else {
        vtx[o + 5] = base[0] * L;
        vtx[o + 6] = base[1] * L;
        vtx[o + 7] = base[2] * L;
      }
    }
    if (!front) return;
    const index = g.index.array;
    if (behind) {
      for (let j = 0; j < index.length; j += 3) clip(index[j] * 8, index[j + 1] * 8, index[j + 2] * 8);
    } else {
      for (let j = 0; j < length; j++) project(vtx, j * 8);
      for (let j = 0; j < index.length; j += 3) triangle(vtx, index[j] * 8, index[j + 1] * 8, index[j + 2] * 8);
    }
  }

  function paint(o) {
    let color = initSurface(o.material);
    if (o.isInstancedMesh) {
      for (let n = 0; n < o.count; n++) {
        o.getMatrixAt(n, instance);
        instance.premultiply(o.matrixWorld);
        geometry(o.geometry, instance, color, true);
      }
    } else geometry(o.geometry, o.matrixWorld, color, false);
  }
  const fixed = [],
    actors = [],
    transparent = [];

  function render(scene, camera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    view.copy(camera.matrixWorldInverse);
    const changed = dirty || previous.elements.some((v, i) => Math.abs(v - view.elements[i]) > .000008);
    fixed.length = actors.length = transparent.length = 0;
    scene.traverseVisible(o => {
      if (!o.isMesh) return;
      if (o.material.transparent) {
        transparent.push(o);
        return
      }
      if (o.isInstancedMesh || o.material.isShaderMaterial || o.geometry.isPlaneGeometry) {
        if (changed) fixed.push(o);
      } else actors.push(o);
    });
    if (changed) {
      eyeX = camera.position.x;
      eyeY = camera.position.y;
      eyeZ = camera.position.z;
      fx = width * .5 * camera.projectionMatrix.elements[0];
      fy = height * .5 * camera.projectionMatrix.elements[5];
      near = camera.near;
      // Keep the same background as WebGL, including the cutaway floor plan.
      const rgb = scene.background?.getHex?.(T.SRGBColorSpace) ?? 0xffffff;
      pixels[0] = rgb >> 16;
      pixels[1] = (rgb >> 8) & 255;
      pixels[2] = rgb & 255;
      pixels[3] = 255;
      pixelWords.fill(pixelWords[0]);
      depth.fill(0);
      for (let o of fixed) paint(o);
      backdrop.set(pixels);
      staticZ.set(depth);
      previous.copy(view);
      dirty = false;
    } else {
      pixels.set(backdrop);
      depth.set(staticZ)
    }
    for (let o of actors) paint(o);
    for (let o of transparent) paint(o);
    context.putImageData(buffer, 0, 0);
  }
  return {
    software: true,
    domElement: canvas,
    shadowMap: {},
    capabilities: {
      getMaxAnisotropy: () => 1
    },
    setSize: size,
    render,
    setPixelRatio(r) {
      ratio = r;
      if (screenW) size(screenW, screenH)
    }
  };
}
