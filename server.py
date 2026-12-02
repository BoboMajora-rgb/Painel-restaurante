"""
Servidor Backend para o Frontend Bistrô NeoGourmet / Gestão de Restaurante e Clientes
Conecta a interface web diretamente aos métodos e regras de negócio definidos em metodos.py
e integra as bases de clientes (clientes.json) e pedidos (pedidos.json).
"""
import os
import json
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from typing import Optional

# Importando os métodos e regras de negócio já existentes
from metodos import (
    carregar_clientes,
    adicionar_cliente,
    atualizar_cliente_dados,
    excluir_cliente_por_cpf,
    busca_cpf
)
from validarCPF import validar_cpf
from graficos import GRAFICOS

# Importando as funções de análise estatística do analise.py
from analise import resumo_vendas, vendas_por_unidade, ranking_clientes, taxa_de_entrega_arrecadada

ARQUIVO_PEDIDOS = "pedidos.json"

def carregar_pedidos():
    if os.path.exists(ARQUIVO_PEDIDOS):
        with open(ARQUIVO_PEDIDOS, "r", encoding="utf-8") as f:
            return json.load(f)
    return []

app = FastAPI(
    title="NeoGourmet API - Gestão de Restaurante & Clientes",
    description="API RESTful integrada ao metodos.py, clientes.json e pedidos.json",
    version="2.0.0"
)

# Habilitando CORS para permitir requisições de qualquer origem local
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modelos Pydantic para validação das requisições
class ClienteCreate(BaseModel):
    nome: str = Field(..., min_length=2, description="Nome do cliente")
    cpf: str = Field(..., description="CPF válido com 11 dígitos")
    telefone: str = Field(..., min_length=8, description="Telefone com DDD")
    bairro: str = Field(..., min_length=2, description="Bairro do cliente")
    aceita_promocoes: bool = Field(default=False, description="Preferência de marketing")
    fonte: Optional[str] = Field(default="salão", description="Origem do cadastro")

class ClienteUpdate(BaseModel):
    nome: Optional[str] = None
    telefone: Optional[str] = None
    bairro: Optional[str] = None
    aceita_promocoes: Optional[bool] = None
    fonte: Optional[str] = None


@app.get("/api/clientes")
def listar_todos():
    """Retorna a lista completa de clientes cadastrados."""
    return carregar_clientes()


@app.get("/api/clientes/{cpf}")
def obter_cliente(cpf: str):
    """Busca um cliente específico pelo CPF."""
    cliente = busca_cpf(cpf)
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return cliente


@app.post("/api/clientes", status_code=201)
def criar_novo_cliente(dados: ClienteCreate):
    """Cadastra um novo cliente executando a validação de CPF e gravação em disco."""
    try:
        cliente_criado = adicionar_cliente(
            nome=dados.nome,
            cpf=dados.cpf,
            telefone=dados.telefone,
            bairro=dados.bairro,
            aceita_promocoes=dados.aceita_promocoes,
            fonte=dados.fonte or "salão"
        )
        return cliente_criado
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno ao cadastrar cliente: {str(e)}")


@app.put("/api/clientes/{cpf}")
def atualizar_dados_cliente(cpf: str, dados: ClienteUpdate):
    """Atualiza as informações de um cliente existente."""
    payload = dados.model_dump(exclude_unset=True)
    cliente_atualizado = atualizar_cliente_dados(cpf, payload)
    if not cliente_atualizado:
        raise HTTPException(status_code=404, detail="Cliente não encontrado para atualização")
    return cliente_atualizado


@app.delete("/api/clientes/{cpf}")
def remover_cliente(cpf: str):
    """Remove um cliente do sistema pelo CPF."""
    cliente_removido = excluir_cliente_por_cpf(cpf)
    if not cliente_removido:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return {"mensagem": "Cliente removido com sucesso", "cliente": cliente_removido}


@app.post("/api/clientes/sincronizar")
def sincronizar_base_clientes(lista: list):
    """Recebe a lista completa de clientes e salva diretamente no arquivo clientes.json."""
    caminho = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clientes.json")
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump(lista, f, ensure_ascii=False, indent=2)
    return {"mensagem": "Arquivo clientes.json sincronizado com sucesso no disco!", "total": len(lista)}


@app.get("/api/pedidos")
def listar_todos_pedidos():
    """Retorna a lista completa de pedidos cadastrados."""
    return carregar_pedidos()


@app.get("/api/pedidos/cliente/{cpf}")
def obter_pedidos_cliente(cpf: str):
    """Retorna a lista de pedidos de um cliente específico pelo CPF."""
    cpf_limpo = "".join(c for c in cpf if c.isdigit())
    pedidos = carregar_pedidos()
    pedidos_cliente = [
        p for p in pedidos
        if "".join(c for c in str(p.get("cpf_cliente", "")) if c.isdigit()) == cpf_limpo
    ]
    return pedidos_cliente


