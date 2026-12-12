var $ = function (id) { return document.getElementById(id); };
var esc = function (s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
};
var row = function (k, v) { return "<tr><td>" + esc(k) + "</td><td>" + v + "</td></tr>"; };

var labelNames = story.filter(function (s) { return s.type === "label"; }).map(function (s) { return s.name; });
var menus = story.filter(function (s) { return s.type === "menu"; });
var varNames = {};
story.forEach(function (s) { if (s.type === "set") varNames[s.name] = true; });

function envInfo() {
  var c = $("envTable");
  var nav = navigator;
  var rows = [
    ["url", location.href],
    ["user agent", nav.userAgent],
    ["language", nav.language],
    ["screen", screen.width + " x " + screen.height + " @" + devicePixelRatio + "x"],
    ["viewport", innerWidth + " x " + innerHeight],
    ["cookies", nav.cookieEnabled ? "enabled" : "disabled"],
    ["storage", (function () { try { localStorage.setItem("aster_probe", "1"); localStorage.removeItem("aster_probe"); return "ok"; } catch (e) { return "blocked: " + e.message; } })()],
    ["online", nav.onLine ? "yes" : "no"],
    ["served over", location.protocol === "file:" ? "file:// (serve over http for audio and saves to work)" : location.protocol.replace(":", "") + " ok"]
  ];
  c.innerHTML = rows.map(function (r) { return row(r[0], esc(r[1])); }).join("");
}

function storyStats() {
  var seen = {};
  var clicks = 0, texts = 0, lens = 0;
  story.forEach(function (s) {
    if (s.type === "say" || s.type === "narrate") { texts++; lens += s.text.length; }
    if (s.type === "scene") seen[s.name] = true;
  });
  $("storyStats").innerHTML =
    "steps " + story.length + " | text lines " + texts + " | avg chars " + Math.round(lens / texts) +
    " | menus " + menus.length + " | scenes " + Object.keys(seen).length + " | labels " + labelNames.length +
    " | choice combos " + Math.pow(2, menus.length);
}

function fillJump() {
  var sel = $("jumpLabel");
  labelNames.forEach(function (n) {
    var o = document.createElement("option");
    o.value = n;
    o.textContent = n;
    sel.appendChild(o);
  });
  sel.onchange = drawVars;
  drawVars();
}

function drawVars() {
  var box = $("jumpVars");
  box.innerHTML = "";
  Object.keys(varNames).forEach(function (name) {
    var lab = document.createElement("label");
    lab.textContent = name + " ";
    var inp = document.createElement("select");
    ["", "true", "false", "volunteered", "quiet", "redesign", "wiring", "careful", "rushed", "strong", "weak", "miu", "notes", "correct", "passed"]
      .forEach(function (v) {
        var o = document.createElement("option");
        o.value = v;
        o.textContent = v || "(default)";
        inp.appendChild(o);
      });
    inp.dataset.name = name;
    lab.appendChild(inp);
    box.appendChild(lab);
  });
}

function jumpIn() {
  var parts = [];
  Array.prototype.forEach.call($("jumpVars").querySelectorAll("select"), function (s) {
    if (s.value) parts.push(s.dataset.name + ":" + s.value);
  });
  var q = "game.html?jump=" + encodeURIComponent($("jumpLabel").value);
  if (parts.length) q += "&set=" + encodeURIComponent(parts.join(","));
  if ($("jumpFast").checked) q += "&fast=1";
  location.href = q;
}

function playAll() {
  var out = [];
  var ids = [];
  for (var m = 0; m < Math.pow(2, menus.length); m++) ids.push(m);
  var labels = {};
  story.forEach(function (s, i) { if (s.type === "label") labels[s.name] = i; });
  var fails = 0, reached = {};
  ids.forEach(function (mask) {
    var v = {}, pc = 0, mi = 0, g = 0, lines = 0, trail = [];
    while (pc < story.length && g++ < 3000) {
      var s = story[pc];
      if (s.type === "label") reached[s.name] = true;
      if (s.type === "jump") { pc = labels[s.to]; continue; }
      if (s.type === "if") { pc = labels[v[s.name] === s.is ? s.then : s.otherwise]; continue; }
      if (s.type === "set") v[s.name] = s.value;
      if (s.type === "say" || s.type === "narrate") lines++;
      if (s.type === "menu") {
        var idx = (mask >> mi++) & 1;
        trail.push(idx ? "b" : "a");
        var o = s.options[idx];
        pc = o[1] === null ? pc + 1 : labels[o[1]];
        continue;
      }
      pc++;
    }
    if (pc < story.length) fails++;
    out.push((pc >= story.length ? "ok  " : "FAIL") + " " + trail.join("") + "  lines " + lines);
  });
  var unreached = labelNames.filter(function (n) { return !reached[n]; });
  $("pathsOut").textContent =
    out.join("\n") + "\n\nfailed: " + fails + " / " + out.length +
    "\nlabels never reached: " + (unreached.length ? unreached.join(", ") : "none");
}

