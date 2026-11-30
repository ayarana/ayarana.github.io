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

  function theme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "default";
  }

  import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs").then(function (mod) {
    var mermaid = mod.default;
    function render() {
      mermaid.initialize({ startOnLoad: false, theme: theme() });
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
