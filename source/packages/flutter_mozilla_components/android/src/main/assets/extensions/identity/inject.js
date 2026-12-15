// WebLibre Lite changelog
// v0.5.0: new. Wrapped by background.js, which defines __IDENTITY__ (the
// container's identity) before this source. Runs in the content script
// scope and changes what the page sees through wrappedJSObject.
const cfg = __IDENTITY__;
const page = window.wrappedJSObject;

function def(target, name, getter) {
  try {
    Object.defineProperty(target, name, {
      get: exportFunction(getter, page),
      configurable: true,
      enumerable: true,
    });
  } catch (e) {
    /* property not overridable here */
  }
}

// ---- seeded noise ----------------------------------------------------
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---- navigator ---------------------------------------------------------
const navProto = page.Navigator.prototype;
if (cfg.langs && cfg.langs.length) {
  def(navProto, "language", () => cfg.langs[0]);
  def(navProto, "languages", () => cloneInto(cfg.langs.slice(), page));
}
if (cfg.ua) {
  def(navProto, "userAgent", () => cfg.ua);
  def(navProto, "appVersion", () => cfg.ua.replace(/^Mozilla\//, ""));
}
if (cfg.platform) def(navProto, "platform", () => cfg.platform);
if (cfg.cores) def(navProto, "hardwareConcurrency", () => cfg.cores);
if (cfg.memory) def(navProto, "deviceMemory", () => cfg.memory);
if (cfg.screen) {
  const sp = page.Screen.prototype;
  def(sp, "width", () => cfg.screen.w);
  def(sp, "height", () => cfg.screen.h);
  def(sp, "availWidth", () => cfg.screen.w);
  def(sp, "availHeight", () => cfg.screen.h);
}

// ---- timezone ----------------------------------------------------------
if (cfg.tz) {
  const RealDTF = Intl.DateTimeFormat;
  const fmt = new RealDTF("en-US", {
    timeZone: cfg.tz, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  });
  const dateProto = page.Date.prototype;
  const realGetTime = dateProto.getTime;

  function zoned(date) {
    const t = realGetTime.call(date);
    if (isNaN(t)) return null;
    const p = {};
    for (const part of fmt.formatToParts(new Date(t))) p[part.type] = +part.value;
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return { p, offsetMin: Math.round((t - (t % 1000 + 1000) % 1000 - asUtc) / 60000) };
  }

  const getters = {
    getFullYear: (z) => z.p.year,
    getMonth: (z) => z.p.month - 1,
    getDate: (z) => z.p.day,
    getHours: (z) => z.p.hour,
    getMinutes: (z) => z.p.minute,
    getSeconds: (z) => z.p.second,
    getDay: (z) => new Date(Date.UTC(z.p.year, z.p.month - 1, z.p.day)).getUTCDay(),
    getTimezoneOffset: (z) => z.offsetMin,
  };
  for (const name of Object.keys(getters)) {
    const fn = getters[name];
    dateProto[name] = exportFunction(function () {
      const z = zoned(this);
      return z === null ? NaN : fn(z);
    }, page, { defineAs: name });
  }

  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  dateProto.toString = exportFunction(function () {
    const z = zoned(this);
    if (z === null) return "Invalid Date";
    const sign = z.offsetMin <= 0 ? "+" : "-";
    const a = Math.abs(z.offsetMin);
    const pad = (n) => String(n).padStart(2, "0");
    const long = new RealDTF("en-US", { timeZone: cfg.tz, timeZoneName: "long" })
      .formatToParts(new Date(realGetTime.call(this)))
      .find((x) => x.type === "timeZoneName");
    return DAYS[getters.getDay(z)] + " " + MONTHS[z.p.month - 1] + " " + pad(z.p.day) +
      " " + z.p.year + " " + pad(z.p.hour) + ":" + pad(z.p.minute) + ":" + pad(z.p.second) +
      " GMT" + sign + pad(Math.floor(a / 60)) + pad(a % 60) +
      " (" + (long ? long.value : cfg.tz) + ")";
  }, page, { defineAs: "toString" });

  for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]) {
    const real = dateProto[name];
    dateProto[name] = exportFunction(function (locales, options) {
      const o = Object.assign({}, options || {});
      if (!o.timeZone) o.timeZone = cfg.tz;
      return real.call(this, locales, cloneInto(o, page));
    }, page, { defineAs: name });
  }

  const dtfProto = page.Intl.DateTimeFormat.prototype;
  const realResolved = dtfProto.resolvedOptions;
  dtfProto.resolvedOptions = exportFunction(function () {
    const r = realResolved.call(this);
    if (!this.__explicitTz) r.timeZone = cfg.tz;
    return r;
  }, page, { defineAs: "resolvedOptions" });
  const OrigDTF = page.Intl.DateTimeFormat;
  page.Intl.DateTimeFormat = exportFunction(function (locales, options) {
    const o = Object.assign({}, options || {});
    if (!o.timeZone) o.timeZone = cfg.tz;
    return new OrigDTF(locales, cloneInto(o, page));
  }, page, { defineAs: "DateTimeFormat" });
  page.Intl.DateTimeFormat.prototype = dtfProto;
}

