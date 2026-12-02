"""
Análises estatísticas com Pandas e NumPy sobre clientes.json e pedidos.json.
Cada função devolve dicionários/listas com tipos nativos do Python,
prontos para serem convertidos em JSON pela API.
"""
import json
import os

import numpy as np
import pandas as pd

PASTA = os.path.dirname(os.path.abspath(__file__))


def carregar_pedidos():
    """Lê pedidos.json e devolve um DataFrame com a data convertida."""
    with open(os.path.join(PASTA, "pedidos.json"), encoding="utf-8") as f:
        df = pd.DataFrame(json.load(f))
    df["data_hora"] = pd.to_datetime(df["data_hora"], format="%d/%m/%Y %H:%M:%S")
    return df


def resumo_vendas():
    """KPIs gerais: total vendido, nº de pedidos, ticket médio e estatísticas do valor dos pedidos."""
    df = carregar_pedidos()
    if df.empty:
        return {"total_vendido": 0, "pedidos": 0, "ticket_medio": 0}

    totais = df["total"].to_numpy()
    return {
        "total_vendido": round(float(totais.sum()), 2),
        "pedidos": int(len(df)),
        "ticket_medio": round(float(np.mean(totais)), 2),
        "mediana": round(float(np.median(totais)), 2),
        "desvio_padrao": round(float(np.std(totais)), 2),
        "p90": round(float(np.percentile(totais, 90)), 2),
        "por_tipo": {k: round(float(v), 2) for k, v in df.groupby("tipo")["total"].sum().items()},
    }


def vendas_por_unidade():
    """Faturamento, pedidos e ticket médio de cada unidade, da que mais vende para a que menos vende."""
    df = carregar_pedidos()
    if df.empty:
        return []
    tabela = (
        df.groupby("unidade")["total"]
        .agg(faturamento="sum", pedidos="count", ticket_medio="mean")
        .round(2)
        .sort_values("faturamento", ascending=False)
        .reset_index()
    )
    return [
        {
            "unidade": r.unidade,
            "faturamento": float(r.faturamento),
            "pedidos": int(r.pedidos),
            "ticket_medio": float(r.ticket_medio),
        }
        for r in tabela.itertuples()
    ]


def ranking_clientes(limite_vip=2000, top=10):
    """Top clientes por gasto total. Quem passa de `limite_vip` reais é VIP (np.where).
    
    Tenta carregar 'clientes .json' (arquivo principal com 60+ clientes).
    Se não existir, tenta 'clientes.json' como fallback.
    Normaliza o CPF removendo pontos e traço para o merge funcionar.
    """
    pedidos = carregar_pedidos()
    if pedidos.empty:
        return []

    # Tenta carregar o arquivo com espaço no nome (fonte principal)
    for nome_arquivo in ["clientes .json", "clientes.json"]:
        caminho = os.path.join(PASTA, nome_arquivo)
        if os.path.exists(caminho):
            with open(caminho, encoding="utf-8") as f:
                clientes = pd.DataFrame(json.load(f))
            break
    else:
        return []

    # Normaliza CPF: remove pontos e traço → apenas 11 dígitos
    clientes["cpf"] = clientes["cpf"].astype(str).str.replace(r"[\.\-]", "", regex=True)

    gasto = pedidos.groupby("cpf_cliente")["total"].agg(gasto_total="sum", pedidos="count").reset_index()
    df = gasto.merge(clientes[["cpf", "nome", "bairro"]], left_on="cpf_cliente", right_on="cpf", how="left")
    df["nivel"] = np.where(df["gasto_total"] > limite_vip, "VIP", "Regular")
    df["gasto_total"] = df["gasto_total"].round(2)
    # Clientes sem cadastro recebem nome genérico
    df["nome"] = df["nome"].fillna("(sem cadastro)")
    df["bairro"] = df["bairro"].fillna("—")

    colunas = ["nome", "bairro", "pedidos", "gasto_total", "nivel"]
    return df.sort_values("gasto_total", ascending=False).head(top)[colunas].to_dict("records")


def taxa_de_entrega_arrecadada():
    """Calcula quanto entrou de taxa de entrega (delivery) e de serviço (mesa), e quantos pedidos tiveram entrega grátis."""
    df = carregar_pedidos()
    if df.empty:
        return {
            "taxa_entrega_total": 0.0,
            "taxa_servico_total": 0.0,
            "total_taxas": 0.0,
            "pedidos_delivery": 0,
            "entrega_gratis": 0,
        }

    tipo = df["tipo"].fillna("").str.lower()
    taxa = pd.to_numeric(df["taxa"], errors="coerce").fillna(0.0)

    taxa_entrega = np.where(tipo == "delivery", taxa, 0.0)
    taxa_servico = np.where(tipo == "mesa", taxa, 0.0)
    gratis_delivery = np.where((tipo == "delivery") & (taxa == 0), 1, 0)
    eh_delivery = np.where(tipo == "delivery", 1, 0)

    return {
        "taxa_entrega_total": round(float(taxa_entrega.sum()), 2),
        "taxa_servico_total": round(float(taxa_servico.sum()), 2),
        "total_taxas": round(float(taxa.sum()), 2),
        "pedidos_delivery": int(eh_delivery.sum()),
        "entrega_gratis": int(gratis_delivery.sum()),
    }


if __name__ == "__main__":
    print(json.dumps(resumo_vendas(), ensure_ascii=False, indent=2))
    print(json.dumps(vendas_por_unidade(), ensure_ascii=False, indent=2))
    print(json.dumps(ranking_clientes(), ensure_ascii=False, indent=2, default=int))
    print(json.dumps(taxa_de_entrega_arrecadada(), ensure_ascii=False, indent=2))