function savePanel() {
  var raw = store.get(SAVE_KEY);
  var info = $("saveInfo");
  var box = $("saveBox");
  if (!raw) {
    info.textContent = "no save stored";
    box.value = "";
    return;
  }
  var parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) {}
  info.textContent = parsed
    ? "stored " + raw.length + " bytes | pc " + parsed.pc + " (" + (story[parsed.pc] ? story[parsed.pc].type : "past end") + ")"
    : "stored value is not valid JSON";
  box.value = parsed ? JSON.stringify(parsed, null, 2) : raw;
}

function saveMsg(text, bad) {
  var m = $("saveMsg");
  m.textContent = text;
  m.className = bad ? "err" : "";
}

function writeSave() {
  var text = $("saveBox").value;
  try {
    var parsed = JSON.parse(text);
    if (typeof parsed.pc !== "number") throw new Error("pc must be a number");
    store.set(SAVE_KEY, JSON.stringify(parsed));
    saveMsg("written", false);
  } catch (e) {
    saveMsg("not written: " + e.message, true);
  }
  savePanel();
}

function storageTable() {
  var rows = [];
  for (var i = 0; i < localStorage.length; i++) {
    var k = localStorage.key(i);
    var v = localStorage.getItem(k);
    rows.push(row(k, esc(v.length > 120 ? v.slice(0, 120) + "..." : v) + " <span class='badge wait'>" + v.length + "b</span>"));
  }
  $("storageTable").innerHTML = rows.length ? rows.join("") : row("(empty)", "no keys");
  $("soundNow").textContent = soundOn() ? "on" : "off";
  $("soundFlip").onclick = function () { setSound(!soundOn()); storageTable(); };
  $("wipeAll").onclick = function () {
    Object.keys(localStorage).filter(function (k) { return k.indexOf("aster_") === 0; })
      .forEach(function (k) { localStorage.removeItem(k); });
    storageTable();
    savePanel();
  };
}

function soundPanel() {
  var names = Object.keys(sfx);
  var box = $("soundBtns");
  box.innerHTML = "";
  names.forEach(function (n) {
    var b = document.createElement("button");
    b.textContent = "play " + n;
    b.onclick = function () {
      var a = new Audio(sfx[n]);
      a.play().then(function () { $("soundMsg").textContent = n + " playing"; })
        .catch(function (e) { $("soundMsg").textContent = n + " failed: " + e.message; });
    };
    box.appendChild(b);
  });
  var m = document.createElement("button");
  m.textContent = "menu theme";
  m.onclick = function () {
    var a = new Audio("audio/menu_theme.ogg");
    a.loop = true;
    a.play().then(function () {
      $("soundMsg").textContent = "menu theme playing (refresh the page to stop it)";
    }).catch(function (e) { $("soundMsg").textContent = "menu theme failed: " + e.message; });
  };
  box.appendChild(m);
}

function assetTable() {
  var rows = [];
  var all = {};
  Object.keys(pics).forEach(function (k) { all[pics[k]] = k; });
  Object.keys(sfx).forEach(function (k) { all[sfx[k]] = k; });
  var items = Object.keys(all);
  var pending = items.length, ok = 0, bad = 0;
  var table = $("assetTable");
  var lines = items.map(function (src) {
    return { src: src, name: all[src], id: "a" + Math.random().toString(36).slice(2) };
  });
  table.innerHTML = lines.map(function (l) {
    var isImg = /\.(png|webp|jpg)$/.test(l.src);
    var thumb = isImg ? "<img class='thumb' id='" + l.id + "' src='" + esc(l.src) + "' alt=''>" : "";
    return "<tr><td>" + esc(l.name) + "</td><td>" + thumb + "</td><td>" + esc(l.src) +
      "</td><td><span class='badge wait' id='s" + l.id + "'>checking</span></td></tr>";
  }).join("");
  lines.forEach(function (l) {
    var probe = new Image();
    var tag = $("s" + l.id);
    var done = function (good) {
      tag.className = "badge " + (good ? "ok" : "bad");
      tag.textContent = good ? "ok" : "missing";
      if (good) ok++; else bad++;
      pending--;
      if (!pending) $("assetSummary").textContent = "(" + ok + " ok, " + bad + " missing)";
    };
    if (/\.ogg$/.test(l.src)) {
      var a = new Audio();
      a.onloadedmetadata = function () { done(true); };
      a.onerror = function () { done(false); };
      a.src = l.src;
    } else {
      probe.onload = function () { done(true); };
      probe.onerror = function () { done(false); };
      probe.src = l.src;
    }
  });
}

envInfo();
storyStats();
fillJump();
$("jumpGo").onclick = jumpIn;
$("runPaths").onclick = playAll;
$("saveWrite").onclick = writeSave;
$("saveReload").onclick = savePanel;
$("saveDelete").onclick = function () { store.del(SAVE_KEY); savePanel(); saveMsg("deleted", false); };
savePanel();
storageTable();
soundPanel();
assetTable();
