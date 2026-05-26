(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const editCustomButton = document.getElementById("editCustomButton");
  const playCustomButton = document.getElementById("playCustomButton");
  const clearEditorButton = document.getElementById("clearEditorButton");
  const finishWaterButton = document.getElementById("finishWaterButton");
  const rotateLeftButton = document.getElementById("rotateLeftButton");
  const rotateRightButton = document.getElementById("rotateRightButton");
  const widerButton = document.getElementById("widerButton");
  const narrowerButton = document.getElementById("narrowerButton");
  const tallerButton = document.getElementById("tallerButton");
  const shorterButton = document.getElementById("shorterButton");
  const editorStatus = document.getElementById("editorStatus");
  const editorToolButtons = document.querySelectorAll(".editor-tool");
  const levelSelect = document.getElementById("levelSelect");
  const levelValue = document.getElementById("levelValue");
  const shotValue = document.getElementById("shotValue");
  const totalValue = document.getElementById("totalValue");
  const message = document.getElementById("message");
  const messageText = document.getElementById("messageText");
  const nextButton = document.getElementById("nextButton");
  const restartButton = document.getElementById("restartButton");

  const world = { width: 960, height: 560 };
  const ballRadius = 12;
  const cupRadius = 19;
  const friction = 0.955;
  const rollingResistance = 0.045;
  const stopSpeed = 0.12;
  const maxDrag = 170;
  const shotScale = 0.085;
  const defaultPlank = { w: 120, h: 34 };
  const minPlankSize = { w: 34, h: 22 };
  const maxPlankSize = { w: 430, h: 320 };
  const rotationStep = Math.PI / 12;
  const resizeStep = 20;

  const levels = [
    {
      name: "Opening Putt",
      start: { x: 120, y: 280 },
      hole: { x: 830, y: 280 },
      water: [
        {
          points: [
            { x: 640, y: 390 },
            { x: 735, y: 355 },
            { x: 810, y: 405 },
            { x: 785, y: 485 },
            { x: 665, y: 480 }
          ]
        }
      ],
      obstacles: [
        { x: 410, y: 170, w: 40, h: 220 }
      ]
    },
    {
      name: "The Gate",
      start: { x: 110, y: 460 },
      hole: { x: 835, y: 105 },
      water: [],
      obstacles: [
        { x: 265, y: 90, w: 42, h: 310 },
        { x: 520, y: 200, w: 42, h: 300 },
        { x: 655, y: 74, w: 170, h: 38 }
      ]
    },
    {
      name: "Bank Shot",
      start: { x: 145, y: 125 },
      hole: { x: 810, y: 440 },
      water: [],
      obstacles: [
        { x: 250, y: 242, w: 420, h: 40 },
        { x: 675, y: 90, w: 44, h: 245 }
      ]
    },
    {
      name: "The Bend",
      start: { x: 110, y: 280 },
      hole: { x: 845, y: 280 },
      water: [],
      obstacles: [
        { x: 250, y: 80, w: 38, h: 318 },
        { x: 405, y: 162, w: 330, h: 38 },
        { x: 672, y: 162, w: 38, h: 320 },
        { x: 405, y: 360, w: 160, h: 38 }
      ]
    }
  ];

  const customLevel = {
    name: "Custom Level",
    start: { x: 120, y: 280 },
    hole: null,
    water: [],
    obstacles: []
  };

  let levelIndex = 0;
  let playingCustom = false;
  let editorMode = false;
  let editorTool = "move";
  let selectedEditorItem = null;
  let editorDrag = null;
  let waterDraft = [];
  let ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let shots = 0;
  let totalShots = 0;
  let isDragging = false;
  let dragPoint = null;
  let levelComplete = false;
  let gameComplete = false;
  let lastTime = 0;

  function buildLevelOptions() {
    const customOption = document.createElement("option");
    customOption.value = "custom";
    customOption.textContent = "Custom Level";
    levelSelect.appendChild(customOption);

    levels.forEach((level, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `${index + 1}. ${level.name}`;
      levelSelect.appendChild(option);
    });
  }

  function activeLevel() {
    return playingCustom ? customLevel : levels[levelIndex];
  }

  function loadCustomLevel() {
    if (!customLevel.hole) {
      enterEditorMode();
      showEditorStatus("Place a hole before playing the custom level.");
      return;
    }

    exitEditorMode();
    selectedEditorItem = null;
    editorDrag = null;
    waterDraft = [];
    loadLevel("custom");
  }

  function loadLevel(index) {
    const level = index === "custom" ? customLevel : levels[index];
    playingCustom = index === "custom";

    if (!playingCustom) {
      levelIndex = index;
    }

    ball = { x: level.start.x, y: level.start.y, vx: 0, vy: 0 };
    shots = 0;
    isDragging = false;
    dragPoint = null;
    levelComplete = false;
    gameComplete = false;
    message.classList.remove("visible");
    nextButton.textContent = "Next Level";
    levelSelect.value = playingCustom ? "custom" : String(index);
    setEditorStatus(editorMode ? "Editor ready." : "");
    updateHud();
  }

  function updateHud() {
    if (editorMode) {
      levelValue.textContent = "Editor";
    } else {
      levelValue.textContent = playingCustom ? "Custom" : `${Math.min(levelIndex + 1, levels.length)} / ${levels.length}`;
    }

    shotValue.textContent = String(shots);
    totalValue.textContent = String(totalShots);
  }

  function enterEditorMode() {
    totalShots = Math.max(0, totalShots - shots);
    playingCustom = false;
    editorMode = true;
    ball = { x: customLevel.start.x, y: customLevel.start.y, vx: 0, vy: 0 };
    shots = 0;
    isDragging = false;
    dragPoint = null;
    levelComplete = false;
    gameComplete = false;
    selectedEditorItem = null;
    editorDrag = null;
    waterDraft = [];
    message.classList.remove("visible");
    levelSelect.value = "custom";
    editCustomButton.classList.add("active");
    setEditorTool(editorTool);
    setEditorStatus("Editor ready.");
    updateHud();
  }

  function exitEditorMode() {
    editorMode = false;
    selectedEditorItem = null;
    editorDrag = null;
    editCustomButton.classList.remove("active");
  }

  function setEditorTool(tool) {
    editorTool = tool;
    if (tool !== "water" && waterDraft.length > 0) {
      waterDraft = [];
    }
    editorToolButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.tool === tool);
    });
  }

  function setEditorStatus(text) {
    editorStatus.textContent = text;
  }

  function showEditorStatus(text) {
    setEditorStatus(text);
    window.clearTimeout(showEditorStatus.timeoutId);
    showEditorStatus.timeoutId = window.setTimeout(() => {
      if (editorStatus.textContent === text) {
        setEditorStatus(editorMode ? "Editor ready." : "");
      }
    }, 2600);
  }

  function speed() {
    return Math.hypot(ball.vx, ball.vy);
  }

  function isBallMoving() {
    return speed() > 0.08;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * world.width,
      y: ((event.clientY - rect.top) / rect.height) * world.height
    };
  }

  function onPointerDown(event) {
    if (editorMode) {
      onEditorPointerDown(event);
      return;
    }

    if (levelComplete || gameComplete || isBallMoving()) {
      return;
    }

    const point = pointerToWorld(event);
    if (Math.hypot(point.x - ball.x, point.y - ball.y) > ballRadius * 3.2) {
      return;
    }

    isDragging = true;
    dragPoint = point;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (editorMode) {
      onEditorPointerMove(event);
      return;
    }

    if (!isDragging) {
      return;
    }

    dragPoint = pointerToWorld(event);
  }

  function onPointerUp(event) {
    if (editorMode) {
      onEditorPointerUp();
      return;
    }

    if (!isDragging) {
      return;
    }

    const point = pointerToWorld(event);
    const aim = limitedAim(point);
    ball.vx = (ball.x - aim.x) * shotScale;
    ball.vy = (ball.y - aim.y) * shotScale;
    shots += 1;
    totalShots += 1;
    isDragging = false;
    dragPoint = null;
    updateHud();
  }

  function onEditorPointerDown(event) {
    const point = pointerToWorld(event);

    if (editorTool === "plank") {
      addEditorPlank(point);
      canvas.setPointerCapture(event.pointerId);
      setEditorTool("move");
      return;
    }

    if (editorTool === "hole") {
      customLevel.hole = clampHole(point);
      selectedEditorItem = { type: "hole" };
      canvas.setPointerCapture(event.pointerId);
      setEditorTool("move");
      showEditorStatus("Hole placed.");
      return;
    }

    if (editorTool === "water") {
      waterDraft.push(clampWaterPoint(point));
      selectedEditorItem = null;
      canvas.setPointerCapture(event.pointerId);
      showEditorStatus(waterDraft.length < 3 ? "Click at least 3 dots, then Finish Water." : "Click more dots or Finish Water.");
      return;
    }

    const hit = hitEditorItem(point);
    selectedEditorItem = hit;

    if (editorTool === "delete") {
      deleteEditorItem(hit);
      canvas.setPointerCapture(event.pointerId);
      return;
    }

    if (hit) {
      editorDrag = createEditorDrag(hit, point);
      canvas.setPointerCapture(event.pointerId);
    }
  }

  function onEditorPointerMove(event) {
    if (!editorDrag || !selectedEditorItem) {
      return;
    }

    const point = pointerToWorld(event);
    moveEditorItem(selectedEditorItem, point, editorDrag);
  }

  function onEditorPointerUp() {
    editorDrag = null;
  }

  function addEditorPlank(point) {
    const rect = clampRect({
      x: point.x - defaultPlank.w / 2,
      y: point.y - defaultPlank.h / 2,
      w: defaultPlank.w,
      h: defaultPlank.h,
      angle: 0
    });
    customLevel.obstacles.push(rect);
    selectedEditorItem = { type: "plank", index: customLevel.obstacles.length - 1 };
    showEditorStatus("Plank added.");
  }

  function hitEditorItem(point) {
    if (customLevel.hole && Math.hypot(point.x - customLevel.hole.x, point.y - customLevel.hole.y) <= cupRadius + 12) {
      return { type: "hole" };
    }

    for (let i = customLevel.water.length - 1; i >= 0; i -= 1) {
      const water = customLevel.water[i];
      if (pointInPolygon(point, water.points)) {
        return { type: "water", index: i };
      }
    }

    for (let i = customLevel.obstacles.length - 1; i >= 0; i -= 1) {
      const rect = customLevel.obstacles[i];
      const local = pointToRectLocal(point, rect);
      if (Math.abs(local.x) <= rect.w / 2 && Math.abs(local.y) <= rect.h / 2) {
        return { type: "plank", index: i };
      }
    }

    return null;
  }

  function createEditorDrag(item, point) {
    if (item.type === "hole") {
      return {
        offsetX: point.x - customLevel.hole.x,
        offsetY: point.y - customLevel.hole.y
      };
    }

    if (item.type === "water") {
      return {
        lastX: point.x,
        lastY: point.y
      };
    }

    const rect = customLevel.obstacles[item.index];
    return {
      offsetX: point.x - rect.x,
      offsetY: point.y - rect.y
    };
  }

  function moveEditorItem(item, point, drag) {
    if (item.type === "hole") {
      customLevel.hole = clampHole({
        x: point.x - drag.offsetX,
        y: point.y - drag.offsetY
      });
      return;
    }

    if (item.type === "water") {
      const water = customLevel.water[item.index];
      const dx = point.x - drag.lastX;
      const dy = point.y - drag.lastY;
      water.points = water.points.map((waterPoint) => clampWaterPoint({
        x: waterPoint.x + dx,
        y: waterPoint.y + dy
      }));
      drag.lastX = point.x;
      drag.lastY = point.y;
      return;
    }

    const rect = customLevel.obstacles[item.index];
    Object.assign(rect, clampRect({
      x: point.x - drag.offsetX,
      y: point.y - drag.offsetY,
      w: rect.w,
      h: rect.h,
      angle: rect.angle || 0
    }));
  }

  function deleteEditorItem(item) {
    if (!item) {
      showEditorStatus("Select something to delete.");
      return;
    }

    if (item.type === "hole") {
      customLevel.hole = null;
      selectedEditorItem = null;
      showEditorStatus("Hole deleted.");
      return;
    }

    if (item.type === "water") {
      customLevel.water.splice(item.index, 1);
      selectedEditorItem = null;
      showEditorStatus("Water deleted.");
      return;
    }

    customLevel.obstacles.splice(item.index, 1);
    selectedEditorItem = null;
    showEditorStatus("Plank deleted.");
  }

  function clampHole(point) {
    return {
      x: clamp(point.x, 32 + cupRadius, world.width - 32 - cupRadius),
      y: clamp(point.y, 32 + cupRadius, world.height - 32 - cupRadius)
    };
  }

  function clampWaterPoint(point) {
    return {
      x: clamp(point.x, 32, world.width - 32),
      y: clamp(point.y, 32, world.height - 32)
    };
  }

  function finishWaterDraft() {
    if (!editorMode) {
      enterEditorMode();
    }

    if (waterDraft.length < 3) {
      showEditorStatus("Water needs at least 3 dots.");
      return;
    }

    customLevel.water.push({
      points: waterDraft.map((point) => ({ x: point.x, y: point.y }))
    });
    selectedEditorItem = { type: "water", index: customLevel.water.length - 1 };
    waterDraft = [];
    setEditorTool("move");
    showEditorStatus("Water added.");
  }

  function pointInPolygon(point, polygon) {
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const current = polygon[i];
      const previous = polygon[j];
      const intersects = current.y > point.y !== previous.y > point.y
        && point.x < ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x;

      if (intersects) {
        inside = !inside;
      }
    }

    return inside;
  }

  function clampRect(rect) {
    return {
      x: clamp(rect.x, 32, world.width - 32 - rect.w),
      y: clamp(rect.y, 32, world.height - 32 - rect.h),
      w: clamp(rect.w, minPlankSize.w, maxPlankSize.w),
      h: clamp(rect.h, minPlankSize.h, maxPlankSize.h),
      angle: rect.angle || 0
    };
  }

  function selectedPlank() {
    if (!selectedEditorItem || selectedEditorItem.type !== "plank") {
      return null;
    }

    return customLevel.obstacles[selectedEditorItem.index] || null;
  }

  function changeSelectedPlank(change) {
    if (!editorMode) {
      enterEditorMode();
    }

    const rect = selectedPlank();
    if (!rect) {
      showEditorStatus("Select a plank first.");
      return;
    }

    const center = rectCenter(rect);
    const next = {
      x: rect.x,
      y: rect.y,
      w: rect.w + (change.w || 0),
      h: rect.h + (change.h || 0),
      angle: rect.angle || 0
    };

    if (change.angle) {
      next.angle += change.angle;
    }

    next.w = clamp(next.w, minPlankSize.w, maxPlankSize.w);
    next.h = clamp(next.h, minPlankSize.h, maxPlankSize.h);
    next.x = center.x - next.w / 2;
    next.y = center.y - next.h / 2;
    Object.assign(rect, clampRect(next));
    showEditorStatus("Plank updated.");
  }

  function rectCenter(rect) {
    return {
      x: rect.x + rect.w / 2,
      y: rect.y + rect.h / 2
    };
  }

  function pointToRectLocal(point, rect) {
    const center = rectCenter(rect);
    const angle = -(rect.angle || 0);
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    return {
      x: dx * Math.cos(angle) - dy * Math.sin(angle),
      y: dx * Math.sin(angle) + dy * Math.cos(angle)
    };
  }

  function rectLocalToWorld(local, rect) {
    const center = rectCenter(rect);
    const angle = rect.angle || 0;
    return {
      x: center.x + local.x * Math.cos(angle) - local.y * Math.sin(angle),
      y: center.y + local.x * Math.sin(angle) + local.y * Math.cos(angle)
    };
  }

  function vectorToRectLocal(vector, rect) {
    const angle = -(rect.angle || 0);
    return {
      x: vector.x * Math.cos(angle) - vector.y * Math.sin(angle),
      y: vector.x * Math.sin(angle) + vector.y * Math.cos(angle)
    };
  }

  function vectorLocalToWorld(vector, rect) {
    const angle = rect.angle || 0;
    return {
      x: vector.x * Math.cos(angle) - vector.y * Math.sin(angle),
      y: vector.x * Math.sin(angle) + vector.y * Math.cos(angle)
    };
  }

  function limitedAim(point) {
    const dx = point.x - ball.x;
    const dy = point.y - ball.y;
    const distance = Math.hypot(dx, dy);

    if (distance <= maxDrag) {
      return point;
    }

    const ratio = maxDrag / distance;
    return {
      x: ball.x + dx * ratio,
      y: ball.y + dy * ratio
    };
  }

  function update(delta) {
    if (editorMode || levelComplete || gameComplete) {
      return;
    }

    const steps = Math.max(1, Math.ceil(delta / 16.67));
    const stepFactor = delta / steps / 16.67;

    for (let i = 0; i < steps; i += 1) {
      ball.x += ball.vx * stepFactor;
      ball.y += ball.vy * stepFactor;
      handleWallCollision();
      handleObstacleCollision();
      handleWaterHazard();
      ball.vx *= Math.pow(friction, stepFactor);
      ball.vy *= Math.pow(friction, stepFactor);
      applyRollingResistance(stepFactor);

      if (speed() < stopSpeed) {
        ball.vx = 0;
        ball.vy = 0;
      }
    }

    checkCup();
  }

  function applyRollingResistance(stepFactor) {
    const currentSpeed = speed();

    if (currentSpeed === 0) {
      return;
    }

    const reducedSpeed = Math.max(0, currentSpeed - rollingResistance * stepFactor);
    const ratio = reducedSpeed / currentSpeed;
    ball.vx *= ratio;
    ball.vy *= ratio;
  }

  function handleWallCollision() {
    if (ball.x < ballRadius) {
      ball.x = ballRadius;
      ball.vx = Math.abs(ball.vx) * 0.78;
    } else if (ball.x > world.width - ballRadius) {
      ball.x = world.width - ballRadius;
      ball.vx = -Math.abs(ball.vx) * 0.78;
    }

    if (ball.y < ballRadius) {
      ball.y = ballRadius;
      ball.vy = Math.abs(ball.vy) * 0.78;
    } else if (ball.y > world.height - ballRadius) {
      ball.y = world.height - ballRadius;
      ball.vy = -Math.abs(ball.vy) * 0.78;
    }
  }

  function handleObstacleCollision() {
    const level = activeLevel();

    level.obstacles.forEach((rect) => {
      const localBall = pointToRectLocal(ball, rect);
      const closestX = clamp(localBall.x, -rect.w / 2, rect.w / 2);
      const closestY = clamp(localBall.y, -rect.h / 2, rect.h / 2);
      const dx = localBall.x - closestX;
      const dy = localBall.y - closestY;

      if (dx * dx + dy * dy >= ballRadius * ballRadius) {
        return;
      }

      const localVelocity = vectorToRectLocal({ x: ball.vx, y: ball.vy }, rect);
      const overlapLeft = Math.abs(localBall.x + ballRadius + rect.w / 2);
      const overlapRight = Math.abs(rect.w / 2 - (localBall.x - ballRadius));
      const overlapTop = Math.abs(localBall.y + ballRadius + rect.h / 2);
      const overlapBottom = Math.abs(rect.h / 2 - (localBall.y - ballRadius));
      const smallest = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      if (smallest === overlapLeft) {
        localBall.x = -rect.w / 2 - ballRadius;
        localVelocity.x = -Math.abs(localVelocity.x) * 0.78;
      } else if (smallest === overlapRight) {
        localBall.x = rect.w / 2 + ballRadius;
        localVelocity.x = Math.abs(localVelocity.x) * 0.78;
      } else if (smallest === overlapTop) {
        localBall.y = -rect.h / 2 - ballRadius;
        localVelocity.y = -Math.abs(localVelocity.y) * 0.78;
      } else {
        localBall.y = rect.h / 2 + ballRadius;
        localVelocity.y = Math.abs(localVelocity.y) * 0.78;
      }

      const worldBall = rectLocalToWorld(localBall, rect);
      const worldVelocity = vectorLocalToWorld(localVelocity, rect);
      ball.x = worldBall.x;
      ball.y = worldBall.y;
      ball.vx = worldVelocity.x;
      ball.vy = worldVelocity.y;
    });
  }

  function handleWaterHazard() {
    const level = activeLevel();
    const waterHazards = level.water || [];

    if (!waterHazards.some((water) => pointInPolygon(ball, water.points))) {
      return;
    }

    ball.x = level.start.x;
    ball.y = level.start.y;
    ball.vx = 0;
    ball.vy = 0;
    showEditorStatus("Water hazard. Ball reset.");
  }

  function checkCup() {
    const hole = activeLevel().hole;

    if (!hole) {
      return;
    }

    const distance = Math.hypot(ball.x - hole.x, ball.y - hole.y);

    if (distance < cupRadius - 2 && speed() < 2.2) {
      ball.x += (hole.x - ball.x) * 0.2;
      ball.y += (hole.y - ball.y) * 0.2;
      ball.vx *= 0.82;
      ball.vy *= 0.82;
    }

    if (distance < cupRadius * 0.58 && speed() < 0.55) {
      ball.x = hole.x;
      ball.y = hole.y;
      ball.vx = 0;
      ball.vy = 0;
      finishLevel();
    }
  }

  function finishLevel() {
    levelComplete = true;

    if (playingCustom) {
      messageText.textContent = `Custom Level complete in ${shots} shots.`;
      nextButton.textContent = "Edit Again";
    } else if (levelIndex === levels.length - 1) {
      gameComplete = true;
      messageText.textContent = `Round complete in ${totalShots} shots.`;
      nextButton.textContent = "Play Again";
    } else {
      messageText.textContent = `${levels[levelIndex].name} complete in ${shots} shots.`;
      nextButton.textContent = "Next Level";
    }

    message.classList.add("visible");
  }

  function draw() {
    drawCourse();

    if (editorMode) {
      drawWater(customLevel);
      drawHole(customLevel.hole);
      drawObstacles(customLevel);
      drawWaterDraft();
      drawEditorSelection();
      drawEditorLabel();
      return;
    }

    drawWater(activeLevel());
    drawHole(activeLevel().hole);
    drawObstacles(activeLevel());
    drawAim();
    drawBall();
    drawLevelName();
  }

  function drawCourse() {
    const gradient = ctx.createLinearGradient(0, 0, world.width, world.height);
    gradient.addColorStop(0, "#7ccc77");
    gradient.addColorStop(1, "#3d9a5b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, world.width, world.height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    for (let y = -world.width; y < world.height + world.width; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(world.width, y + world.width * 0.3);
      ctx.stroke();
    }

    ctx.strokeStyle = "#1f603c";
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, world.width - 24, world.height - 24);
    ctx.strokeStyle = "#c5d07b";
    ctx.lineWidth = 2;
    ctx.strokeRect(27, 27, world.width - 54, world.height - 54);
  }

  function drawHole(hole) {
    if (!hole) {
      return;
    }

    const grd = ctx.createRadialGradient(hole.x - 5, hole.y - 5, 2, hole.x, hole.y, cupRadius);
    grd.addColorStop(0, "#344034");
    grd.addColorStop(0.72, "#121812");
    grd.addColorStop(1, "#050805");

    ctx.beginPath();
    ctx.arc(hole.x, hole.y, cupRadius + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(237, 230, 196, 0.52)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(hole.x, hole.y, cupRadius, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    ctx.fillStyle = "#f3f0d6";
    ctx.fillRect(hole.x - 2.5, hole.y - 77, 5, 78);
    ctx.fillStyle = "#d94343";
    ctx.beginPath();
    ctx.moveTo(hole.x + 2.5, hole.y - 76);
    ctx.lineTo(hole.x + 58, hole.y - 60);
    ctx.lineTo(hole.x + 2.5, hole.y - 43);
    ctx.closePath();
    ctx.fill();
  }

  function drawWater(level) {
    const waterHazards = level.water || [];

    waterHazards.forEach((water) => {
      if (water.points.length < 3) {
        return;
      }

      drawWaterShape(water.points, "rgba(44, 153, 217, 0.72)", "#126f9d");
    });
  }

  function drawWaterDraft() {
    if (waterDraft.length === 0) {
      return;
    }

    ctx.save();
    ctx.strokeStyle = "#126f9d";
    ctx.fillStyle = "#f6f1e6";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(waterDraft[0].x, waterDraft[0].y);

    for (let i = 1; i < waterDraft.length; i += 1) {
      ctx.lineTo(waterDraft[i].x, waterDraft[i].y);
    }

    ctx.stroke();
    ctx.setLineDash([]);
    waterDraft.forEach((point) => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawWaterShape(points, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i < points.length; i += 1) {
      const current = points[i];
      const next = points[(i + 1) % points.length];
      ctx.beginPath();
      ctx.moveTo(current.x * 0.75 + next.x * 0.25, current.y * 0.75 + next.y * 0.25);
      ctx.lineTo(current.x * 0.25 + next.x * 0.75, current.y * 0.25 + next.y * 0.75);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawObstacles(level) {
    level.obstacles.forEach((rect) => {
      const center = rectCenter(rect);
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(rect.angle || 0);
      ctx.fillStyle = "#986b3f";
      ctx.fillRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h);
      ctx.fillStyle = "rgba(255, 246, 219, 0.24)";
      ctx.fillRect(-rect.w / 2 + 5, -rect.h / 2 + 5, Math.max(0, rect.w - 10), 7);
      ctx.strokeStyle = "#5b3b23";
      ctx.lineWidth = 3;
      ctx.strokeRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h);
      ctx.restore();
    });
  }

  function drawEditorSelection() {
    if (!selectedEditorItem) {
      return;
    }

    ctx.save();
    ctx.strokeStyle = "#f0b84b";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);

    if (selectedEditorItem.type === "hole" && customLevel.hole) {
      ctx.beginPath();
      ctx.arc(customLevel.hole.x, customLevel.hole.y, cupRadius + 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (selectedEditorItem.type === "water" && customLevel.water[selectedEditorItem.index]) {
      drawWaterShape(customLevel.water[selectedEditorItem.index].points, "rgba(44, 153, 217, 0.38)", "#f0b84b");
    } else if (selectedEditorItem.type === "plank" && customLevel.obstacles[selectedEditorItem.index]) {
      const rect = customLevel.obstacles[selectedEditorItem.index];
      const center = rectCenter(rect);
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(rect.angle || 0);
      ctx.strokeRect(-rect.w / 2 - 6, -rect.h / 2 - 6, rect.w + 12, rect.h + 12);
      ctx.setLineDash([]);
      ctx.fillStyle = "#f0b84b";
      ctx.fillRect(-5, -rect.h / 2 - 28, 10, 10);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawEditorLabel() {
    ctx.fillStyle = "rgba(246, 241, 230, 0.88)";
    ctx.strokeStyle = "rgba(18, 34, 26, 0.18)";
    roundRect(32, 32, 250, 43, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#12221a";
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText("Custom Level Editor", 48, 59);
  }

  function drawAim() {
    if (!isDragging || !dragPoint) {
      return;
    }

    const aim = limitedAim(dragPoint);
    const pull = Math.hypot(aim.x - ball.x, aim.y - ball.y);
    const power = pull / maxDrag;
    const shotX = ball.x + (ball.x - aim.x);
    const shotY = ball.y + (ball.y - aim.y);

    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 + power * 0.42})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(shotX, shotY);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(aim.x, aim.y);
    ctx.strokeStyle = "rgba(18, 34, 26, 0.46)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#f0b84b";
    ctx.fillRect(ball.x - 70, ball.y - 38, 140 * power, 7);
    ctx.strokeStyle = "rgba(18, 34, 26, 0.4)";
    ctx.strokeRect(ball.x - 70, ball.y - 38, 140, 7);
  }

  function drawBall() {
    const shadowOffset = isBallMoving() ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(ball.x + shadowOffset, ball.y + shadowOffset, ballRadius * 1.12, ballRadius * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fill();

    const grd = ctx.createRadialGradient(ball.x - 5, ball.y - 6, 2, ball.x, ball.y, ballRadius);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(0.74, "#edf2f2");
    grd.addColorStop(1, "#b8c5c7");
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.strokeStyle = "#8a9999";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "rgba(102, 122, 122, 0.34)";
    [
      [-3, -2],
      [4, -5],
      [2, 4],
      [-6, 5]
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(ball.x + dx, ball.y + dy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawLevelName() {
    const level = activeLevel();
    ctx.fillStyle = "rgba(246, 241, 230, 0.88)";
    ctx.strokeStyle = "rgba(18, 34, 26, 0.18)";
    roundRect(32, 32, 205, 43, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#12221a";
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText(level.name, 48, 59);
  }

  function roundRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function loop(timestamp) {
    const delta = lastTime ? Math.min(timestamp - lastTime, 40) : 16.67;
    lastTime = timestamp;
    update(delta);
    draw();
    requestAnimationFrame(loop);
  }

  nextButton.addEventListener("click", () => {
    if (playingCustom && levelComplete) {
      enterEditorMode();
      return;
    }

    if (gameComplete) {
      totalShots = 0;
      loadLevel(0);
      return;
    }

    loadLevel(levelIndex + 1);
  });

  levelSelect.addEventListener("change", () => {
    totalShots = Math.max(0, totalShots - shots);

    if (levelSelect.value === "custom") {
      loadCustomLevel();
      return;
    }

    exitEditorMode();
    loadLevel(Number(levelSelect.value));
  });

  restartButton.addEventListener("click", () => {
    totalShots = Math.max(0, totalShots - shots);

    if (editorMode) {
      enterEditorMode();
      return;
    }

    loadLevel(playingCustom ? "custom" : levelIndex);
  });

  editCustomButton.addEventListener("click", () => {
    enterEditorMode();
  });

  playCustomButton.addEventListener("click", () => {
    totalShots = Math.max(0, totalShots - shots);
    loadCustomLevel();
  });

  clearEditorButton.addEventListener("click", () => {
    customLevel.hole = null;
    customLevel.water = [];
    customLevel.obstacles = [];
    selectedEditorItem = null;
    editorDrag = null;
    waterDraft = [];
    enterEditorMode();
    showEditorStatus("Editor cleared.");
  });

  finishWaterButton.addEventListener("click", () => {
    finishWaterDraft();
  });

  rotateLeftButton.addEventListener("click", () => {
    changeSelectedPlank({ angle: -rotationStep });
  });

  rotateRightButton.addEventListener("click", () => {
    changeSelectedPlank({ angle: rotationStep });
  });

  widerButton.addEventListener("click", () => {
    changeSelectedPlank({ w: resizeStep });
  });

  narrowerButton.addEventListener("click", () => {
    changeSelectedPlank({ w: -resizeStep });
  });

  tallerButton.addEventListener("click", () => {
    changeSelectedPlank({ h: resizeStep });
  });

  shorterButton.addEventListener("click", () => {
    changeSelectedPlank({ h: -resizeStep });
  });

  editorToolButtons.forEach((button) => {
    button.addEventListener("click", () => {
      enterEditorMode();
      setEditorTool(button.dataset.tool);
    });
  });

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", () => {
    isDragging = false;
    dragPoint = null;
    editorDrag = null;
  });

  buildLevelOptions();
  loadLevel(0);
  requestAnimationFrame(loop);
}());
