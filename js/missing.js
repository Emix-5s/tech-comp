var MISSING = "images/missing.png";
var MISSING_SPRITE = "images/missing_sprite.png";

function probe(url, bad) {
  var img = new Image();
  img.onerror = bad;
  img.src = url;
}

function swapMissing(t) {
  if (t.tagName !== "IMG" || !t.getAttribute("src") || t.src.indexOf("missing") !== -1) return;
  var tall = t.id === "sprite" || t.classList.contains("hero");
  t.src = tall ? MISSING_SPRITE : MISSING;
}

document.addEventListener("error", function (e) { swapMissing(e.target); }, true);

window.addEventListener("load", function () {
  Array.prototype.forEach.call(document.images, function (t) {
    if (t.complete && t.naturalWidth === 0) swapMissing(t);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".bg"), function (el) {
    var m = /url\(["']?([^"')]+)/.exec(el.style.backgroundImage);
    if (m) probe(m[1], function () {
      el.style.backgroundImage = "url(" + MISSING + ")";
      el.className += " tile";
    });
  });
  ["Choice_deselect", "Choice_select"].forEach(function (n) {
    probe("gui/" + n + ".png", function () {
      document.documentElement.className += " choice-missing";
    });
  });
});