// ---- geolocation ---------------------------------------------------------
if (cfg.geo && page.navigator.geolocation) {
  const pos = () => cloneInto({
    coords: {
      latitude: cfg.geo.lat, longitude: cfg.geo.lon, accuracy: cfg.geo.acc || 50,
      altitude: null, altitudeAccuracy: null, heading: null, speed: null,
    },
    timestamp: Date.now(),
  }, page);
  const geo = page.Geolocation.prototype;
  geo.getCurrentPosition = exportFunction(function (ok) {
    if (typeof ok === "function") setTimeout(() => ok(pos()), 0);
  }, page, { defineAs: "getCurrentPosition" });
  let watchId = 0;
  geo.watchPosition = exportFunction(function (ok) {
    if (typeof ok === "function") setTimeout(() => ok(pos()), 0);
    return ++watchId;
  }, page, { defineAs: "watchPosition" });
  geo.clearWatch = exportFunction(function () {}, page, { defineAs: "clearWatch" });
}

// ---- WebRTC ----------------------------------------------------------------
if (cfg.webrtc === "off") {
  for (const n of ["RTCPeerConnection", "webkitRTCPeerConnection", "RTCDataChannel"]) {
    try { delete page[n]; } catch (e) { /* ignore */ }
  }
} else if (cfg.webrtc === "relay" && page.RTCPeerConnection) {
  const Orig = page.RTCPeerConnection;
  const Wrapped = exportFunction(function (config, constraints) {
    const c = Object.assign({}, config || {});
    c.iceTransportPolicy = "relay";
    return new Orig(cloneInto(c, page), constraints);
  }, page, { defineAs: "RTCPeerConnection" });
  Wrapped.prototype = Orig.prototype;
}

// ---- canvas and audio noise ------------------------------------------------
if (cfg.seed) {
  const next = rng(cfg.seed);
  const ctxProto = page.CanvasRenderingContext2D.prototype;
  const realGet = ctxProto.getImageData;
  ctxProto.getImageData = exportFunction(function () {
    const img = realGet.apply(this, arguments);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (next() < 0.02) d[i] = (d[i] + 1) & 255;
    }
    return img;
  }, page, { defineAs: "getImageData" });
  for (const name of ["toDataURL", "toBlob"]) {
    const real = page.HTMLCanvasElement.prototype[name];
    page.HTMLCanvasElement.prototype[name] = exportFunction(function () {
      try {
        const c = this.getContext("2d");
        if (c && this.width > 0 && this.height > 0) {
          const img = c.getImageData(0, 0, 1, 1);
          c.putImageData(img, 0, 0);
        }
      } catch (e) { /* tainted or webgl canvas */ }
      return real.apply(this, arguments);
    }, page, { defineAs: name });
  }
  const realChan = page.AudioBuffer.prototype.getChannelData;
  page.AudioBuffer.prototype.getChannelData = exportFunction(function () {
    const data = realChan.apply(this, arguments);
    const r = rng(cfg.seed + data.length);
    for (let i = 0; i < data.length; i += 100) data[i] += (r() - 0.5) * 1e-7;
    return data;
  }, page, { defineAs: "getChannelData" });
}
