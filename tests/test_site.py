import json
import re
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PAGINAS = [RAIZ / "index.html", *(RAIZ / "projetos" / f"{n}.html"
           for n in ("pipeline-banco-central", "hub-gestao", "sentimento", "midia-paga"))]


def ler(caminho):
    return caminho.read_text(encoding="utf-8")


def texto_visivel(html):
    return re.sub(r"<(script|style)[^>]*>.*?</\1>|<!--.*?-->|<[^>]+>", " ", html, flags=re.S)


class Regras(unittest.TestCase):
    def test_paginas_existem(self):
        for p in PAGINAS:
            self.assertTrue(p.is_file(), p)

    def test_sem_travessao(self):
        for p in PAGINAS:
            self.assertNotRegex(texto_visivel(ler(p)), "[\u2014\u2013]| -- ", p.name)

    def test_sem_contato_privado_nem_rastreio(self):
        for p in PAGINAS:
            html = ler(p)
            html = re.sub(r'href="mailto:[^"]+"', "", html)  # o link de contato foi pedido
            self.assertNotRegex(html, r"[\w.]+@[\w-]+\.\w+|\(\d{2}\)\s?9?\d{4}-?\d{4}")
            self.assertNotRegex(html, r"googletagmanager|google-analytics|<form")

    def test_nada_carregado_de_fora(self):
        for p in PAGINAS:
            self.assertNotRegex(ler(p), r'<(script|img|iframe)[^>]+src="https?:|<link[^>]+href="https?:', p.name)

    def test_links_internos_resolvem(self):
        for p in PAGINAS:
            # caminho que começa com / é outro repositório, publicado no mesmo domínio
            for alvo in re.findall(r'(?:href|src)="(?!https?:|data:|mailto:|#|/)([^"#?]+)', ler(p)):
                self.assertTrue((p.parent / alvo).resolve().exists(), f"{p.name}: {alvo}")

    def test_inicio(self):
        html = ler(RAIZ / "index.html")
        for ancora in ("projetos", "trajetoria", "contato"):
            self.assertIn(f'id="{ancora}"', html)
        self.assertIn('class="btn btn-gh" href="https://github.com/DeiksonCamargo"', html)
        self.assertIn('class="btn btn-li" href="https://www.linkedin.com/in/deikson-camargo/"', html)
        self.assertNotIn('class="stats"', html)
        self.assertEqual(re.findall(r'class="linha[^"]*" href="([^"]+)"', html),
                         ["projetos/pipeline-banco-central.html",
                          "projetos/hub-gestao.html",
                          "projetos/sentimento.html",
                          "projetos/midia-paga.html",
                          "projetos/classificacao.html"])

    def test_ordem_das_secoes(self):
        html = ler(RAIZ / "index.html")
        ids = re.findall(r'<(?:header|section)[^>]*\bid="([\w-]+)"', html)
        self.assertEqual(ids, ["topo", "sobre", "projetos", "habilidades", "trajetoria", "contato"])

    def test_miniatura_em_cada_projeto(self):
        html = ler(RAIZ / "index.html")
        minis = re.findall(r'<img class="mini" src="(img/mini-[\w-]+\.webp)\?v=3"', html)
        self.assertEqual(len(minis), 5)
        for caminho in minis:
            self.assertLess((RAIZ / caminho).stat().st_size, 60_000, caminho)

    def test_trajetoria(self):
        html = ler(RAIZ / "index.html")
        colunas = re.findall(r'<div class="coluna">.*?</ol>', html, flags=re.S)
        self.assertEqual(len(colunas), 2)
        for coluna, total, primeiros in zip(colunas, (6, 8), (
                ["Analista Business", "Analista comercial e de dados"],
                ["MBA em Data Science, IA e Analytics", "Formação Engenheiro de IA"])):
            itens = re.findall(r'<li( class="extra")?>.*?<h4>(.*?)</h4>', coluna, flags=re.S)
            self.assertEqual(len(itens), total)
            self.assertEqual([t for extra, t in itens if not extra], primeiros)
        self.assertIn("Registro em carteira como mecânico", html)
        self.assertIn("DascIA Academy, com Anwar Hermuche", html)
        self.assertIn("Mai/2025 até hoje", html)
        self.assertNotIn("vitalício", html)
        self.assertNotIn("Em andamento, com", html)

    def test_projetos(self):
        links = {
            "pipeline-banco-central": ["https://github.com/DeiksonCamargo/pipeline-banco-central", "/pipeline-banco-central/", "/pipeline-banco-central/docs/"],
            "hub-gestao": ["https://github.com/DeiksonCamargo/hub-gestao",
                                      "/hub-gestao/", "/hub-gestao/dbt/"],
            "sentimento": ["https://github.com/DeiksonCamargo/rag-sentimento-atendimento"],
            "classificacao": ["https://github.com/DeiksonCamargo/classificacao-avaliacoes-produtos",
                              "/classificacao-avaliacoes-produtos/"],
            "midia-paga": ["https://lookerstudio.google.com/s/lJK9ZKPk3Sw"],
        }
        for nome, esperados in links.items():
            html = ler(RAIZ / "projetos" / f"{nome}.html")
            for url in esperados:
                self.assertIn(f'href="{url}"', html)
            self.assertIn('<div class="texto">', html)
            self.assertNotIn("<dt>", html)
            self.assertIn('href="../index.html#projetos"', html)

    def test_estilo_completo(self):
        css = ler(RAIZ / "css" / "site.css")
        for nome in re.findall(r"animation:\s*([a-z][\w-]*)", css):
            if nome != "none":
                self.assertIn(f"@keyframes {nome}", css)
        self.assertRegex(css, r"\.row-body>div\{overflow:hidden")

    def test_avisa_dados_de_curso(self):
        self.assertIn("dados de curso", ler(RAIZ / "projetos" / "midia-paga.html"))

    def test_avisa_dados_ficticios(self):
        self.assertIn("dados fictícios", ler(RAIZ / "projetos" / "hub-gestao.html"))
        self.assertIn("Hub de Gestão de Tarefas", ler(RAIZ / "index.html"))
        self.assertNotIn("contábil", ler(RAIZ / "index.html"))

    def test_fontes_locais(self):
        css = ler(RAIZ / "css" / "site.css")
        arquivos = re.findall(r'url\("\.\./fonts/([^"]+\.woff2)"\)', css)
        self.assertEqual(len(arquivos), 2)
        for nome in arquivos:
            self.assertEqual((RAIZ / "fonts" / nome).read_bytes()[:4], b"wOF2", nome)
        for licenca in ("OFL-Archivo.txt", "OFL-Newsreader.txt"):
            self.assertIn("SIL OPEN FONT LICENSE", ler(RAIZ / "fonts" / licenca))
        self.assertNotIn("fonts.googleapis", css)

    def test_fotos(self):
        html = ler(RAIZ / "index.html")
        self.assertNotIn("deikson-evento", html)
        self.assertFalse((RAIZ / "img" / "deikson-evento.jpg").exists())
        for nome, altura in (("deikson.jpg", 900),):
            tag = re.search(rf'<img src="img/{nome}"[^>]*>', html)
            self.assertIsNotNone(tag, nome)
            for atributo in ("alt=", 'width="720"', f'height="{altura}"'):
                self.assertIn(atributo, tag[0])
            dados = (RAIZ / "img" / nome).read_bytes()
            self.assertEqual(dados[:2], b"\xff\xd8", nome)
            self.assertNotIn(b"Exif", dados, nome)
            self.assertLess(len(dados), 200_000, nome)

    def test_midia_vai_direto_ao_painel(self):
        html = ler(RAIZ / "projetos" / "midia-paga.html")
        self.assertNotIn("datascienceportfol", html)
        for trecho in ("73,2 milhões", "383,3 mil", "3,9 mil", "0,86%"):
            self.assertIn(trecho, html)
        self.assertNotIn("MyFitnessPal", html)

    def test_sentimento_mostra_resultado_e_limites(self):
        html = ler(RAIZ / "projetos" / "sentimento.html")
        for trecho in ("9 de 9", "9 dos 17", "gabarito foi feito por IA", "sintéticas", "Apache 2.0", "Alerta a mais"):
            self.assertIn(trecho, html)
        self.assertEqual(html.count('class="ciclo"'), html.count('aria-controls="ciclo-'))

    def test_icone(self):
        dados = (RAIZ / "img" / "icone.png").read_bytes()
        self.assertEqual(dados[:8], b"\x89PNG\r\n\x1a\n")
        self.assertEqual((int.from_bytes(dados[16:20], "big"), int.from_bytes(dados[20:24], "big")), (180, 180))
        for pagina in [RAIZ / "index.html", *(RAIZ / "projetos").glob("*.html")]:
            html = ler(pagina)
            prefixo = "" if pagina.name == "index.html" else "../"
            self.assertIn(f'<link rel="icon" type="image/png" href="{prefixo}img/icone.png">', html, pagina.name)

    def test_curry_fora_do_portfolio(self):
        for caminho in ("projetos/curry-company.html", "paineis/curry", "img/desenho-curry-company.webp"):
            self.assertFalse((RAIZ / caminho).exists(), caminho)
        for p in [*PAGINAS, RAIZ / "404.html", RAIZ / "README.md", *(RAIZ / "projetos").glob("*.html")]:
            self.assertNotRegex(ler(p), "(?i)curry", p.name)

    def test_apresentacao(self):
        html = ler(RAIZ / "index.html")
        self.assertIn(">Analista Business. <span>Uso dados, dataviz, automação e IA para apoiar", html)
        self.assertNotIn('class="lead', html)
        self.assertNotIn("Taleb", html)
        self.assertEqual(html.count("Deikson Camargo, Analista Business. Dados + IA"), 2)

    def test_desenho_em_cada_projeto(self):
        desenhos = {
            "pipeline-banco-central": "pipeline",
            "hub-gestao": "hub-de-gestao",
            "sentimento": "sentimento",
            "classificacao": "classificacao",
            "midia-paga": "midia-paga",
        }
        for pagina, nome in desenhos.items():
            with self.subTest(pagina=pagina):
                html = ler(RAIZ / "projetos" / f"{pagina}.html")
                tag = re.search(rf'<img src="\.\./img/desenho-{nome}\.webp\?v=\d+"[^>]*>', html)
                self.assertIsNotNone(tag)
                for atributo in ('width="2560"', 'height="1235"', 'loading="lazy"'):
                    self.assertIn(atributo, tag[0])
                self.assertGreater(len(re.search(r'alt="([^"]*)"', tag[0])[1]), 80)
                self.assertRegex(html, rf'href="\.\./img/desenho-{nome}\.webp\?v=\d+"')
                dados = (RAIZ / "img" / f"desenho-{nome}.webp").read_bytes()
                self.assertEqual((dados[:4], dados[8:12]), (b"RIFF", b"WEBP"))
                self.assertEqual([int.from_bytes(dados[i:i + 2], "little") for i in (26, 28)], [2560, 1235])
                self.assertLess(len(dados), 250_000)
        self.assertRegex(ler(RAIZ / "css" / "site.css"), r"\.desenho-rolo\{overflow-x:auto")


if __name__ == "__main__":
    unittest.main()
