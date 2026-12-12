var SPEED = 24;

var $ = function (id) { return document.getElementById(id); };

var pc = 0;
var vars = {};
var scene = { bg: null, caption: "", sprite: null };
var waiting = false;
var finished = false;
var typing = null;
var fullText = "";
var topLayer = 0;
var noteTimer;
var captionTimer;

var labels = {};
for (var i = 0; i < story.length; i++) {
  if (story[i].type === "label") labels[story[i].name] = i;
}

function showCaption(text) {
  var c = $("caption");
  clearTimeout(captionTimer);
  c.textContent = text;
  c.className = text ? "show" : "";
  if (text) captionTimer = setTimeout(function () { c.className = ""; }, 3200);
}

function showBg(name, caption) {
  scene.bg = name;
  scene.caption = caption || "";
  var layers = [$("bgA"), $("bgB")];
  var from = layers[topLayer];
  var to = layers[1 - topLayer];
  topLayer = 1 - topLayer;
  var mine = topLayer;
  var url = pics[name];
  to.className = url ? "bgl" : "bgl tile";
  to.style.backgroundImage = "url(" + (url || MISSING) + ")";
  if (url) probe(url, function () {
    if (scene.bg !== name) return;
    to.className = "bgl tile";
    to.style.backgroundImage = "url(" + MISSING + ")";
  });
  to.style.zIndex = 2;
  from.style.zIndex = 1;
  to.style.opacity = 1;
  setTimeout(function () { if (topLayer === mine) from.style.opacity = 0; }, 500);
  showCaption(scene.caption);
}

function showSprite(name) {
  scene.sprite = name;
  var img = $("sprite");
  if (name) {
    img.src = pics[name] || MISSING_SPRITE;
    img.style.opacity = 1;
  } else {
    img.style.opacity = 0;
  }
}

function playSound(name) {
  if (!soundOn()) return;
  new Audio(sfx[name]).play().catch(function () {});
}

function setName(id) {
  var tag = $("who");
  tag.textContent = id ? names[id] : "";
  if (id && tags[id]) {
    tag.style.background = tags[id][0];
    tag.style.borderColor = tags[id][1];
  }
}

function stopTyping() {
  if (typing) {
    clearInterval(typing);
    typing = null;
  }
}

function finishTyping() {
  stopTyping();
  $("line").textContent = fullText;
  if (!waiting && !finished) $("box").className = "ready";
}

function startTyping(text) {
  stopTyping();
  fullText = text;
  $("line").textContent = "";
  $("box").className = "";
  var n = 0;
  typing = setInterval(function () {
    n++;
    $("line").textContent = fullText.slice(0, n);
    if (n >= fullText.length) finishTyping();
  }, SPEED);
}

function showAll(text) {
  stopTyping();
  fullText = text;
  $("line").textContent = text;
  $("box").className = "";
}

function speak(who, text) {
  setName(who);
  $("choices").innerHTML = "";
  waiting = false;
  startTyping(text);
}

function addChoice(parent, text, fn) {
  var b = document.createElement("button");
  b.className = "choice";
  b.textContent = text;
  b.onclick = fn;
  parent.appendChild(b);
}

function ask(step) {
  setName("");
  showAll(step.prompt);
  var box = $("choices");
  box.innerHTML = "";
  step.options.forEach(function (o) {
    addChoice(box, o[0], function () { pick(o[1]); });
  });
  waiting = true;
}

function pick(target) {
  $("choices").innerHTML = "";
  waiting = false;
  if (target === null) pc++;
  else pc = labels[target];
  run();
}

