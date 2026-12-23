(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var d, L, visao = "empresa", aba = "gerencial", mapa;
  var ABAS = { gerencial: "Visão gerencial", tatica: "Visão tática", geografica: "Visão geográfica" };

  function n(v, casas) {
    return v == null || isNaN(v) ? "sem dado" : v.toLocaleString("pt-BR", { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 });
  }
  function dia(iso) { var p = iso.split("-"); return p[2] + "/" + p[1]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function grupos(linhas, chave) {
    var g = new Map();
    linhas.forEach(function (i) {
      var k = chave(i);
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(i);
    });
    return Array.from(g).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  }
  function media(linhas, valor) {
    var soma = 0, q = 0;
    linhas.forEach(function (i) { var v = valor(i); if (v != null) { soma += v; q++; } });
    return q ? soma / q : NaN;
  }
  function desvio(linhas, valor) {
    var m = media(linhas, valor), s = 0, q = 0;
    linhas.forEach(function (i) { var v = valor(i); if (v != null) { s += (v - m) * (v - m); q++; } });
    return q > 1 ? Math.sqrt(s / (q - 1)) : NaN;
  }
  function tempo(i) { return L.m[i]; }
  function nota(i) { return L.r[i] < 0 ? null : L.r[i] / 10; }
  function quilometros(i) { return L.k[i] / 100; }
  function unicos(linhas) { return new Set(linhas.map(function (i) { return L.e[i]; })).size; }

  function tabela(cab, linhas) {
    return '<div class="rolar"><table><thead><tr>' + cab.map(function (c) { return '<th scope="col">' + c + "</th>"; }).join("") + "</tr></thead><tbody>" +
      linhas.map(function (l) { return "<tr>" + l.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  function barras(itens, casas, sufixo) {
    var maior = Math.max.apply(null, itens.map(function (x) { return x[1]; }).concat(0));
    return '<ul class="barras">' + itens.map(function (x) {
      return "<li><span>" + esc(x[0]) + '</span><span><i style="width:' + (maior ? 100 * x[1] / maior : 0) + '%"></i></span><b>' + n(x[1], casas) + (sufixo || "") + "</b></li>";
    }).join("") + "</ul>";
  }
  function numeros(itens) {
    return '<dl class="numeros">' + itens.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("") + "</dl>";
  }
  function bloco(titulo, corpo) { return "<section><h2>" + titulo + "</h2>" + corpo + "</section>"; }

  // Gráfico de colunas ou de linha, desenhado na largura que há na tela.
  function grafico(pontos, linha, casas, titulo) {
    var W = Math.max(300, Math.min(1100, $("visao").clientWidth)), H = 260, e = 44, b = 24, topo = 8;
    var maior = Math.max.apply(null, pontos.map(function (p) { return p[1]; }).concat(1));
    var passo = Math.pow(10, Math.floor(Math.log10(maior / 3))); passo *= Math.ceil(maior / 3 / passo);
    var teto = passo * Math.ceil(maior / passo), s = "";
    var y = function (v) { return topo + (H - topo - b) * (1 - v / teto); };
    var larg = (W - e) / Math.max(pontos.length, 1), x = function (i) { return e + larg * (i + .5); };
    for (var v = 0; v <= teto + passo / 2; v += passo) {
      s += '<line x1="' + e + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (e - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + n(v, passo < 1 ? 1 : 0) + "</text>";
    }
    var cada = Math.ceil(pontos.length / (W / 60));
    pontos.forEach(function (p, i) {
      var dica = "<title>" + p[0] + ": " + n(p[1], casas) + "</title>";
      s += linha ? '<circle cx="' + x(i) + '" cy="' + y(p[1]) + '" r="4">' + dica + "</circle>"
        : '<rect x="' + (x(i) - larg * .4) + '" y="' + y(p[1]) + '" width="' + larg * .8 + '" height="' + (y(0) - y(p[1])) + '">' + dica + "</rect>";
      if (i % cada === 0) s += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + p[0] + "</text>";
    });
    if (linha) s += '<polyline points="' + pontos.map(function (p, i) { return x(i) + "," + y(p[1]); }).join(" ") + '"/>';
    return '<div class="grafico"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + titulo + '">' + s + "</svg></div>";
  }

  function porSemana(linhas) { return grupos(linhas, function (i) { return d.dias[L.d[i]][1]; }); }

  function gerencial(f) {
    var porDia = grupos(f, function (i) { return L.d[i]; }).map(function (g) { return [dia(d.dias[g[0]][0]), g[1].length]; });
    var porTransito = grupos(f, function (i) { return L.t[i]; }).map(function (g) { return [d.transito[g[0]], 100 * g[1].length / f.length]; });
    var cidade = grupos(f, function (i) { return L.c[i]; }).map(function (g) {
      return [d.cidades[g[0]]].concat(d.transito.map(function (_, t) { return n(g[1].filter(function (i) { return L.t[i] === t; }).length); }));
    });
    return bloco("Pedidos por dia", grafico(porDia, false, 0, "Pedidos por dia")) +
      '<div class="duas">' + bloco("Pedidos por condição de trânsito", barras(porTransito, 1, "%")) +
      bloco("Pedidos por cidade e trânsito", tabela(["Cidade"].concat(d.transito), cidade)) + "</div>";
  }

  function tatica(f) {
    var semanas = porSemana(f);
    return bloco("Pedidos por semana", grafico(semanas.map(function (g) { return [g[0], g[1].length]; }), true, 0, "Pedidos por semana")) +
      bloco("Pedidos por entregador, por semana", grafico(semanas.map(function (g) { return [g[0], g[1].length / unicos(g[1])]; }), true, 2, "Pedidos por entregador por semana")) +
      '<p class="nota">O eixo de baixo é o número da semana do ano.</p>';
  }

  function mediana(v) { v.sort(function (a, b) { return a - b; }); var m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
  function centros(f) {
    return grupos(f, function (i) { return L.c[i] * 10 + L.t[i]; }).map(function (g) {
      return { cidade: d.cidades[g[0] / 10 | 0], transito: d.transito[g[0] % 10],
        lat: mediana(g[1].map(function (i) { return L.la[i] / 1e5; })), lon: mediana(g[1].map(function (i) { return L.lo[i] / 1e5; })) };
    });
  }
  function geografica(f) {
    return bloco("Ponto central das entregas, por cidade e trânsito", '<div id="mapa"></div>' +
      tabela(["Cidade", "Trânsito", "Latitude", "Longitude"], centros(f).map(function (c) { return [c.cidade, c.transito, n(c.lat, 4), n(c.lon, 4)]; })));
  }

  // O mapa só é baixado quando alguém abre a visão geográfica. Sem ele, a tabela continua valendo.
  var leaflet;
  function carregarLeaflet() {
    if (leaflet) return leaflet;
    leaflet = new Promise(function (ok, erro) {
      var css = document.createElement("link"), js = document.createElement("script");
      css.rel = "stylesheet"; css.href = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"; css.integrity = "sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H"; css.crossOrigin = "";
      js.src = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"; js.integrity = "sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH"; js.crossOrigin = "";
      js.onload = ok; js.onerror = erro;
      document.head.append(css, js);
    });
    return leaflet;
  }
  function desenharMapa(f) {
    carregarLeaflet().then(function () {
      var alvo = $("mapa");
      if (!alvo) return;
      if (mapa) mapa.remove();
      var pontos = centros(f);
      mapa = window.L.map(alvo, { scrollWheelZoom: false });
      window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(mapa);
      pontos.forEach(function (c) { window.L.circleMarker([c.lat, c.lon], { radius: 7 }).bindPopup(c.cidade + ", " + c.transito).addTo(mapa); });
      if (pontos.length) mapa.fitBounds(pontos.map(function (c) { return [c.lat, c.lon]; }), { padding: [30, 30] });
      else mapa.setView([20, 78], 4);
    }, function () { var alvo = $("mapa"); if (alvo) alvo.hidden = true; });
  }

  function entregadores(f) {
    var extremo = function (campo, fn) { return n(f.reduce(function (a, i) { return fn(a, L[campo][i]); }, fn === Math.max ? -Infinity : Infinity)); };
    var porEntregador = grupos(f, function (i) { return L.e[i]; }).map(function (g) { return [d.entregadores[g[0]], n(media(g[1], nota), 2)]; });
    var notaPor = function (campo, nomes) {
      return grupos(f, function (i) { return L[campo][i]; }).map(function (g) {
        return [nomes[g[0]].replace("conditions ", ""), n(media(g[1], nota), 2), n(desvio(g[1], nota), 2)];
      });
    };
    var ranking = function (sentido) {
      var linhas = [];
      grupos(f, function (i) { return L.c[i]; }).forEach(function (c) {
        grupos(c[1], function (i) { return L.e[i]; }).map(function (g) { return [d.entregadores[g[0]], media(g[1], tempo)]; })
          .sort(function (a, b) { return sentido * (a[1] - b[1]); }).slice(0, 10)
          .forEach(function (x) { linhas.push([d.cidades[c[0]], x[0], n(x[1], 1)]); });
      });
      return tabela(["Cidade", "Entregador", "Minutos"], linhas);
    };
    return numeros([["Maior idade", extremo("a", Math.max)], ["Menor idade", extremo("a", Math.min)],
        ["Melhor condição de veículo", extremo("v", Math.max)], ["Pior condição de veículo", extremo("v", Math.min)]]) +
      '<div class="duas">' + bloco("Avaliação média por entregador", tabela(["Entregador", "Média"], porEntregador)) +
      "<div>" + bloco("Avaliação por trânsito", tabela(["Trânsito", "Média", "Desvio"], notaPor("t", d.transito))) +
      bloco("Avaliação por clima", tabela(["Clima", "Média", "Desvio"], notaPor("w", d.climas))) + "</div>" +
      bloco("Dez mais rápidos em cada cidade", ranking(1)) + bloco("Dez mais lentos em cada cidade", ranking(-1)) + "</div>";
  }

  function restaurantes(f) {
    var festa = function (v) { return f.filter(function (i) { return L.f[i] === v; }); };
    var porCidade = grupos(f, function (i) { return L.c[i]; });
    var cruzar = function (campo, nomes) {
      var linhas = [];
      porCidade.forEach(function (c) {
        grupos(c[1], function (i) { return L[campo][i]; }).forEach(function (g) {
          linhas.push([d.cidades[c[0]], nomes[g[0]], n(media(g[1], tempo), 1), n(desvio(g[1], tempo), 1)]);
        });
      });
      return linhas;
    };
    return numeros([["Entregadores", n(unicos(f))], ["Distância média", n(media(f, quilometros), 2) + " km"],
        ["Tempo médio em festival", n(media(festa(1), tempo), 1) + " min"], ["Desvio em festival", n(desvio(festa(1), tempo), 1)],
        ["Tempo médio sem festival", n(media(festa(0), tempo), 1) + " min"], ["Desvio sem festival", n(desvio(festa(0), tempo), 1)]]) +
      '<div class="duas">' +
      bloco("Tempo médio de entrega por cidade", barras(porCidade.map(function (g) { return [d.cidades[g[0]], media(g[1], tempo)]; }), 1, " min") +
        '<p class="nota">Desvio padrão: ' + porCidade.map(function (g) { return d.cidades[g[0]] + " " + n(desvio(g[1], tempo), 1); }).join("; ") + ".</p>") +
      bloco("Distância média por cidade", barras(porCidade.map(function (g) { return [d.cidades[g[0]], media(g[1], quilometros)]; }), 2, " km")) +
      bloco("Tempo por cidade e tipo de pedido", tabela(["Cidade", "Pedido", "Minutos", "Desvio"], cruzar("o", d.tipos))) +
      bloco("Tempo por cidade e trânsito", tabela(["Cidade", "Trânsito", "Minutos", "Desvio"], cruzar("t", d.transito))) + "</div>";
  }

  function filtrar() {
    var limite = +$("data").value, marcados = d.transito.map(function (_, t) { return $("t" + t).checked; }), f = [];
    for (var i = 0; i < L.d.length; i++) if (L.d[i] <= limite && marcados[L.t[i]]) f.push(i);
    return f;
  }

  function desenhar() {
    var f = filtrar(), limite = +$("data").value;
    $("data-texto").textContent = dia(d.dias[limite][0]);
    $("total").textContent = n(f.length) + " pedidos na seleção.";
    Array.prototype.forEach.call(document.querySelectorAll("[data-visao]"), function (b) { b.setAttribute("aria-selected", b.dataset.visao === visao); });
    var abas = visao !== "empresa" ? "" : '<div class="abas" role="tablist" aria-label="Recorte">' + Object.keys(ABAS).map(function (k) {
      return '<button type="button" role="tab" data-aba="' + k + '" aria-selected="' + (k === aba) + '">' + ABAS[k] + "</button>";
    }).join("") + "</div>";
    if (mapa) { mapa.remove(); mapa = null; }
    if (!f.length) { $("visao").innerHTML = abas + '<p class="nota">Nenhum pedido com esses filtros. Avance a data ou marque outra condição de trânsito.</p>'; return; }
    var tela = visao === "empresa" ? { gerencial: gerencial, tatica: tatica, geografica: geografica }[aba] : visao === "entregadores" ? entregadores : restaurantes;
    $("visao").innerHTML = abas;
    $("visao").insertAdjacentHTML("beforeend", tela(f));
    if (visao === "empresa" && aba === "geografica") desenharMapa(f);
  }

  function montar(dados) {
    d = dados; L = d.linhas;
    $("data").min = 0; $("data").max = $("data").value = d.dias.length - 1;
    $("transito").innerHTML = d.transito.map(function (t, i) { return '<label><input type="checkbox" id="t' + i + '" checked>' + t + "</label>"; }).join("");
    var espera;
    document.querySelector(".filtros").addEventListener("input", function () { clearTimeout(espera); espera = setTimeout(desenhar, 80); });
    document.querySelector(".painel").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-visao],[data-aba]");
      if (!b) return;
      if (b.dataset.visao) visao = b.dataset.visao; else aba = b.dataset.aba;
      desenhar();
    });
    var largura = innerWidth;
    addEventListener("resize", function () { if (innerWidth !== largura) { largura = innerWidth; desenhar(); } });
    $("estado").hidden = true;
    $("conteudo").hidden = false;
    desenhar();
  }

  fetch("dados.json").then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(montar).catch(function () {
    $("estado").textContent = "Não foi possível carregar os pedidos. Recarregue a página para tentar de novo.";
  });
})();
