// 배경 질감: 색 그림을 그대로 요철과 거칠기 지도로도 써서 표면을 살린다.
// 세 편(정류장, 302호, 현관)이 같은 파일을 쓴다. 고칠 때는 세 편을 함께 고친다.
(function (root) {
  'use strict';

  // 상자 모양 도형의 그림 좌표를 미터 단위로 다시 만든다(면마다 가장 가까운 축으로 투영).
  function projectBoxUv(geo) {
    if (!geo || !geo.attributes || geo.userData.surfaceUv) {
      return false;
    }
    var p = geo.attributes.position;
    var n = geo.attributes.normal;
    var uv = geo.attributes.uv;
    if (!p || !n || !uv) {
      return false;
    }
    for (var i = 0; i < p.count; i++) {
      var ax = Math.abs(n.getX(i));
      var ay = Math.abs(n.getY(i));
      var az = Math.abs(n.getZ(i));
      if (ay >= ax && ay >= az) {
        uv.setXY(i, p.getX(i), p.getZ(i));
      } else if (ax >= az) {
        uv.setXY(i, p.getZ(i), p.getY(i));
      } else {
        uv.setXY(i, p.getX(i), p.getY(i));
      }
    }
    uv.needsUpdate = true;
    geo.userData.surfaceUv = true;
    return true;
  }

  // 이미 그림이 있는 재질에 요철과 거칠기를 더한다.
  function relief(mat, tex, opts) {
    if (!mat || !tex) {
      return;
    }
    mat.bumpMap = tex;
    mat.bumpScale = opts.bump;
    if (opts.rough !== undefined) {
      mat.roughnessMap = tex;
      mat.roughness = opts.rough;
    }
    mat.needsUpdate = true;
  }

  // opts: { THREE, art, anisotropy, onTexture(tex), onReady() }
  function create(opts) {
    var THREE = opts.THREE;
    var art = opts.art || {};
    var cache = {};
    var keyed = [];

    // 단색 재질에 새 그림을 입힌다. 그림을 못 읽으면 원래 단색이 그대로 남는다.
    // o: { key, repeat, bump, rough, color, noMap }
    function cover(mat, o) {
      if (keyed.indexOf(mat) === -1) {
        keyed.push(mat);
      }
      var id = o.key + '|' + o.repeat;
      var use = function (tex) {
        if (!o.noMap) {
          mat.map = tex;
          if (o.color !== undefined) {
            mat.color.set(o.color);
          }
        }
        relief(mat, tex, o);
      };
      var entry = cache[id];
      if (entry) {
        if (entry.tex) {
          use(entry.tex);
        } else if (!entry.failed) {
          entry.waiting.push(use);
        }
        return;
      }
      entry = cache[id] = { tex: null, failed: false, waiting: [use] };
      if (!art[o.key]) {
        entry.failed = true;
        return;
      }
      var img = new Image();
      img.onload = function () {
        var tex = new THREE.Texture(img);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(o.repeat, o.repeat);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = opts.anisotropy || 4;
        tex.needsUpdate = true;
        entry.tex = tex;
        if (opts.onTexture) {
          opts.onTexture(tex);
        }
        for (var i = 0; i < entry.waiting.length; i++) {
          entry.waiting[i](tex);
        }
        entry.waiting = [];
        if (opts.onReady) {
          opts.onReady();
        }
      };
      img.onerror = function () {
        entry.failed = true;
        entry.waiting = [];
      };
      img.src = art[o.key];
    }

    // 장면을 다 만든 뒤 한 번 부른다. cover를 쓴 재질의 도형만 좌표를 바꾼다.
    function projectScene(scene) {
      scene.traverse(function (obj) {
        if (obj.isMesh && keyed.indexOf(obj.material) !== -1) {
          projectBoxUv(obj.geometry);
        }
      });
    }

    return { cover: cover, projectScene: projectScene };
  }

  root.Surface = { create: create, relief: relief, projectBoxUv: projectBoxUv };
})(typeof window !== 'undefined' ? window : globalThis);
