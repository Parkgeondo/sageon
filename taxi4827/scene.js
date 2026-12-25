// 택시 안의 무대. 그림 네 면이 운전석을 둘러싸고, 앞유리 뒤로 밤길이 흐른다. 앞 판까지의 거리를 1로 잡는다.
var SCENE = {
  base: { set: 'car', pos: [0, 0, 0], yaw: 0, pitch: -1, minPitch: -13, maxPitch: 13, fovTall: 58, fovWide: 46 },
  road: { set: 'car', art: 'street', w: 4.9, h: 2.757, x: 0, y: 0.08, z: -2.2, vanish: [0.52, 0.51], zoom: 0.55, sec: 4.6 },
  panels: [
    { id: 'front', set: 'car', art: 'front', alpha: true, order: 1, w: 2, h: 1.125, pos: [0, 0, -1] },
    { id: 'mirrorGuest', set: 'car', art: 'mirror', alpha: true, withMan: 'seat', order: 2, w: 0.38235, h: 0.125, pos: [0.05147, 0.31618, -0.998] },
    { id: 'nav', set: 'car', art: 'nav', alpha: true, order: 3, w: 0.1882, h: 0.1118, pos: [0.0714, -0.0239, -0.997], rot: [0, 0, -1.4] },
    { id: 'card', set: 'car', art: 'card', alpha: true, order: 3, w: 0.165, h: 0.094, pos: [0.4884, -0.0485, -0.997], rot: [0, 0, -1.9] },
    { id: 'meter', set: 'car', art: 'meter', alpha: true, order: 3, w: 0.1066, h: 0.0437, pos: [0.1287, -0.209, -0.997], rot: [0, 0, -1.3] },
    { set: 'car', color: 0x08080a, alpha: true, order: 3, w: 0.104, h: 0.206, pos: [0.335, -0.245, -0.996], rot: [0, 0, -4] },
    { id: 'myphone', set: 'car', art: 'ph_sms', alpha: true, order: 4, w: 0.094, h: 0.193, pos: [0.335, -0.245, -0.995], rot: [0, 0, -4] },
    { id: 'right', set: 'car', art: 'right', w: 2, h: 1.125, pos: [1, 0, 0], rot: [0, -90, 0] },
    { id: 'left', set: 'car', art: 'left', w: 2, h: 1.125, pos: [-1, 0, 0], rot: [0, 90, 0] },
    { id: 'back', set: 'car', art: 'back', w: 2, h: 1.125, pos: [0, 0, 1], rot: [0, 180, 0] },
    { id: 'flyer', set: 'car', art: 'flyer', hidden: true, order: 5, w: 0.2, h: 0.142, pos: [-0.1, -0.33, 0.985], rot: [0, 180, 7] },
    { set: 'car', color: 0x111113, w: 2, h: 2, pos: [0, 0.5625, 0], rot: [90, 0, 0] },
    { set: 'car', color: 0x070708, w: 2, h: 2, pos: [0, -0.5625, 0], rot: [-90, 0, 0] },
    { set: 'car', color: 0x0b0b0d, alpha: true, shade: 'post', order: 8, w: 0.36, h: 1.13, pos: [0.94, 0, -0.94], rot: [0, -45, 0] },
    { set: 'car', color: 0x0b0b0d, alpha: true, shade: 'post', order: 8, w: 0.36, h: 1.13, pos: [-0.94, 0, -0.94], rot: [0, 45, 0] },
    { set: 'car', color: 0x0b0b0d, alpha: true, shade: 'post', order: 8, w: 0.36, h: 1.13, pos: [0.94, 0, 0.94], rot: [0, -135, 0] },
    { set: 'car', color: 0x0b0b0d, alpha: true, shade: 'post', order: 8, w: 0.36, h: 1.13, pos: [-0.94, 0, 0.94], rot: [0, 135, 0] },
    { set: 'car', color: 0x070708, alpha: true, shade: 'floor', order: 7, w: 2, h: 0.18, pos: [0, -0.4725, -0.99], rot: [0, 0, 0] },
    { set: 'car', color: 0x070708, alpha: true, shade: 'floor', order: 7, w: 2, h: 0.18, pos: [0.99, -0.4725, 0], rot: [0, -90, 0] },
    { set: 'car', color: 0x070708, alpha: true, shade: 'floor', order: 7, w: 2, h: 0.18, pos: [-0.99, -0.4725, 0], rot: [0, 90, 0] },
    { set: 'car', color: 0x070708, alpha: true, shade: 'floor', order: 7, w: 2, h: 0.18, pos: [0, -0.4725, 0.98], rot: [0, 180, 0] },
    { id: 'rear', set: 'rear', art: 'back', flip: true, w: 2, h: 1.125, pos: [0, 0, -1] }
  ],
  items: {
    mirror: { panel: 'front', uv: [0.5257, 0.219], size: [0.21, 0.12], view: 'mirror' },
    nav: { panel: 'nav', size: [1.2, 1.2], fit: [0.3, 0.2] },
    seat: { panel: 'back', uv: [0.55, 0.62], size: [0.4, 0.75], fit: [0.62, 0.62] },
    fare: { panel: 'meter', size: [1.4, 1.6], fit: [0.24, 0.16] },
    card: { panel: 'card', size: [1.2, 1.2], fit: [0.28, 0.18] },
    phone: { panel: 'myphone', size: [1.3, 1.1], fit: [0.26, 0.24] }
  },
  views: {
    front: { look: [0.02, 0.03, -1], fit: [1.05, 0.95] },
    mirror: { set: 'rear', pos: [0, 0, 0], look: [-0.1, 0.02, -1], fit: [0.86, 0.8], mask: 'mirror' },
    outside: { look: [0.33, 0.06, -1], fit: [0.5, 0.42] },
    police: { look: [0.3, 0.06, -1], fit: [0.6, 0.5] },
    flyer: { look: [-0.1, -0.3, 1], fit: [0.4, 0.3] }
  },
  props: {
    road: {
      road: true, first: 'stop',
      values: {
        drive: { art: 'street', speed: 1 },
        stop: { art: 'street', speed: 0 },
        lamp: { art: 'lamp', speed: 0, y: 0.26 }
      }
    },
    flyer: { panel: 'flyer', first: false, values: { 'true': true, 'false': false } }
  },
  man: {
    sheets: ['manLook', 'manBag', 'manBack'],
    aspect: 480 / 746,
    anchor: 0.7,
    poses: {
      seat: {
        places: [
          { set: 'car', at: [-0.102, -0.614, 0.99], h: 0.9485, rotY: 180 },
          { set: 'rear', at: [-0.102, -0.614, -0.99], h: 0.9485, flip: true }
        ]
      }
    }
  },
  officer: { set: 'car', at: [0.4, -0.52, -2.1], h: 1.12, order: -5 }
};