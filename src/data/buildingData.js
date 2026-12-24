/**
 * 汕头大学东海岸校区 · E栋教学楼（2025.7 导视图）
 * 空间坐标数据（1F–8F 南北双塔庭院式建筑）与 3D 跨塔拓扑导航路网
 *
 * 坐标系说明（单位：米，Three.js 右手系）：
 * - X 轴：东西方向（-X 西，+X 东 / 图书馆方向）
 * - Y 轴：垂直高度（每层层高 4.0m）
 * - Z 轴：南北方向（-Z 北 / 钟楼方向，+Z 南 / 地上停车场与主校门方向）
 *
 * 互通规则（严格依据官方导视图备注）：
 * - 仅 3F 教室南北塔互通（西侧 E327–E330 通道 + 东侧连廊）
 * - 2F 东侧连廊互通（E201–E204 一线）
 * - 4F 西侧连廊互通
 * - 1F 可经室外广场/步道在南北塔及东侧独立教学区（E101–E105）之间通行
 * - 5F 南北塔不互通；6F–8F 仅南塔有楼层
 */

export const BUILDING_CONFIG = {
  name: 'E栋教学楼',
  subtitle: '汕头大学东海岸校区 · 1F–8F 3D 室内导览',
  width: 44,
  depth: 74,
  floorHeight: 4.0,
  explodedFloorHeight: 8.6,
  wallHeight: 2.8,
  slabThickness: 0.34,
  corridorHalfWidth: 1.1,
};

export const TOWER_META = {
  north: { label: '北塔', badgeBg: '#dbeafe', badgeText: '#1e40af', note: '靠近钟楼与图书馆（1F–5F）' },
  south: { label: '南塔', badgeBg: '#fef3c7', badgeText: '#92400e', note: '靠近地上停车场与主校门（1F–8F）' },
};

// 严格对齐 PDF 导视图图例配色
export const ROOM_TYPES = {
  classroom: {
    label: '教室',
    color: 0xfef9c3,
    borderColor: 0xca8a04,
    badgeBg: '#fef9c3',
    badgeText: '#854d0e',
  },
  computer: {
    label: '计算机机房',
    color: 0xfde047,
    borderColor: 0xeab308,
    badgeBg: '#fef08a',
    badgeText: '#713f12',
  },
  lab_liberal: {
    label: '文科实验室',
    color: 0xfdba74,
    borderColor: 0xea580c,
    badgeBg: '#ffedd5',
    badgeText: '#c2410c',
  },
  office: {
    label: '管理办公室',
    color: 0xd9f99d,
    borderColor: 0x65a30d,
    badgeBg: '#ecfccb',
    badgeText: '#3f6212',
  },
  lounge: {
    label: '教师休息室',
    color: 0x5eead4,
    borderColor: 0x0f766e,
    badgeBg: '#ccfbf1',
    badgeText: '#115e59',
  },
  seminar: {
    label: '研讨室',
    color: 0xfbcfe8,
    borderColor: 0xdb2777,
    badgeBg: '#fce7f3',
    badgeText: '#9d174d',
  },
  restricted: {
    label: '权限进入区域',
    color: 0xf8fafc,
    borderColor: 0x64748b,
    badgeBg: '#f1f5f9',
    badgeText: '#334155',
  },
  entrance: {
    label: '大厅 / 出入口',
    color: 0xcffafe,
    borderColor: 0x0891b2,
    badgeBg: '#cffafe',
    badgeText: '#0e7490',
  },
  terrace: {
    label: '露台',
    color: 0xe7e5e4,
    borderColor: 0x78716c,
    badgeBg: '#e7e5e4',
    badgeText: '#44403c',
  },
  stairs: {
    label: '楼梯',
    color: 0xcbd5e1,
    borderColor: 0x475569,
    badgeBg: '#e2e8f0',
    badgeText: '#334155',
  },
  elevator: {
    label: '电梯',
    color: 0x334155,
    borderColor: 0x0f172a,
    badgeBg: '#334155',
    badgeText: '#ffffff',
  },
  restroom: {
    label: '卫生间',
    color: 0xc7d2fe,
    borderColor: 0x4f46e5,
    badgeBg: '#e0e7ff',
    badgeText: '#3730a3',
  },
  boiler: {
    label: '开水间',
    color: 0xf9a8d4,
    borderColor: 0xbe185d,
    badgeBg: '#fce7f3',
    badgeText: '#9d174d',
  },
  vending: {
    label: '自动售货机',
    color: 0xbae6fd,
    borderColor: 0x0284c7,
    badgeBg: '#e0f2fe',
    badgeText: '#0369a1',
  },
};

// 双塔共享水平网格坐标（确保所有楼层步梯与电梯井严格垂直对齐）
const N_CORR = { nZ: -29.9, sZ: -12.5, wX: -12.0, eX: 2.3 };
const S_CORR = { nZ: 11.3, sZ: 28.7, wX: -12.0, eX: 2.3 };

function createTowerSlabs(zOffset) {
  return [
    // 北翼板（Band 1–3）
    { x1: -18.0, x2: 8.0, z1: -36.0 + zOffset, z2: -24.8 + zOffset },
    // 南翼板（Band 5–7）
    { x1: -18.0, x2: 8.0, z1: -17.0 + zOffset, z2: -7.2 + zOffset },
    // 西侧连板（留出中央采光中庭 X:[-11, -1]）
    { x1: -18.0, x2: -11.0, z1: -24.8 + zOffset, z2: -17.0 + zOffset },
    // 东侧连板（包含主电梯井核心 X:[-1, 1.2]）
    { x1: -1.0, x2: 8.0, z1: -24.8 + zOffset, z2: -17.0 + zOffset },
  ];
}

function createTowerCorridors(zOffset) {
  return [
    // 北走廊
    { x1: -18.0, x2: 8.0, z1: -31.0 + zOffset, z2: -28.8 + zOffset, kind: 'indoor' },
    // 南走廊
    { x1: -18.0, x2: 8.0, z1: -13.6 + zOffset, z2: -11.4 + zOffset, kind: 'indoor' },
    // 西走廊
    { x1: -13.0, x2: -11.0, z1: -28.8 + zOffset, z2: -13.6 + zOffset, kind: 'indoor' },
    // 东走廊
    { x1: 1.2, x2: 3.4, z1: -28.8 + zOffset, z2: -13.6 + zOffset, kind: 'indoor' },
  ];
}

const NORTH_OFFSET = 0;
const SOUTH_OFFSET = 41.2;

