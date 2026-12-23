"""Gera dados.json a partir de dataset/train.csv, com a mesma limpeza do painel original.

Uso: python paineis/curry/gerar.py
"""
import csv
import json
from datetime import datetime
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

AQUI = Path(__file__).parent
TRANSITO = ["Low", "Medium", "High", "Jam"]


def distancia(a, b, c, d):
    """Haversine em km, com o mesmo raio da biblioteca usada no original."""
    a, b, c, d = map(radians, (a, b, c, d))
    return 2 * 6371.0088 * asin(sqrt(sin((c - a) / 2) ** 2 + cos(a) * cos(c) * sin((d - b) / 2) ** 2))


def ler():
    with open(AQUI / "dataset" / "train.csv", encoding="utf-8", newline="") as f:
        for bruto in csv.DictReader(f):
            r = {k: v.strip() for k, v in bruto.items()}
            if "NaN" in (r["Delivery_person_Age"], r["multiple_deliveries"], r["City"], r["Festival"],
                         r["Road_traffic_density"]):
                continue
            yield r


def main():
    linhas = list(ler())
    dia = lambda r: datetime.strptime(r["Order_Date"], "%d-%m-%Y")
    dias = sorted({dia(r) for r in linhas})
    listas = {nome: sorted({r[campo] for r in linhas}) for nome, campo in (
        ("cidades", "City"), ("climas", "Weatherconditions"), ("tipos", "Type_of_order"),
        ("entregadores", "Delivery_person_ID"))}
    pos = {nome: {v: i for i, v in enumerate(lista)} for nome, lista in listas.items()}
    pos_dia = {d: i for i, d in enumerate(dias)}
    colunas = {k: [] for k in "d t c w o f e a r v m k la lo".split()}
    for r in linhas:
        lat, lon = float(r["Delivery_location_latitude"]), float(r["Delivery_location_longitude"])
        nota = r["Delivery_person_Ratings"]
        for k, v in zip(colunas, (
                pos_dia[dia(r)], TRANSITO.index(r["Road_traffic_density"]), pos["cidades"][r["City"]],
                pos["climas"][r["Weatherconditions"]], pos["tipos"][r["Type_of_order"]],
                int(r["Festival"] == "Yes"), pos["entregadores"][r["Delivery_person_ID"]],
                int(r["Delivery_person_Age"]), -1 if nota == "NaN" else round(float(nota) * 10),
                int(r["Vehicle_condition"]), int(r["Time_taken(min)"].split()[-1]),
                round(distancia(float(r["Restaurant_latitude"]), float(r["Restaurant_longitude"]), lat, lon) * 100),
                round(lat * 1e5), round(lon * 1e5))):
            colunas[k].append(v)
    saida = {"dias": [[d.strftime("%Y-%m-%d"), int(d.strftime("%U"))] for d in dias],
             "transito": TRANSITO, **listas, "linhas": colunas}
    (AQUI / "dados.json").write_text(json.dumps(saida, separators=(",", ":")), encoding="utf-8")
    print(len(linhas), "pedidos")


if __name__ == "__main__":
    main()
