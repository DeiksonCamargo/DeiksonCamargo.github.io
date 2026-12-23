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

  // trajetória: mostra os cursos que aconteceram durante o trabalho escolhido
  var painel = document.querySelector(".estudos");
  if (painel) {
    var jornada = document.querySelector(".jornada");
    var empregos = todos(".emprego"), cursos = todos("li", painel);
    var titulo = painel.querySelector("h3"), vazio = painel.querySelector(".vazio");
    var alternar = painel.querySelector(".todos");
    var estreito = matchMedia("(max-width:820px)");
    var atual = empregos[0], tudo = false;
    var mostrar = function () {
      var de = +atual.dataset.de, ate = +atual.dataset.ate, n = 0;
      empregos.forEach(function (e) { e.setAttribute("aria-pressed", e === atual); });
      cursos.forEach(function (c) {
        var visivel = tudo || (+c.dataset.de <= ate && +c.dataset.ate >= de);
        c.hidden = !visivel;
        if (visivel) n++;
      });
      titulo.textContent = tudo ? "Toda a formação" : "O que eu estudava nessa época";
      vazio.hidden = n > 0;
      alternar.textContent = tudo ? "Ver só o período selecionado" : "Ver toda a formação";
      // só move quando muda de lugar, para não perder o foco do teclado
      var destino = estreito.matches ? atual.parentNode : jornada;
      if (painel.parentNode !== destino) destino.appendChild(painel);
    };
    empregos.forEach(function (e) {
      e.addEventListener("click", function () {
        // o painel muda de lugar e empurra a página: mantém o item tocado onde estava
        var antes = e.getBoundingClientRect().top;
        atual = e; tudo = false; mostrar();
        scrollBy({ top: e.getBoundingClientRect().top - antes, behavior: "instant" });
      });
    });
    alternar.addEventListener("click", function () { tudo = !tudo; mostrar(); });
    estreito.addEventListener("change", mostrar);
    mostrar();
  }

  window.siteOk = true;
})();
