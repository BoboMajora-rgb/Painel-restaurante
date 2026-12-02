"""
graficos.py — Gráficos Plotly para o endpoint /api/graficos/{nome}
Cada função retorna um dicionário com 'data' e 'layout' prontos para o plotly.js.
"""
import json
import plotly.graph_objects as go
from analise import resumo_vendas, vendas_por_unidade, ranking_clientes, taxa_de_entrega_arrecadada


def _aplicar_estilo_clean(fig, yaxis_title=None, xaxis_title=None, max_y=None):
    """Aplica estilo visual minimalista e adaptável aos temas claro e escuro."""
    fig.update_traces(
        marker_line_width=0,
        textfont=dict(size=12),
        cliponaxis=False,
    )
    yaxis_cfg = dict(
        tickprefix="R$ ",
        gridcolor="rgba(148, 163, 184, 0.14)",
        gridwidth=1,
        zeroline=False,
        showline=False,
        tickfont=dict(size=10),
    )
    if max_y and max_y > 0:
        yaxis_cfg["range"] = [0, round(max_y * 1.2, 2)]

    fig.update_layout(
        template="none",
        margin=dict(l=58, r=14, t=22, b=30),
        bargap=0.48,
        font=dict(family="Plus Jakarta Sans, Inter, system-ui, sans-serif", size=11, color="#64748b"),
        xaxis=dict(
            title=xaxis_title,
            showgrid=False,
            zeroline=False,
            showline=False,
            tickfont=dict(size=11),
        ),
        yaxis=yaxis_cfg,
        plot_bgcolor="rgba(0,0,0,0)",
        paper_bgcolor="rgba(0,0,0,0)",
        hoverlabel=dict(
            bgcolor="#0f172a",
            bordercolor="#334155",
            font=dict(color="#f8fafc", size=12),
        ),
    )
    return json.loads(fig.to_json())


def faturamento_por_unidade():
    """Monta um gráfico de barras com o faturamento de cada unidade usando Plotly."""
    dados = vendas_por_unidade()

    # Garante listas nativas do Python (converte com .tolist() se vier do Pandas/NumPy)
    unidades_raw = [u["unidade"] for u in dados]
    valores_raw = [u["faturamento"] for u in dados]
    unidades = unidades_raw.tolist() if hasattr(unidades_raw, "tolist") else list(unidades_raw)
    valores = valores_raw.tolist() if hasattr(valores_raw, "tolist") else list(valores_raw)

    fig = go.Figure(
        data=[
            go.Bar(
                x=unidades,
                y=valores,
                width=0.5,
                marker_color="#3b82f6",
                text=[f"R$ {v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".") for v in valores],
                textposition="outside",
                hovertemplate="%{x}<br><b>%{text}</b><extra></extra>",
            )
        ]
    )

    return _aplicar_estilo_clean(fig, yaxis_title="Faturamento (R$)", max_y=max(valores) if valores else 0)


def grafico_top_clientes():
    """Monta um gráfico horizontal com os top 10 clientes por gasto."""
    ranking = ranking_clientes(top=10)
    nomes = [r["nome"] for r in ranking]
    gastos = [r["gasto_total"] for r in ranking]

    fig = go.Figure(
        data=[
            go.Bar(
                orientation="h",
                x=gastos[::-1],
                y=nomes[::-1],
                marker_color="#0030D6",
            )
        ]
    )
    fig.update_layout(
        title="Top 10 Clientes por Gasto",
        xaxis_title="Total Gasto (R$)",
        plot_bgcolor="rgba(0,0,0,0)",
        paper_bgcolor="rgba(0,0,0,0)",
    )
    return json.loads(fig.to_json())


def grafico_resumo_tipos():
    """Monta um gráfico de rosca com o faturamento por tipo de pedido."""
    resumo = resumo_vendas()
    por_tipo = resumo.get("por_tipo", {})

    fig = go.Figure(
        data=[
            go.Pie(
                labels=list(por_tipo.keys()),
                values=list(por_tipo.values()),
                hole=0.4,
            )
        ]
    )
    fig.update_layout(
        title="Faturamento por Tipo de Pedido",
        plot_bgcolor="rgba(0,0,0,0)",
        paper_bgcolor="rgba(0,0,0,0)",
    )
    return json.loads(fig.to_json())


def grafico_taxas_arrecadadas():
    """Monta um gráfico de barras comparando o total arrecadado em taxa de entrega e taxa de serviço."""
    dados = taxa_de_entrega_arrecadada()
    categorias = ["Taxa de Entrega (Delivery)", "Taxa de Serviço (Mesa)"]
    valores = [
        float(dados.get("taxa_entrega_total", 0.0)),
        float(dados.get("taxa_servico_total", 0.0)),
    ]

    fig = go.Figure(
        data=[
            go.Bar(
                x=categorias,
                y=valores,
                width=0.42,
                marker_color=["#0ea5e9", "#f59e0b"],
                text=[f"R$ {v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".") for v in valores],
                textposition="outside",
                hovertemplate="%{x}<br><b>%{text}</b><extra></extra>",
            )
        ]
    )
    return _aplicar_estilo_clean(fig, yaxis_title="Valor Arrecadado (R$)", max_y=max(valores) if valores else 0)


# Dicionário que mapeia nome -> função geradora
GRAFICOS = {
    "faturamento-unidade": faturamento_por_unidade,
    "faturamento_unidade": faturamento_por_unidade,
    "top_clientes": grafico_top_clientes,
    "tipos_pedido": grafico_resumo_tipos,
    "taxas": grafico_taxas_arrecadadas,
}
