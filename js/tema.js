// aplicado antes de desenhar a página, para não piscar o tema errado
(function () {
  var raiz = document.documentElement, salvo = null;
  try { salvo = localStorage.getItem("tema"); } catch (e) {}
  var escuro = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  raiz.dataset.tema = salvo || (escuro ? "grafite" : "papel");
  raiz.classList.add("js");
  // se o site.js não rodar até o fim, o conteúdo volta a aparecer inteiro
  window.addEventListener("load", function () {
    if (!window.siteOk) raiz.classList.remove("js");
  });
})();
