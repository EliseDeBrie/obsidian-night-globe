const VIEW_ID = "night-globe";
const BUNDLED_EARTH_IMAGE = null;
const RADIANS = Math.PI / 180;

const vertex = [
  "#version 300 es",
  "void main() {",
  "  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);",
  "  gl_Position = vec4(p, 0.0, 1.0);",
  "}"
].join("\n");

const fragment = [
  "#version 300 es",
  "precision highp float;",
  "uniform sampler2D earth;",
  "uniform vec2 size, center, orbit;",
  "uniform float radius;",
  "out vec4 pixel;",
  "const float PI = 3.141592654;",
  "float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
  "float noise(vec2 p) {",
  "  vec2 i = floor(p), f = fract(p);",
  "  f = f*f*(3.0-2.0*f);",
  "  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),",
  "             mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);",
  "}",
  "float stars(vec2 p, float rarity) {",
  "  vec2 i = floor(p); float h = hash(i);",
  "  vec2 spot = 0.22 + 0.56 * vec2(hash(i+19.1), hash(i-8.3));",
  "  return step(rarity,h) * exp(-75.0*dot(fract(p)-spot,fract(p)-spot))",
  "    * (0.28 + 0.72 * hash(i+42.3));",
  "}",
  "void main() {",
  "  vec2 p = (gl_FragCoord.xy-center)/radius;",
  "  vec2 sky = (gl_FragCoord.xy-size*0.5)/size.y;",
  "  float band = exp(-abs(sky.y - 0.30*sky.x - 0.13)*6.0);",
  "  float cloud = noise(sky*5.0)*0.53 + noise(sky*12.0)*0.29 + noise(sky*26.0)*0.18;",
  "  vec3 c = vec3(0.006,0.012,0.032) + vec3(0.025,0.079,0.166)*pow(cloud,2.0)*band;",
  "  c += vec3(0.43,0.65,1.0) * (stars(gl_FragCoord.xy/9.0,0.939)*0.50",
  "       + stars(gl_FragCoord.xy/18.0+58.0,0.98)*0.86);",
  "  float r = length(p);",
  "  vec2 dawn = vec2(-0.70, 0.714);",
  "  float flare = length((p-dawn)*vec2(0.92,1.30));",
  "  float outer = exp(-max(0.0,r-1.0)*26.0);",
  "  float rimSide = pow(max(0.0,dot(p/max(r,0.01),dawn)*0.5+0.5),2.1);",
  "  c += vec3(0.045,0.21,0.47)*outer*(0.28+0.85*rimSide);",
  "  if (r < 1.002) {",
  "    float z = sqrt(max(0.0,1.0-dot(p,p)));",
  "    float sp = sin(orbit.y), cp = cos(orbit.y);",
  "    vec3 local = vec3(p.x, p.y*cp+z*sp, z*cp-p.y*sp);",
  "    float lon = atan(local.x,local.z)+orbit.x;",
  "    float lat = asin(clamp(local.y,-1.0,1.0));",
  "    vec3 surface = texture(earth,vec2(fract(0.5+lon/(2.0*PI)),0.5-lat/PI)).rgb;",
  "    float light = max(0.0, dot(vec3(p,z), normalize(vec3(dawn,0.28))));",
  "    vec3 map = pow(surface, vec3(1.18))*vec3(0.88,1.04,1.22);",
  "    vec3 lit = map*(0.70+0.28*light) + vec3(0.007,0.025,0.070)*light*z;",
  "    lit += vec3(0.12,0.41,0.82)*pow(1.0-z,4.2)*(0.20+0.85*rimSide);",
  "    c = mix(lit,c,smoothstep(0.997,1.002,r));",
  "  }",
  "  c += vec3(1.0,0.76,0.56)*exp(-flare*105.0)*0.95;",
  "  c += vec3(0.35,0.58,1.0)*exp(-flare*14.0)*0.49;",
  "  c += vec3(0.32,0.58,1.0)*exp(-abs(p.y-dawn.y)*185.0-abs(p.x-dawn.x)*7.3)*0.20;",
  "  pixel = vec4(clamp(c,0.0,1.0),1.0);",
  "}"
].join("\n");

