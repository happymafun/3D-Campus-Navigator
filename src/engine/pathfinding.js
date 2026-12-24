/**
 * 3D 跨楼层 / 跨塔 A*（A-Star）室内寻路引擎与中文分步导航指引生成器
 * 适配汕头大学东海岸校区 E栋教学楼（南北双塔 1F–8F，严格遵循各楼层互通规则）
 */

import { NAV_GRAPH, ROOM_BY_ID } from '../data/buildingData.js';

export const ROUTE_MODES = [
  { id: 'shortest', label: '推荐最短', desc: '综合距离、连廊与换层耗时' },
  { id: 'elevator', label: '电梯优先', desc: '无障碍直达，不爬楼梯' },
  { id: 'stairs', label: '楼梯优先', desc: '就近步梯上下，免等梯' },
];

function getEdgeCost(edge, mode) {
  if (mode === 'elevator') {
    if (edge.kind === 'stairs') return Infinity;
    if (edge.kind === 'elevator') return edge.weight * 0.7;
  } else if (mode === 'stairs') {
    if (edge.kind === 'elevator') return Infinity;
    if (edge.kind === 'stairs') return edge.weight * 0.8;
  } else {
    if (edge.kind === 'elevator') return edge.weight + 2.0;
    if (edge.kind === 'stairs') return edge.weight + 1.0;
  }

  // 室外通道相对室内连廊增加小幅舒适度代价，距离接近时优先走室内连廊
  if (edge.kind === 'outdoor') {
    return edge.weight + 1.5;
  }
  return edge.weight;
}

/**
 * 执行 A* 寻路
 * @param {string} startRoomId 起点房间 ID
 * @param {string} endRoomId 终点房间 ID
 * @param {'shortest'|'elevator'|'stairs'} mode 路径策略
 */
export function findRoute(startRoomId, endRoomId, mode = 'shortest') {
  const startRoom = ROOM_BY_ID[startRoomId];
  const endRoom = ROOM_BY_ID[endRoomId];

  if (!startRoom || !endRoom) {
    return { ok: false, reason: '未找到起点或终点房间' };
  }
  if (startRoomId === endRoomId) {
    return { ok: false, reason: '起点与终点相同，请选择不同的教室' };
  }

  const startId = startRoom.entryNodeId;
  const goalId = endRoom.entryNodeId;
  const { nodes, adjacency } = NAV_GRAPH;
  const goalNode = nodes.get(goalId);
  if (!goalNode || !nodes.has(startId)) {
    return { ok: false, reason: '该房间暂未接入导航路网' };
  }

  const heuristic = (nodeId) => {
    const n = nodes.get(nodeId);
    return Math.hypot(goalNode.x - n.x, (goalNode.y - n.y) * 1.15, goalNode.z - n.z);
  };

  const openSet = new Set([startId]);
  const cameFrom = new Map();
  const cameEdge = new Map();
  const gScore = new Map([[startId, 0]]);
  const fScore = new Map([[startId, heuristic(startId)]]);

  while (openSet.size > 0) {
    let current = null;
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }

    if (!current || bestF === Infinity) break;

    if (current === goalId) {
      const nodePath = [];
      const edgePath = [];
      let cur = current;
      while (cur) {
        nodePath.unshift(nodes.get(cur));
        const e = cameEdge.get(cur);
        if (e) edgePath.unshift(e);
        cur = cameFrom.get(cur);
      }
      return buildRouteSummary(startRoom, endRoom, nodePath, edgePath, mode);
    }

    openSet.delete(current);
    const neighbors = adjacency.get(current) || [];

    for (const edge of neighbors) {
      const stepCost = getEdgeCost(edge, mode);
      if (!Number.isFinite(stepCost)) continue;

      const tentativeG = (gScore.get(current) ?? Infinity) + stepCost;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        cameEdge.set(edge.to, edge);
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, tentativeG + heuristic(edge.to));
        openSet.add(edge.to);
      }
    }
  }

  return { ok: false, reason: '当前策略下未找到连通路径' };
}

function towerName(tower) {
  if (tower === 'north') return '北塔';
  if (tower === 'south') return '南塔';
  return '';
}

function cleanVerticalName(rawLabel) {
  if (!rawLabel) return '';
  return rawLabel.replace(/^\d+F\s*/, '').replace(/厅$/, '');
}

