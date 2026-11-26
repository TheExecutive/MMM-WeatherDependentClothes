const test = require("node:test"), assert = require("node:assert");
global.config = { language: "en", units: "imperial" };
let def; global.Module = { register: (_, d) => { def = d; } }; global.Log = { log() {}, info() {}, warn() {}, error() {} };
require("./MMM-WeatherDependentClothes.js");
const el = tag => ({ tag, className: "", style: {}, children: [], textContent: "", appendChild(c) { this.children.push(c); return c; } });
global.document = { createElement: el };
const text = n => [n.textContent, ...n.children.map(text)].join(" ").replace(/\s+/g, " ").trim();
function make(prefs, extra = {}) {
  const m = Object.assign(Object.create(def), { data: { path: "/m/" }, name: "x", config: { ...def.defaults, appid: "k", preferences: prefs, ...extra }, translate: s => s, updateDom() {} });
  Object.assign(m, { loaded: true, hasExtendedForecast: true, temperature: [70, 70], feelsLike: [70, 70], windSpeed: [0, 0], rainfall: [0, 5], cloudDensity: [0, 0], weatherType: ["clear", "rain"], timeOfDay: ["day", "day"] });
  return m;
}
test("UV conditions use the OpenWeather broadcast; unknown UV never matches", () => {
  const m = make([{ name: "Sunscreen", icon: "sunscreen", conditions: { uv_min: 6 } }]);
  assert.equal(m.matchesConditions({ uv_min: 6 }, 0), false);
  m.notificationReceived("OPENWEATHER_ONE_CALL_FORECAST_WEATHER_UPDATE", { current: { uvi: 2 }, hourly: [{ uvi: 3 }, { uvi: 7 }, { uvi: 4 }, { uvi: 9 }, { uvi: 1 }] });
  assert.deepEqual(m.uvIndex, [7, 9]);
  assert.equal(m.matchesConditions({ uv_min: 6 }, 0), true);
  assert.equal(m.matchesConditions({ uv_max: 6 }, 0), false);
});
test("groups are labelled, captions shown, later lists only new items", () => {
  const m = make([
    { name: "Day Pants", label: "Pants", icon: "pants", conditions: {} },
    { name: "Light Rain - Umbrella", icon: "umbrella2", conditions: { rainfall_min: 2 } },
  ]);
  const t = text(m.getDom());
  assert.match(t, /^Now Pants Later \+ Umbrella$/);
  m.config.showCaptions = false;
  assert.match(text(m.getDom()), /^Now Later \+$/);
});
test("caption falls back to a tidy version of the name", () => {
  assert.deepEqual(["Day Light Jacket", "Hot Night Shorts", "Moderate Rain - Rain Jacket", "Sunglasses"].map(n => def.caption({ name: n })), ["Light Jacket", "Shorts", "Rain Jacket", "Sunglasses"]);
});
test("no later group when nothing changes", () => {
  const m = make([{ name: "Pants", icon: "pants", conditions: {} }]);
  assert.equal(text(m.getDom()), "Now Pants");
});
