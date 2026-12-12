function fillImgBtn(el, name, alt) {
  el.innerHTML = "";
  var off = document.createElement("img");
  off.className = "off";
  off.src = "gui/" + name + "_deselect.png";
  off.alt = alt;
  var on = document.createElement("img");
  on.className = "on";
  on.src = "gui/" + name + "_select.png";
  on.alt = "";
  el.appendChild(off);
  el.appendChild(on);
}

function makeImgBtn(name, alt, fn) {
  var b = document.createElement("button");
  b.className = "btn";
  fillImgBtn(b, name, alt);
  b.onclick = fn;
  return b;
}