function buildFloorMeta() {
  const specs = [
    { level: 1, name: '一楼 · 门厅与东侧教学区', hasNorthTower: true, interTowerNote: '室外中庭广场与东侧步道相连' },
    { level: 2, name: '二楼 · 东侧连廊互通层', hasNorthTower: true, interTowerNote: '仅东侧连廊互通，西侧不互通' },
    { level: 3, name: '三楼 · 南北塔全互通与露台层', hasNorthTower: true, interTowerNote: '东西两侧均互通（含 E327–E330 与露台连廊）' },
    { level: 4, name: '四楼 · 西侧连廊与机房层', hasNorthTower: true, interTowerNote: '仅西侧连廊互通，东侧不互通' },
    { level: 5, name: '五楼 · 标准教室与机房层', hasNorthTower: true, interTowerNote: '南北塔不互通，跨塔请下至 4F/3F/2F/1F' },
    { level: 6, name: '六楼 · 文科实验室与机房层', hasNorthTower: false, interTowerNote: '仅南塔有 6F–8F 楼层' },
    { level: 7, name: '七楼 · 文科实验室与教室层', hasNorthTower: false, interTowerNote: '仅南塔有 6F–8F 楼层' },
    { level: 8, name: '八楼 · 机房与研讨区', hasNorthTower: false, interTowerNote: '仅南塔有 6F–8F 楼层' },
  ];

  return specs.map((s) => {
    const lv = s.level;
    const slabs = [...createTowerSlabs(SOUTH_OFFSET)];
    const corridors = [...createTowerCorridors(SOUTH_OFFSET)];

    if (s.hasNorthTower) {
      slabs.push(...createTowerSlabs(NORTH_OFFSET));
      corridors.push(...createTowerCorridors(NORTH_OFFSET));
    }

    if (lv === 1) {
      // 1F 东侧独立教学区底板（E101–E105）与南北室外步道
      slabs.push(
        { x1: 12.2, x2: 20.6, z1: -32.2, z2: -24.4 }, // E101
        { x1: 12.2, x2: 20.6, z1: -21.2, z2: -13.6 }, // E102
        { x1: 12.2, x2: 20.6, z1: -10.8, z2: -3.2 }, // E103
        { x1: 12.2, x2: 20.6, z1: 3.6, z2: 11.4 }, // E104
        { x1: 12.2, x2: 20.6, z1: 14.8, z2: 23.0 } // E105
      );
      corridors.push(
        // 1F 南北中庭室外连接步道
        { x1: -1.8, x2: 1.4, z1: -7.2, z2: 5.2, kind: 'outdoor', label: '中庭步道' },
        { x1: 8.0, x2: 12.2, z1: -30.0, z2: 20.0, kind: 'outdoor', label: '东侧步道' }
      );
    }

    if (lv === 2) {
      // 2F 东侧连廊（连接北塔、南塔与东侧 E201–E204）
      slabs.push(
        { x1: 8.0, x2: 12.6, z1: -30.6, z2: 22.8 },
        { x1: 12.6, x2: 20.6, z1: -30.6, z2: -22.2 }, // E201
        { x1: 12.6, x2: 20.6, z1: -10.4, z2: -2.0 }, // E202
        { x1: 12.6, x2: 20.6, z1: 4.4, z2: 12.8 }, // E203
        { x1: 12.6, x2: 20.6, z1: 14.8, z2: 22.8 } // E204
      );
      corridors.push({
        x1: 8.0,
        x2: 12.6,
        z1: -30.4,
        z2: 22.6,
        kind: 'skybridge',
        label: '2F 东侧连廊',
      });
    }

    if (lv === 3) {
      // 3F 西侧互通教室翼（E327–E330）+ 通道 + 东侧连廊与露台 1–4
      slabs.push(
        { x1: -18.0, x2: -10.4, z1: -7.2, z2: 5.2 },
        { x1: 8.0, x2: 12.6, z1: -31.0, z2: 34.0 },
        { x1: 12.6, x2: 20.2, z1: -31.0, z2: -23.0 }, // 露台1
        { x1: 12.6, x2: 20.2, z1: -10.6, z2: -2.8 }, // 露台2
        { x1: 12.6, x2: 20.2, z1: 2.2, z2: 10.6 }, // 露台3
        { x1: 12.6, x2: 20.2, z1: 22.4, z2: 29.6 }, // 露台4
        { x1: 8.0, x2: 16.0, z1: 29.8, z2: 34.0 } // E301–E302 外扩南缘
      );
      corridors.push(
        { x1: -13.0, x2: -10.6, z1: -11.4, z2: 10.2, kind: 'skybridge', label: '3F 西侧互通通道' },
        { x1: 8.0, x2: 12.6, z1: -30.6, z2: 29.8, kind: 'skybridge', label: '3F 东侧连廊' },
        { x1: 8.0, x2: 16.0, z1: 27.6, z2: 29.8, kind: 'indoor' }
      );
    }

    if (lv === 4) {
      // 4F 西侧连廊
      slabs.push({ x1: -18.0, x2: -12.2, z1: -7.2, z2: 5.2 });
      corridors.push({
        x1: -18.0,
        x2: -12.2,
        z1: -7.2,
        z2: 5.2,
        kind: 'skybridge',
        label: '4F 西侧连廊',
      });
    }

    return {
      ...s,
      code: `${lv}F`,
      elevation: (lv - 1) * BUILDING_CONFIG.floorHeight,
      slabs,
      corridors,
    };
  });
}

export const FLOORS = buildFloorMeta();

/**
 * 构建 1F–8F 全量房间数据
 */