function createRenderer(gl, image) {
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    return shader;
  };
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.deleteProgram(program);
    gl.deleteTexture(texture);
  };
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = compile(type, source);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    const locations = Object.fromEntries(["size", "center", "radius", "orbit"].map(
      name => [name, gl.getUniformLocation(program, name)]
    ));
    return {
      draw(width, height, x, y, radius, yaw, pitch) {
        gl.viewport(0, 0, width, height);
        gl.uniform2f(locations.size, width, height);
        gl.uniform2f(locations.center, x, height - y);
        gl.uniform1f(locations.radius, radius);
        gl.uniform2f(locations.orbit, yaw, pitch);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

function el(parent, tag, className, text) {
  const child = parent.ownerDocument.createElement(tag);
  child.className = className;
  if (text) child.textContent = text;
  parent.appendChild(child);
  return child;
}

function button(parent, className, text, action) {
  const control = el(parent, "button", className, text);
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}

const INITIAL_YAW = -37 * RADIANS;
const INITIAL_PITCH = 21 * RADIANS;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const GROUP_ANCHORS = [[39, -78], [43, 8], [-15, -54], [-25, 4], [29, 106], [8, -132], [-24, 132]];
const DOT_COLORS = ["#8cd4ff", "#f2c16b"];
const DEFAULT_LINK = "#6fa4da";
const DEFAULT_HIGHLIGHT = "#ffd176";
const SIDEBAR_COLOR_PLUGIN = "color-folders-files";
const EMPTY_GRAPH = { nodes: [], edges: [], neighbors: [], edgeColors: new Map(), pointColors: new Map() };

function normalizeRulePath(input) {
  return input.trim().replace(/^path:\s*/i, "").replace(/^"|"$/g, "")
    .replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
}

function sidebarColorRules(data) {
  const isHexColor = color => typeof color === "string" && /^#[\da-f]{6}$/i.test(color);
  return Object.entries(data?.styles ?? {}).flatMap(([path, style]) => {
    const color = isHexColor(style?.backgroundColor) ? style.backgroundColor : style?.textColor;
    return path && isHexColor(color) ? [{ path, color: color.toLowerCase() }] : [];
  });
}

function spherePoint(latitude, longitude) {
  const horizontal = Math.cos(latitude);
  return {
    x: horizontal * Math.sin(longitude),
    y: Math.sin(latitude),
    z: horizontal * Math.cos(longitude)
  };
}

function clusterLayouts(groups) {
  const ordered = [...groups.entries()].sort(([nameA, a], [nameB, b]) =>
    b.length - a.length || nameA.localeCompare(nameB)
  );
  const evenPoints = count => Array.from({ length: count }, (_, index) =>
    spherePoint(Math.asin(1 - 2 * (index + 0.5) / count), index * GOLDEN_ANGLE)
  );
  const spreadFor = size => size === 1 ? 0 : Math.min(0.61, 0.11 + Math.sqrt(size) * 0.023);
  if (ordered.length > 48) {
    const anchors = evenPoints(ordered.length);
    const maximumSpread = 0.92 / Math.sqrt(ordered.length);
    return ordered.map(([, nodes], index) => ({
      nodes, anchor: anchors[index], spread: Math.min(maximumSpread, spreadFor(nodes.length))
    }));
  }

  const candidates = [
    ...GROUP_ANCHORS.map(([latitude, longitude]) => spherePoint(latitude * RADIANS, longitude * RADIANS)),
    ...evenPoints(180)
  ];
  const placed = [];
  for (const [, nodes] of ordered) {
    const spread = spreadFor(nodes.length);
    let bestIndex = 0;
    let bestClearance = -Infinity;
    for (const [index, candidate] of candidates.entries()) {
      let clearance = Infinity;
      for (const other of placed) {
        const dot = candidate.x * other.anchor.x + candidate.y * other.anchor.y + candidate.z * other.anchor.z;
        const separation = Math.acos(Math.max(-1, Math.min(1, dot)));
        clearance = Math.min(clearance, separation - spread - other.spread);
      }
      if (clearance > bestClearance) {
        bestIndex = index;
        bestClearance = clearance;
      }
      if (clearance >= 0.13) break;
    }
    const [anchor] = candidates.splice(bestIndex, 1);
    placed.push({ nodes, anchor, spread: Math.max(0, spread + Math.min(0, bestClearance)) });
  }
  return placed;
}

function buildGraph(files, resolvedLinks, colorRules = []) {
  const rules = colorRules.slice().reverse().filter(rule => rule.path).map(rule => ({
    path: rule.path.toLocaleLowerCase(), color: rule.color
  })).sort((a, b) => b.path.length - a.path.length);
  const nodes = files.map(file => {
    const slash = file.path.indexOf("/");
    const path = file.path.toLocaleLowerCase();
    const folderRule = rules.find(rule => path.startsWith(rule.path + "/"));
    const rule = rules.find(rule => path === rule.path) ?? folderRule;
    return {
      path: file.path,
      name: file.basename,
      group: folderRule?.path ?? (slash === -1 ? "" : path.slice(0, slash)),
      searchable: path.slice(0, -3),
      ruleColor: rule?.color
    };
  }).sort((a, b) => a.name.localeCompare(b.name) || a.path.localeCompare(b.path));
  const byPath = new Map();
  const groups = new Map();
  nodes.forEach((node, index) => {
    byPath.set(node.path, index);
    if (!groups.has(node.group)) groups.set(node.group, []);
    groups.get(node.group).push(node);
  });

  const edges = [];
  const edgeColors = new Map();
  const neighbors = nodes.map(() => new Set());
  const backlinks = new Uint32Array(nodes.length);
  for (const [sourcePath, targets] of Object.entries(resolvedLinks)) {
    const source = byPath.get(sourcePath);
    if (source === undefined) continue;
    for (const targetPath of Object.keys(targets)) {
      const target = byPath.get(targetPath);
      if (target === undefined || source === target) continue;
      backlinks[target]++;
      if (neighbors[source].has(target)) continue;
      const edge = [source, target];
      edges.push(edge);
      const ruleColor = nodes[source].ruleColor;
      const color = ruleColor && nodes[target].ruleColor === ruleColor ? ruleColor : DEFAULT_LINK;
      if (!edgeColors.has(color)) edgeColors.set(color, []);
      edgeColors.get(color).push(edge);
      neighbors[source].add(target);
      neighbors[target].add(source);
    }
  }

  clusterLayouts(groups).forEach(({ nodes: group, anchor, spread }, groupIndex) => {
    const longitude = Math.atan2(anchor.x, anchor.z);
    const sinLon = Math.sin(longitude);
    const cosLon = Math.cos(longitude);
    const horizontal = Math.hypot(anchor.x, anchor.z);
    group.forEach((node, index) => {
      // Spread notes over a spherical cap using evenly spaced angular steps.
      const distance = group.length === 1 ? 0 : spread * Math.sqrt(index / (group.length - 1));
      const bearing = index * GOLDEN_ANGLE;
      const center = Math.cos(distance);
      const east = Math.sin(distance) * Math.cos(bearing);
      const north = Math.sin(distance) * Math.sin(bearing);
      node.x = anchor.x * center + cosLon * east - anchor.y * sinLon * north;
      node.y = anchor.y * center + horizontal * north;
      node.z = anchor.z * center - sinLon * east - anchor.y * cosLon * north;
      node.color = node.ruleColor ?? DOT_COLORS[groupIndex % DOT_COLORS.length];
      node.backlinks = backlinks[byPath.get(node.path)];
      node.radius = Math.min(8, 1.25 + Math.sqrt(node.backlinks));
    });
  });
  const pointColors = new Map();
  nodes.forEach((node, index) => {
    if (!pointColors.has(node.color)) pointColors.set(node.color, []);
    pointColors.get(node.color).push(index);
  });
  return { nodes, edges, neighbors, edgeColors, pointColors };
}

function projectNodes(nodes, view, positions) {
  const sinYaw = Math.sin(view.yaw);
  const cosYaw = Math.cos(view.yaw);
  const sinPitch = Math.sin(view.pitch);
  const cosPitch = Math.cos(view.pitch);
  nodes.forEach((node, index) => {
    const east = node.x * cosYaw - node.z * sinYaw;
    const forward = node.x * sinYaw + node.z * cosYaw;
    const north = node.y * cosPitch - forward * sinPitch;
    const position = positions[index];
    position.x = view.x + view.radius * east;
    position.y = view.y - view.radius * north;
    position.depth = node.y * sinPitch + forward * cosPitch;
    position.radius = node.radius * Math.sqrt(view.zoom) * (0.7 + 0.3 * Math.max(0, position.depth));
  });
}

function mountGlobe(container, { imageUrl, openNote }) {
  const win = container.ownerDocument.defaultView;
  const root = el(container, "div", "night-globe");
  const earth = el(root, "canvas", "night-globe-earth");
  earth.setAttribute("aria-hidden", "true");
  const overlay = el(root, "canvas", "night-globe-graph");
  overlay.setAttribute("aria-hidden", "true");
  const ctx = overlay.getContext("2d");
  const tooltip = el(root, "div", "night-globe-tooltip");
  tooltip.hidden = true;
  const tooltipTitle = el(tooltip, "div", "night-globe-tooltip-title");
  const tooltipBacklinks = el(tooltip, "div", "night-globe-tooltip-backlinks");
  const panel = el(root, "section", "night-globe-panel");
  el(panel, "h1", "", "Night Globe");
  const search = el(panel, "input", "night-globe-search");
  search.type = "search";
  search.placeholder = "Search notes…";
  search.setAttribute("aria-label", "Search notes");
  const status = el(panel, "p", "night-globe-status", "Loading notes…");
  status.setAttribute("role", "status");
  const results = el(panel, "div", "night-globe-results");
  const rendererStatus = el(panel, "p", "night-globe-status");
  rendererStatus.hidden = true;
  const tools = el(root, "div", "night-globe-toolbar");
  const linksButton = button(tools, "night-globe-tool", "Links", () => {
    showLinks = !showLinks;
    linksButton.setAttribute("aria-pressed", String(showLinks));
    invalidate();
  });
  linksButton.setAttribute("aria-pressed", "true");
  const rotation = button(tools, "night-globe-tool", "Rotate", () => {
    spin = !spin;
    rotation.setAttribute("aria-pressed", String(spin));
    invalidate();
  });
  rotation.setAttribute("aria-pressed", "false");
  button(tools, "night-globe-tool", "Reset", () => {
    yaw = INITIAL_YAW;
    pitch = INITIAL_PITCH;
    zoom = 1;
    clearFocus();
    invalidate();
  });
  el(root, "div", "night-globe-credit", "NASA Earth Observatory");

  let graph = EMPTY_GRAPH;
  let positions = [];
  let renderer = null;
  let yaw = INITIAL_YAW;
  let pitch = INITIAL_PITCH;
  let zoom = 1;
  let spin = false;
  let showLinks = true;
  let pointer = null;
  let drag = null;
  let highlighted = -1;
  let focusedResult = -1;
  let matches = null;
  let firstResult = -1;
  let active = true;
  let inView = true;
  let ready = false;
  let request = 0;
  let lastDraw = 0;
  const numberFormat = new Intl.NumberFormat("en-US");

  function invalidate() {
    if (active && inView && !request) request = win.requestAnimationFrame(draw);
  }

  function clearFocus() {
    pointer = null;
    focusedResult = -1;
  }

  function recenter(index) {
    const node = graph.nodes[index];
    if (!node) return;
    yaw = Math.atan2(node.x, node.z);
    pitch = Math.asin(Math.max(-0.98, Math.min(0.98, node.y)));
  }

  function updateSearch(center = false) {
    const words = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const selected = [];
    if (words.length) {
      graph.nodes.forEach((node, index) => {
        if (words.every(word => node.searchable.includes(word))) selected.push(index);
      });
      const query = words.join(" ");
      const rank = index => graph.nodes[index].name.toLocaleLowerCase().startsWith(query) ? 0 : 1;
      selected.sort((a, b) => rank(a) - rank(b) || a - b);
    }
    matches = words.length ? new Set(selected) : null;
    firstResult = selected[0] ?? -1;
    if (center && firstResult !== -1) recenter(firstResult);
    status.textContent = matches
      ? numberFormat.format(selected.length) + " found · " + numberFormat.format(graph.nodes.length) + " notes"
      : numberFormat.format(graph.nodes.length) + " notes · " + numberFormat.format(graph.edges.length) + " links";
    results.replaceChildren();
    for (const index of selected.slice(0, 8)) {
      const node = graph.nodes[index];
      const result = button(results, "night-globe-result", node.name, () => openNote(node.path));
      result.title = node.path;
      result.addEventListener("focus", () => {
        focusedResult = index;
        recenter(index);
        invalidate();
      });
      result.addEventListener("blur", () => {
        focusedResult = -1;
        invalidate();
      });
    }
    invalidate();
  }

  function findPoint(point) {
    if (!point || !ready) return -1;
    let nearest = -1;
    let distance = Infinity;
    positions.forEach((position, index) => {
      if (position.depth <= 0.07 || (matches && !matches.has(index))) return;
      const delta = (position.x - point.x) ** 2 + (position.y - point.y) ** 2;
      if (delta < distance && delta <= Math.max(9, position.radius + 3) ** 2) {
        distance = delta;
        nearest = index;
      }
    });
    return nearest;
  }

  function pathLine(a, b) {
    const first = positions[a];
    const second = positions[b];
    if (first.depth <= 0.04 || second.depth <= 0.04) return;
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(second.x, second.y);
  }

  function dot(position, radius = position.radius) {
    ctx.moveTo(position.x + radius, position.y);
    ctx.arc(position.x, position.y, radius, 0, 2 * Math.PI);
  }

  function drawLinks(hover, neighbors, highlightColor) {
    if (showLinks) {
      const opacity = Math.min(0.22, 3 / Math.sqrt(Math.max(1, graph.edges.length)));
      ctx.lineWidth = 0.65;
      ctx.globalAlpha = hover === -1 ? opacity : opacity * 0.45;
      for (const [color, edges] of graph.edgeColors) {
        ctx.beginPath();
        for (const [a, b] of edges) {
          if (!matches || matches.has(a) || matches.has(b)) pathLine(a, b);
        }
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (hover === -1) return;
    ctx.beginPath();
    for (const neighbor of neighbors) pathLine(hover, neighbor);
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = highlightColor;
    ctx.globalAlpha = 0.88;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawPoints(hover, neighbors, highlightColor) {
    for (const [color, indices] of graph.pointColors) {
      ctx.beginPath();
      for (const index of indices) {
        const position = positions[index];
        if (position.depth > 0.04) dot(position);
      }
      ctx.globalAlpha = matches || hover !== -1 ? 0.24 : 0.82;
      ctx.fillStyle = color;
      ctx.fill();
      if (matches) {
        ctx.beginPath();
        for (const index of indices) {
          const position = positions[index];
          if (matches.has(index) && position.depth > 0.04) dot(position, position.radius + 0.7);
        }
        ctx.globalAlpha = 1;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (hover === -1) return;
    ctx.beginPath();
    for (const index of [hover, ...neighbors]) {
      const position = positions[index];
      if (position.depth <= 0.04) continue;
      dot(position, index === hover ? Math.max(4.7, position.radius + 2.2) : position.radius + 0.7);
    }
    ctx.fillStyle = highlightColor;
    ctx.shadowColor = highlightColor;
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function draw(now) {
    request = 0;
    if (!active || !inView) return;
    const width = root.clientWidth;
    const height = root.clientHeight;
    if (!width || !height) return;
    const narrow = width < 650;
    root.classList.toggle("is-narrow", narrow);
    if (spin && (!pointer || highlighted === -1) && !drag && !matches && lastDraw) {
      yaw = (yaw + Math.min(now - lastDraw, 60) * 0.000045) % (2 * Math.PI);
    }
    lastDraw = now;

    const scale = Math.min(win.devicePixelRatio || 1, 1.6, 2200 / Math.max(width, height));
    const pixelWidth = Math.max(1, Math.round(width * scale));
    const pixelHeight = Math.max(1, Math.round(height * scale));
    for (const canvas of [earth, overlay]) {
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
    }
    const x = width * (narrow ? 0.5 : 0.605);
    const y = height * (narrow ? 0.58 : 0.51);
    const radius = Math.min(width * (narrow ? 0.45 : 0.365), height * (narrow ? 0.36 : 0.46)) * zoom;
    renderer?.draw(pixelWidth, pixelHeight, x * scale, y * scale, radius * scale, yaw, pitch);
    projectNodes(graph.nodes, { x, y, radius, yaw, pitch, zoom }, positions);
    ready = true;
    highlighted = !drag && focusedResult !== -1 ? focusedResult : findPoint(pointer);
    const neighbors = graph.neighbors[highlighted];
    const highlightColor = graph.nodes[highlighted]?.ruleColor ?? DEFAULT_HIGHLIGHT;
    if (ctx) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawLinks(highlighted, neighbors, highlightColor);
      drawPoints(highlighted, neighbors, highlightColor);
    }
    overlay.classList.toggle("has-note", highlighted !== -1 && !drag);
    tooltip.hidden = highlighted === -1 || positions[highlighted].depth <= 0.04;
    if (!tooltip.hidden) {
      const position = positions[highlighted];
      const note = graph.nodes[highlighted];
      tooltipTitle.textContent = note.name;
      tooltipBacklinks.textContent = numberFormat.format(note.backlinks) + (note.backlinks === 1 ? " backlink" : " backlinks");
      const maxX = Math.max(8, width - tooltip.offsetWidth - 8);
      tooltip.style.left = Math.min(maxX, Math.max(8, position.x + 12)) + "px";
      tooltip.style.top = (position.y > 38 ? position.y - tooltip.offsetHeight - 7 : position.y + 10) + "px";
    }
    if (spin && !matches && !drag && highlighted === -1) invalidate();
  }

  function eventPoint(event) {
    const rect = overlay.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  overlay.addEventListener("pointerdown", event => {
    if (event.button !== 0 || drag) return;
    const point = eventPoint(event);
    pointer = point;
    drag = { id: event.pointerId, origin: point, last: point, moved: false };
    overlay.setPointerCapture(event.pointerId);
  });
  overlay.addEventListener("pointermove", event => {
    const point = eventPoint(event);
    focusedResult = -1;
    if (drag?.id === event.pointerId) {
      if (!drag.moved && Math.hypot(point.x - drag.origin.x, point.y - drag.origin.y) < 4) return;
      drag.moved = true;
      yaw = (yaw - (point.x - drag.last.x) * 0.007) % (2 * Math.PI);
      pitch = Math.max(-1.45, Math.min(1.45, pitch + (point.y - drag.last.y) * 0.007));
      drag.last = point;
      pointer = null;
    } else if (!drag) {
      pointer = point;
    }
    invalidate();
  });
  overlay.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    pointer = eventPoint(event);
    const index = drag.moved ? -1 : findPoint(pointer);
    drag = null;
    if (index !== -1) openNote(graph.nodes[index].path);
    invalidate();
  });
  overlay.addEventListener("lostpointercapture", () => { drag = null; invalidate(); });
  overlay.addEventListener("pointerleave", () => { pointer = null; invalidate(); });
  overlay.addEventListener("wheel", event => {
    event.preventDefault();
    zoom = Math.max(0.65, Math.min(3.15, zoom * Math.exp(-Math.sign(event.deltaY) * 0.10)));
    invalidate();
  }, { passive: false });

  search.addEventListener("input", () => {
    clearFocus();
    updateSearch(true);
  });
  search.addEventListener("keydown", event => {
    if (event.key !== "Enter" || firstResult === -1) return;
    openNote(graph.nodes[firstResult].path);
  });

  const resize = new win.ResizeObserver(invalidate);
  resize.observe(root);
  const visibility = new win.IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    lastDraw = 0;
    if (inView) invalidate();
  });
  visibility.observe(root);
  const image = new win.Image();
  const showRendererError = () => {
    rendererStatus.textContent = "Earth imagery is unavailable.";
    rendererStatus.hidden = false;
    invalidate();
  };
  function startRenderer() {
    if (!active) return;
    try {
      const gl = earth.getContext("webgl2", { alpha: false, antialias: false });
      if (!gl) throw new Error("WebGL 2 is unavailable");
      renderer = createRenderer(gl, image);
      rendererStatus.hidden = true;
      invalidate();
    } catch (error) {
      console.warn("Night Globe:", error);
      showRendererError();
    }
  }
  earth.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    renderer = null;
    showRendererError();
  });
  earth.addEventListener("webglcontextrestored", startRenderer);
  image.onload = startRenderer;
  image.onerror = showRendererError;
  if (imageUrl) image.src = imageUrl;
  else showRendererError();
  invalidate();

  return {
    setGraph(updated) {
      graph = updated;
      positions = graph.nodes.map(() => ({ x: 0, y: 0, depth: 0, radius: 0 }));
      ready = false;
      focusedResult = -1;
      updateSearch();
    },
    dispose() {
      active = false;
      image.onload = null;
      image.onerror = null;
      if (request) win.cancelAnimationFrame(request);
      resize.disconnect();
      visibility.disconnect();
      renderer?.dispose();
      root.remove();
    }
  };
}

if (typeof module === "undefined") {
  window.mountNightGlobe = mountGlobe;
  window.buildNightGlobeGraph = buildGraph;
} else {
  const { ItemView, Notice, Plugin, PluginSettingTab, Setting } = require("obsidian");

  class NightGlobeSettings extends PluginSettingTab {
    constructor(app, plugin) {
      super(app, plugin);
      this.plugin = plugin;
    }

    display() {
      this.containerEl.empty();
      new Setting(this.containerEl)
        .setName("Color rules")
        .setDesc("Night Globe imports colors from Color Folders and Files. Add a rule for a folder path or a note path ending in .md. More specific rules take priority.")
        .addButton(control => control.setButtonText("Add rule").onClick(() => {
          this.plugin.setColorRules([...this.plugin.settings.colorRules, { path: "", color: "#67d6ca" }]);
          this.display();
          this.containerEl.querySelector(".night-globe-rule:last-child input[type=text]")?.focus();
        }));

      this.plugin.settings.colorRules.forEach((rule, index) => {
        const change = patch => {
          const rules = this.plugin.settings.colorRules.map((current, position) =>
            index === position ? { ...current, ...patch } : current
          );
          this.plugin.setColorRules(rules);
        };
        const row = new Setting(this.containerEl)
          .setClass("night-globe-rule")
          .setName("Path " + (index + 1))
          .addText(control => {
            control.setValue(rule.path).setPlaceholder("Work/Projects");
            control.inputEl.setAttribute("aria-label", "Folder or note path " + (index + 1));
            const save = () => {
              const path = normalizeRulePath(control.getValue());
              control.setValue(path);
              change({ path });
            };
            control.inputEl.addEventListener("change", save);
            control.inputEl.addEventListener("keydown", event => {
              if (event.key === "Enter") control.inputEl.blur();
            });
          })
          .addColorPicker(control => {
            control.setValue(rule.color).onChange(color => change({ color }));
          })
          .addButton(control => control.setButtonText("Remove").onClick(() => {
            this.plugin.setColorRules(this.plugin.settings.colorRules.filter((_, position) => position !== index));
            this.display();
          }));
        row.controlEl.querySelector('input[type="color"]')?.setAttribute("aria-label", "Color for path " + (index + 1));
      });
    }
  }

  class NightGlobeView extends ItemView {
    constructor(leaf, plugin) {
      super(leaf);
      this.plugin = plugin;
    }
    getViewType() { return VIEW_ID; }
    getDisplayText() { return "Night Globe"; }
    getIcon() { return "globe"; }
    async onOpen() {
      this.contentEl.empty();
      this.contentEl.classList.add("night-globe-content");
      const pendingOpen = {};
      this.pendingOpen = pendingOpen;
      const texture = this.plugin.manifest.dir + "/earth-night.jpg";
      let imageUrl;
      try {
        const win = this.contentEl.ownerDocument.defaultView;
        const bytes = BUNDLED_EARTH_IMAGE
          ? Uint8Array.from(win.atob(BUNDLED_EARTH_IMAGE), character => character.charCodeAt(0))
          : await this.app.vault.adapter.readBinary(texture);
        if (this.pendingOpen !== pendingOpen) return;
        imageUrl = win.URL.createObjectURL(new win.Blob([bytes], { type: "image/jpeg" }));
        this.releaseImage = () => win.URL.revokeObjectURL(imageUrl);
      } catch (error) {
        console.warn("Night Globe: could not read Earth imagery", error);
      }
      if (this.pendingOpen !== pendingOpen) return;
      this.globe = mountGlobe(this.contentEl, {
        imageUrl,
        openNote: path => {
          const file = this.app.vault.getAbstractFileByPath(path);
          if (file?.extension !== "md") {
            new Notice("This note is no longer available.");
            return;
          }
          void this.app.workspace.getLeaf("tab").openFile(file).catch(error => {
            console.warn("Night Globe: could not open note", error);
            new Notice("The note could not be opened.");
          });
        }
      });
      this.setGraph(this.plugin.readGraph());
    }
    setGraph(graph) { this.globe?.setGraph(graph); }
    async onClose() {
      this.pendingOpen = null;
      this.globe?.dispose();
      this.globe = null;
      this.releaseImage?.();
      this.releaseImage = null;
    }
  }

  module.exports = class NightGlobePlugin extends Plugin {
    async onload() {
      const saved = await this.loadData();
      const colorRules = Array.isArray(saved?.colorRules) ? saved.colorRules.filter(rule =>
        typeof rule?.path === "string" && /^#[\da-f]{6}$/i.test(rule.color)
      ).map(rule => ({ path: normalizeRulePath(rule.path), color: rule.color.toLowerCase() })) : [];
      this.settings = { ...saved, colorRules };
      this.sidebarColors = [];
      await this.syncSidebarColors();
      this.addSettingTab(new NightGlobeSettings(this.app, this));
      this.registerView(VIEW_ID, leaf => new NightGlobeView(leaf, this));
      this.addRibbonIcon("globe", "Open Night Globe", () => void this.openGlobe());
      this.addCommand({ id: "open", name: "Open world globe", callback: () => void this.openGlobe() });
      const update = () => {
        clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => this.refreshViews(), 180);
      };
      for (const event of ["create", "delete", "rename"]) {
        this.registerEvent(this.app.vault.on(event, update));
      }
      this.registerEvent(this.app.metadataCache.on("resolved", update));
      this.registerInterval(window.setInterval(() => {
        if (this.app.workspace.getLeavesOfType(VIEW_ID).length) void this.syncSidebarColors();
      }, 2500));
    }
    onunload() {
      clearTimeout(this.refreshTimer);
      this.app.workspace.detachLeavesOfType(VIEW_ID);
    }
    readGraph() {
      const rules = [...this.sidebarColors, ...this.settings.colorRules];
      return buildGraph(this.app.vault.getMarkdownFiles(), this.app.metadataCache.resolvedLinks, rules);
    }
    async syncSidebarColors() {
      if (this.syncingSidebarColors) return;
      this.syncingSidebarColors = true;
      try {
        const { adapter, configDir } = this.app.vault;
        const enabledPath = configDir + "/community-plugins.json";
        const colorsPath = configDir + "/plugins/" + SIDEBAR_COLOR_PLUGIN + "/data.json";
        const stats = await Promise.all([adapter.stat(enabledPath), adapter.stat(colorsPath)]);
        const signature = JSON.stringify(stats.map(stat => stat && [stat.mtime, stat.size]));
        if (signature === this.sidebarColorSignature) return;
        const enabled = stats[0] && JSON.parse(await adapter.read(enabledPath));
        const rules = Array.isArray(enabled) && enabled.includes(SIDEBAR_COLOR_PLUGIN) && stats[1]
          ? sidebarColorRules(JSON.parse(await adapter.read(colorsPath))) : [];
        this.sidebarColorSignature = signature;
        if (JSON.stringify(rules) === JSON.stringify(this.sidebarColors)) return;
        this.sidebarColors = rules;
        this.refreshViews();
      } catch (error) {
        // A settings file can be replaced while another plugin saves it. Retry on the next interval.
        if (!this.sidebarColorError) console.warn("Night Globe: could not read sidebar colors", error);
        this.sidebarColorError = true;
      } finally {
        this.syncingSidebarColors = false;
      }
    }
    refreshViews() {
      const leaves = this.app.workspace.getLeavesOfType(VIEW_ID);
      if (!leaves.length) return;
      const graph = this.readGraph();
      for (const leaf of leaves) leaf.view.setGraph(graph);
    }
    setColorRules(colorRules) {
      this.settings = { ...this.settings, colorRules };
      this.refreshViews();
      const snapshot = this.settings;
      this.saveQueue = (this.saveQueue ?? Promise.resolve()).then(() => this.saveData(snapshot)).catch(error => {
        console.warn("Night Globe: could not save colors", error);
        new Notice("The color rules could not be saved.");
      });
    }
    async openGlobe() {
      const workspace = this.app.workspace;
      let [leaf] = workspace.getLeavesOfType(VIEW_ID);
      if (!leaf) {
        leaf = workspace.getLeaf("tab");
        await leaf.setViewState({ type: VIEW_ID, active: true });
      }
      await workspace.revealLeaf(leaf);
    }
  };
}
