(function () {
  "use strict";
  var raiz = document.documentElement;
  var reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function todos(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  var botao = document.querySelector(".tema-btn");
  if (botao) {
    var rotular = function () {
      var texto = raiz.dataset.tema === "grafite" ? "Mudar para tema claro" : "Mudar para tema escuro";
      botao.setAttribute("aria-label", texto);
      botao.title = texto;
    };
    botao.addEventListener("click", function () {
      raiz.dataset.tema = raiz.dataset.tema === "grafite" ? "papel" : "grafite";
      try { localStorage.setItem("tema", raiz.dataset.tema); } catch (e) {}
      rotular();
    });
    rotular();
  }

  var nav = document.getElementById("nav");
  if (nav) {
    var encolher = function () { nav.classList.toggle("scrolled", scrollY > 24); };
    addEventListener("scroll", encolher, { passive: true });
    encolher();
  }

  if ("IntersectionObserver" in window) {
    var ver = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); ver.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    todos(".rv").forEach(function (el) { ver.observe(el); });

    var contar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        contar.unobserve(e.target);
        if (reduzido) return;
        var alvo = +e.target.dataset.count, inicio = null;
        requestAnimationFrame(function passo(agora) {
          inicio = inicio || agora;
          var p = Math.min((agora - inicio) / 1300, 1);
          e.target.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(passo);
        });
      });
    }, { threshold: 0.6 });
    todos("[data-count]").forEach(function (el) { contar.observe(el); });
  } else {
    todos(".rv").forEach(function (el) { el.classList.add("in"); });
  }

  var linhas = todos(".row");
  function abrir(linha, aberta) {
    linha.classList.toggle("open", aberta);
    linha.querySelector(".row-btn").setAttribute("aria-expanded", aberta);
  }
  linhas.forEach(function (linha, i) {
    abrir(linha, i === 0);
    linha.querySelector(".row-btn").addEventListener("click", function () {
      var abrirEsta = !linha.classList.contains("open");
      linhas.forEach(function (l) { abrir(l, false); });
      abrir(linha, abrirEsta);
    });
  });

  // trajetória: os dois mais recentes à vista, o resto sob demanda
  todos(".ver-mais").forEach(function (b) {
    var fechado = b.textContent;
    b.addEventListener("click", function () {
      var aberta = b.parentNode.classList.toggle("aberta");
      b.setAttribute("aria-expanded", aberta);
      b.textContent = aberta ? "Ver menos" : fechado;
    });
  });

  // fila do projeto de sentimento: um ciclo por vez
  var botoes = todos(".ciclos button"), ciclos = todos(".ciclo");
  function mostrar(n) {
    ciclos.forEach(function (c, i) { c.hidden = i !== n; });
    botoes.forEach(function (b, i) { b.setAttribute("aria-pressed", i === n); });
  }
  botoes.forEach(function (b, i) { b.addEventListener("click", function () { mostrar(i); }); });
  if (botoes.length) mostrar(0);

  window.siteOk = true;
})();