@app.get("/api/estatisticas")
def obter_estatisticas():
    """Retorna métricas consolidadas para os dados de resumo do restaurante e clientes."""
    clientes = carregar_clientes()
    pedidos = carregar_pedidos()

    total_clientes = len(clientes)
    total_pedidos = len(pedidos)
    faturamento_total = round(sum(float(p.get("total", 0.0)) for p in pedidos), 2)
    ticket_medio = round(faturamento_total / total_pedidos, 2) if total_pedidos > 0 else 0.0

    promocoes = sum(1 for c in clientes if c.get("aceita_promocoes") is True)
    taxa_promocoes = round((promocoes / total_clientes * 100), 1) if total_clientes > 0 else 0

    bairros = list(set(c.get("bairro", "").strip() for c in clientes if c.get("bairro")))

    # Distribuição por tipo de pedido
    tipos_pedidos = {}
    for p in pedidos:
        t = p.get("tipo", "outros").strip().lower()
        tipos_pedidos[t] = tipos_pedidos.get(t, 0) + 1

    # Distribuição por unidade
    unidades = {}
    for p in pedidos:
        u = p.get("unidade", "Outros").strip()
        unidades[u] = unidades.get(u, 0) + 1

    # Top itens mais pedidos
    itens_contagem = {}
    itens_faturamento = {}
    for p in pedidos:
        for item in p.get("itens", []):
            nome_item = item.get("item", "").strip()
            qtd = int(item.get("quantidade", 1))
            pu = float(item.get("preco_unitario", 0.0))
            itens_contagem[nome_item] = itens_contagem.get(nome_item, 0) + qtd
            itens_faturamento[nome_item] = itens_faturamento.get(nome_item, 0.0) + (qtd * pu)

    top_itens = [
        {"item": k, "quantidade": v, "faturamento": round(itens_faturamento.get(k, 0.0), 2)}
        for k, v in sorted(itens_contagem.items(), key=lambda x: x[1], reverse=True)[:5]
    ]

    # Distribuição de clientes por bairro
    distribuicao_bairros = {}
    for c in clientes:
        b = c.get("bairro", "").strip()
        if b:
            distribuicao_bairros[b] = distribuicao_bairros.get(b, 0) + 1

    return {
        "total_clientes": total_clientes,
        "total_pedidos": total_pedidos,
        "faturamento_total": faturamento_total,
        "ticket_medio": ticket_medio,
        "tipos_pedidos": tipos_pedidos,
        "unidades": unidades,
        "top_itens": top_itens,
        "aceitam_promocoes": promocoes,
        "taxa_promocoes": taxa_promocoes,
        "total_bairros": len(bairros),
        "distribuicao_bairros": distribuicao_bairros
    }


@app.get("/api/graficos/{nome}")
def obter_grafico(nome: str):
    """Devolve um gráfico Plotly (data + layout) gerado com Pandas/NumPy, pronto para o plotly.js."""
    gerar = GRAFICOS.get(nome)
    if gerar is None:
        raise HTTPException(status_code=404, detail=f"Gráfico '{nome}' não existe. Opções: {list(GRAFICOS)}")
    return gerar()


# --- Novas rotas de análise de vendas (usando analise.py) ---

@app.get("/api/vendas/resumo")
def obter_resumo_vendas():
    """Devolve os números gerais das vendas (total vendido, pedidos, ticket médio, etc.)."""
    # Chama a função do analise.py que calcula o resumo com Pandas e NumPy
    return resumo_vendas()


@app.get("/api/vendas/unidades")
def obter_vendas_por_unidade():
    """Devolve o faturamento, quantidade de pedidos e ticket médio de cada unidade."""
    # Chama a função do analise.py que agrupa os pedidos por unidade
    return vendas_por_unidade()


@app.get("/api/vendas/ranking")
def obter_ranking_clientes():
    """Devolve a lista dos clientes que mais gastaram no restaurante."""
    # Chama a função do analise.py que cruza pedidos e clientes para montar o ranking
    return ranking_clientes()


@app.get("/api/vendas/taxas")
def obter_taxas_arrecadadas():
    """Devolve o total arrecadado em taxa de entrega, taxa de serviço e quantos pedidos tiveram entrega grátis."""
    return taxa_de_entrega_arrecadada()


# Rota raiz servindo a página principal do frontend
@app.get("/")
def index():
    return FileResponse("index.html")

@app.get("/app.js")
def get_app_js():
    return FileResponse("app.js", media_type="application/javascript")

@app.get("/clientes.json")
def get_clientes_json():
    return FileResponse("clientes.json", media_type="application/json")

@app.get("/pedidos.json")
def get_pedidos_json():
    return FileResponse("pedidos.json", media_type="application/json")


# Servindo arquivos estáticos caso estejam no diretório corrente
app.mount("/static", StaticFiles(directory="."), name="static")


if __name__ == "__main__":
    print("===============================================================")
    print("🚀 Bistrô NeoGourmet Dashboard Server iniciado!")
    print("🌐 Acesse no seu navegador: http://localhost:8000")
    print("📄 Documentação da API Swagger: http://localhost:8000/docs")
    print("===============================================================")
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
