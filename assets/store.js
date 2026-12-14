/* Almacenamiento de Animal Home: misma interfaz para GitHub Pages y para Netlify.
 * window.AHStore expone:
 *   isAdmin(), backend, login(cred), logout(), list(kind), create(kind, data), update(kind, id, data),
 *   remove(kind, id), uploadImage(blob), imgSrc(url) y citas.{occupied, request, list, save, remove}.
 *   kind: "promos" | "services" | "products" | "myths".
 */
(function () {
  "use strict";
  var C = window.AH_CONFIG || { backend: "netlify" };
  var BACKEND = C.backend === "github" ? "github" : "netlify";
  var CC = C.citas || {};

  /* ---------- Utilidades ---------- */
  function todayH() { return new Date(Date.now() - 7 * 3600e3).toISOString().slice(0, 10); }
  function nowMinH() { var d = new Date(Date.now() - 7 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = [].map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function fail(msg, status) { var e = new Error(msg); e.status = status || 400; return e; }
  function fetchJSON(url, opt) {
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw fail(j.error || "No se pudo conectar con el servidor.", r.status);
        return j;
      });
    });
  }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k) || ""; v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) { return ""; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { return ""; } }

  /* ---------- Validación (igual que en las funciones de Netlify) ---------- */
  var DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  var IMG = /^(\/api\/img\/[0-9a-f-]{36}|\/?assets\/(products|uploads)\/[a-z0-9-]+\.(webp|jpe?g|png))$/;
  function text(v, max) { return String(v == null ? "" : v).trim().slice(0, max); }
  function price(v) {
    if (v === "" || v === null || v === undefined) return null;
    var n = Math.round(Number(v) * 100) / 100;
    return isFinite(n) && n >= 0 && n <= 1e6 ? n : null;
  }
  function int(v, min, max, def) { var n = Math.round(Number(v)); return isFinite(n) && n >= min && n <= max ? n : def; }
  function image(v) { return typeof v === "string" && IMG.test(v) ? v : ""; }
  function validDate(d) { return DATE.test(d) && !isNaN(Date.parse(d + "T00:00:00Z")); }
  // Id de 11 caracteres de un enlace de YouTube (watch, youtu.be, shorts, embed, live) o "" si no es válido.
  var YTID = /^[\w-]{11}$/;
  function ytId(v) {
    v = String(v == null ? "" : v).trim();
    if (YTID.test(v)) return v;
    var id = "";
    try {
      var u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v), h = u.hostname.replace(/^(www|m|music)\./, "");
      if (h === "youtu.be") id = u.pathname.split("/")[1] || "";
      else if (h === "youtube.com" || h === "youtube-nocookie.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/) || [])[2] || "";
    } catch (e) { id = ""; }
    return YTID.test(id) ? id : "";
  }

  var KINDS = {
    promos: { file: "data/promos.json", api: "/api/promos", noun: "promoción", max: 100,
      read: function (b) {
        var p = { title: text(b.title, 80), description: text(b.description, 280), price: price(b.price), image: image(b.image), start: String(b.start || ""), end: String(b.end || "") };
        if (!p.title) throw fail("Escribe el nombre de la promoción.");
        if (p.price === null) throw fail("Escribe un precio válido.");
        if (!validDate(p.start) || !validDate(p.end)) throw fail("Fechas inválidas.");
        if (p.end < p.start) throw fail("La fecha de terminación no puede ser antes de la de inicio.");
        if (p.end < todayH()) throw fail("La fecha de terminación ya pasó.");
        return p;
      } },
    services: { file: "data/services.json", api: "/api/services", noun: "servicio", max: 30,
      read: function (b) {
        var s = { title: text(b.title, 80), description: text(b.description, 280), price: price(b.price), image: image(b.image), duration: int(b.duration, 15, 480, 30) };
        if (!s.title) throw fail("Escribe el nombre del servicio.");
        if (s.price === null) throw fail("Escribe un precio válido.");
        return s;
      } },
    products: { file: "data/products.json", api: "/api/products", noun: "accesorio", max: 60,
      read: function (b) {
        var s = { title: text(b.title, 80), description: text(b.description, 280), price: price(b.price), image: image(b.image) };
        if (!s.title) throw fail("Escribe el nombre del accesorio.");
        if (s.price === null) throw fail("Escribe un precio válido.");
        return s;
      } },
    // Mitos: title = el mito, description = la realidad, youtube = id del video de referencia.
    myths: { file: "data/myths.json", api: "/api/myths", noun: "mito", max: 40,
      read: function (b) {
        var s = { title: text(b.title, 140), description: text(b.description, 500), youtube: ytId(b.youtube), vertical: b.vertical === true || /\/shorts\//.test(String(b.youtube || "")) };
        if (!s.title) throw fail("Escribe el mito.");
        if (!s.description) throw fail("Escribe la realidad que lo desmiente.");
        if (!s.youtube) throw fail("Pega un enlace válido de YouTube.");
        return s;
      } }
  };

  /* ---------- Citas: modelo, validación y horarios libres ---------- */
  var STATUS = ["pendiente", "confirmada", "completada", "cancelada", "no-asistio"];
  function toMin(t) { var a = t.split(":"); return +a[0] * 60 + +a[1]; }
  function toTime(m) { return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function isActive(c) { return c.type === "bloqueo" || c.status === "pendiente" || c.status === "confirmada"; }
  function occupiedOf(list) {
    var t = todayH();
    return list.filter(function (c) { return isActive(c) && c.date >= t; })
      .map(function (c) { return { date: c.date, time: c.time, dur: c.dur }; })
      .sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  }
  function readCita(b, prev) {
    prev = prev || {};
    var c = {
      type: b.type === "bloqueo" ? "bloqueo" : "cita",
      serviceId: text(b.serviceId, 60), service: text(b.service, 80),
      date: String(b.date || ""), time: String(b.time || ""), dur: int(b.dur, 15, 600, 30),
      status: STATUS.indexOf(b.status) >= 0 ? b.status : (prev.status || "pendiente"),
      owner: text(b.owner, 80), phone: text(b.phone, 20).replace(/[^\d+ ()-]/g, ""), pet: text(b.pet, 60),
      species: text(b.species, 30), notes: text(b.notes, 400)
    };
    if (!validDate(c.date)) throw fail("Elige una fecha válida.");
    if (!TIME.test(c.time)) throw fail("Elige un horario válido.");
    if (c.type === "cita") {
      if (!c.service) throw fail("Elige el servicio.");
      if (!c.owner) throw fail("Escribe el nombre de quien agenda.");
      if (c.phone.replace(/\D/g, "").length < 10) throw fail("Escribe un teléfono de 10 dígitos.");
    } else { c.status = "confirmada"; c.service = c.service || "Horario bloqueado"; }
    return c;
  }
  // Horarios de un día. occupied: [{date,time,dur}]. Devuelve [{time, free}].
  function slots(date, dur, occupied, opts) {
    opts = opts || {};
    var step = CC.slotMinutes || 30, cap = CC.capacity || 1, hours = (C.hours || {})[new Date(date + "T12:00:00Z").getUTCDay()] || [];
    var today = todayH(), now = nowMinH() + (opts.admin ? 0 : (CC.minNoticeMinutes || 0));
    var day = occupied.filter(function (o) { return o.date === date && !(opts.ignore && o === opts.ignore); });
    var out = [];
    hours.forEach(function (r) {
      for (var m = r[0] * 60; m + dur <= r[1] * 60; m += step) {
        if (date < today || (date === today && m < now)) continue;
        var n = day.filter(function (o) { var s = toMin(o.time); return s < m + dur && m < s + o.dur; }).length;
        out.push({ time: toTime(m), free: n < cap });
      }
    });
    return out;
  }

  /* ---------- Base64 y cifrado (AES-GCM + PBKDF2) para las citas en GitHub ---------- */
  function bytesToB64(bytes) { var s = ""; for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function b64ToBytes(b64) { var s = atob(b64.replace(/\s/g, "")), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function utf8ToB64(str) { return bytesToB64(new TextEncoder().encode(str)); }
  function b64ToUtf8(b64) { return new TextDecoder().decode(b64ToBytes(b64)); }
  var ITER = 250000, keyCache = {};
  function deriveKey(pass, salt) {
    var id = pass + "|" + bytesToB64(salt);
    if (keyCache[id]) return keyCache[id];
    keyCache = {};
    return (keyCache[id] = crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]).then(function (km) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: ITER, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    }));
  }
  function encrypt(obj, pass, saltB64) {
    var salt = saltB64 ? b64ToBytes(saltB64) : crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(pass, salt).then(function (k) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
    }).then(function (ct) {
      return { v: 1, alg: "AES-256-GCM", kdf: "PBKDF2-SHA256", iter: ITER, salt: bytesToB64(salt), iv: bytesToB64(iv), data: bytesToB64(new Uint8Array(ct)) };
    });
  }
  function decrypt(env, pass) {
    return deriveKey(pass, b64ToBytes(env.salt)).then(function (k) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64ToBytes(env.iv) }, k, b64ToBytes(env.data));
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }, function () { throw fail("La clave de la agenda es incorrecta.", 401); });
  }

  /* ---------- Vista previa local de fotos recién subidas (GitHub Pages tarda en publicarlas) ---------- */
  var previews = {};
  function imgSrc(url) { return previews[url] || url; }

  /* ================= Backend: GitHub Pages ================= */
  function GitHub() {
    var g = C.github || {}, base = "https://api.github.com/repos/" + g.owner + "/" + g.repo, branch = g.branch || "";
    var T = "ah-gh-token", P = "ah-agenda-key";
    function token() { return ss(T) || ls(T); }
    function pass() { return ss(P); }
    function hdr(extra) { var h = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", Authorization: "Bearer " + token() }; for (var k in extra || {}) h[k] = extra[k]; return h; }
    function ghFetch(url, opt) {
      return fetch(url, opt).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok) return j;
          var m = r.status === 401 ? "El token de GitHub no es válido o ya venció." :
                  r.status === 403 ? "El token de GitHub no tiene permiso para modificar el repositorio." :
                  r.status === 409 || r.status === 422 ? "Los datos cambiaron mientras guardabas. Intenta de nuevo." :
                  (j.message || "No se pudo conectar con GitHub.");
          throw fail(m, r.status);
        });
      });
    }
    function repoInfo() { return ghFetch(base, { headers: hdr(), cache: "no-store" }); }
    function ensureBranch() { return branch ? Promise.resolve(branch) : repoInfo().then(function (r) { return (branch = r.default_branch); }); }
    function path(p) { return p.split("/").map(encodeURIComponent).join("/"); }
    function getFile(p) {
      return ensureBranch().then(function (b) {
        return fetch(base + "/contents/" + path(p) + "?ref=" + encodeURIComponent(b), { headers: hdr(), cache: "no-store" });
      }).then(function (r) {
        if (r.status === 404) return null;
        return r.json().then(function (j) { if (!r.ok) throw fail(j.message || "No se pudo leer de GitHub.", r.status); return { sha: j.sha, content: j.content || "" }; });
      });
    }
    function putFile(p, b64, sha, msg) {
      return ensureBranch().then(function (b) {
        var body = { message: msg, content: b64, branch: b }; if (sha) body.sha = sha;
        return ghFetch(base + "/contents/" + path(p), { method: "PUT", headers: hdr({ "content-type": "application/json" }), body: JSON.stringify(body) });
      });
    }
    function delFile(p, msg) {
      return getFile(p).then(function (f) {
        if (!f) return;
        return ensureBranch().then(function (b) {
          return ghFetch(base + "/contents/" + path(p), { method: "DELETE", headers: hdr({ "content-type": "application/json" }), body: JSON.stringify({ message: msg, sha: f.sha, branch: b }) });
        });
      }).catch(function () {});
    }
    function readJSON(p, fallback) {
      return getFile(p).then(function (f) { return { sha: f && f.sha, data: f ? JSON.parse(b64ToUtf8(f.content)) : fallback }; });
    }
    function writeJSON(p, data, sha, msg) { return putFile(p, utf8ToB64(JSON.stringify(data, null, 2) + "\n"), sha, msg); }
    // Lee, modifica y guarda; si otro cambio se cruzó, reintenta una vez con los datos nuevos.
    function mutate(p, fallback, fn, msg, tries) {
      tries = tries == null ? 1 : tries;
      return readJSON(p, fallback).then(function (r) {
        var out = fn(r.data);
        return writeJSON(p, out.data, r.sha, msg).then(function () { return out.result; });
      }).catch(function (e) {
        if (tries > 0 && (e.status === 409 || e.status === 422)) return mutate(p, fallback, fn, msg, tries - 1);
        throw e;
      });
    }
    function delImage(url) { if (/^\/?assets\/uploads\//.test(url || "")) return delFile(url.replace(/^\//, ""), "Eliminar foto"); return Promise.resolve(); }
    function publicJSON(p, fallback) {
      return fetch(p + "?v=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : fallback; }).catch(function () { return fallback; });
    }

    var api = {
      backend: "github",
      isAdmin: function () { return !!(token() && pass()); },
      login: function (cred) {
        var tk = String(cred.token || "").trim(), ps = String(cred.passphrase || "");
        if (!tk) return Promise.reject(fail("Escribe el token de GitHub."));
        if (ps.length < 8) return Promise.reject(fail("La clave de la agenda debe tener al menos 8 caracteres."));
        ss(T, tk);
        return repoInfo().then(function (r) {
          if (!r.permissions || !r.permissions.push) throw fail("El token no tiene permiso de escritura en el repositorio.", 403);
          branch = branch || r.default_branch;
          return getFile("data/citas.enc.json");
        }).then(function (f) {
          if (f) return decrypt(JSON.parse(b64ToUtf8(f.content)), ps).then(function () { return { firstTime: false }; });
          return { firstTime: true };
        }).then(function (res) {
          ss(P, ps); if (cred.remember) ls(T, tk); else ls(T, "");
          return res;
        }, function (e) { ss(T, ""); throw e; });
      },
      logout: function () { ss(T, ""); ls(T, ""); ss(P, ""); keyCache = {}; },
      list: function (kind) {
        var k = KINDS[kind];
        if (!api.isAdmin()) {
          return publicJSON(k.file, null).then(function (items) {
            if (!Array.isArray(items)) throw fail("Sin datos", 404);
            if (kind === "promos") { var t = todayH(); items = items.filter(function (p) { return p.start <= t && t <= p.end; }); }
            return items;
          });
        }
        if (kind !== "promos") return readJSON(k.file, []).then(function (r) { return r.data; });
        // Promociones: al entrar el administrador se eliminan las vencidas (y sus fotos).
        return readJSON(k.file, []).then(function (r) {
          var t = todayH(), gone = r.data.filter(function (p) { return p.end < t; });
          if (!gone.length) return r.data;
          var keep = r.data.filter(function (p) { return p.end >= t; });
          return writeJSON(k.file, keep, r.sha, "Eliminar promociones vencidas").then(function () {
            return Promise.all(gone.map(function (p) { return delImage(p.image); }));
          }).then(function () { return keep; }, function () { return keep; });
        });
      },
      create: function (kind, body) {
        var k = KINDS[kind], s;
        try { s = k.read(body); } catch (e) { return Promise.reject(e); }
        var item = Object.assign({ id: uuid() }, s, { created: new Date().toISOString() });
        return mutate(k.file, [], function (list) {
          if (list.length >= k.max) throw fail("Puedes tener hasta " + k.max + " elementos.");
          return { data: list.concat([item]), result: item };
        }, "Agregar " + k.noun + ": " + item.title);
      },
      update: function (kind, id, body) {
        var k = KINDS[kind], s, old;
        try { s = k.read(body); } catch (e) { return Promise.reject(e); }
        return mutate(k.file, [], function (list) {
          var i = list.findIndex(function (x) { return x.id === id; });
          if (i < 0) throw fail("No existe ese " + k.noun + ".", 404);
          old = list[i];
          var it = Object.assign({ id: id }, s, { created: old.created, updated: new Date().toISOString() });
          var next = list.slice(); next[i] = it;
          return { data: next, result: it };
        }, "Editar " + k.noun + ": " + s.title).then(function (it) {
          if (old.image && old.image !== it.image) delImage(old.image);
          return it;
        });
      },
      remove: function (kind, id) {
        var k = KINDS[kind], gone;
        return mutate(k.file, [], function (list) {
          gone = list.filter(function (x) { return x.id === id; })[0];
          if (!gone) throw fail("No existe ese " + k.noun + ".", 404);
          return { data: list.filter(function (x) { return x.id !== id; }), result: gone };
        }, "Eliminar " + k.noun).then(function () { return delImage(gone.image); });
      },
      uploadImage: function (blob) {
        var ext = blob.type === "image/png" ? "png" : blob.type === "image/jpeg" ? "jpg" : "webp";
        var p = "assets/uploads/" + uuid() + "." + ext;
        return blob.arrayBuffer().then(function (buf) {
          if (buf.byteLength > 3 * 1024 * 1024) throw fail("La imagen pesa demasiado (máximo 3 MB).");
          return putFile(p, bytesToB64(new Uint8Array(buf)), null, "Subir foto");
        }).then(function () { previews[p] = URL.createObjectURL(blob); return p; });
      },
      citas: {
        canBook: false, // en GitHub Pages el público envía la solicitud por WhatsApp
        occupied: function () {
          if (api.isAdmin()) return api.citas.list().then(occupiedOf);
          return publicJSON("data/agenda.json", []).then(function (a) { return Array.isArray(a) ? a : []; });
        },
        request: function () { return Promise.resolve({ mode: "whatsapp" }); },
        list: function () {
          return getFile("data/citas.enc.json").then(function (f) {
            if (!f) return [];
            return decrypt(JSON.parse(b64ToUtf8(f.content)), pass());
          });
        },
        _write: function (fn, msg) {
          var result;
          function attempt(tries) {
            return getFile("data/citas.enc.json").then(function (f) {
              var env = f ? JSON.parse(b64ToUtf8(f.content)) : null;
              return (env ? decrypt(env, pass()) : Promise.resolve([])).then(function (list) {
                var out = fn(list); result = out.result;
                return encrypt(out.data, pass(), env && env.salt).then(function (enc) {
                  return writeJSON("data/citas.enc.json", enc, f && f.sha, msg);
                }).then(function () { return out.data; });
              });
            }).catch(function (e) {
              if (tries > 0 && (e.status === 409 || e.status === 422)) return attempt(tries - 1);
              throw e;
            });
          }
          return attempt(1).then(function (list) {
            // Horarios ocupados, sin datos personales, para el formulario público.
            return readJSON("data/agenda.json", []).then(function (r) {
              return writeJSON("data/agenda.json", occupiedOf(list), r.sha, "Actualizar horarios ocupados");
            }).then(function () { return result; });
          });
        },
        save: function (body, id) {
          var c;
          try { c = readCita(body); } catch (e) { return Promise.reject(e); }
          return api.citas._write(function (list) {
            var next = list.slice(), it;
            if (id) {
              var i = next.findIndex(function (x) { return x.id === id; });
              if (i < 0) throw fail("No existe esa cita.", 404);
              it = Object.assign({}, next[i], c, { id: id, updated: new Date().toISOString() });
              next[i] = it;
            } else {
              it = Object.assign({ id: uuid() }, c, { created: new Date().toISOString() });
              next.push(it);
            }
            // Las citas que terminaron hace más de un año se borran para no acumular datos personales.
            var cut = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
            next = next.filter(function (x) { return x.date >= cut; });
            return { data: next, result: it };
          }, id ? "Actualizar agenda" : "Agregar a la agenda");
        },
        remove: function (id) {
          return api.citas._write(function (list) {
            return { data: list.filter(function (x) { return x.id !== id; }), result: true };
          }, "Eliminar de la agenda");
        }
      }
    };
    return api;
  }

  /* ================= Backend: Netlify ================= */
  function Netlify() {
    var K = "ah-admin";
    function pw() { return ss(K); }
    function hdr(extra) { var h = extra || {}; if (pw()) h["x-admin-password"] = pw(); return h; }
    var api = {
      backend: "netlify",
      isAdmin: function () { return !!pw(); },
      login: function (cred) {
        var v = String(cred.password || "");
        return fetchJSON("/api/promos?all=1", { headers: { "x-admin-password": v }, cache: "no-store" })
          .then(function () { ss(K, v); return { firstTime: false }; }, function (e) { throw fail(e.status === 401 ? "Contraseña incorrecta." : e.message, e.status); });
      },
      logout: function () { ss(K, ""); },
      list: function (kind) {
        return fetchJSON(KINDS[kind].api + (pw() ? "?all=1" : ""), { headers: hdr(), cache: "no-store" });
      },
      create: function (kind, body) {
        return fetchJSON(KINDS[kind].api, { method: "POST", headers: hdr({ "content-type": "application/json" }), body: JSON.stringify(body) });
      },
      update: function (kind, id, body) {
        return fetchJSON(KINDS[kind].api + "?id=" + encodeURIComponent(id), { method: "PUT", headers: hdr({ "content-type": "application/json" }), body: JSON.stringify(body) });
      },
      remove: function (kind, id) {
        return fetchJSON(KINDS[kind].api + "?id=" + encodeURIComponent(id), { method: "DELETE", headers: hdr() });
      },
      uploadImage: function (blob) {
        return fetchJSON("/api/img", { method: "POST", headers: hdr({ "content-type": blob.type }), body: blob }).then(function (j) { return j.url; });
      },
      citas: {
        canBook: true, // en Netlify la cita queda registrada como "pendiente"
        occupied: function () {
          if (pw()) return api.citas.list().then(occupiedOf);
          return fetchJSON("/api/citas", { cache: "no-store" });
        },
        request: function (body) {
          return fetchJSON("/api/citas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
            .then(function (c) { return { mode: "saved", cita: c }; });
        },
        list: function () { return fetchJSON("/api/citas?all=1", { headers: hdr(), cache: "no-store" }); },
        save: function (body, id) {
          return fetchJSON("/api/citas" + (id ? "?id=" + encodeURIComponent(id) : ""), { method: id ? "PUT" : "POST", headers: hdr({ "content-type": "application/json" }), body: JSON.stringify(body) });
        },
        remove: function (id) {
          return fetchJSON("/api/citas?id=" + encodeURIComponent(id), { method: "DELETE", headers: hdr() });
        }
      }
    };
    return api;
  }

  var store = BACKEND === "github" ? GitHub() : Netlify();
  store.imgSrc = imgSrc;
  store.todayH = todayH;
  store.slots = slots;
  store.readCita = readCita;
  store.isActive = isActive;
  store.STATUS = STATUS;
  store.ytId = ytId;
  store.toMin = toMin;
  store.toTime = toTime;
  window.AHStore = store;
})();
