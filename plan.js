// Metres. Looking out of the studio (+z), the visitor's right is -x.
// The two glass doors face +x. The workshop door faces -z.
export const studio = Object.freeze({x:-5.375, z:0, width:2.65});
export const workshop = Object.freeze({x:studio.x, z:9.4, width:studio.width});
export const officeWall = -9;
export const offices = Object.freeze([1,2].map(n => Object.freeze({
  n, x:officeWall, z:workshop.z * (n - .5) / 2, width:1.94
})));
export const insideFactory = (x,z) => x >= officeWall || z >= 0;
