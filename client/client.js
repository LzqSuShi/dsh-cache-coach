window.__ModuleLoader__.load({
  id: "dsh-cache-coach",
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    var React = require("react")
    var inject = ["slots"]
    var HIDE_KEY = "dsh.cache-coach.hide"
    var POLL_MS = 2500
    var muted = { color: "var(--dsw-alias-label-secondary, CanvasText)" }
    var ok = { color: "var(--dsw-alias-state-success-primary, #15803d)", fontWeight: 600, whiteSpace: "nowrap" }
    var warn = { color: "var(--dsw-alias-state-warn-primary, #b45309)", fontWeight: 600, whiteSpace: "nowrap" }
    var rootStyle = { display: "inline-flex", alignItems: "center", gap: "6px", padding: "1px 2px", fontSize: "12px", lineHeight: "16px", fontFamily: "inherit", flexWrap: "nowrap", maxWidth: "100%" }
    var chipStyle = { background: "transparent", border: "1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.2))", borderRadius: "6px", padding: "1px 7px", cursor: "pointer", fontFamily: "inherit", fontSize: "12px", color: "var(--dsw-alias-label-secondary, CanvasText)", WebkitTextFillColor: "var(--dsw-alias-label-secondary, CanvasText)", whiteSpace: "nowrap" }
    var popStyle = { position: "absolute", bottom: "26px", left: "0", zIndex: 40, minWidth: "280px", maxWidth: "min(460px, 92vw)", background: "var(--dsw-alias-bg-layer-2, Canvas)", border: "1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.2))", borderRadius: "10px", padding: "10px 12px", boxShadow: "0 8px 24px rgba(0,0,0,0.28)", color: "var(--dsw-alias-label-primary, CanvasText)" }
    var primaryBtn = { background: "var(--dsw-alias-brand-primary, #2563eb)", color: "#fff", WebkitTextFillColor: "#fff", border: "1px solid var(--dsw-alias-brand-primary, #2563eb)", borderRadius: "6px", fontSize: "12px", lineHeight: "16px", padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600, whiteSpace: "nowrap" }
    var dangerBtn = { background: "var(--dsw-alias-state-error-primary, #dc2626)", color: "#fff", WebkitTextFillColor: "#fff", border: "1px solid var(--dsw-alias-state-error-primary, #dc2626)", borderRadius: "6px", fontSize: "12px", lineHeight: "16px", padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600, whiteSpace: "nowrap" }
    function ensureDockPackCss() {
      if (typeof document === "undefined") return
      var style = document.getElementById("dsh-community-dock-pack")
      if (style === null) {
        style = document.createElement("style")
        style.id = "dsh-community-dock-pack"
        document.head.appendChild(style)
      }
      style.textContent = [
        '[data-slot="conversation.composer.dock"]{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-start!important;gap:6px 16px!important;width:100%!important;max-width:var(--dsh-composer-card-max-width,100%);box-sizing:border-box;}',
        '[data-slot="conversation.composer.dock"]>*{flex:0 1 auto!important;width:max-content!important;max-width:100%!important;min-width:0!important;margin:0!important;box-sizing:border-box;}'
      ].join("")
    }
    function hiddenNow() { try { return localStorage.getItem(HIDE_KEY) === "1" } catch (err) { return false } }
    function setHidden(value) { try { localStorage.setItem(HIDE_KEY, value ? "1" : "0") } catch (err) {} }
    function toneStyle(tone) {
      if (tone === "ok") return ok
      if (tone === "warn") return warn
      return muted
    }
    function CacheCoachDock(props) {
      var sessionId = props && props.sessionId
      var view = React.useState({ kind: "empty", label: "缓存教练", hint: "", report: null, tone: "muted", busy: false, archiveRoot: "" })
      var data = view[0]
      var setData = view[1]
      var open = React.useState(false)
      var setOpen = open[0]
      var setOpenFn = open[1]
      var hide = React.useState(hiddenNow)
      var hidden = hide[0]
      var setHide = hide[1]
      var load = React.useCallback(function () {
        var q = sessionId ? ("?sessionId=" + encodeURIComponent(String(sessionId))) : ""
        fetch("/api/dsh-cache-coach/status" + q, { cache: "no-store" }).then(function (res) { return res.json() }).then(function (body) {
          if (!body || body.ok !== true) return
          setData(function (prev) { return Object.assign({}, prev, body, { busy: false }) })
        }, function () {})
      }, [sessionId])
      React.useEffect(function () {
        ensureDockPackCss()
        load()
        var id = setInterval(load, POLL_MS)
        return function () { clearInterval(id) }
      }, [load])
      function post(path, body) {
        setData(function (prev) { return Object.assign({}, prev, { busy: true }) })
        return fetch(path, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body || {})
        }).then(function (res) { return res.json() }).then(function (out) {
          load()
          return out
        }, function () { setData(function (prev) { return Object.assign({}, prev, { busy: false }) }) })
      }
      if (hidden) {
        return React.createElement("button", {
          type: "button",
          style: chipStyle,
          title: "显示" + "缓存教练",
          onClick: function () { setHidden(false); setHide(false) }
        }, "缓存")
      }
      var actions = null
      if (data.actions && data.actions.length) {
        actions = data.actions.map(function (action) {
          return React.createElement("button", {
            key: action.id,
            type: "button",
            disabled: !!data.busy,
            style: action.danger ? dangerBtn : primaryBtn,
            title: action.label,
            onClick: function () {
              if (action.confirm && !window.confirm(action.confirm)) return
              post(action.path, action.body || {})
            }
          }, data.busy ? "…" : action.label)
        })
      }
      return React.createElement("div", { style: Object.assign({ position: "relative" }, rootStyle) },
        React.createElement("button", {
          type: "button",
          style: Object.assign({ background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "12px", padding: 0, textAlign: "left", whiteSpace: "nowrap" }, toneStyle(data.tone)),
          title: data.hint || "缓存教练",
          onClick: function () { setOpenFn(!setOpen) }
        }, data.label || "缓存教练"),
        actions,
        React.createElement("button", {
          type: "button",
          style: chipStyle,
          title: "隐藏这条状态",
          onClick: function () { setHidden(true); setHide(true); setOpenFn(false) }
        }, "隐藏"),
        setOpen ? React.createElement("div", { style: popStyle },
          React.createElement("div", { style: { fontWeight: 600, marginBottom: "6px" } }, "缓存教练"),
          React.createElement("div", { style: muted }, data.hint || ""),
          data.archiveRoot ? React.createElement("div", { style: { marginTop: "8px", fontSize: "11px", wordBreak: "break-all" } }, "归档到：" + data.archiveRoot) : null,
          data.report ? React.createElement("pre", { style: { margin: "8px 0 0", fontSize: "11px", whiteSpace: "pre-wrap" } }, data.report) : null
        ) : null
      )
    }
    function apply(ctx) {
      ensureDockPackCss()
      var slots = ctx.get("slots")
      if (slots === undefined) return
      slots.inject("conversation.composer.dock", function () {
        return slots.register({
          name: "conversation.composer.dock",
          id: "dsh-cache-coach",
          order: 20
        }, CacheCoachDock)
      })
    }
    exports.apply = apply
    exports.inject = inject
    return module.exports
  }
})
