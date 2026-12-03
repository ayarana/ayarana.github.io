(function () {
  var blocks = document.querySelectorAll(".language-mermaid");
  if (!blocks.length) return;

  var root = document.documentElement;
  var diagrams = [];

  blocks.forEach(function (block) {
    var src = block.textContent.trim();
    var div = document.createElement("div");
    div.className = "mermaid";
    div.textContent = src;
    div.setAttribute("data-src", src);
    block.replaceWith(div);
    diagrams.push(div);
  });

  /* le as cores reais do tema (as mesmas variaveis do pro.css) para o mermaid usar a mesma paleta */
  function cor(nome, fallback) {
    var v = getComputedStyle(root).getPropertyValue(nome).trim();
    return v || fallback;
  }
  function variaveis() {
    var escuro = root.getAttribute("data-theme") === "dark";
    var bg = cor("--bg", escuro ? "#1a1a1a" : "#f5f4ed");
    var bg2 = cor("--bg-2", escuro ? "#242422" : "#ebe9de");
    var fg = cor("--fg", escuro ? "#e8e5da" : "#141413");
    var linha = cor("--line", escuro ? "#2f2e2a" : "#dedbcd");
    var acento = cor("--accent", escuro ? "#e3b778" : "#9a5b12");
    return {
      darkMode: escuro,
      background: bg,
      fontFamily: cor("--mono", "monospace"),
      primaryColor: bg2,
      primaryBorderColor: linha,
      primaryTextColor: fg,
      secondaryColor: bg2,
      tertiaryColor: bg,
      lineColor: acento,
      textColor: fg,
      mainBkg: bg2,
      nodeBorder: linha,
      clusterBkg: bg,
      clusterBorder: linha,
      edgeLabelBackground: bg,
      actorBkg: bg2,
      actorBorder: linha,
      actorTextColor: fg,
      labelBoxBkgColor: bg2,
      labelBoxBorderColor: linha,
      labelTextColor: fg,
      noteBkgColor: bg2,
      noteBorderColor: linha,
      noteTextColor: fg
    };
  }

  import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs").then(function (mod) {
    var mermaid = mod.default;
    function render() {
      mermaid.initialize({ startOnLoad: false, theme: "base", themeVariables: variaveis() });
      diagrams.forEach(function (d) {
        d.removeAttribute("data-processed");
        d.textContent = d.getAttribute("data-src");
      });
      mermaid.run({ nodes: diagrams });
    }
    render();
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.addEventListener("click", function () { setTimeout(render, 0); });
  });
})();