function buildRouteSummary(startRoom, endRoom, nodePath, edgePath, mode) {
  let walkMeters = 0;
  let floorChanges = 0;
  let usedElevator = false;
  let usedStairs = false;
  let usedBridge = false;

  const involvedFloorsSet = new Set();
  for (const n of nodePath) involvedFloorsSet.add(n.floor);

  for (const e of edgePath) {
    if (e.kind === 'elevator') {
      usedElevator = true;
      floorChanges += 1;
    } else if (e.kind === 'stairs') {
      usedStairs = true;
      floorChanges += 1;
    } else {
      if (e.kind === 'skybridge' || e.kind === 'outdoor') usedBridge = true;
      walkMeters += e.dist;
    }
  }

  const crossesTower =
    startRoom.tower !== endRoom.tower ||
    edgePath.some((e) => e.kind === 'skybridge' || e.kind === 'outdoor');

  // 步行速度 ~1.25m/s，步梯每层 ~14s，电梯候梯 ~12s + 每层 ~4s
  let seconds = walkMeters / 1.25;
  if (usedStairs) seconds += floorChanges * 14;
  if (usedElevator) seconds += 12 + floorChanges * 4;
  const estimatedSeconds = Math.max(15, Math.round(seconds));

  const steps = generateDirections(startRoom, endRoom, nodePath, edgePath);

  return {
    ok: true,
    mode,
    startRoom,
    endRoom,
    nodes: nodePath,
    edges: edgePath,
    involvedFloors: Array.from(involvedFloorsSet).sort((a, b) => a - b),
    walkMeters: Math.round(walkMeters),
    floorChanges,
    usedElevator,
    usedStairs,
    usedBridge,
    crossesTower,
    estimatedSeconds,
    estimatedText: formatDuration(estimatedSeconds),
    steps,
  };
}

function formatDuration(sec) {
  if (sec < 60) return `约 ${sec} 秒`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (rem < 10) return `约 ${min} 分钟`;
  return `约 ${min} 分 ${rem} 秒`;
}

function compassDirection(dx, dz) {
  if (Math.abs(dx) >= Math.abs(dz)) {
    return dx > 0 ? '向东' : '向西';
  }
  return dz > 0 ? '向南' : '向北';
}

function turnLabel(prevDx, prevDz, nextDx, nextDz) {
  const cross = prevDx * nextDz - prevDz * nextDx;
  const dot = prevDx * nextDx + prevDz * nextDz;
  const len1 = Math.hypot(prevDx, prevDz);
  const len2 = Math.hypot(nextDx, nextDz);
  if (len1 < 0.01 || len2 < 0.01) return '';
  const sinVal = cross / (len1 * len2);
  if (Math.abs(sinVal) < 0.35) {
    return dot < 0 ? '掉头' : '直行';
  }
  return sinVal > 0 ? '右转' : '左转';
}

function isSameDirection(dx1, dz1, dx2, dz2) {
  const l1 = Math.hypot(dx1, dz1);
  const l2 = Math.hypot(dx2, dz2);
  if (l1 < 0.01 || l2 < 0.01) return false;
  return (dx1 * dx2 + dz1 * dz2) / (l1 * l2) > 0.92;
}

