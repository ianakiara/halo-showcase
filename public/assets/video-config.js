(function () {
  var cfg = { baseUrl: "", videos: {} };

  function normalizeKey(raw, baseDir) {
    if (!raw || /^(https?:|data:|blob:)/i.test(raw)) return null;
    try {
      var u = new URL(raw, window.location.origin + "/" + baseDir + "/");
      return u.pathname.replace(/^\/+/, "");
    } catch (_) {
      return null;
    }
  }

  function currentTrackDir() {
    var parts = window.location.pathname.replace(/^\/+/, "").split("/");
    parts.pop();
    return parts.join("/");
  }

  function resolveVideo(raw, baseDir) {
    if (!raw || /^(https?:|data:|blob:)/i.test(raw)) return raw;
    var key = normalizeKey(raw, baseDir || currentTrackDir());
    if (!key) return raw;
    var entry = cfg.videos && cfg.videos[key];
    if (entry && entry.url) return entry.url;
    if (cfg.baseUrl) {
      return cfg.baseUrl.replace(/\/+$/, "") + "/" + key;
    }
    return raw;
  }

  function applyElement(el, baseDir) {
    if (!el || el.nodeType !== 1) return;
    var tag = el.tagName;
    if (tag === "VIDEO" || tag === "SOURCE") {
      ["src", "data-src"].forEach(function (attr) {
        var val = el.getAttribute(attr);
        if (val && /\.mp4($|[?#])/i.test(val)) {
          var next = resolveVideo(val, baseDir);
          if (next !== val) el.setAttribute(attr, next);
        }
      });
    } else if (tag === "A") {
      var href = el.getAttribute("href");
      if (href && /\.mp4($|[?#])/i.test(href)) {
        var nextHref = resolveVideo(href, baseDir);
        if (nextHref !== href) el.setAttribute("href", nextHref);
      }
    }
  }

  function applySubtree(root, baseDir) {
    if (!root || root.nodeType !== 1) return;
    applyElement(root, baseDir);
    var nodes = root.querySelectorAll("video, source, a[href*='.mp4']");
    for (var i = 0; i < nodes.length; i++) {
      applyElement(nodes[i], baseDir);
    }
  }

  window.HALO_VIDEO_CONFIG = cfg;
  window.HALO_RESOLVE_VIDEO = function (raw) {
    return resolveVideo(raw, currentTrackDir());
  };

  function init() {
    var baseDir = currentTrackDir();
    var configUrl = baseDir ? "../video-config.json" : "video-config.json";
    fetch(configUrl)
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (!data) return;
        cfg.baseUrl = data.baseUrl || "";
        cfg.videos = data.videos || {};
        window.HALO_VIDEO_CONFIG = cfg;
        if (!cfg.baseUrl && !Object.values(cfg.videos).some(function (v) { return v && v.url; })) {
          return;
        }
        applySubtree(document.body, baseDir);
        if (typeof MutationObserver !== "undefined") {
          var obs = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
              var m = mutations[i];
              if (m.type === "attributes") {
                applyElement(m.target, baseDir);
              } else if (m.addedNodes) {
                for (var j = 0; j < m.addedNodes.length; j++) {
                  applySubtree(m.addedNodes[j], baseDir);
                }
              }
            }
          });
          obs.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["src", "data-src", "href"],
          });
        }
      })
      .catch(function () {
        // Keep bundled relative MP4 URLs untouched on offline/file loads.
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