function run() {
  while (pc < story.length) {
    var s = story[pc];
    switch (s.type) {
      case "scene": showBg(s.name, s.caption); showSprite(null); break;
      case "show": showSprite(s.name); break;
      case "hide": showSprite(null); break;
      case "sound": playSound(s.name); break;
      case "set": vars[s.name] = s.value; break;
      case "jump": pc = labels[s.to]; continue;
      case "if": pc = labels[vars[s.name] === s.is ? s.then : s.otherwise]; continue;
      case "say": speak(s.who, s.text); return;
      case "narrate": speak("", s.text); return;
      case "menu": ask(s); return;
      case "walk": Walk3D.play(s.kind, function () { pc++; run(); }); return;
      case "quiz":
        store.set(SAVE_KEY, JSON.stringify({ pc: labels[s.resume], vars: vars, scene: scene }));
        location.href = "math.html";
        return;
    }
    pc++;
  }
  theEnd();
}

function next() {
  if (waiting || finished) return;
  if (typing) { finishTyping(); return; }
  pc++;
  run();
}

function theEnd() {
  finished = true;
  speak("", vars.passed ? "The end. Goal reached: you passed the math test." : "The end. Goal missed: you failed the math test.");
  var box = $("choices");
  box.appendChild(makeImgBtn("PlayAgain", "Play again", restart));
  box.appendChild(makeImgBtn("Menu", "Menu", function () { location.href = "index.html"; }));
}

function restart() {
  pc = 0;
  vars = {};
  finished = false;
  showSprite(null);
  run();
}

function note(msg) {
  $("note").textContent = msg;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(function () { $("note").textContent = ""; }, 1800);
}

function save() {
  store.set(SAVE_KEY, JSON.stringify({ pc: pc, vars: vars, scene: scene }));
  note("Saved");
}

function load() {
  var raw = store.get(SAVE_KEY);
  if (!raw) { note("Nothing saved yet"); return false; }
  var d;
  try { d = JSON.parse(raw); } catch (e) { note("Save is broken"); return false; }
  pc = d.pc;
  vars = d.vars || {};
  var ms = null;
  try { ms = localStorage.getItem("aster_math_score"); localStorage.removeItem("aster_math_score"); } catch (e) {}
  if (ms !== null) { vars.mathScore = Number(ms); vars.passed = Number(ms) >= 4; }
  finished = false;
  waiting = false;
  if (d.scene && d.scene.bg) showBg(d.scene.bg, d.scene.caption);
  showSprite(d.scene ? d.scene.sprite : null);
  run();
  return true;
}

function drawSoundBtn() {
  fillImgBtn($("soundBtn"), soundOn() ? "SoundOn" : "SoundOff", soundOn() ? "Sound: on" : "Sound: off");
}

$("saveBtn").onclick = function () { this.blur(); save(); };
$("loadBtn").onclick = function () { this.blur(); load(); };
$("soundBtn").onclick = function () { this.blur(); setSound(!soundOn()); drawSoundBtn(); };

$("screen").addEventListener("click", function (e) {
  if (e.target.closest("#bar") || e.target.closest("#choices")) return;
  next();
});

document.addEventListener("keydown", function (e) {
  if (e.code !== "Space" && e.code !== "Enter") return;
  if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return;
  e.preventDefault();
  next();
});

function query() {
  var q = {};
  location.search.replace(/^\?/, "").split("&").forEach(function (p) {
    if (!p) return;
    var kv = p.split("=");
    q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
  });
  return q;
}

function restoreVisuals(idx) {
  var bg = null, caption = "", sprite = null;
  for (var k = 0; k < idx; k++) {
    var t = story[k];
    if (t.type === "scene") { bg = t.name; caption = t.caption || ""; sprite = null; }
    else if (t.type === "show") sprite = t.name;
    else if (t.type === "hide") sprite = null;
  }
  if (bg) showBg(bg, caption);
  showSprite(sprite);
}

function boot() {
  var q = query();
  if (q.fast) SPEED = 1;
  drawSoundBtn();
  if (q.jump && labels[q.jump] !== undefined) {
    (q.set || "").split(",").forEach(function (p) {
      var kv = p.split(":");
      if (kv[0]) vars[kv[0]] = kv[1] === "true" ? true : kv[1] === "false" ? false : kv[1];
    });
    pc = labels[q.jump];
    restoreVisuals(pc);
    run();
    return;
  }
  if (q.load === "1" && load()) return;
  run();
}

boot();