function generateDirections(startRoom, endRoom, nodePath, edgePath) {
  const steps = [];
  const startTower = towerName(startRoom.tower);
  const endTower = towerName(endRoom.tower);

  steps.push({
    icon: 'start',
    floor: startRoom.floor,
    title: `从 ${startRoom.name} 出发`,
    detail: `位于 ${startRoom.floor}F ${startTower}`,
  });

  let i = 0;
  let lastHorizVec = null;

  while (i < edgePath.length) {
    const edge = edgePath[i];
    const fromNode = nodePath[i];

    // 1. 合并连续的跨楼层边（电梯或楼梯）
    if (edge.kind === 'elevator' || edge.kind === 'stairs') {
      const startFloor = fromNode.floor;
      const transportKind = edge.kind;
      const coreLabel = cleanVerticalName(fromNode.label) || (transportKind === 'elevator' ? '电梯' : '楼梯');
      let j = i;
      while (j < edgePath.length && edgePath[j].kind === transportKind) {
        j++;
      }
      const endFloor = nodePath[j].floor;
      const goingUp = endFloor > startFloor;
      const verb = goingUp ? '上行' : '下行';

      if (transportKind === 'elevator') {
        steps.push({
          icon: 'elevator',
          floor: endFloor,
          title: `乘坐${coreLabel}从 ${startFloor}F ${verb}至 ${endFloor}F`,
          detail: `无障碍直达，共跨越 ${Math.abs(endFloor - startFloor)} 层`,
        });
      } else {
        steps.push({
          icon: 'stairs',
          floor: endFloor,
          title: `沿${coreLabel}从 ${startFloor}F 步行${verb}至 ${endFloor}F`,
          detail: `共跨越 ${Math.abs(endFloor - startFloor)} 层`,
        });
      }

      lastHorizVec = null;
      i = j;
      continue;
    }

    // 2. 合并连续的跨塔连廊 / 室外通道段
    if (edge.kind === 'skybridge' || edge.kind === 'outdoor') {
      const bridgeKind = edge.kind;
      const bridgeName = edge.bridgeName || (bridgeKind === 'outdoor' ? `${fromNode.floor}F 室外步道` : `${fromNode.floor}F 连廊`);
      let segDist = edge.dist;
      const startZ = fromNode.z;
      let j = i + 1;
      while (
        j < edgePath.length &&
        edgePath[j].kind === bridgeKind &&
        (edgePath[j].bridgeName || bridgeName) === bridgeName
      ) {
        segDist += edgePath[j].dist;
        j++;
      }
      const endNode = nodePath[j];
      const dzTotal = endNode.z - startZ;
      const dirPhrase =
        Math.abs(dzTotal) > 6
          ? dzTotal > 0
            ? '从北塔前往南塔'
            : '从南塔前往北塔'
          : compassDirection(endNode.x - fromNode.x, dzTotal);

      steps.push({
        icon: 'bridge',
        floor: fromNode.floor,
        title: `经 ${bridgeName}${dirPhrase}（约 ${Math.max(4, Math.round(segDist))} 米）`,
        detail: bridgeKind === 'outdoor' ? '室外步道连接区域' : '南北塔室内互通连廊',
      });

      const dx = endNode.x - fromNode.x;
      const dz = endNode.z - fromNode.z;
      if (Math.hypot(dx, dz) > 0.2) lastHorizVec = { dx, dz };
      i = j;
      continue;
    }

    // 3. 合并同一方向的室内走廊直行段（支持东西/南北 2D 环形走廊）
    if (edge.kind === 'corridor' && fromNode.kind === 'corridor' && nodePath[i + 1].kind === 'corridor') {
      const segDx = nodePath[i + 1].x - fromNode.x;
      const segDz = nodePath[i + 1].z - fromNode.z;
      let segDist = edge.dist;
      let j = i + 1;

      while (
        j < edgePath.length &&
        edgePath[j].kind === 'corridor' &&
        nodePath[j].kind === 'corridor' &&
        nodePath[j + 1].kind === 'corridor' &&
        isSameDirection(segDx, segDz, nodePath[j + 1].x - nodePath[j].x, nodePath[j + 1].z - nodePath[j].z)
      ) {
        segDist += edgePath[j].dist;
        j++;
      }

      if (segDist >= 1.2) {
        const dirText = compassDirection(segDx, segDz);
        let prefix = '';
        if (lastHorizVec) {
          const turn = turnLabel(lastHorizVec.dx, lastHorizVec.dz, segDx, segDz);
          if (turn === '左转' || turn === '右转') {
            prefix = `${turn}，`;
          }
        }
        const tLabel = towerName(fromNode.tower);
        steps.push({
          icon: 'walk',
          floor: fromNode.floor,
          title: `${prefix}沿 ${fromNode.floor}F ${tLabel}走廊${dirText}直行约 ${Math.max(2, Math.round(segDist))} 米`,
          detail: `${fromNode.floor}F ${tLabel || '室内'}主通道`,
        });
        lastHorizVec = { dx: segDx, dz: segDz };
      }

      i = j;
      continue;
    }

    const dx = nodePath[i + 1].x - fromNode.x;
    const dz = nodePath[i + 1].z - fromNode.z;
    if (Math.hypot(dx, dz) > 0.2) {
      lastHorizVec = { dx, dz };
    }
    i++;
  }

  // 终点方向与门禁提醒
  let arriveSide = '';
  if (nodePath.length >= 3) {
    const prev = nodePath[nodePath.length - 3];
    const door = nodePath[nodePath.length - 2];
    const end = nodePath[nodePath.length - 1];
    if (prev && door && end) {
      const turn = turnLabel(door.x - prev.x, door.z - prev.z, end.x - door.x, end.z - door.z);
      if (turn === '左转') arriveSide = '（位于走廊左侧）';
      else if (turn === '右转') arriveSide = '（位于走廊右侧）';
    }
  }

  const restrictedHint = endRoom.type === 'restricted' ? ' · 需凭门禁权限进入' : '';
  steps.push({
    icon: 'end',
    floor: endRoom.floor,
    title: `抵达终点：${endRoom.name}`,
    detail: `位于 ${endRoom.floor}F ${endTower}${arriveSide}${restrictedHint}`,
  });

  return steps;
}