function createRooms() {
  const rooms = [];

  const addRoom = ({
    id,
    code,
    name,
    shortLabel,
    floor,
    tower,
    type,
    x1,
    x2,
    z1,
    z2,
    doorX,
    doorZ,
    corrKey,
    capacity = null,
    equipment = [],
    description = '',
    isNavigableTarget = true,
  }) => {
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    rooms.push({
      id,
      code,
      name,
      shortLabel: shortLabel || code,
      floor,
      tower,
      type,
      bounds: { x1, x2, z1, z2, cx, cz, w: x2 - x1, d: z2 - z1 },
      door: { x: doorX, z: doorZ },
      corrKey,
      capacity,
      equipment,
      description,
      isNavigableTarget,
      entryNodeId: `room_node_${id}`,
    });
  };

  const defaultDesc = (code, tower, type) => {
    const tLabel = tower === 'north' ? '北塔' : '南塔';
    const typeLabel = ROOM_TYPES[type]?.label || '空间';
    if (type === 'restricted') {
      return `E栋${tLabel} ${code}，属权限进入区域，需凭校园授权门禁通行。`;
    }
    if (type === 'computer') {
      return `E栋${tLabel} ${code} 计算机机房，承担上机实验与课程考试。`;
    }
    if (type === 'lab_liberal') {
      return `E栋${tLabel} ${code} 文科实验室，面向人文社科与综合实践教学。`;
    }
    if (type === 'office') {
      return `E栋${tLabel} ${code} 管理办公室，提供教学与行政事务支持。`;
    }
    if (type === 'lounge') {
      return `E栋${tLabel} ${code} 教师休息室，供任课教师课间休整备课。`;
    }
    if (type === 'seminar') {
      return `E栋${tLabel} ${code} 研讨室，适用于小组讨论、翻转课堂与学术交流。`;
    }
    return `E栋${tLabel} ${code} ${typeLabel}。`;
  };

  // 辅助：在水平带 [xStart, xEnd] 按权重批量添加一排房间
  const addHRow = (floor, tower, z1, z2, doorZ, corrKey, xStart, xEnd, items) => {
    const totalW = items.reduce((s, it) => s + (it.w || 1), 0);
    let cursor = xStart;
    for (const it of items) {
      const span = ((xEnd - xStart) * (it.w || 1)) / totalW;
      const rx1 = cursor;
      const rx2 = cursor + span;
      cursor = rx2;
      const id = it.id || `E${it.num}`;
      const code = it.code || `E${it.num}`;
      const typeLabel = ROOM_TYPES[it.type]?.label || '';
      const name = it.name || `${code} ${typeLabel}`;
      addRoom({
        id,
        code,
        name,
        shortLabel: it.shortLabel || code,
        floor,
        tower,
        type: it.type,
        x1: rx1,
        x2: rx2,
        z1,
        z2,
        doorX: (rx1 + rx2) / 2,
        doorZ,
        corrKey,
        capacity: it.capacity ?? null,
        equipment: it.equipment || [],
        description: it.description || defaultDesc(code, tower, it.type),
      });
    }
  };

  // 辅助：在垂直带 [zStart, zEnd] 按权重批量添加一列房间
  const addVCol = (floor, tower, x1, x2, doorX, corrKey, zStart, zEnd, items) => {
    const totalH = items.reduce((s, it) => s + (it.h || 1), 0);
    let cursor = zStart;
    for (const it of items) {
      const span = ((zEnd - zStart) * (it.h || 1)) / totalH;
      const rz1 = cursor;
      const rz2 = cursor + span;
      cursor = rz2;
      const id = it.id || `E${it.num}`;
      const code = it.code || `E${it.num}`;
      const typeLabel = ROOM_TYPES[it.type]?.label || '';
      const name = it.name || `${code} ${typeLabel}`;
      addRoom({
        id,
        code,
        name,
        shortLabel: it.shortLabel || code,
        floor,
        tower,
        type: it.type,
        x1,
        x2,
        z1: rz1,
        z2: rz2,
        doorX,
        doorZ: (rz1 + rz2) / 2,
        corrKey,
        capacity: it.capacity ?? null,
        equipment: it.equipment || [],
        description: it.description || defaultDesc(code, tower, it.type),
      });
    }
  };

  // ==================== 共享垂直交通与基础公共设施 ====================
  for (const f of FLOORS) {
    const lv = f.level;

    // --- 北塔核心（1F–5F） ---
    if (f.hasNorthTower) {
      const zO = NORTH_OFFSET;
      addRoom({
        id: `n_stairs_nw_${lv}`, code: `${lv}F北西楼梯`, name: `${lv}F 北塔西北楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'north', type: 'stairs',
        x1: -18.0, x2: -14.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: -16.3, doorZ: -31.0 + zO, corrKey: 'n_N',
        description: '北塔西北角步梯，连通北塔 1F–5F。',
      });
      addRoom({
        id: `n_restroom_nw_${lv}`, code: `${lv}F北西卫`, name: `${lv}F 北塔西北卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'north', type: 'restroom',
        x1: -14.6, x2: -11.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: -13.1, doorZ: -31.0 + zO, corrKey: 'n_N',
        description: '北塔西北侧公共卫生间。',
      });
      addRoom({
        id: `n_stairs_ne_${lv}`, code: `${lv}F北东楼梯`, name: `${lv}F 北塔东北楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'north', type: 'stairs',
        x1: 1.4, x2: 4.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: 3.0, doorZ: -31.0 + zO, corrKey: 'n_N',
        description: '北塔东北角步梯，靠近钟楼与东侧连廊，连通 1F–5F。',
      });
      addRoom({
        id: `n_restroom_ne_${lv}`, code: `${lv}F北东卫`, name: `${lv}F 北塔东北卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'north', type: 'restroom',
        x1: 4.6, x2: 8.0, z1: -36.0 + zO, z2: -31.0 + zO, doorX: 6.3, doorZ: -31.0 + zO, corrKey: 'n_N',
        description: '北塔东北侧公共卫生间。',
      });
      addRoom({
        id: `n_elevator_ne_${lv}`, code: `${lv}F北副梯`, name: `${lv}F 北塔东北客梯`, shortLabel: '电梯',
        floor: lv, tower: 'north', type: 'elevator',
        x1: 3.4, x2: 5.8, z1: -28.8 + zO, z2: -25.4 + zO, doorX: 4.6, doorZ: -28.8 + zO, corrKey: 'n_N',
        equipment: ['无障碍电梯', '直达 1F–5F'],
        description: '北塔东北侧客梯，直达北塔 1F–5F。',
      });
      addRoom({
        id: `n_boiler_ne_${lv}`, code: `${lv}F北开水间`, name: `${lv}F 北塔开水间`, shortLabel: '开水间',
        floor: lv, tower: 'north', type: 'boiler',
        x1: 5.8, x2: 8.0, z1: -28.8 + zO, z2: -25.4 + zO, doorX: 6.9, doorZ: -28.8 + zO, corrKey: 'n_N',
        description: '北塔东北侧直饮水/开水间。',
      });
      addRoom({
        id: `n_elevator_main_${lv}`, code: `${lv}F北主梯`, name: `${lv}F 北塔主电梯厅`, shortLabel: '主电梯',
        floor: lv, tower: 'north', type: 'elevator',
        x1: -1.0, x2: 1.2, z1: -22.6 + zO, z2: -17.4 + zO, doorX: 1.2, doorZ: -20.0 + zO, corrKey: 'n_E',
        equipment: ['无障碍客梯群', '直达 1F–5F'],
        description: '北塔东侧中央主电梯群，直达北塔 1F–5F。',
      });
      addRoom({
        id: `n_stairs_sw_${lv}`, code: `${lv}F北西南梯`, name: `${lv}F 北塔西南楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'north', type: 'stairs',
        x1: -18.0, x2: -15.4, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -16.7, doorZ: -13.6 + zO, corrKey: 'n_S',
        description: '北塔西南侧步梯，靠近西侧连廊，连通 1F–5F。',
      });
      addRoom({
        id: `n_restroom_sw_${lv}`, code: `${lv}F北中卫`, name: `${lv}F 北塔南侧卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'north', type: 'restroom',
        x1: -10.8, x2: -5.8, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -8.3, doorZ: -13.6 + zO, corrKey: 'n_S',
        description: '北塔南走廊内侧公共卫生间。',
      });
      addRoom({
        id: `n_stairs_se_${lv}`, code: `${lv}F北东南梯`, name: `${lv}F 北塔南侧步梯`, shortLabel: '楼梯',
        floor: lv, tower: 'north', type: 'stairs',
        x1: -5.8, x2: -1.8, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -3.8, doorZ: -13.6 + zO, corrKey: 'n_S',
        description: '北塔南侧中部步梯，连通 1F–5F。',
      });
      addRoom({
        id: `n_boiler_se_${lv}`, code: `${lv}F北南开水`, name: `${lv}F 北塔南侧开水间`, shortLabel: '开水间',
        floor: lv, tower: 'north', type: 'boiler',
        x1: -1.8, x2: 0.8, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -0.5, doorZ: -13.6 + zO, corrKey: 'n_S',
        description: '北塔南走廊开水间。',
      });
      addRoom({
        id: `n_restroom_se_${lv}`, code: `${lv}F北东中卫`, name: `${lv}F 北塔东南卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'north', type: 'restroom',
        x1: 3.6, x2: 8.0, z1: -17.0 + zO, z2: -13.6 + zO, doorX: 5.8, doorZ: -13.6 + zO, corrKey: 'n_S',
        description: '北塔东南侧公共卫生间。',
      });
    }

    // --- 南塔核心（1F–8F） ---
    {
      const zO = SOUTH_OFFSET;
      addRoom({
        id: `s_stairs_nw_${lv}`, code: `${lv}F南西楼梯`, name: `${lv}F 南塔西北楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'south', type: 'stairs',
        x1: -18.0, x2: -14.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: -16.3, doorZ: -31.0 + zO, corrKey: 's_N',
        description: '南塔西北角步梯，连通南塔 1F–8F。',
      });
      addRoom({
        id: `s_restroom_nw_${lv}`, code: `${lv}F南西卫`, name: `${lv}F 南塔西北卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'south', type: 'restroom',
        x1: -14.6, x2: -11.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: -13.1, doorZ: -31.0 + zO, corrKey: 's_N',
        description: '南塔西北侧公共卫生间。',
      });
      addRoom({
        id: `s_stairs_ne_${lv}`, code: `${lv}F南东楼梯`, name: `${lv}F 南塔东北楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'south', type: 'stairs',
        x1: 1.4, x2: 4.6, z1: -36.0 + zO, z2: -31.0 + zO, doorX: 3.0, doorZ: -31.0 + zO, corrKey: 's_N',
        description: '南塔东北角步梯，连通南塔 1F–8F。',
      });
      addRoom({
        id: `s_restroom_ne_${lv}`, code: `${lv}F南东卫`, name: `${lv}F 南塔东北卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'south', type: 'restroom',
        x1: 4.6, x2: 8.0, z1: -36.0 + zO, z2: -31.0 + zO, doorX: 6.3, doorZ: -31.0 + zO, corrKey: 's_N',
        description: '南塔东北侧公共卫生间。',
      });
      addRoom({
        id: `s_elevator_ne_${lv}`, code: `${lv}F南副梯`, name: `${lv}F 南塔东北客梯`, shortLabel: '电梯',
        floor: lv, tower: 'south', type: 'elevator',
        x1: 3.4, x2: 5.8, z1: -28.8 + zO, z2: -25.4 + zO, doorX: 4.6, doorZ: -28.8 + zO, corrKey: 's_N',
        equipment: ['无障碍电梯', '直达 1F–8F'],
        description: '南塔东北侧客梯，直达南塔 1F–8F。',
      });
      addRoom({
        id: `s_boiler_ne_${lv}`, code: `${lv}F南开水间`, name: `${lv}F 南塔开水间`, shortLabel: '开水间',
        floor: lv, tower: 'south', type: 'boiler',
        x1: 5.8, x2: 8.0, z1: -28.8 + zO, z2: -25.4 + zO, doorX: 6.9, doorZ: -28.8 + zO, corrKey: 's_N',
        description: '南塔东北侧直饮水/开水间。',
      });
      addRoom({
        id: `s_elevator_main_${lv}`, code: `${lv}F南主梯`, name: `${lv}F 南塔主电梯厅`, shortLabel: '主电梯',
        floor: lv, tower: 'south', type: 'elevator',
        x1: -1.0, x2: 1.2, z1: -22.6 + zO, z2: -17.4 + zO, doorX: 1.2, doorZ: -20.0 + zO, corrKey: 's_E',
        equipment: ['无障碍客梯群', '直达 1F–8F'],
        description: '南塔东侧中央主电梯群，直达南塔 1F–8F。',
      });
      addRoom({
        id: `s_stairs_sw_${lv}`, code: `${lv}F南西南梯`, name: `${lv}F 南塔西南楼梯`, shortLabel: '楼梯',
        floor: lv, tower: 'south', type: 'stairs',
        x1: -18.0, x2: -15.4, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -16.7, doorZ: -13.6 + zO, corrKey: 's_S',
        description: '南塔西南侧步梯，连通南塔 1F–8F。',
      });
      addRoom({
        id: `s_restroom_sw_${lv}`, code: `${lv}F南中卫`, name: `${lv}F 南塔南侧卫生间`, shortLabel: '卫生间',
        floor: lv, tower: 'south', type: 'restroom',
        x1: -10.8, x2: -4.2, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -7.5, doorZ: -13.6 + zO, corrKey: 's_S',
        description: '南塔南走廊内侧公共卫生间。',
      });
      addRoom({
        id: `s_boiler_se_${lv}`, code: `${lv}F南南开水`, name: `${lv}F 南塔南侧开水间`, shortLabel: '开水间',
        floor: lv, tower: 'south', type: 'boiler',
        x1: -1.2, x2: 1.0, z1: -17.0 + zO, z2: -13.6 + zO, doorX: -0.1, doorZ: -13.6 + zO, corrKey: 's_S',
        description: '南塔南走廊开水间。',
      });
    }
  }

  // ==================== 1F ====================
  {
    const zN = NORTH_OFFSET;
    const zS = SOUTH_OFFSET;

    // 北塔 1F 东侧独立教学楼翼（E101–E103）
    addRoom({
      id: 'E101', code: 'E101', name: 'E101 教室', floor: 1, tower: 'north', type: 'classroom',
      x1: 12.6, x2: 20.4, z1: -32.0, z2: -24.6, doorX: 12.6, doorZ: -28.3, corrKey: 'out_e_1',
      capacity: 120, equipment: ['高清投影', '空调', '扩音系统'],
      description: '北塔东侧独立大型教室（靠近钟楼）。',
    });
    addRoom({
      id: 'E102', code: 'E102', name: 'E102 教室', floor: 1, tower: 'north', type: 'classroom',
      x1: 12.6, x2: 20.4, z1: -21.0, z2: -13.8, doorX: 12.6, doorZ: -17.4, corrKey: 'out_e_1',
      capacity: 120, equipment: ['高清投影', '空调', '扩音系统'],
      description: '北塔东侧独立大型教室（面向图书馆）。',
    });
    addRoom({
      id: 'E103', code: 'E103', name: 'E103 教室', floor: 1, tower: 'north', type: 'classroom',
      x1: 12.6, x2: 20.4, z1: -10.6, z2: -3.4, doorX: 12.6, doorZ: -7.0, corrKey: 'out_e_1',
      capacity: 120, equipment: ['高清投影', '空调', '扩音系统'],
      description: '北塔东南侧独立大型教室。',
    });

    // 北塔 1F 主体
    addRoom({
      id: 'E135', code: 'E135', name: 'E135 权限进入区域', floor: 1, tower: 'north', type: 'restricted',
      x1: -11.4, x2: -8.6, z1: -36.0 + zN, z2: -31.0 + zN, doorX: -10.0, doorZ: -31.0 + zN, corrKey: 'n_N',
      description: defaultDesc('E135', 'north', 'restricted'),
    });
    addHRow(1, 'north', -28.8 + zN, -24.8 + zN, -28.8 + zN, 'n_N', -11.0, 1.2, [
      { num: 134, type: 'classroom', w: 1.5, capacity: 70 },
      { num: 133, type: 'classroom', w: 1.5, capacity: 70 },
      { num: 132, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 131, type: 'office', w: 1.0 },
    ]);
    addRoom({
      id: 'hall_north_1f', code: '北塔大厅', name: '1F 北塔大厅（入口）', shortLabel: '北塔大厅',
      floor: 1, tower: 'north', type: 'entrance',
      x1: 3.4, x2: 8.0, z1: -24.8 + zN, z2: -21.0 + zN, doorX: 3.4, doorZ: -22.9 + zN, corrKey: 'n_E',
      equipment: ['导览屏', '出入口', '自动售货机旁'],
      description: '北塔一楼东侧主大厅，紧邻钟楼方向出口与室外步道。',
    });
    addRoom({
      id: 'vending_north_1f', code: '北售货机', name: '1F 北塔自动售货机', shortLabel: '售货机',
      floor: 1, tower: 'north', type: 'vending',
      x1: 3.4, x2: 8.0, z1: -21.0 + zN, z2: -19.4 + zN, doorX: 3.4, doorZ: -20.2 + zN, corrKey: 'n_E',
      description: '位于北塔大厅南侧入口旁。',
    });
    addRoom({
      id: 'E125', code: 'E125', name: 'E125 教师休息室', floor: 1, tower: 'north', type: 'lounge',
      x1: 3.4, x2: 8.0, z1: -19.4 + zN, z2: -17.2 + zN, doorX: 3.4, doorZ: -18.3 + zN, corrKey: 'n_E',
      description: defaultDesc('E125', 'north', 'lounge'),
    });
    addHRow(1, 'north', -11.4 + zN, -7.2 + zN, -11.4 + zN, 'n_S', -18.0, 8.0, [
      { num: 130, type: 'classroom', w: 1.4, capacity: 80 },
      { num: 129, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 128, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 127, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 126, type: 'classroom', w: 1.1, capacity: 60 },
    ]);

    // 南塔 1F 东侧独立教学楼翼（E104–E105）
    addRoom({
      id: 'E104', code: 'E104', name: 'E104 教室', floor: 1, tower: 'south', type: 'classroom',
      x1: 12.6, x2: 20.4, z1: 3.8, z2: 11.2, doorX: 12.6, doorZ: 7.5, corrKey: 'out_e_1',
      capacity: 120, equipment: ['高清投影', '空调', '扩音系统'],
      description: '南塔东北侧独立大型教室。',
    });
    addRoom({
      id: 'E105', code: 'E105', name: 'E105 教室', floor: 1, tower: 'south', type: 'classroom',
      x1: 12.6, x2: 20.4, z1: 15.0, z2: 22.8, doorX: 12.6, doorZ: 18.9, corrKey: 'out_e_1',
      capacity: 120, equipment: ['高清投影', '空调', '扩音系统'],
      description: '南塔东侧独立大型教室，门口设自动售货机。',
    });
    addRoom({
      id: 'vending_south_1f', code: '南售货机', name: '1F 南塔自动售货机', shortLabel: '售货机',
      floor: 1, tower: 'south', type: 'vending',
      x1: 12.6, x2: 15.0, z1: 23.4, z2: 25.8, doorX: 12.6, doorZ: 24.6, corrKey: 'out_e_1',
      description: '位于南塔 E105 东南侧户外入口附近。',
    });

    // 南塔 1F 主体
    addHRow(1, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 123, type: 'office', w: 0.9 },
      { num: 124, type: 'classroom', w: 1.8, capacity: 70 },
    ]);
    addHRow(1, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 121, type: 'office', w: 1.0 },
      { num: 120, type: 'classroom', w: 1.4, capacity: 64 },
      { num: 119, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 118, type: 'office', w: 1.0 },
    ]);
    addVCol(1, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      {
        num: 122, type: 'office', h: 1.0,
        name: 'E122 教室管理中心',
        shortLabel: 'E122',
        equipment: ['教室借用', '设备报修', '失物招领'],
        description: 'E栋南塔一楼教室管理中心（管理办公室），负责教学设备与教室调度服务。',
      },
    ]);
    addVCol(1, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 115, type: 'classroom', h: 1.0, capacity: 50 },
      { num: 116, type: 'classroom', h: 1.0, capacity: 50 },
    ]);
    addRoom({
      id: 'E113', code: 'E113', name: 'E113 管理办公室', floor: 1, tower: 'south', type: 'office',
      x1: -4.2, x2: -2.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -3.5, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E113', 'south', 'office'),
    });
    addRoom({
      id: 'E114', code: 'E114', name: 'E114 管理办公室', floor: 1, tower: 'south', type: 'office',
      x1: -2.8, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.0, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E114', 'south', 'office'),
    });
    addRoom({
      id: 'E117', code: 'E117', name: 'E117 教室', floor: 1, tower: 'south', type: 'classroom',
      x1: 3.4, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 5.7, doorZ: -13.6 + zS, corrKey: 's_S',
      capacity: 56, description: defaultDesc('E117', 'south', 'classroom'),
    });
    addHRow(1, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 111, type: 'seminar', w: 0.75, capacity: 20 },
      { num: 110, type: 'classroom', w: 1.15, capacity: 60 },
      { num: 109, type: 'classroom', w: 1.15, capacity: 60 },
      { num: 108, type: 'classroom', w: 1.1, capacity: 60 },
      {
        id: 'hall_south_1f', code: '南塔大厅', name: '1F 南塔大厅（主入口）', shortLabel: '南塔大厅',
        type: 'entrance', w: 1.65,
        equipment: ['总导览屏', '无障碍通道', '靠近主校门'],
        description: 'E栋教学楼南塔一楼大厅，靠近地上停车场与主校门，默认推荐起点。',
      },
      { num: 107, type: 'classroom', w: 0.95, capacity: 50 },
      { num: 106, type: 'seminar', w: 0.85, capacity: 24 },
    ]);
  }

  // ==================== 2F ====================
  {
    const zN = NORTH_OFFSET;
    const zS = SOUTH_OFFSET;

    // 东侧连廊翼（E201–E204）
    addRoom({
      id: 'E201', code: 'E201', name: 'E201 教室', floor: 2, tower: 'north', type: 'classroom',
      x1: 12.8, x2: 20.4, z1: -30.4, z2: -22.4, doorX: 12.8, doorZ: -26.4, corrKey: 'bridge_e_2',
      capacity: 110, description: '北塔 2F 东侧连廊大教室，靠近钟楼。',
    });
    addRoom({
      id: 'E202', code: 'E202', name: 'E202 教室', floor: 2, tower: 'north', type: 'classroom',
      x1: 12.8, x2: 20.4, z1: -10.2, z2: -2.2, doorX: 12.8, doorZ: -6.2, corrKey: 'bridge_e_2',
      capacity: 110, description: '北塔 2F 东侧连廊中段教室，直通 2F 东侧连廊。',
    });
    addRoom({
      id: 'E203', code: 'E203', name: 'E203 教室', floor: 2, tower: 'south', type: 'classroom',
      x1: 12.8, x2: 20.4, z1: 4.6, z2: 12.6, doorX: 12.8, doorZ: 8.6, corrKey: 'bridge_e_2',
      capacity: 110, description: '南塔 2F 东侧连廊大教室，经 2F 东侧连廊与北塔互通。',
    });
    addRoom({
      id: 'E204', code: 'E204', name: 'E204 教室', floor: 2, tower: 'south', type: 'classroom',
      x1: 12.8, x2: 20.4, z1: 15.0, z2: 22.6, doorX: 12.8, doorZ: 18.8, corrKey: 'bridge_e_2',
      capacity: 110, description: '南塔 2F 东南侧连廊大教室。',
    });

    // 北塔 2F 主体（E219–E230）
    addRoom({
      id: 'E230', code: 'E230', name: 'E230 研讨室', floor: 2, tower: 'north', type: 'seminar',
      x1: -11.4, x2: -8.6, z1: -36.0 + zN, z2: -31.0 + zN, doorX: -10.0, doorZ: -31.0 + zN, corrKey: 'n_N',
      capacity: 24, description: defaultDesc('E230', 'north', 'seminar'),
    });
    addHRow(2, 'north', -28.8 + zN, -24.8 + zN, -28.8 + zN, 'n_N', -11.0, 1.2, [
      { num: 227, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 226, type: 'lounge', w: 0.7 },
      { num: 225, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 224, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(2, 'north', -18.0, -13.0, -13.0, 'n_W', -24.8 + zN, -17.0 + zN, [
      { num: 228, type: 'classroom', h: 1.0, capacity: 64 },
      { num: 229, type: 'classroom', h: 1.0, capacity: 64 },
    ]);
    addHRow(2, 'north', -11.4 + zN, -7.2 + zN, -11.4 + zN, 'n_S', -18.0, 8.0, [
      { num: 223, type: 'classroom', w: 1.0, capacity: 60 },
      { num: 222, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 221, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 220, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 219, type: 'classroom', w: 1.0, capacity: 60 },
    ]);

    // 南塔 2F 主体（E205–E218）
    addHRow(2, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 216, type: 'seminar', w: 0.8, capacity: 24 },
      { num: 217, type: 'classroom', w: 1.3, capacity: 64 },
      { num: 218, type: 'classroom', w: 1.3, capacity: 64 },
    ]);
    addHRow(2, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 215, type: 'lounge', w: 0.8 },
      { num: 214, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 213, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 212, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 211, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addRoom({
      id: 'E209', code: 'E209', name: 'E209 研讨室', floor: 2, tower: 'south', type: 'seminar',
      x1: -4.2, x2: -2.6, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -3.4, doorZ: -13.6 + zS, corrKey: 's_S',
      capacity: 24, description: defaultDesc('E209', 'south', 'seminar'),
    });
    addRoom({
      id: 'E210', code: 'E210', name: 'E210 教师休息室', floor: 2, tower: 'south', type: 'lounge',
      x1: -2.6, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -1.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E210', 'south', 'lounge'),
    });
    addHRow(2, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 208, type: 'classroom', w: 1.1, capacity: 60 },
      { num: 207, type: 'classroom', w: 1.2, capacity: 60 },
      { num: 206, type: 'classroom', w: 1.2, capacity: 60 },
      { num: 205, type: 'classroom', w: 1.2, capacity: 60 },
    ]);
  }

  // ==================== 3F（南北塔互通 + 露台 1–4） ====================
  {
    const zN = NORTH_OFFSET;
    const zS = SOUTH_OFFSET;

    // 露台 1–4
    addRoom({
      id: 'terrace_1', code: '露台1', name: '3F 露台1（北塔东北）', shortLabel: '露台1',
      floor: 3, tower: 'north', type: 'terrace',
      x1: 12.8, x2: 20.0, z1: -30.8, z2: -23.2, doorX: 12.8, doorZ: -27.0, corrKey: 'bridge_e_3',
      description: '三楼东侧露天平台（靠近钟楼）。',
    });
    addRoom({
      id: 'terrace_2', code: '露台2', name: '3F 露台2（中庭北）', shortLabel: '露台2',
      floor: 3, tower: 'north', type: 'terrace',
      x1: 12.8, x2: 20.0, z1: -10.4, z2: -3.0, doorX: 12.8, doorZ: -6.7, corrKey: 'bridge_e_3',
      description: '三楼东侧连廊中段露天平台（面向图书馆）。',
    });
    addRoom({
      id: 'terrace_3', code: '露台3', name: '3F 露台3（中庭南）', shortLabel: '露台3',
      floor: 3, tower: 'south', type: 'terrace',
      x1: 12.8, x2: 20.0, z1: 2.4, z2: 10.4, doorX: 12.8, doorZ: 6.4, corrKey: 'bridge_e_3',
      description: '三楼南塔北侧东翼露天平台。',
    });
    addRoom({
      id: 'terrace_4', code: '露台4', name: '3F 露台4（南塔东南）', shortLabel: '露台4',
      floor: 3, tower: 'south', type: 'terrace',
      x1: 12.8, x2: 20.0, z1: 22.6, z2: 29.4, doorX: 12.8, doorZ: 26.0, corrKey: 'bridge_e_3',
      description: '三楼南塔东南角露天平台。',
    });

    // 北塔 3F（E322–E326, E331–E340）
    addHRow(3, 'north', -36.0 + zN, -31.0 + zN, -31.0 + zN, 'n_N', -11.4, 1.4, [
      { num: 338, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 339, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 340, type: 'classroom', w: 1.0, capacity: 56 },
    ]);
    addHRow(3, 'north', -28.8 + zN, -24.8 + zN, -28.8 + zN, 'n_N', -11.0, 1.2, [
      { num: 337, type: 'lounge', w: 0.8 },
      { num: 336, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 335, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 334, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(3, 'north', 3.4, 8.0, 3.4, 'n_E', -24.8 + zN, -17.0 + zN, [
      { num: 331, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 332, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 333, type: 'classroom', h: 1.0, capacity: 56 },
    ]);
    addHRow(3, 'north', -11.4 + zN, -7.2 + zN, -11.4 + zN, 'n_S', -10.4, 8.0, [
      { num: 326, type: 'office', w: 0.8 },
      { num: 325, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 324, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 323, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 322, type: 'classroom', w: 1.1, capacity: 56 },
    ]);

    // 3F 西侧互通连接教室（E327–E330，归属南塔范围但连通南北塔）
    addVCol(3, 'south', -18.0, -13.0, -13.0, 'bridge_w_3', -7.2, 5.2, [
      { num: 330, type: 'classroom', h: 1.0, capacity: 60 },
      { num: 329, type: 'classroom', h: 1.0, capacity: 60 },
      { num: 328, type: 'classroom', h: 1.0, capacity: 60 },
      { num: 327, type: 'classroom', h: 1.0, capacity: 60 },
    ]);

    // 南塔 3F（E301–E321）
    addHRow(3, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 320, type: 'classroom', w: 1.0, capacity: 64 },
      { num: 321, type: 'classroom', w: 1.0, capacity: 64 },
    ]);
    addHRow(3, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 319, type: 'lounge', w: 0.7 },
      { num: 318, type: 'classroom', w: 1.3, capacity: 64 },
      { num: 317, type: 'classroom', w: 1.2, capacity: 60 },
      { num: 316, type: 'classroom', w: 1.2, capacity: 60 },
    ]);
    addHRow(3, 'south', -17.0 + zS, -13.6 + zS, -13.6 + zS, 's_S', -4.2, -1.2, [
      { num: 313, type: 'lounge', w: 0.9 },
      { num: 314, type: 'seminar', w: 1.0, capacity: 20 },
      { num: 315, type: 'seminar', w: 1.0, capacity: 20 },
    ]);
    addHRow(3, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 15.8, [
      { num: 312, type: 'classroom', w: 0.95, capacity: 48 },
      { num: 311, type: 'restricted', w: 0.95 },
      { num: 310, type: 'classroom', w: 1.05, capacity: 56 },
      { num: 309, type: 'restricted', w: 0.9 },
      { num: 308, type: 'restricted', w: 0.9 },
      { num: 307, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 306, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 305, type: 'restricted', w: 0.85 },
      { num: 304, type: 'restricted', w: 0.85 },
      { num: 303, type: 'restricted', w: 0.85 },
      { num: 302, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 301, type: 'office', w: 0.7 },
    ]);
  }

  // ==================== 4F（西侧连廊互通） ====================
  {
    const zN = NORTH_OFFSET;
    const zS = SOUTH_OFFSET;

    // 北塔 4F（E419–E435）
    addHRow(4, 'north', -36.0 + zN, -31.0 + zN, -31.0 + zN, 'n_N', -11.4, 1.4, [
      { num: 433, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 434, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 435, type: 'classroom', w: 1.0, capacity: 56 },
    ]);
    addHRow(4, 'north', -28.8 + zN, -24.8 + zN, -28.8 + zN, 'n_N', -11.0, 1.2, [
      { num: 429, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 428, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 427, type: 'lounge', w: 0.75 },
      { num: 426, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 425, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(4, 'north', -18.0, -13.0, -13.0, 'n_W', -24.8 + zN, -17.0 + zN, [
      { num: 430, type: 'classroom', h: 1.2, capacity: 64 },
      { num: 431, type: 'classroom', h: 1.1, capacity: 60 },
      { num: 432, type: 'lounge', h: 0.65 },
    ]);
    addVCol(4, 'north', 3.4, 8.0, 3.4, 'n_E', -24.8 + zN, -17.0 + zN, [
      { num: 419, type: 'classroom', h: 1.0, capacity: 60 },
      { num: 420, type: 'classroom', h: 1.0, capacity: 60 },
    ]);
    addHRow(4, 'north', -11.4 + zN, -7.2 + zN, -11.4 + zN, 'n_S', -11.8, 8.0, [
      { num: 424, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 423, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 422, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 421, type: 'classroom', w: 1.0, capacity: 56 },
    ]);

    // 南塔 4F（E401–E418）
    addHRow(4, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 417, type: 'classroom', w: 1.0, capacity: 64 },
      { num: 418, type: 'classroom', w: 1.0, capacity: 64 },
    ]);
    addHRow(4, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 414, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 413, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 412, type: 'lounge', w: 0.75 },
      { num: 411, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 410, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(4, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      { num: 415, type: 'classroom', h: 1.0, capacity: 64 },
      { num: 416, type: 'classroom', h: 1.0, capacity: 64 },
    ]);
    addVCol(4, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 401, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 402, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 403, type: 'classroom', h: 1.0, capacity: 56 },
    ]);
    addRoom({
      id: 'E409', code: 'E409', name: 'E409 管理办公室', floor: 4, tower: 'south', type: 'office',
      x1: -4.2, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.7, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E409', 'south', 'office'),
    });
    addRoom({
      id: 'E404', code: 'E404', name: 'E404 权限进入区域', floor: 4, tower: 'south', type: 'restricted',
      x1: 3.4, x2: 5.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 4.6, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E404', 'south', 'restricted'),
    });
    addRoom({
      id: 'E405', code: 'E405', name: 'E405 教师休息室', floor: 4, tower: 'south', type: 'lounge',
      x1: 5.8, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 6.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E405', 'south', 'lounge'),
    });
    addHRow(4, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 408, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
      { num: 407, type: 'restricted', w: 0.9 },
      { num: 406, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
    ]);
  }

  // ==================== 5F（南北塔不互通！） ====================
  {
    const zN = NORTH_OFFSET;
    const zS = SOUTH_OFFSET;

    // 北塔 5F（E520–E536）
    addHRow(5, 'north', -36.0 + zN, -31.0 + zN, -31.0 + zN, 'n_N', -11.4, 1.4, [
      { num: 534, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 535, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 536, type: 'classroom', w: 1.0, capacity: 56 },
    ]);
    addHRow(5, 'north', -28.8 + zN, -24.8 + zN, -28.8 + zN, 'n_N', -11.0, 1.2, [
      { num: 530, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 529, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 528, type: 'lounge', w: 0.75 },
      { num: 527, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 526, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(5, 'north', -18.0, -13.0, -13.0, 'n_W', -24.8 + zN, -17.0 + zN, [
      { num: 531, type: 'classroom', h: 1.2, capacity: 64 },
      { num: 532, type: 'classroom', h: 1.1, capacity: 60 },
      { num: 533, type: 'lounge', h: 0.65 },
    ]);
    addVCol(5, 'north', 3.4, 8.0, 3.4, 'n_E', -24.8 + zN, -17.0 + zN, [
      { num: 520, type: 'classroom', h: 1.0, capacity: 60 },
      { num: 521, type: 'classroom', h: 1.0, capacity: 60 },
    ]);
    addHRow(5, 'north', -11.4 + zN, -7.2 + zN, -11.4 + zN, 'n_S', -11.8, 8.0, [
      { num: 525, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 524, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 523, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 522, type: 'classroom', w: 1.0, capacity: 56 },
    ]);

    // 南塔 5F（E501–E519）
    addHRow(5, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 517, type: 'seminar', w: 0.85, capacity: 24 },
      { num: 518, type: 'classroom', w: 1.25, capacity: 64 },
      { num: 519, type: 'classroom', w: 1.25, capacity: 64 },
    ]);
    addHRow(5, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 514, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 513, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 512, type: 'lounge', w: 0.75 },
      { num: 511, type: 'classroom', w: 1.1, capacity: 56 },
      { num: 510, type: 'classroom', w: 1.1, capacity: 56 },
    ]);
    addVCol(5, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      { num: 515, type: 'classroom', h: 1.0, capacity: 64 },
      { num: 516, type: 'classroom', h: 1.0, capacity: 64 },
    ]);
    addVCol(5, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 501, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 502, type: 'classroom', h: 1.0, capacity: 56 },
      { num: 503, type: 'classroom', h: 1.0, capacity: 56 },
    ]);
    addRoom({
      id: 'E509', code: 'E509', name: 'E509 研讨室', floor: 5, tower: 'south', type: 'seminar',
      x1: -4.2, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.7, doorZ: -13.6 + zS, corrKey: 's_S',
      capacity: 24, description: defaultDesc('E509', 'south', 'seminar'),
    });
    addRoom({
      id: 'E504', code: 'E504', name: 'E504 权限进入区域', floor: 5, tower: 'south', type: 'restricted',
      x1: 3.4, x2: 5.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 4.6, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E504', 'south', 'restricted'),
    });
    addRoom({
      id: 'E505', code: 'E505', name: 'E505 教师休息室', floor: 5, tower: 'south', type: 'lounge',
      x1: 5.8, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 6.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E505', 'south', 'lounge'),
    });
    addHRow(5, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 508, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
      { num: 507, type: 'restricted', w: 0.9 },
      { num: 506, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
    ]);
  }

  // ==================== 6F（仅南塔，E601–E617） ====================
  {
    const zS = SOUTH_OFFSET;
    addHRow(6, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 616, type: 'seminar', w: 0.9, capacity: 24 },
      { num: 617, type: 'lab_liberal', w: 2.2, capacity: 60 },
    ]);
    addHRow(6, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 613, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 612, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 611, type: 'lounge', w: 0.75 },
      { num: 610, type: 'restricted', w: 1.05 },
      { num: 609, type: 'lab_liberal', w: 1.15, capacity: 48 },
    ]);
    addVCol(6, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      { num: 614, type: 'classroom', h: 1.25, capacity: 64 },
      { num: 615, type: 'seminar', h: 0.85, capacity: 28 },
    ]);
    addVCol(6, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 601, type: 'lab_liberal', h: 1.0, capacity: 48 },
      { num: 602, type: 'lab_liberal', h: 1.0, capacity: 48 },
    ]);
    addRoom({
      id: 'E608', code: 'E608', name: 'E608 研讨室', floor: 6, tower: 'south', type: 'seminar',
      x1: -4.2, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.7, doorZ: -13.6 + zS, corrKey: 's_S',
      capacity: 24, description: defaultDesc('E608', 'south', 'seminar'),
    });
    addRoom({
      id: 'E603', code: 'E603', name: 'E603 权限进入区域', floor: 6, tower: 'south', type: 'restricted',
      x1: 3.4, x2: 5.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 4.6, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E603', 'south', 'restricted'),
    });
    addRoom({
      id: 'E604', code: 'E604', name: 'E604 教师休息室', floor: 6, tower: 'south', type: 'lounge',
      x1: 5.8, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 6.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E604', 'south', 'lounge'),
    });
    addHRow(6, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 607, type: 'restricted', w: 1.5 },
      { num: 606, type: 'restricted', w: 1.0 },
      { num: 605, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
    ]);
  }

  // ==================== 7F（仅南塔，E701–E717） ====================
  {
    const zS = SOUTH_OFFSET;
    addHRow(7, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 716, type: 'classroom', w: 0.9, capacity: 48 },
      { num: 717, type: 'classroom', w: 2.1, capacity: 72 },
    ]);
    addHRow(7, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 713, type: 'classroom', w: 1.0, capacity: 48 },
      { num: 712, type: 'classroom', w: 0.8, capacity: 40 },
      { num: 711, type: 'office', w: 0.8 },
      { num: 710, type: 'restricted', w: 1.05 },
      { num: 709, type: 'restricted', w: 1.15 },
    ]);
    addVCol(7, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      { num: 714, type: 'classroom', h: 1.1, capacity: 60 },
      { num: 715, type: 'classroom', h: 0.9, capacity: 50 },
    ]);
    addVCol(7, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 701, type: 'lab_liberal', h: 1.0, capacity: 48 },
      { num: 702, type: 'lab_liberal', h: 1.0, capacity: 48 },
    ]);
    addRoom({
      id: 'E708', code: 'E708', name: 'E708 权限进入区域', floor: 7, tower: 'south', type: 'restricted',
      x1: -4.2, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.7, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E708', 'south', 'restricted'),
    });
    addRoom({
      id: 'E703', code: 'E703', name: 'E703 权限进入区域', floor: 7, tower: 'south', type: 'restricted',
      x1: 3.4, x2: 5.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 4.6, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E703', 'south', 'restricted'),
    });
    addRoom({
      id: 'E704', code: 'E704', name: 'E704 权限进入区域', floor: 7, tower: 'south', type: 'restricted',
      x1: 5.8, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 6.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E704', 'south', 'restricted'),
    });
    addHRow(7, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 707, type: 'classroom', w: 1.5, capacity: 72 },
      { num: 706, type: 'classroom', w: 1.0, capacity: 56 },
      { num: 705, type: 'classroom', w: 1.4, capacity: 68 },
    ]);
  }

  // ==================== 8F（仅南塔，E801–E817） ====================
  {
    const zS = SOUTH_OFFSET;
    addHRow(8, 'south', -36.0 + zS, -31.0 + zS, -31.0 + zS, 's_N', -11.4, 1.4, [
      { num: 816, type: 'restricted', w: 0.9 },
      { num: 817, type: 'restricted', w: 2.1 },
    ]);
    addHRow(8, 'south', -28.8 + zS, -24.8 + zS, -28.8 + zS, 's_N', -11.0, 1.2, [
      { num: 813, type: 'seminar', w: 1.0, capacity: 24 },
      { num: 812, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 811, type: 'seminar', w: 0.8, capacity: 20 },
      { num: 810, type: 'restricted', w: 1.05 },
      { num: 809, type: 'restricted', w: 1.15 },
    ]);
    addVCol(8, 'south', -18.0, -13.0, -13.0, 's_W', -24.8 + zS, -17.0 + zS, [
      { num: 814, type: 'restricted', h: 1.15 },
      { num: 815, type: 'seminar', h: 0.85, capacity: 28 },
    ]);
    addVCol(8, 'south', 3.4, 8.0, 3.4, 's_E', -24.8 + zS, -17.0 + zS, [
      { num: 801, type: 'restricted', h: 1.0 },
      { num: 802, type: 'restricted', h: 1.0 },
    ]);
    addRoom({
      id: 'E808', code: 'E808', name: 'E808 研讨室', floor: 8, tower: 'south', type: 'seminar',
      x1: -4.2, x2: -1.2, z1: -17.0 + zS, z2: -13.6 + zS, doorX: -2.7, doorZ: -13.6 + zS, corrKey: 's_S',
      capacity: 24, description: defaultDesc('E808', 'south', 'seminar'),
    });
    addRoom({
      id: 'E803', code: 'E803', name: 'E803 权限进入区域', floor: 8, tower: 'south', type: 'restricted',
      x1: 3.4, x2: 5.8, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 4.6, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E803', 'south', 'restricted'),
    });
    addRoom({
      id: 'E804', code: 'E804', name: 'E804 权限进入区域', floor: 8, tower: 'south', type: 'restricted',
      x1: 5.8, x2: 8.0, z1: -17.0 + zS, z2: -13.6 + zS, doorX: 6.9, doorZ: -13.6 + zS, corrKey: 's_S',
      description: defaultDesc('E804', 'south', 'restricted'),
    });
    addHRow(8, 'south', -11.4 + zS, -7.2 + zS, -11.4 + zS, 's_S', -18.0, 8.0, [
      { num: 807, type: 'computer', w: 1.6, capacity: 80, equipment: ['教学电脑', '内网系统', '空调'] },
      { num: 806, type: 'restricted', w: 1.0 },
      { num: 805, type: 'restricted', w: 1.3 },
    ]);
  }

  return rooms;
}

export const ROOMS = createRooms();

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

/**
 * 构建 3D 跨塔拓扑导航路网
 * - 每个塔每层由 4 条正交环形走廊（N/S/W/E）组成，所有房间门口正交投影至对应走廊段
 * - 南北塔水平互通严格按 PDF 官方说明：
 *   - 1F: 室外中庭步道 + 东侧步道（含 E101–E105）
 *   - 2F: 仅东侧连廊（E201–E204 一线）
 *   - 3F: 西侧互通通道（E327–E330）+ 东侧连廊（露台 1–4）
 *   - 4F: 仅西侧连廊
 *   - 5F: 无互通边
 *   - 6F–8F: 仅南塔
 */
function buildNavigationGraph(rooms) {
  const nodes = new Map();
  const edges = [];
  // 存储每层每条走廊的骨干点集合，便于房间门正交接入并自动拆段
  const segments = new Map(); // segKey -> { floor, tower, axis:'x'|'z', fixedCoord, pts: Map<coordRounded, nodeId>, kind, bridgeName? }

  const addNode = (id, floor, x, z, kind, label = '', roomId = null, tower = null) => {
    const floorObj = FLOORS.find((f) => f.level === floor);
    const y = floorObj ? floorObj.elevation : 0;
    nodes.set(id, { id, floor, x, y, z, kind, label, roomId, tower });
  };

  const addUndirectedEdge = (from, to, kind, customWeight = null, meta = {}) => {
    const a = nodes.get(from);
    const b = nodes.get(to);
    if (!a || !b || from === to) return;
    const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const weight = customWeight !== null ? customWeight : dist;
    edges.push({ from, to, kind, dist, weight, ...meta });
    edges.push({ from: to, to: from, kind, dist, weight, ...meta });
  };

  const ensureSeg = (key, floor, tower, axis, fixedCoord, kind = 'corridor', bridgeName = null) => {
    if (!segments.has(key)) {
      segments.set(key, { key, floor, tower, axis, fixedCoord, kind, bridgeName, pts: new Map() });
    }
    return segments.get(key);
  };

  const registerSegPoint = (segKey, coord) => {
    const seg = segments.get(segKey);
    const keyNum = Math.round(coord * 100) / 100;
    if (seg.pts.has(keyNum)) return seg.pts.get(keyNum);
    const x = seg.axis === 'x' ? keyNum : seg.fixedCoord;
    const z = seg.axis === 'z' ? keyNum : seg.fixedCoord;
    const id = `c_${segKey}_${String(keyNum).replace('-', 'm').replace('.', '_')}`;
    const label = seg.bridgeName || `${seg.floor}F${seg.tower === 'north' ? '北塔' : seg.tower === 'south' ? '南塔' : ''}走廊`;
    addNode(id, seg.floor, x, z, 'corridor', label, null, seg.tower);
    seg.pts.set(keyNum, id);
    return id;
  };

  const segKeyFor = (floor, baseKey) => `${floor}_${baseKey}`;

  // 1. 初始化每层双塔的 4 条环形走廊 + 互通走廊段
  for (const f of FLOORS) {
    const lv = f.level;

    const initTowerRing = (prefix, tower, cfg) => {
      const kN = segKeyFor(lv, `${prefix}_N`);
      const kS = segKeyFor(lv, `${prefix}_S`);
      const kW = segKeyFor(lv, `${prefix}_W`);
      const kE = segKeyFor(lv, `${prefix}_E`);
      ensureSeg(kN, lv, tower, 'x', cfg.nZ);
      ensureSeg(kS, lv, tower, 'x', cfg.sZ);
      ensureSeg(kW, lv, tower, 'z', cfg.wX);
      ensureSeg(kE, lv, tower, 'z', cfg.eX);

      // 注册 4 个转角并连接（共用同一 nodeId，确保严格正交无重复）
      const nw = `corner_${lv}_${prefix}_NW`;
      const ne = `corner_${lv}_${prefix}_NE`;
      const sw = `corner_${lv}_${prefix}_SW`;
      const se = `corner_${lv}_${prefix}_SE`;
      const tLabel = tower === 'north' ? '北塔' : '南塔';
      addNode(nw, lv, cfg.wX, cfg.nZ, 'corridor', `${lv}F${tLabel}走廊`, null, tower);
      addNode(ne, lv, cfg.eX, cfg.nZ, 'corridor', `${lv}F${tLabel}走廊`, null, tower);
      addNode(sw, lv, cfg.wX, cfg.sZ, 'corridor', `${lv}F${tLabel}走廊`, null, tower);
      addNode(se, lv, cfg.eX, cfg.sZ, 'corridor', `${lv}F${tLabel}走廊`, null, tower);

      segments.get(kN).pts.set(cfg.wX, nw);
      segments.get(kN).pts.set(cfg.eX, ne);
      segments.get(kS).pts.set(cfg.wX, sw);
      segments.get(kS).pts.set(cfg.eX, se);
      segments.get(kW).pts.set(cfg.nZ, nw);
      segments.get(kW).pts.set(cfg.sZ, sw);
      segments.get(kE).pts.set(cfg.nZ, ne);
      segments.get(kE).pts.set(cfg.sZ, se);

      // 走廊向西端/东端延伸，覆盖边界房间门口
      registerSegPoint(kN, -16.7);
      registerSegPoint(kN, 6.9);
      registerSegPoint(kS, -16.7);
      registerSegPoint(kS, 6.9);
      if (lv === 3 && prefix === 's') {
        registerSegPoint(kS, 14.9);
      }
    };

    initTowerRing('s', 'south', S_CORR);
    if (f.hasNorthTower) {
      initTowerRing('n', 'north', N_CORR);
    }

    // 跨塔连接走廊（按楼层严格控制）
    if (lv === 1) {
      const kOutE = segKeyFor(1, 'out_e_1');
      ensureSeg(kOutE, 1, null, 'z', 10.3, 'outdoor', '1F 东侧步道');
      const nEastEnd = registerSegPoint(segKeyFor(1, 'n_N'), 10.3);
      const nSouthEastEnd = registerSegPoint(segKeyFor(1, 'n_S'), 10.3);
      const sNorthEastEnd = registerSegPoint(segKeyFor(1, 's_N'), 10.3);
      const sSouthEastEnd = registerSegPoint(segKeyFor(1, 's_S'), 10.3);
      segments.get(kOutE).pts.set(N_CORR.nZ, nEastEnd);
      segments.get(kOutE).pts.set(N_CORR.sZ, nSouthEastEnd);
      segments.get(kOutE).pts.set(S_CORR.nZ, sNorthEastEnd);
      segments.get(kOutE).pts.set(S_CORR.sZ, sSouthEastEnd);

      // 1F 中庭室外步道（南北塔大厅之间直通）
      const nMid = registerSegPoint(segKeyFor(1, 'n_S'), -0.2);
      const sMid = registerSegPoint(segKeyFor(1, 's_N'), -0.2);
      addUndirectedEdge(nMid, sMid, 'outdoor', null, { bridgeName: '1F 中庭室外步道' });
    }

    if (lv === 2) {
      const kBridge = segKeyFor(2, 'bridge_e_2');
      ensureSeg(kBridge, 2, null, 'z', 10.3, 'skybridge', '2F 东侧连廊');
      const nEastN = registerSegPoint(segKeyFor(2, 'n_N'), 10.3);
      const nEastS = registerSegPoint(segKeyFor(2, 'n_S'), 10.3);
      const sEastN = registerSegPoint(segKeyFor(2, 's_N'), 10.3);
      const sEastS = registerSegPoint(segKeyFor(2, 's_S'), 10.3);
      segments.get(kBridge).pts.set(N_CORR.nZ, nEastN);
      segments.get(kBridge).pts.set(N_CORR.sZ, nEastS);
      segments.get(kBridge).pts.set(S_CORR.nZ, sEastN);
      segments.get(kBridge).pts.set(S_CORR.sZ, sEastS);
    }

    if (lv === 3) {
      // 3F 西侧互通通道（E327–E330）
      const kBridgeW = segKeyFor(3, 'bridge_w_3');
      ensureSeg(kBridgeW, 3, null, 'z', -12.0, 'skybridge', '3F 西侧互通通道');
      const nSW = `corner_3_n_SW`;
      const sNW = `corner_3_s_NW`;
      segments.get(kBridgeW).pts.set(N_CORR.sZ, nSW);
      segments.get(kBridgeW).pts.set(S_CORR.nZ, sNW);

      // 3F 东侧连廊（露台 1–4）
      const kBridgeE = segKeyFor(3, 'bridge_e_3');
      ensureSeg(kBridgeE, 3, null, 'z', 10.3, 'skybridge', '3F 东侧连廊');
      const nEastN = registerSegPoint(segKeyFor(3, 'n_N'), 10.3);
      const nEastS = registerSegPoint(segKeyFor(3, 'n_S'), 10.3);
      const sEastN = registerSegPoint(segKeyFor(3, 's_N'), 10.3);
      const sEastS = registerSegPoint(segKeyFor(3, 's_S'), 10.3);
      segments.get(kBridgeE).pts.set(N_CORR.nZ, nEastN);
      segments.get(kBridgeE).pts.set(N_CORR.sZ, nEastS);
      segments.get(kBridgeE).pts.set(S_CORR.nZ, sEastN);
      segments.get(kBridgeE).pts.set(S_CORR.sZ, sEastS);
    }

    if (lv === 4) {
      // 4F 西侧连廊（仅西侧互通）
      const kBridgeW = segKeyFor(4, 'bridge_w_4');
      ensureSeg(kBridgeW, 4, null, 'z', -15.1, 'skybridge', '4F 西侧连廊');
      const nWestS = registerSegPoint(segKeyFor(4, 'n_S'), -15.1);
      const sWestN = registerSegPoint(segKeyFor(4, 's_N'), -15.1);
      segments.get(kBridgeW).pts.set(N_CORR.sZ, nWestS);
      segments.get(kBridgeW).pts.set(S_CORR.nZ, sWestN);
    }
    // 5F 故意不添加任何南北塔水平连边
  }

  // 2. 将所有房间中心 -> 门口 -> 所属走廊正交投影点接入
  for (const room of rooms) {
    const segKey = segKeyFor(room.floor, room.corrKey);
    const seg = segments.get(segKey);
    if (!seg) continue;

    const projCoord = seg.axis === 'x' ? room.door.x : room.door.z;
    const projNodeId = registerSegPoint(segKey, projCoord);
    const doorNodeId = `door_${room.id}`;

    const isVert = room.type === 'stairs' || room.type === 'elevator';
    addNode(doorNodeId, room.floor, room.door.x, room.door.z, 'door', `${room.code}门口`, room.id, room.tower);
    addNode(
      room.entryNodeId,
      room.floor,
      room.bounds.cx,
      room.bounds.cz,
      isVert ? room.type : room.type === 'entrance' ? 'entrance' : 'room',
      room.name,
      room.id,
      room.tower
    );

    const connKind = isVert ? 'corridor' : 'room';
    addUndirectedEdge(projNodeId, doorNodeId, seg.kind === 'outdoor' ? 'outdoor' : 'corridor', null, seg.bridgeName ? { bridgeName: seg.bridgeName } : {});
    addUndirectedEdge(doorNodeId, room.entryNodeId, connKind);
  }

  // 3. 按坐标排序连接每条走廊段上相邻的骨干节点
  for (const seg of segments.values()) {
    const sorted = Array.from(seg.pts.entries()).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < sorted.length; i++) {
      const fromId = sorted[i - 1][1];
      const toId = sorted[i][1];
      const isInterTower =
        (seg.kind === 'skybridge' &&
          ((seg.axis === 'z' && Math.min(sorted[i - 1][0], sorted[i][0]) < 5.2 && Math.max(sorted[i - 1][0], sorted[i][0]) > -7.2))) ||
        (seg.kind === 'outdoor' &&
          seg.axis === 'z' && Math.min(sorted[i - 1][0], sorted[i][0]) < 5.2 && Math.max(sorted[i - 1][0], sorted[i][0]) > -7.2);

      const meta = seg.bridgeName ? { bridgeName: seg.bridgeName } : {};
      addUndirectedEdge(fromId, toId, isInterTower ? seg.kind : seg.kind === 'outdoor' ? 'outdoor' : 'corridor', null, meta);
    }
  }

  // 4. 跨楼层垂直交通边（北塔 1F–5F，南塔 1F–8F）
  const northStairs = ['n_stairs_nw', 'n_stairs_ne', 'n_stairs_sw', 'n_stairs_se'];
  const northElevators = ['n_elevator_main', 'n_elevator_ne'];
  const southStairs = ['s_stairs_nw', 's_stairs_ne', 's_stairs_sw'];
  const southElevators = ['s_elevator_main', 's_elevator_ne'];

  for (let lv = 1; lv <= 4; lv++) {
    for (const prefix of northStairs) {
      addUndirectedEdge(`room_node_${prefix}_${lv}`, `room_node_${prefix}_${lv + 1}`, 'stairs', 7.2);
    }
    for (const prefix of northElevators) {
      addUndirectedEdge(`room_node_${prefix}_${lv}`, `room_node_${prefix}_${lv + 1}`, 'elevator', 5.8);
    }
  }

  for (let lv = 1; lv <= 7; lv++) {
    for (const prefix of southStairs) {
      addUndirectedEdge(`room_node_${prefix}_${lv}`, `room_node_${prefix}_${lv + 1}`, 'stairs', 7.2);
    }
    for (const prefix of southElevators) {
      addUndirectedEdge(`room_node_${prefix}_${lv}`, `room_node_${prefix}_${lv + 1}`, 'elevator', 5.8);
    }
  }

  // 建立邻接表
  const adjacency = new Map();
  for (const id of nodes.keys()) {
    adjacency.set(id, []);
  }
  for (const edge of edges) {
    adjacency.get(edge.from).push(edge);
  }

  return { nodes, edges, adjacency };
}

export const NAV_GRAPH = buildNavigationGraph(ROOMS);
