// 507호의 무대. 벽 네 장, 이불, 휴대전화 두 대, 문구멍 너머 복도. 단위는 미터다.
var SCENE = {
  base: { set: 'room', pos: [0, 1.2, 0.75], yaw: 0, pitch: -6, minPitch: -58, maxPitch: 34, fovTall: 64, fovWide: 54 },
  panels: [
    { id: 'door', set: 'room', art: 'door', w: 4.2, h: 2.4, pos: [0, 1.2, -2.1] },
    { id: 'desk', set: 'room', art: 'desk', w: 4.2, h: 2.4, pos: [2.1, 1.2, 0], rot: [0, -90, 0] },
    { id: 'bath', set: 'room', art: 'bath', w: 4.2, h: 2.4, pos: [-2.1, 1.2, 0], rot: [0, 90, 0] },
    { id: 'bed', set: 'room', art: 'bed', w: 4.2, h: 2.4, pos: [0, 1.2, 2.1], rot: [0, 180, 0] },
    { set: 'room', art: 'ceiling', color: 0xb8b0a4, w: 4.2, h: 4.2, pos: [0, 2.4, 0], rot: [90, 0, 0] },
    { set: 'room', art: 'floor', repeat: [2, 3], w: 4.2, h: 4.2, pos: [0, 0, 0], rot: [-90, 0, 0] },
    { set: 'room', art: 'quilt', repeat: [2, 1], w: 1.7, h: 0.5, depth: 2.3, color: 0x8d867c, pos: [0.05, 0.24, 0.95] },
    { set: 'room', art: 'quilt', repeat: [2, 1], w: 1.7, h: 2.3, pos: [0.05, 0.492, 0.95], rot: [-90, 0, 0] },
    { set: 'room', color: 0x0b0b0d, w: 0.142, h: 0.284, depth: 0.014, pos: [-0.2, 0.51, 0.0], rot: [-82, 8, 0] },
    { set: 'room', color: 0x0b0b0d, w: 0.142, h: 0.284, depth: 0.014, pos: [0.24, 0.51, 0.02], rot: [-82, -10, 0] },
    { id: 'newphone', set: 'room', art: 'ph_call', w: 0.13, h: 0.267, pos: [-0.2, 0.519, 0.0], rot: [-82, 8, 0] },
    { id: 'mine', set: 'room', art: 'ph_mine', w: 0.13, h: 0.267, pos: [0.24, 0.519, 0.02], rot: [-82, -10, 0] },
    { id: 'hall', set: 'hall', art: 'hall', w: 7.11, h: 4, pos: [0, 0, -5] },
    { id: 'hallOfficer', set: 'hall', art: 'officer', alpha: true, hidden: true, order: 8, w: 1.67, h: 3.48, pos: [0, -0.36, -4.88] }
  ],
  items: {
    letter: { panel: 'desk', uv: [0.456, 0.662], size: [0.14, 0.12], fit: [0.95, 0.75] },
    newphone: { panel: 'newphone', size: [1.6, 1.3], view: 'newphone' },
    notice: { panel: 'door', uv: [0.691, 0.389], size: [0.09, 0.22], fit: [0.62, 0.72] },
    peep: { panel: 'door', uv: [0.5, 0.372], size: [0.12, 0.16], view: 'peep' },
    mine: { panel: 'mine', size: [1.6, 1.3], from: [0.16, 0.98, 0.3], fit: [0.3, 0.32] },
    phone: { panel: 'bed', uv: [0.205, 0.735], size: [0.14, 0.16], fit: [0.85, 0.62] }
  },
  views: {
    door: { pos: [0, 1.25, 0.75], look: [0, 1.3, -2.1], fit: [1.7, 2.0] },
    newphone: { pos: [-0.17, 0.98, 0.28], look: [-0.2, 0.52, 0], fit: [0.3, 0.32] },
    peep: { set: 'hall', pos: [0, 0, 0], look: [0, 0, -5], fit: [3.8, 3.8], mask: 'peep' },
    police: { pos: [0, 1.25, 0.75], look: [0, 1.12, -1.85], fit: [1.35, 1.7] }
  },
  props: {
    newphone: {
      panel: 'newphone', first: 'call',
      values: {
        call: 'ph_call',
        play: [['ph_home', 1100], ['ph_bank', 1300], ['ph_bank2', 1900], ['ph_call', 0]],
        drain: [['ph_home', 700], ['ph_bank', 900], ['ph_bank2', 0]],
        off: null
      }
    },
    hallOfficer: { panel: 'hallOfficer', first: false, values: { 'true': true, 'false': false } }
  },
  man: {
    sheets: ['manLook', 'manBack', 'manCap'],
    aspect: 424 / 968,
    anchor: 0.6,
    poses: {
      door: { places: [{ set: 'hall', at: [0, -2.13, -4.9], h: 3.48 }] },
      stairs: { dim: 0.32, places: [{ set: 'hall', at: [0.09, -0.4, -4.95], h: 0.72 }] }
    }
  },
  officer: { set: 'room', at: [0, 0.02, -1.85], h: 1.8, siren: false }
};
