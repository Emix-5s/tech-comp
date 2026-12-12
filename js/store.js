var store = {
  get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};

var SAVE_KEY = "aster_save";
var SOUND_KEY = "aster_sound";

function soundOn() { return store.get(SOUND_KEY) !== "off"; }
function setSound(on) { store.set(SOUND_KEY, on ? "on" : "off"); }
function hasSave() { return store.get(SAVE_KEY) !== null; }
