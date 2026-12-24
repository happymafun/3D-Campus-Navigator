/**
 * 原生 Three.js 教学楼 3D 导览场景引擎
 * 适配汕头大学东海岸校区 E栋教学楼（南北双塔庭院式建筑，北塔 1F–5F，南塔 1F–8F）
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BUILDING_CONFIG, FLOORS, ROOMS, ROOM_TYPES } from '../data/buildingData.js';

const DEFAULT_CAMERA_POS = new THREE.Vector3(56, 56, 76);
const DEFAULT_TARGET = new THREE.Vector3(-8, 12, 0);

const LANDMARK_LABEL_TYPES = new Set(['entrance', 'terrace', 'computer', 'lab_liberal']);
const UTILITY_LABEL_TYPES = new Set(['stairs', 'elevator', 'restroom', 'boiler', 'vending']);

export class BuildingScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks; // { onSelectRoom, onHoverRoom }

    // 交互状态
    this.activeFloor = null; // null 表示全部楼层，1~8 表示单层剖切
    this.isExploded = false;
    this.showLabels = true;
    this.selectedRoomId = null;
    this.hoveredRoomId = null;
    this.currentRoute = null;

    // 内部引用集合
    this.floorGroups = new Map();
    this.roomVisuals = new Map();
    this.clickableMeshes = [];
    this.labelSprites = [];
    this.elevatorCabins = []; // { mesh, baseX, baseZ, maxFloor }

    // 路线渲染组
    this.routeGroup = new THREE.Group();
    this.routeGroup.name = 'RouteOverlay';
    this.routeFlowTexture = this.createRouteFlowTexture();
    this.routePins = [];
    this.selectedRing = null;

    // 相机平滑过渡状态
    this.cameraAnim = null;

    // 射线拾取状态
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this.clock = new THREE.Clock();
    this.rafId = null;
    this.lastRouteFloorYsKey = '';

    this.initRendererAndScene();
    this.initLights();
    this.initCampusGround();
    this.buildAllFloors();
    this.scene.add(this.routeGroup);
    this.initSelectionBeacon();
    this.updateVisualStates();
    this.bindEvents();
    this.animate();
  }

  initRendererAndScene() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeaf0f7);
    this.scene.fog = new THREE.Fog(0xeaf0f7, 165, 380);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 550);
    this.camera.position.copy(DEFAULT_CAMERA_POS);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 240;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.035;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraAnim = null;
    });
  }

  initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.08);
    hemi.position.set(0, 80, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffcf5, 1.25);
    sun.position.set(58, 92, 62);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 15;
    sun.shadow.camera.far = 260;
    const d = 68;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.48);
    fill.position.set(-55, 40, -45);
    this.scene.add(fill);
  }

  initCampusGround() {
    const groundGroup = new THREE.Group();

    // 淡雅大地面
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: 0xe2eaf3, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.34;
    ground.receiveShadow = true;
    groundGroup.add(ground);

    const grid = new THREE.GridHelper(240, 60, 0xcbd5e1, 0xd8e2ee);
    grid.position.y = -0.32;
    groundGroup.add(grid);

    // E栋教学楼整体广场基座
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(54, 0.3, 84),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88 })
    );
    plinth.position.set(0, -0.17, -1);
    plinth.receiveShadow = true;
    groundGroup.add(plinth);

    // 南北塔之间 1F 室外中庭广场
    const midPlaza = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.04, 12.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.86 })
    );
    midPlaza.position.set(-4.5, 0.01, -1.0);
    midPlaza.receiveShadow = true;
    groundGroup.add(midPlaza);

    // 主校门方向南入口步道 & 遮阳感雨棚
    const southWalk = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.05, 8.2),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.82 })
    );
    southWalk.position.set(-2.5, 0.01, 38.2);
    southWalk.receiveShadow = true;
    groundGroup.add(southWalk);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.2, 2.8),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.35,
        transparent: true,
        opacity: 0.82,
      })
    );
    canopy.position.set(-2.5, 3.1, 35.6);
    canopy.castShadow = true;
    groundGroup.add(canopy);

    // 校园极简绿化树与草坪
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0xbbf7d0, roughness: 0.9 });
    const lawns = [
      [-23, 0, -21, 5.5, 22],
      [-23, 0, 19, 5.5, 22],
      [-14, 0, 38.5, 11, 4.0],
      [9, 0, 38.5, 11, 4.0],
    ];
    for (const [lx, ly, lz, lw, ld] of lawns) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.06, ld), lawnMat);
      lawn.position.set(lx, ly + 0.01, lz);
      lawn.receiveShadow = true;
      groundGroup.add(lawn);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.78 });
    const treePositions = [
      [-23, -30], [-23, -18], [-23, -10], [-23, 8], [-23, 20], [-23, 30],
      [-17, 38.5], [-10, 38.5], [6, 38.5], [12, 38.5],
      [23.5, -28], [23.5, -16], [23.5, 12], [23.5, 24],
    ];
    for (const [tx, tz] of treePositions) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.3, 8), trunkMat);
      trunk.position.set(tx, 0.65, tz);
      trunk.castShadow = true;
      groundGroup.add(trunk);

      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat);
      crown.position.set(tx, 2.15, tz);
      crown.castShadow = true;
      groundGroup.add(crown);
    }

    // 地标 1：东北侧 钟楼
    const clockGroup = new THREE.Group();
    const clockBase = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 24, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    clockBase.position.y = 12;
    clockBase.castShadow = true;
    clockGroup.add(clockBase);
    const clockTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 3.6, 4.8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
    );
    clockTop.position.y = 25.8;
    clockGroup.add(clockTop);
    const clockLabel = this.createTextSprite('钟楼', {
      bgColor: 'rgba(15, 23, 42, 0.88)',
      textColor: '#ffffff',
      borderColor: '#38bdf8',
      fontSize: 28,
      scale: 0.04,
    });
    clockLabel.position.y = 30.5;
    clockGroup.add(clockLabel);
    clockGroup.position.set(22, 0, -40);
    groundGroup.add(clockGroup);

    // 地标 2：东侧 图书馆（圆形地标建筑体块）
    const libGroup = new THREE.Group();
    const libMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 19, 14, 36),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.5,
        transparent: true,
        opacity: 0.72,
      })
    );
    libMesh.position.y = 7;
    libMesh.receiveShadow = true;
    libGroup.add(libMesh);
    const libRim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(18.05, 19.05, 14.05, 36)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
    );
    libRim.position.y = 7;
    libGroup.add(libRim);
    const libLabel = this.createTextSprite('图书馆 Library', {
      bgColor: 'rgba(255, 255, 255, 0.92)',
      textColor: '#0f172a',
      borderColor: '#94a3b8',
      fontSize: 30,
      scale: 0.045,
    });
    libLabel.position.y = 18.5;
    libGroup.add(libLabel);
    libGroup.position.set(48, 0, -2);
    groundGroup.add(libGroup);

    // 地面方位与南北塔标识
    const badges = [
      { text: 'N 北', x: -5, z: -45 },
      { text: 'S 南 · 主校门 / 地上停车场', x: -2.5, z: 45 },
      { text: 'W 西', x: -32, z: -1 },
      { text: 'E 东 · 图书馆方向', x: 30, z: -1 },
      { text: '北塔 (1F–5F)', x: -26.5, z: -21.5, bg: 'rgba(30, 64, 175, 0.9)', fg: '#fff', bc: '#93c5fd' },
      { text: '南塔 (1F–8F)', x: -26.5, z: 19.5, bg: 'rgba(180, 83, 9, 0.9)', fg: '#fff', bc: '#fcd34d' },
    ];
    for (const b of badges) {
      const sprite = this.createTextSprite(b.text, {
        bgColor: b.bg || 'rgba(255, 255, 255, 0.9)',
        textColor: b.fg || '#475569',
        borderColor: b.bc || '#cbd5e1',
        fontSize: 28,
        scale: 0.04,
      });
      sprite.position.set(b.x, 0.6, b.z);
      groundGroup.add(sprite);
    }

    this.scene.add(groundGroup);
  }

  buildAllFloors() {
    const { slabThickness } = BUILDING_CONFIG;

    for (const floor of FLOORS) {
      const group = new THREE.Group();
      group.position.y = floor.elevation;
      group.name = `Floor_${floor.level}`;

      const floorMaterials = [];
      const floorLabelSprites = [];
      const floorRoomEntries = [];

      // 1. 分块楼板（天然保留双塔中庭采光井、东侧独立教学区、连廊与 6F–8F 仅南塔）
      const slabMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.72,
        metalness: 0.04,
        transparent: true,
        opacity: 1,
      });
      floorMaterials.push({ mat: slabMat, baseOpacity: 1 });

      const slabEdgeMat = new THREE.LineBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.58,
      });
      floorMaterials.push({ mat: slabEdgeMat, baseOpacity: 0.58 });

      for (const s of floor.slabs) {
        const w = s.x2 - s.x1;
        const d = s.z2 - s.z1;
        const geo = new THREE.BoxGeometry(w, slabThickness, d);
        const mesh = new THREE.Mesh(geo, slabMat);
        mesh.position.set((s.x1 + s.x2) / 2, slabThickness / 2, (s.z1 + s.z2) / 2);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        group.add(mesh);

        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), slabEdgeMat);
        edges.position.copy(mesh.position);
        group.add(edges);
      }

      // 2. 走廊与跨塔连廊覆盖层
      const indoorCorrMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.85,
        transparent: true,
        opacity: 0.94,
      });
      floorMaterials.push({ mat: indoorCorrMat, baseOpacity: 0.94 });

      const skybridgeMat = new THREE.MeshStandardMaterial({
        color: 0xe7e5da,
        roughness: 0.8,
        transparent: true,
        opacity: 0.96,
      });
      floorMaterials.push({ mat: skybridgeMat, baseOpacity: 0.96 });

      const outdoorMat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.88,
        transparent: true,
        opacity: 0.72,
      });
      floorMaterials.push({ mat: outdoorMat, baseOpacity: 0.72 });

      const railMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.25,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      floorMaterials.push({ mat: railMat, baseOpacity: 0.34 });

      for (const c of floor.corridors) {
        const w = c.x2 - c.x1;
        const d = c.z2 - c.z1;
        const mat = c.kind === 'skybridge' ? skybridgeMat : c.kind === 'outdoor' ? outdoorMat : indoorCorrMat;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
        mesh.position.set((c.x1 + c.x2) / 2, slabThickness + 0.025, (c.z1 + c.z2) / 2);
        mesh.receiveShadow = true;
        group.add(mesh);

        // 为跨塔连廊添加低矮玻璃护栏与文字标签，突出南北塔互通位置
        if (c.kind === 'skybridge') {
          const railH = 1.05;
          for (const rx of [c.x1 + 0.08, c.x2 - 0.08]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, railH, d), railMat);
            rail.position.set(rx, slabThickness + railH / 2, (c.z1 + c.z2) / 2);
            group.add(rail);
          }
          if (c.label) {
            const bSprite = this.createTextSprite(c.label, {
              bgColor: 'rgba(254, 243, 199, 0.94)',
              textColor: '#92400e',
              borderColor: '#d97706',
              fontSize: 22,
              scale: 0.028,
            });
            bSprite.position.set((c.x1 + c.x2) / 2, slabThickness + 2.6, (c.z1 + c.z2) / 2);
            group.add(bSprite);
            floorLabelSprites.push(bSprite);
          }
        }
      }

      // 3. 楼层悬浮编号牌（1F–5F 置于中段西侧，6F–8F 置于南塔西侧）
      const badgeZ = floor.hasNorthTower ? -1.0 : 19.5;
      const floorBadge = this.createTextSprite(floor.code, {
        bgColor: 'rgba(15, 23, 42, 0.88)',
        textColor: '#ffffff',
        borderColor: floor.hasNorthTower ? '#38bdf8' : '#fbbf24',
        fontSize: 32,
        scale: 0.036,
      });
      floorBadge.position.set(-22.2, slabThickness + 1.4, badgeZ);
      group.add(floorBadge);

      // 4. 构建该层所有房间
      const floorRooms = ROOMS.filter((r) => r.floor === floor.level);
      for (const room of floorRooms) {
        const visual = this.buildRoomMesh(room, floorMaterials, floorLabelSprites);
        group.add(visual.group);
        this.roomVisuals.set(room.id, visual);
        floorRoomEntries.push(visual);
      }

      this.scene.add(group);
      this.floorGroups.set(floor.level, {
        floor,
        group,
        currentY: floor.elevation,
        targetY: floor.elevation,
        materials: floorMaterials,
        labelSprites: floorLabelSprites,
        roomEntries: floorRoomEntries,
        floorBadge,
      });
    }
  }

  buildRoomMesh(room, floorMaterials, floorLabelSprites) {
    const { slabThickness, wallHeight } = BUILDING_CONFIG;
    const typeStyle = ROOM_TYPES[room.type] || ROOM_TYPES.classroom;
    const { cx, cz, w, d } = room.bounds;
    const inset = 0.08;
    const innerW = Math.max(0.5, w - inset * 2);
    const innerD = Math.max(0.5, d - inset * 2);

    const roomGroup = new THREE.Group();
    roomGroup.name = `Room_${room.id}`;

    // 房间彩色底板
    const padHeight = room.type === 'terrace' ? 0.06 : room.type === 'entrance' ? 0.08 : 0.11;
    const fillMat = new THREE.MeshStandardMaterial({
      color: typeStyle.color,
      roughness: 0.58,
      metalness: 0.03,
      transparent: true,
      opacity: room.type === 'restricted' ? 0.86 : 0.94,
    });

    const padMesh = new THREE.Mesh(new THREE.BoxGeometry(innerW, padHeight, innerD), fillMat);
    padMesh.position.set(cx, slabThickness + padHeight / 2 + 0.01, cz);
    padMesh.receiveShadow = true;
    padMesh.userData.roomId = room.id;
    roomGroup.add(padMesh);

    // 房间墙体外壳（无顶盖）
    let roomWallH = wallHeight * 0.78;
    if (room.type === 'terrace') roomWallH = 0.55;
    else if (room.type === 'vending') roomWallH = 1.65;
    else if (room.type === 'entrance') roomWallH = 1.45;
    else if (room.type === 'elevator') roomWallH = BUILDING_CONFIG.floorHeight - 0.12;

    const baseWallOpacity =
      room.type === 'elevator'
        ? 0.62
        : room.type === 'terrace'
          ? 0.25
          : room.type === 'restricted'
            ? 0.28
            : 0.36;

    const wallMat = new THREE.MeshStandardMaterial({
      color: typeStyle.color,
      roughness: 0.38,
      metalness: 0.05,
      transparent: true,
      opacity: baseWallOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const wallY = slabThickness + roomWallH / 2;
    const wallBoxGeo = new THREE.BoxGeometry(innerW, roomWallH, innerD);
    const edgeMat = new THREE.LineBasicMaterial({
      color: typeStyle.borderColor,
      transparent: true,
      opacity: room.type === 'restricted' ? 0.55 : 0.78,
    });
    const edgeLines = new THREE.LineSegments(new THREE.EdgesGeometry(wallBoxGeo), edgeMat);
    edgeLines.position.set(cx, wallY, cz);
    roomGroup.add(edgeLines);

    const hitMesh = new THREE.Mesh(wallBoxGeo, wallMat);
    hitMesh.position.set(cx, wallY, cz);
    hitMesh.userData.roomId = room.id;
    roomGroup.add(hitMesh);
    this.clickableMeshes.push(hitMesh);

    // 特殊细节：步梯台阶
    if (room.type === 'stairs') {
      const stepMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.65,
        transparent: true,
        opacity: 0.88,
      });
      floorMaterials.push({ mat: stepMat, baseOpacity: 0.88 });
      const stepsCount = 6;
      const stepD = Math.max(0.25, (innerD - 0.5) / stepsCount);
      const stepH = (BUILDING_CONFIG.floorHeight - 0.6) / stepsCount;
      for (let s = 0; s < stepsCount; s++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(innerW * 0.62, stepH * (s + 1), stepD * 0.88),
          stepMat
        );
        step.position.set(
          cx,
          slabThickness + (stepH * (s + 1)) / 2,
          room.bounds.z2 - 0.35 - stepD * (s + 0.5)
        );
        roomGroup.add(step);
      }
    }

    // 特殊细节：电梯轿厢（北塔仅在 1F–5F 往返，南塔在 1F–8F 往返）
    if (room.type === 'elevator' && room.floor === 1) {
      const maxFloor = room.tower === 'north' ? 5 : 8;
      const cabinMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      });
      const cabW = Math.min(1.6, innerW * 0.72);
      const cabD = Math.min(1.8, innerD * 0.5);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabW, 2.0, cabD), cabinMat);
      cabin.position.set(cx, 1.5, cz);
      this.scene.add(cabin);
      this.elevatorCabins.push({ mesh: cabin, baseX: cx, baseZ: cz, maxFloor });
    }

    // 悬浮文字标签 Sprite
    const labelText = room.shortLabel || room.code;
    const isSmall = room.bounds.w < 2.2 || UTILITY_LABEL_TYPES.has(room.type);
    const labelSprite = this.createTextSprite(labelText, {
      bgColor: room.type === 'elevator' ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)',
      textColor: room.type === 'elevator' ? '#f8fafc' : '#0f172a',
      borderColor: `#${typeStyle.borderColor.toString(16).padStart(6, '0')}`,
      fontSize: isSmall ? 20 : 23,
      scale: isSmall ? 0.023 : 0.026,
    });
    labelSprite.position.set(cx, slabThickness + roomWallH + 0.5, cz);
    roomGroup.add(labelSprite);
    this.labelSprites.push(labelSprite);
    floorLabelSprites.push(labelSprite);

    return {
      room,
      floor: room.floor,
      group: roomGroup,
      hitMesh,
      padMesh,
      fillMat,
      wallMat,
      edgeMat,
      labelSprite,
      baseFillColor: typeStyle.color,
      baseBorderColor: typeStyle.borderColor,
      baseWallOpacity,
      baseFillOpacity: room.type === 'restricted' ? 0.86 : 0.94,
      baseEdgeOpacity: room.type === 'restricted' ? 0.55 : 0.78,
    };
  }

  initSelectionBeacon() {
    const ringGeo = new THREE.RingGeometry(0.95, 1.45, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    this.selectedRing = new THREE.Mesh(ringGeo, ringMat);
    this.selectedRing.rotation.x = -Math.PI / 2;
    this.selectedRing.visible = false;
    this.scene.add(this.selectedRing);
  }

  createTextSprite(text, { bgColor, textColor, borderColor, fontSize = 24, scale = 0.028 } = {}) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.font = font;

    const padX = 16;
    const padY = 9;
    const textWidth = Math.ceil(ctx.measureText(text).width);
    canvas.width = Math.max(58, textWidth + padX * 2);
    canvas.height = fontSize + padY * 2 + 4;

    const r = 10;
    const w = canvas.width - 4;
    const h = canvas.height - 4;

    ctx.font = font;
    ctx.fillStyle = bgColor || 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = borderColor || '#94a3b8';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.roundRect(2, 2, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor || '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;

    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(canvas.width * scale, canvas.height * scale, 1);
    sprite.renderOrder = 20;
    return sprite;
  }

  createRouteFlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 256, 64);

    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 8, 256, 48);

    ctx.fillStyle = '#ffffff';
    for (let x = 24; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x + 26, 32);
      ctx.lineTo(x, 50);
      ctx.lineTo(x + 10, 32);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // ==================== 公共控制 API ====================

  setActiveFloor(level) {
    this.activeFloor = level;
    this.updateVisualStates();
    if (level !== null) {
      this.focusFloor(level);
    }
  }

  setExploded(exploded) {
    this.isExploded = exploded;
    const spacing = exploded ? BUILDING_CONFIG.explodedFloorHeight : BUILDING_CONFIG.floorHeight;
    for (const [lv, entry] of this.floorGroups.entries()) {
      entry.targetY = (lv - 1) * spacing;
    }
    this.updateVisualStates();
    if (exploded && this.activeFloor === null && !this.currentRoute) {
      this.animateCameraTo(new THREE.Vector3(78, 76, 112), new THREE.Vector3(-8, 28, 0));
    } else if (!exploded && this.activeFloor === null && !this.currentRoute) {
      this.resetView();
    }
  }

  setShowLabels(visible) {
    this.showLabels = visible;
    this.updateVisualStates();
  }

  setSelectedRoom(roomId, shouldFocus = false) {
    this.selectedRoomId = roomId;
    this.updateVisualStates();
    if (roomId && shouldFocus) {
      const visual = this.roomVisuals.get(roomId);
      if (visual) {
        this.focusRoom(visual.room);
      }
    }
  }

  setRoute(route) {
    this.currentRoute = route && route.ok ? route : null;
    this.lastRouteFloorYsKey = '';

    if (this.currentRoute) {
      if (this.activeFloor !== null && this.currentRoute.involvedFloors.length > 1) {
        this.activeFloor = null;
      }
      this.rebuildRouteMesh();
      this.updateVisualStates();
      this.focusRoute(this.currentRoute);
    } else {
      this.clearRouteGroup();
      this.updateVisualStates();
    }
  }

  getSidebarOffsetX() {
    return (this.container.clientWidth || window.innerWidth) > 900 ? -8.5 : 0;
  }

  resetView() {
    const offsetX = this.getSidebarOffsetX();
    const centerY = this.isExploded ? 28 : DEFAULT_TARGET.y;
    const camPos = this.isExploded
      ? new THREE.Vector3(78 + offsetX * 0.2, 76, 112)
      : new THREE.Vector3(DEFAULT_CAMERA_POS.x + (offsetX === 0 ? 8 : 0), DEFAULT_CAMERA_POS.y, DEFAULT_CAMERA_POS.z);
    this.animateCameraTo(camPos, new THREE.Vector3(offsetX, centerY, 0));
  }

  focusFloor(level) {
    const entry = this.floorGroups.get(level);
    if (!entry) return;
    const y = entry.targetY;
    const offsetX = this.getSidebarOffsetX();
    const centerZ = entry.floor.hasNorthTower ? -1.0 : 19.5;
    const camDist = entry.floor.hasNorthTower ? 62 : 42;
    this.animateCameraTo(
      new THREE.Vector3(offsetX + 12, y + camDist * 0.92, centerZ + camDist * 0.72),
      new THREE.Vector3(offsetX, y + 1, centerZ)
    );
  }

  focusRoom(room) {
    const entry = this.floorGroups.get(room.floor);
    const y = entry ? entry.targetY : (room.floor - 1) * BUILDING_CONFIG.floorHeight;
    const offsetX = this.getSidebarOffsetX() * 0.5;
    const target = new THREE.Vector3(room.bounds.cx + offsetX, y + 1.4, room.bounds.cz);
    const offset = new THREE.Vector3(14, 22, 26);
    this.animateCameraTo(target.clone().add(offset), target);
  }

  focusRoute(route) {
    if (!route || !route.nodes.length) return;
    const box = new THREE.Box3();
    for (const n of route.nodes) {
      const entry = this.floorGroups.get(n.floor);
      const y = (entry ? entry.targetY : n.y) + 1.2;
      box.expandByPoint(new THREE.Vector3(n.x, y, n.z));
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y * 1.15, size.z * 0.9, 34);
    const dist = Math.min(165, Math.max(60, maxDim * 1.65));
    const offsetX = this.getSidebarOffsetX();
    const lookAt = new THREE.Vector3(center.x + offsetX, center.y + 0.5, center.z);
    const camPos = new THREE.Vector3(lookAt.x + dist * 0.52, lookAt.y + dist * 0.56, lookAt.z + dist * 0.84);
    this.animateCameraTo(camPos, lookAt);
  }

  animateCameraTo(targetPos, targetLookAt, duration = 0.65) {
    this.cameraAnim = {
      startPos: this.camera.position.clone(),
      endPos: targetPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: targetLookAt.clone(),
      elapsed: 0,
      duration,
    };
  }

  // ==================== 视觉状态与智能标签降噪 ====================

  updateVisualStates() {
    const routeFloors = this.currentRoute ? new Set(this.currentRoute.involvedFloors) : null;
    const startId = this.currentRoute?.startRoom?.id || null;
    const endId = this.currentRoute?.endRoom?.id || null;

    for (const [level, entry] of this.floorGroups.entries()) {
      const isHidden = this.activeFloor !== null && level > this.activeFloor;
      const isGhostLower = this.activeFloor !== null && level < this.activeFloor;
      const isDimmedByRoute =
        this.activeFloor === null && routeFloors !== null && !routeFloors.has(level);

      entry.group.visible = !isHidden;

      const opacityFactor = isGhostLower ? 0.14 : isDimmedByRoute ? 0.2 : 1.0;

      for (const item of entry.materials) {
        item.mat.opacity = item.baseOpacity * opacityFactor;
      }

      entry.floorBadge.visible = !isHidden && !isGhostLower;

      // 连廊等非房间楼层标签控制
      for (const sp of entry.labelSprites) {
        sp.visible = !isHidden && !isGhostLower && !isDimmedByRoute && this.showLabels;
      }

      for (const visual of entry.roomEntries) {
        const id = visual.room.id;
        const isSelected = id === this.selectedRoomId;
        const isHovered = id === this.hoveredRoomId;
        const isStart = id === startId;
        const isEnd = id === endId;

        if (isStart) {
          visual.fillMat.color.setHex(0x6ee7b7);
          visual.wallMat.color.setHex(0x10b981);
          visual.edgeMat.color.setHex(0x059669);
          visual.wallMat.opacity = 0.56 * opacityFactor;
          visual.fillMat.opacity = 0.96 * opacityFactor;
          visual.edgeMat.opacity = 0.95 * opacityFactor;
        } else if (isEnd) {
          visual.fillMat.color.setHex(0xfca5a5);
          visual.wallMat.color.setHex(0xef4444);
          visual.edgeMat.color.setHex(0xdc2626);
          visual.wallMat.opacity = 0.58 * opacityFactor;
          visual.fillMat.opacity = 0.96 * opacityFactor;
          visual.edgeMat.opacity = 0.95 * opacityFactor;
        } else if (isSelected) {
          visual.fillMat.color.setHex(0x93c5fd);
          visual.wallMat.color.setHex(0x2563eb);
          visual.edgeMat.color.setHex(0x1d4ed8);
          visual.wallMat.opacity = 0.62 * opacityFactor;
          visual.fillMat.opacity = 0.98 * opacityFactor;
          visual.edgeMat.opacity = 1.0 * opacityFactor;
        } else if (isHovered) {
          visual.fillMat.color.setHex(0xbfdbfe);
          visual.wallMat.color.setHex(0x3b82f6);
          visual.edgeMat.color.setHex(0x2563eb);
          visual.wallMat.opacity = 0.54 * opacityFactor;
          visual.fillMat.opacity = 0.96 * opacityFactor;
          visual.edgeMat.opacity = 0.95 * opacityFactor;
        } else {
          visual.fillMat.color.setHex(visual.baseFillColor);
          visual.wallMat.color.setHex(visual.baseFillColor);
          visual.edgeMat.color.setHex(visual.baseBorderColor);
          visual.wallMat.opacity = visual.baseWallOpacity * opacityFactor;
          visual.fillMat.opacity = visual.baseFillOpacity * opacityFactor;
          visual.edgeMat.opacity = visual.baseEdgeOpacity * opacityFactor;
        }

        // 智能标签显示规则，防止 8 层 220+ 房间标签叠成一团
        let showThisLabel = false;
        if (isSelected || isHovered || isStart || isEnd) {
          showThisLabel = !isHidden && !isGhostLower;
        } else if (this.showLabels && !isHidden && !isGhostLower && !isDimmedByRoute) {
          if (this.activeFloor !== null) {
            // 单层剖切视图：显示当前楼层全部房间标签
            showThisLabel = true;
          } else if (this.isExploded || (routeFloors && routeFloors.has(level))) {
            // 展开视图或路线涉及楼层：隐藏重复的功能性设施标签
            showThisLabel = !UTILITY_LABEL_TYPES.has(visual.room.type);
          } else {
            // 全楼收拢鸟瞰：仅显示关键地标房间，保持画面清爽通透
            const isTopFloor = level === 8 || (visual.room.tower === 'north' && level === 5);
            showThisLabel =
              LANDMARK_LABEL_TYPES.has(visual.room.type) ||
              (isTopFloor && !UTILITY_LABEL_TYPES.has(visual.room.type));
          }
        }
        visual.labelSprite.visible = showThisLabel;
      }
    }

    // 单层剖切视图下隐藏跨楼层往返的动态电梯轿厢，避免悬空穿层移动
    const showMovingCabins = this.activeFloor === null;
    for (const cab of this.elevatorCabins) {
      cab.mesh.visible = showMovingCabins;
    }
  }

  // ==================== 3D 动态发光路线渲染 ====================

  clearRouteGroup() {
    while (this.routeGroup.children.length > 0) {
      const child = this.routeGroup.children[0];
      this.routeGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && child.material !== this.routeFlowTexture) {
        if (child.material.map && child.material.map !== this.routeFlowTexture) {
          child.material.map.dispose();
        }
        child.material.dispose();
      }
    }
    this.routePins = [];
  }

  rebuildRouteMesh() {
    this.clearRouteGroup();
    if (!this.currentRoute || !this.currentRoute.nodes || this.currentRoute.nodes.length < 2) {
      return;
    }

    const routeOffsetY = BUILDING_CONFIG.slabThickness + 0.65;
    const rawPts = this.currentRoute.nodes.map((n) => {
      const entry = this.floorGroups.get(n.floor);
      const baseY = entry ? entry.currentY : n.y;
      return new THREE.Vector3(n.x, baseY + routeOffsetY, n.z);
    });

    const curvePath = new THREE.CurvePath();
    const cornerRadius = 0.55;

    for (let i = 0; i < rawPts.length - 1; i++) {
      const pPrev = i > 0 ? rawPts[i - 1] : null;
      const pCurr = rawPts[i];
      const pNext = rawPts[i + 1];
      const pAfter = i + 2 < rawPts.length ? rawPts[i + 2] : null;

      let segStart = pCurr.clone();
      let segEnd = pNext.clone();

      const segVec = new THREE.Vector3().subVectors(pNext, pCurr);
      const segLen = segVec.length();
      if (segLen < 0.01) continue;
      const segDir = segVec.clone().divideScalar(segLen);

      if (pPrev) segStart.addScaledVector(segDir, Math.min(cornerRadius, segLen * 0.35));
      if (pAfter) segEnd.addScaledVector(segDir, -Math.min(cornerRadius, segLen * 0.35));

      if (segStart.distanceTo(segEnd) > 0.01) {
        curvePath.add(new THREE.LineCurve3(segStart, segEnd));
      }

      if (pAfter) {
        const nextVec = new THREE.Vector3().subVectors(pAfter, pNext);
        const nextLen = nextVec.length();
        if (nextLen > 0.01) {
          const nextDir = nextVec.divideScalar(nextLen);
          const nextStart = pNext.clone().addScaledVector(nextDir, Math.min(cornerRadius, nextLen * 0.35));
          curvePath.add(new THREE.QuadraticBezierCurve3(segEnd, pNext.clone(), nextStart));
        }
      }
    }

    const totalLen = Math.max(1, curvePath.getLength());
    const tubularSegments = Math.min(600, Math.max(64, Math.round(totalLen * 5)));

    this.routeFlowTexture.repeat.set(Math.max(2, totalLen / 3.4), 1);
    const coreGeo = new THREE.TubeGeometry(curvePath, tubularSegments, 0.28, 10, false);
    const coreMat = new THREE.MeshBasicMaterial({
      map: this.routeFlowTexture,
      transparent: true,
      opacity: 0.98,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 10;
    this.routeGroup.add(coreMesh);

    const haloGeo = new THREE.TubeGeometry(curvePath, tubularSegments, 0.5, 10, false);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.renderOrder = 9;
    this.routeGroup.add(haloMesh);

    this.addRoutePin(rawPts[0], 0x10b981, '起');
    this.addRoutePin(rawPts[rawPts.length - 1], 0xef4444, '终');
  }

  addRoutePin(pos, colorHex, label) {
    const pinGroup = new THREE.Group();
    pinGroup.position.set(pos.x, pos.y, pos.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 1.05, 28),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.35;
    pinGroup.add(ring);

    const headGroup = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 1.15, 16),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, emissive: colorHex, emissiveIntensity: 0.25 })
    );
    cone.rotation.x = Math.PI;
    cone.position.y = 0.72;
    headGroup.add(cone);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 16),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.25, emissive: colorHex, emissiveIntensity: 0.3 })
    );
    sphere.position.y = 1.4;
    headGroup.add(sphere);

    const badge = this.createTextSprite(label, {
      bgColor: `#${colorHex.toString(16).padStart(6, '0')}`,
      textColor: '#ffffff',
      borderColor: '#ffffff',
      fontSize: 28,
      scale: 0.036,
    });
    badge.position.y = 3.25;
    headGroup.add(badge);

    pinGroup.add(headGroup);
    this.routeGroup.add(pinGroup);
    this.routePins.push({ headGroup, ring });
  }

  // ==================== 事件绑定 ====================

  bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerMove = (e) => {
      const hitRoom = this.pickRoom(e);
      const nextHoverId = hitRoom ? hitRoom.id : null;
      if (nextHoverId !== this.hoveredRoomId) {
        this.hoveredRoomId = nextHoverId;
        dom.style.cursor = nextHoverId ? 'pointer' : 'grab';
        this.updateVisualStates();
      }
      if (this.callbacks.onHoverRoom) {
        this.callbacks.onHoverRoom(hitRoom, { x: e.clientX, y: e.clientY });
      }
    };

    this._onPointerUp = (e) => {
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist > 6) return;
      const hitRoom = this.pickRoom(e);
      if (hitRoom && this.callbacks.onSelectRoom) {
        this.callbacks.onSelectRoom(hitRoom);
      }
    };

    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', this._onResize);
  }

  pickRoom(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    const activeMeshes = this.clickableMeshes.filter((mesh) => {
      const visual = this.roomVisuals.get(mesh.userData.roomId);
      if (!visual) return false;
      if (this.activeFloor !== null && visual.floor !== this.activeFloor) return false;
      return true;
    });

    const hits = this.raycaster.intersectObjects(activeMeshes, false);
    if (hits.length > 0) {
      const roomId = hits[0].object.userData.roomId;
      return this.roomVisuals.get(roomId)?.room || null;
    }
    return null;
  }

  // ==================== 主渲染循环 ====================

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    let floorMoving = false;
    const floorYs = [];
    for (const entry of this.floorGroups.values()) {
      const diff = entry.targetY - entry.currentY;
      if (Math.abs(diff) > 0.005) {
        entry.currentY += diff * Math.min(1, dt * 7.5);
        entry.group.position.y = entry.currentY;
        floorMoving = true;
      } else if (entry.currentY !== entry.targetY) {
        entry.currentY = entry.targetY;
        entry.group.position.y = entry.targetY;
        floorMoving = true;
      }
      floorYs.push(entry.currentY.toFixed(2));
    }

    if (this.currentRoute) {
      const key = floorYs.join(',');
      if (floorMoving || key !== this.lastRouteFloorYsKey) {
        this.lastRouteFloorYsKey = key;
        this.rebuildRouteMesh();
      }
      this.routeFlowTexture.offset.x -= dt * 1.4;

      this.routePins.forEach((pin, idx) => {
        pin.headGroup.position.y = Math.sin(elapsed * 3.2 + idx * Math.PI) * 0.24;
        const pulse = 1 + Math.sin(elapsed * 4 + idx) * 0.16;
        pin.ring.scale.set(pulse, pulse, 1);
      });
    }

    if (this.selectedRoomId && this.selectedRing) {
      const visual = this.roomVisuals.get(this.selectedRoomId);
      const entry = visual ? this.floorGroups.get(visual.floor) : null;
      const onVisibleFloor = visual && (this.activeFloor === null || visual.floor === this.activeFloor);
      if (visual && entry && entry.group.visible && onVisibleFloor) {
        this.selectedRing.visible = true;
        this.selectedRing.position.set(
          visual.room.bounds.cx,
          entry.currentY + BUILDING_CONFIG.slabThickness + 0.22,
          visual.room.bounds.cz
        );
        const s = 1 + Math.sin(elapsed * 4.5) * 0.12;
        this.selectedRing.scale.set(s, s, 1);
      } else {
        this.selectedRing.visible = false;
      }
    } else if (this.selectedRing) {
      this.selectedRing.visible = false;
    }

    // 电梯轿厢按各自塔楼上限（北塔 5F / 南塔 8F）往返，仅在全楼视图下显示并运行
    if (this.elevatorCabins.length > 0 && this.activeFloor === null) {
      for (let i = 0; i < this.elevatorCabins.length; i++) {
        const cab = this.elevatorCabins[i];
        const topEntry = this.floorGroups.get(cab.maxFloor);
        const maxY = topEntry ? topEntry.currentY + 1.4 : (cab.maxFloor - 1) * BUILDING_CONFIG.floorHeight + 1.4;
        const ratio = (Math.sin(elapsed * (cab.maxFloor === 5 ? 0.5 : 0.36) + i * 1.1) + 1) / 2;
        cab.mesh.position.y = 1.4 + ratio * (maxY - 1.4);
      }
    }

    if (this.cameraAnim) {
      this.cameraAnim.elapsed += dt;
      const t = Math.min(1, this.cameraAnim.elapsed / this.cameraAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.cameraAnim.startPos, this.cameraAnim.endPos, ease);
      this.controls.target.lerpVectors(this.cameraAnim.startTarget, this.cameraAnim.endTarget, ease);
      if (t >= 1) this.cameraAnim = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this._onPointerDown);
    dom.removeEventListener('pointermove', this._onPointerMove);
    dom.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('resize', this._onResize);
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
