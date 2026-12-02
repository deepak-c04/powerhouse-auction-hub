(function () {
  "use strict";

  var base = String(window.PH_ROOM_BACKEND_URL || "").replace(/\/$/, "");
  var userKey = "ph-auction-user";

  function configured() {
    return /^https:\/\//.test(base);
  }
  function unavailable() {
    return new Error("Live rooms are being configured. Please try again shortly.");
  }
  function request(path, options) {
    if (!configured()) return Promise.reject(unavailable());
    options = options || {};
    options.headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    return fetch(base + path, options).then(function (response) {
      return response.text().then(function (text) {
        var data = text ? JSON.parse(text) : null;
        if (!response.ok) throw new Error((data && data.error) || ("Room service failed (" + response.status + ")"));
        return data;
      });
    });
  }
  function snapshot(row) {
    return { exists: !!row, data: function () { return row ? row.data : null; }, id: row ? row.path.split("/").pop() : "" };
  }
  function read(path) {
    return request("/v1/doc?path=" + encodeURIComponent(path)).then(function (row) { return snapshot(row); });
  }
  function write(path, data, merge) {
    return request("/v1/doc", { method: "PUT", body: JSON.stringify({ path: path, data: data, merge: !!merge }) });
  }
  function remove(path) {
    return request("/v1/doc?path=" + encodeURIComponent(path), { method: "DELETE" });
  }
  function acquire(path, options) {
    options = options || {};
    return request("/v1/lock", { method: "POST", body: JSON.stringify({ path: path, holder: options.holder, ttlMs: options.ttlMs || 4000 }) });
  }
  function release(path, holder) {
    return request("/v1/lock", { method: "DELETE", body: JSON.stringify({ path: path, holder: holder }) });
  }
  function watch(load, next, fail) {
    var active = true, last = "";
    function signatureOf(value) {
      function documentValue(doc) {
        return {
          exists: !!doc.exists,
          id: doc.id || "",
          data: doc.exists && typeof doc.data === "function" ? doc.data() : null
        };
      }
      if (value && Array.isArray(value.docs)) {
        return JSON.stringify({ docs: value.docs.map(documentValue), size: value.size });
      }
      if (value && typeof value.exists === "boolean" && typeof value.data === "function") {
        return JSON.stringify(documentValue(value));
      }
      return JSON.stringify(value);
    }
    function refresh() {
      load().then(function (value) {
        if (!active) return;
        var signature = signatureOf(value);
        if (signature !== last) { last = signature; next(value); }
      }).catch(function (error) { if (active && fail) fail(error); });
    }
    refresh();
    var timer = setInterval(refresh, 1000);
    return function () { active = false; clearInterval(timer); };
  }
  function doc(path) {
    return {
      get: function () { return read(path); },
      set: function (data) { return write(path, data, false); },
      update: function (data) { return write(path, data, true); },
      delete: function () { return remove(path); },
      onSnapshot: function (next, fail) { return watch(function () { return read(path); }, next, fail); },
      acquire: function (options) { return acquire(path, options); },
      release: function (holder) { return release(path, holder); }
    };
  }
  function collection(prefix) {
    var filters = [], max = 0;
    var api = {
      where: function (field, op, value) { if (op !== "==") throw new Error("Only equality filters are supported"); filters.push([field, value]); return api; },
      limit: function (value) { max = value; return api; },
      onSnapshot: function (next, fail) {
        return watch(function () {
          return request("/v1/collection?prefix=" + encodeURIComponent(prefix)).then(function (rows) {
            var result = rows.filter(function (row) {
              return filters.every(function (filter) { return row.data && row.data[filter[0]] === filter[1]; });
            });
            if (max) result = result.slice(0, max);
            return { docs: result.map(snapshot), size: result.length };
          });
        }, next, fail);
      }
    };
    return api;
  }
  window.phSupabaseDb = { doc: doc, collection: collection };
  window.phSupabaseUser = {
    id: function () {
      var value = localStorage.getItem(userKey);
      if (!value) { value = "web-" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(userKey, value); }
      return Promise.resolve(value);
    },
    can: function () { return Promise.resolve(configured()); }
  };
}());
