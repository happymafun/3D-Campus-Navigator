/**
 * Vue 3 应用主入口
 * 汕头大学东海岸校区 E栋教学楼（1F–8F 南北双塔 3D 室内导览与跨塔寻路）
 */

import { createApp, ref, computed, onMounted, onUnmounted } from 'vue';
import { BUILDING_CONFIG, FLOORS, ROOMS, ROOM_BY_ID, ROOM_TYPES, TOWER_META } from './data/buildingData.js';
import { findRoute, ROUTE_MODES } from './engine/pathfinding.js';
import { BuildingScene } from './scene/BuildingScene.js';

const FACILITY_TYPES = new Set(['stairs', 'elevator', 'restroom', 'boiler', 'vending']);

const app = createApp({
  setup() {
    const canvasContainer = ref(null);
    let sceneEngine = null;

    // UI 与导览状态
    const sidebarCollapsed = ref(false);
    const searchQuery = ref('');
    const searchFocused = ref(false);

    const activeFloor = ref(null); // null = 全楼，1..8 = 单层
    const isExploded = ref(false);
    const showLabels = ref(true);

    const selectedRoomId = ref(null);
    const hoveredRoom = ref(null);
    const hoverPos = ref({ x: 0, y: 0 });

    // 路线规划状态（默认起点设为 1F 南塔大厅，靠近主校门与地上停车场）
    const startRoomId = ref('hall_south_1f');
    const endRoomId = ref('');
    const routeMode = ref('shortest');
    const activeRoute = ref(null);
    const routeError = ref('');

    // E栋教学楼代表性快捷示范路线
    const quickDemos = [
      {
        label: '南塔大厅 → E406 计算机机房',
        sub: '1F 南塔 → 4F 南塔 · 演示电梯直达路径',
        start: 'hall_south_1f',
        end: 'E406',
        mode: 'elevator',
      },
      {
        label: '北塔大厅 → E601 文科实验室',
        sub: '1F 北塔 → 6F 南塔 · 跨塔换层导航',
        start: 'hall_north_1f',
        end: 'E601',
        mode: 'shortest',
      },
      {
        label: 'E520 北塔 → E501 南塔',
        sub: '5F 不互通 · 自动经 3F 东侧连廊绕行',
        start: 'E520',
        end: 'E501',
        mode: 'shortest',
      },
      {
        label: 'E531 北塔 → E515 南塔',
        sub: '5F 不互通 · 自动经 4F 西侧连廊绕行',
        start: 'E531',
        end: 'E515',
        mode: 'shortest',
      },
      {
        label: 'E201 东侧教室 → E204 南塔教室',
        sub: '演示 2F 东侧连廊南北塔互通',
        start: 'E201',
        end: 'E204',
        mode: 'shortest',
      },
    ];

    // 对齐 PDF 导视图颜色图例
    const legendItems = [
      { key: 'classroom', label: '教室', bg: '#fef9c3', border: '#ca8a04' },
      { key: 'computer', label: '计算机机房', bg: '#fde047', border: '#eab308' },
      { key: 'lab_liberal', label: '文科实验室', bg: '#fdba74', border: '#ea580c' },
      { key: 'office', label: '管理办公室', bg: '#d9f99d', border: '#65a30d' },
      { key: 'lounge', label: '教师休息室', bg: '#5eead4', border: '#0f766e' },
      { key: 'seminar', label: '研讨室', bg: '#fbcfe8', border: '#db2777' },
      { key: 'restricted', label: '权限区域', bg: '#f8fafc', border: '#64748b' },
      { key: 'stairs', label: '楼梯', bg: '#cbd5e1', border: '#475569' },
      { key: 'elevator', label: '电梯', bg: '#334155', border: '#0f172a' },
      { key: 'restroom', label: '卫生间', bg: '#c7d2fe', border: '#4f46e5' },
      { key: 'boiler', label: '开水间', bg: '#f9a8d4', border: '#be185d' },
    ];

    const reversedFloors = computed(() => [...FLOORS].reverse());

    const selectedRoom = computed(() =>
      selectedRoomId.value ? ROOM_BY_ID[selectedRoomId.value] || null : null
    );

    // 按楼层 + 南/北塔分组供下拉框使用（教学空间排前，设施排后）
    const groupedRooms = computed(() => {
      const groups = [];
      for (const f of FLOORS) {
        const floorRooms = ROOMS.filter((r) => r.floor === f.level);
        for (const tower of ['south', 'north']) {
          const items = floorRooms
            .filter((r) => r.tower === tower)
            .sort((a, b) => {
              const af = FACILITY_TYPES.has(a.type) ? 1 : 0;
              const bf = FACILITY_TYPES.has(b.type) ? 1 : 0;
              if (af !== bf) return af - bf;
              return a.code.localeCompare(b.code, 'zh-CN', { numeric: true });
            });
          if (items.length > 0) {
            groups.push({
              level: `${f.level}-${tower}`,
              label: `${f.code} · ${TOWER_META[tower].label}（${items.length} 处）`,
              rooms: items,
            });
          }
        }
      }
      return groups;
    });

    // 实时搜索匹配（支持 E406 与 406、南塔/北塔、类型、教室管理中心、露台等）
    const searchResults = computed(() => {
      const q = searchQuery.value.toLowerCase();
      if (!q) {
        const featuredIds = [
          'hall_south_1f', 'hall_north_1f', 'E122', 'E201', 'E327',
          'E406', 'E520', 'E601', 'E701', 'E807', 'terrace_1',
        ];
        return featuredIds.map((id) => ROOM_BY_ID[id]).filter(Boolean);
      }
      return ROOMS.filter((r) => {
        const typeLabel = ROOM_TYPES[r.type]?.label || '';
        const towerLabel = TOWER_META[r.tower]?.label || '';
        const bareCode = r.code.replace(/^E/i, '');
        const haystack = [
          r.code,
          bareCode,
          r.name,
          r.shortLabel,
          `${r.floor}f`,
          `${r.floor}楼`,
          towerLabel,
          typeLabel,
          r.description,
          ...(r.equipment || []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
        .sort((a, b) => {
          const aExact = a.code.toLowerCase() === q || a.code.replace(/^E/i, '').toLowerCase() === q;
          const bExact = b.code.toLowerCase() === q || b.code.replace(/^E/i, '').toLowerCase() === q;
          if (aExact !== bExact) return aExact ? -1 : 1;
          return a.floor - b.floor;
        })
        .slice(0, 12);
    });

    function getRoomTypeMeta(type) {
      return ROOM_TYPES[type] || ROOM_TYPES.classroom;
    }

    function getTowerLabel(tower) {
      return TOWER_META[tower]?.label || '';
    }

    function onSearchBlur() {
      setTimeout(() => {
        searchFocused.value = false;
      }, 160);
    }

    function selectRoomFromSearch(room) {
      searchQuery.value = room.name;
      searchFocused.value = false;
      selectedRoomId.value = room.id;

      if (activeFloor.value !== null && activeFloor.value !== room.floor) {
        activeFloor.value = room.floor;
        sceneEngine?.setActiveFloor(room.floor);
      }
      sceneEngine?.setSelectedRoom(room.id, true);
    }

    function selectFloor(level) {
      activeFloor.value = level;
      sceneEngine?.setActiveFloor(level);
      if (level === null) {
        sceneEngine?.resetView();
      }
    }

    function toggleExploded(forceValue) {
      const next = typeof forceValue === 'boolean' ? forceValue : !isExploded.value;
      isExploded.value = next;
      if (next && activeFloor.value !== null) {
        activeFloor.value = null;
        sceneEngine?.setActiveFloor(null);
      }
      sceneEngine?.setExploded(next);
    }

    function toggleLabels() {
      showLabels.value = !showLabels.value;
      sceneEngine?.setShowLabels(showLabels.value);
    }

    function resetCamera() {
      sceneEngine?.resetView();
    }

    function closeRoomDetail() {
      selectedRoomId.value = null;
      sceneEngine?.setSelectedRoom(null, false);
    }

    function setAsStart(room) {
      startRoomId.value = room.id;
      routeError.value = '';
      if (endRoomId.value && endRoomId.value !== startRoomId.value) {
        calculateRoute();
      }
    }

    function setAsEndAndNavigate(room) {
      endRoomId.value = room.id;
      if (!startRoomId.value || startRoomId.value === room.id) {
        startRoomId.value = room.id === 'hall_south_1f' ? 'hall_north_1f' : 'hall_south_1f';
      }
      calculateRoute();
    }

    function swapEndpoints() {
      const tmp = startRoomId.value;
      startRoomId.value = endRoomId.value;
      endRoomId.value = tmp;
      if (activeRoute.value && startRoomId.value && endRoomId.value) {
        calculateRoute();
      }
    }

    function changeRouteMode(mode) {
      routeMode.value = mode;
      if (activeRoute.value && startRoomId.value && endRoomId.value) {
        calculateRoute();
      }
    }

    function calculateRoute() {
      routeError.value = '';
      const result = findRoute(startRoomId.value, endRoomId.value, routeMode.value);
      if (!result.ok) {
        routeError.value = result.reason || '路线计算失败';
        activeRoute.value = null;
        sceneEngine?.setRoute(null);
        return;
      }

      activeRoute.value = result;

      if (result.involvedFloors.length > 1) {
        activeFloor.value = null;
        sceneEngine?.setActiveFloor(null);
        if (!isExploded.value) {
          isExploded.value = true;
          sceneEngine?.setExploded(true);
        }
      } else {
        const onlyFloor = result.involvedFloors[0];
        if (isExploded.value) {
          isExploded.value = false;
          sceneEngine?.setExploded(false);
        }
        activeFloor.value = onlyFloor;
        sceneEngine?.setActiveFloor(onlyFloor);
      }

      sceneEngine?.setRoute(result);
    }

    function clearRoute() {
      activeRoute.value = null;
      routeError.value = '';
      sceneEngine?.setRoute(null);
    }

    function applyQuickDemo(demo) {
      startRoomId.value = demo.start;
      endRoomId.value = demo.end;
      routeMode.value = demo.mode;
      selectedRoomId.value = demo.end;
      sceneEngine?.setSelectedRoom(demo.end, false);
      calculateRoute();
    }

    function focusFloorFromStep(floorLevel) {
      sceneEngine?.focusFloor(floorLevel);
    }

    onMounted(() => {
      sceneEngine = new BuildingScene(canvasContainer.value, {
        onSelectRoom(room) {
          selectedRoomId.value = room.id;
          sceneEngine.setSelectedRoom(room.id, true);
        },
        onHoverRoom(room, pos) {
          hoveredRoom.value = room;
          if (room && pos) {
            hoverPos.value = pos;
          }
        },
      });
    });

    onUnmounted(() => {
      sceneEngine?.dispose();
      sceneEngine = null;
    });

    return {
      canvasContainer,
      building: BUILDING_CONFIG,
      routeModes: ROUTE_MODES,
      reversedFloors,
      groupedRooms,
      legendItems,
      quickDemos,
      sidebarCollapsed,
      searchQuery,
      searchFocused,
      searchResults,
      activeFloor,
      isExploded,
      showLabels,
      selectedRoom,
      hoveredRoom,
      hoverPos,
      startRoomId,
      endRoomId,
      routeMode,
      activeRoute,
      routeError,
      getRoomTypeMeta,
      getTowerLabel,
      onSearchBlur,
      selectRoomFromSearch,
      selectFloor,
      toggleExploded,
      toggleLabels,
      resetCamera,
      closeRoomDetail,
      setAsStart,
      setAsEndAndNavigate,
      swapEndpoints,
      changeRouteMode,
      calculateRoute,
      clearRoute,
      applyQuickDemo,
      focusFloorFromStep,
    };
  },
});

app.mount('#app');
