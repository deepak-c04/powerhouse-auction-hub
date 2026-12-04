(function () {
  "use strict";

  var panel = document.getElementById("ph-live-center");
  if (!panel) return;

  var base = String(window.PH_ROOM_BACKEND_URL || "").replace(/\/$/, "");
  var stateLabel = document.getElementById("ph-live-state");
  var title = document.getElementById("ph-live-title");
  var detail = document.getElementById("ph-live-detail");
  var actions = document.getElementById("ph-live-actions");
  var roomList = document.getElementById("ph-live-rooms");
  var checking = false;
  var lastView = "";
  var leagueNames = { ipl: "IPL", wpl: "WPL", bbl: "BBL", kabaddi: "Kabaddi" };

  function link(label, href, secondary) {
    var item = document.createElement("a");
    item.href = href;
    item.textContent = label;
    if (secondary) item.className = "live-center__secondary";
    return item;
  }

  function setActions(items) {
    actions.replaceChildren.apply(actions, items);
  }

  function resetRooms() {
    roomList.replaceChildren();
    roomList.hidden = true;
  }

  function showUnavailable() {
    if (lastView === "offline") return;
    lastView = "offline";
    panel.dataset.state = "offline";
    stateLabel.textContent = "Status unavailable";
    title.textContent = "I can’t check live rooms right now.";
    detail.textContent = "The room service did not respond. You can still choose a league and open its auction room.";
    resetRooms();
    setActions([link("Choose a league", "#ipl")]);
  }

  function roomRows(rows) {
    var documents = Object.create(null);
    rows.forEach(function (row) {
      if (row && typeof row.path === "string") documents[row.path] = row.data || {};
    });

    return rows.reduce(function (active, row) {
      var match = row && typeof row.path === "string" && row.path.match(/^rooms\/([A-Za-z0-9-]{3,16})\/state\/s$/);
      if (!match || !row.data || row.data.phase !== "auction") return active;

      var code = match[1].toUpperCase();
      var rootPath = "rooms/" + match[1];
      var room = documents[rootPath];
      if (!room) return active;
      var leagueKey = String(room.league || "").toLowerCase();
      if (!leagueNames[leagueKey]) return active;
      var host = documents[rootPath + "/host/h"] || {};
      var heartbeat = Number(host.hb) || 0;

      active.push({
        code: code,
        league: leagueNames[leagueKey],
        slug: leagueKey,
        isPublic: String(room.vis || "").toLowerCase() === "public",
        seated: Math.max(0, Number(room.seated) || 0),
        created: Number(room.created) || 0,
        hostOnline: heartbeat > 0 && Date.now() - heartbeat < 45000
      });
      return active;
    }, []).sort(function (a, b) {
      return Number(b.hostOnline) - Number(a.hostOnline) || b.created - a.created;
    });
  }

  function showRoomList(rooms) {
    roomList.replaceChildren();
    rooms.slice(0, 5).forEach(function (room) {
      var destination = room.slug + "/play.html";
      var label = room.isPublic ? "Join " + room.league + " live room" : "Open " + room.league + " room";
      var row = link(label, room.isPublic ? destination + "?room=" + encodeURIComponent(room.code) : destination);
      row.className = "live-center__row";
      var name = document.createElement("span");
      name.textContent = room.league + (room.isPublic ? " · Public" : " · Private · code needed");
      var status = document.createElement("b");
      status.textContent = room.hostOnline ? "HOST ACTIVE" : "HOST AWAY";
      row.replaceChildren(name, status);
      roomList.appendChild(row);
    });
    roomList.hidden = rooms.length === 0;
  }

  function render(rooms) {
    var signature = JSON.stringify(rooms);
    if (signature === lastView) return;
    lastView = signature;
    resetRooms();

    if (!rooms.length) {
      panel.dataset.state = "ready";
      stateLabel.textContent = "No auction live";
      title.textContent = "No auction is live right now.";
      detail.textContent = "Room setup is open across IPL, WPL, Kabaddi and BBL. Choose a league to host or join a waiting room.";
      setActions([link("Choose a league", "#ipl")]);
      return;
    }

    if (rooms.length === 1) {
      var room = rooms[0];
      panel.dataset.state = "live";
      stateLabel.textContent = room.hostOnline ? "Live now" : "Host away";
      title.textContent = room.league + " auction is live.";
      var roomDetail = room.isPublic
        ? (room.seated ? room.seated + " franchises in the room." : "Join the public room to watch or bid.")
        : "A private auction is live. You’ll need the host’s room code to join.";
      if (!room.hostOnline) roomDetail += " The host has not checked in recently.";
      detail.textContent = roomDetail;
      var target = room.slug + "/play.html";
      setActions([link(room.isPublic ? "Join live auction" : "Enter room code", room.isPublic ? target + "?room=" + encodeURIComponent(room.code) : target)]);
      return;
    }

    panel.dataset.state = "conflict";
    stateLabel.textContent = rooms.length + " rooms report live";
    title.textContent = "Multiple rooms report live.";
    detail.textContent = "Only one auction should be live. Join a room below; other starts may be blocked.";
    setActions([]);
    showRoomList(rooms);
  }

  function refresh() {
    if (checking || document.hidden || !base) {
      if (!base) showUnavailable();
      return;
    }
    checking = true;
    fetch(base + "/v1/collection?prefix=rooms", { cache: "no-store", credentials: "omit" })
      .then(function (response) {
        if (!response.ok) throw new Error("Room service unavailable");
        return response.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows)) throw new Error("Invalid room response");
        render(roomRows(rows));
      })
      .catch(showUnavailable)
      .finally(function () { checking = false; });
  }

  refresh();
  window.setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
  window.addEventListener("online", refresh);
}());
