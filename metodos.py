import json # lib para trabalhar com arquivos .json
import os #lib para utilizar funções do sistema operacional 
from datetime import datetime #lib para tratar datas / hora 
from validarCPF import validar_cpf

# constante GLOBAL (pode ser acessado em qualquer ponto do código)
ARQUIVO = "clientes.json"

def carregar_clientes():
    # Verifica se o caminho para o arquivo existe
    if os.path.exists(ARQUIVO):
        # Abre o arquivo e carrega as informações que existem nele
        with open(ARQUIVO, "r", encoding="utf-8") as arquivo:
            return json.load(arquivo) # devolve a lista de clientes carregada
    return [] # devolve uma lista vazia

def gravar_cliente(cliente):
    # Carregando na variável a lista de clientes que existe no arquivo (se existir)
    listaDeClientes = carregar_clientes()
    # Anexar à lista de clientes os dados do cliente informado como parâmetro
    listaDeClientes.append(cliente)

    #Atualiza os dados do arquivo pré-existente
    with open(ARQUIVO, 'w', encoding="utf-8") as arquivo:
        json.dump(listaDeClientes, arquivo, ensure_ascii=False, indent=2)

    # retorna o leght (tamanho) da lista
    # exemplo: retorna 3 se houver 3 clientes   
    return len(listaDeClientes)

#cadastro de clientes
def cadastrar_cliente():
    # solicitar as informações do cliente
    nome = input("Informe o nome: ")
    cpf = input("Informe o seu CPF: ")
    telefone = input("Informe o telefone: ")
    bairro = input("Informe o bairro: ")
    aceitaPromocoes = input("Quer receber promoções (s/n): ").strip().lower() == "s"

    # Exemplo de CPF Válido: 824.256.667-45
    if validar_cpf(cpf) == None:
        print("CPF Inválido")
        return None
    
    #agrupar os dados do cliente em uma ÚNICA variável
    cliente = {
        "nome": nome,
        "telefone": telefone,
        "bairro": bairro,
        "cpf": validar_cpf(cpf),
        "fonte": "sistema",
        "aceita_promocoes": aceitaPromocoes,
        "cadastrado_em": datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    }

    gravar_cliente(cliente)
    # Cria e grava os dados em um arquivo
    #with open("clientes.json", "w", encoding="utf-8") as arquivo:
    #    json.dump(cliente, arquivo, ensure_ascii=False, indent=2)

    # Retornamos uma mensagem de sucesso 
    # e o cliente criado para o código principal
    print(f"O cliente {nome} foi gravado com sucesso")
    return cliente

def listar_clientes():
    listaDeClientes = carregar_clientes()
    for posicao, cliente in enumerate(listaDeClientes, start=1):
        # 1 - João da Silva / 21999999999
        print(f"{posicao} - {cliente['nome']} / {cliente['telefone']}")

def excluir_cliente():
    #Carregar a lista de clientes 
    listaDeClientes = carregar_clientes()
    # Impedir que tente apagar clientes da lista vazia
    if not listaDeClientes:
        print("Nenhum cliente cadastrado")
        return None

    listar_clientes() # Listar os clientes que podem ser apagados
    # Pergunta qual o cliente e verifica se o valor informado é um número.
    indice = input("Informe o numero do cliente que deseja exlcuir: ")
    if not indice.isdigit(): # retorna True se o valor for dígito numérico
        print("Informe apenas números")
    else:
        indice = int(indice) - 1 # a listagem começa em 1, o array em 0 

    clienteApagado = listaDeClientes.pop(indice) #remover o cliente na posição indicada 
    
    #Atualiza os dados do arquivo pré-existente
    with open(ARQUIVO, 'w', encoding="utf-8") as arquivo:
        json.dump(listaDeClientes, arquivo, ensure_ascii=False, indent=2)
    
    print(f"Cliente {clienteApagado['nome']} excluido com sucesso!")
    return True  

import subprocess
import time
def limpa_tela():
    # time.sleep(2) # espera 15 segundos 
    subprocess.run("cls" if os.name=="nt" else "clear", shell=True)  

def busca_cpf(cpf: str):
    cpf_procurado = validar_cpf(cpf) #cpf válido com apenas numeros
    # Responde se o CPF for inválido
    if not cpf_procurado: 
        print("CPF Inválido")
        return None

    # Buscar o cliente pelo CPF na lista de clientes
    listaDeClientes = carregar_clientes()
    for cliente in listaDeClientes: 
        if cliente["cpf"] == cpf_procurado: 
            return cliente
    return None 

def atualizar_cliente():
    # Pergunto qual o cliente que deseja atualizar
    cliente = busca_cpf(input("Informe o CPF do cliente que deseja atualizar: "))

    #  Verifica se o cliente foi encontrado, caso não, informa ao usuário
    if cliente == None:
        print("Cliente não encontrado")
        return None

    # Carrega a lista de clientes do arquivo clientes.json
    listaDeClientes = carregar_clientes()

    #Solicitar dados atualizados 
    print("Pressione ENTER para manter o valor atual")

    # Se o usuário não digitar nada, mantém o valor que já existe
    novoNome = input(f"Nome [{cliente['nome']}]: ").strip()
    novoTelefone = input(f"Telefone [{cliente['telefone']}]: ").strip()
    novoBairro = input(f"Bairro [{cliente['bairro']}]: ").strip()
    novasPromocoes = input(f"Quer receber promoções (s/n) [{'s' if cliente['aceita_promocoes'] else 'n'}]: ").strip().lower()

    if novoNome:    
        cliente["nome"] = novoNome  
    if novoTelefone:
        cliente["telefone"] = novoTelefone
    if novoBairro:
        cliente["bairro"] = novoBairro
    if novasPromocoes in ("s", "n"):
        cliente["aceita_promocoes"] = novasPromocoes == "s"

    # localiza o cliente na listaDeClientes
    indice = -1 #nao encontrado
    for i, c in enumerate(listaDeClientes):
        if c["cpf"] == cliente["cpf"]:
            print(f"Cliente encontrado na posição {i+1}")
            indice = i
            break

    #atualiza o cliente na lista de clientes na mesma posição que foi encontrado
    listaDeClientes[indice] = cliente

    #grava a lista de clientes atualizada no arquivo clientes.json
    with open(ARQUIVO, 'w', encoding="utf-8") as arquivo:
        json.dump(listaDeClientes, arquivo, ensure_ascii=False, indent=2)

    # Retornamos uma mensagem de sucesso
    print(f"O cliente {cliente['nome']} foi atualizado com sucesso")
    return cliente


# ─── Aliases para a API (server.py) ──────────────────────────────────────────

def adicionar_cliente(dados: dict) -> dict:
    """Alias usado pelo server.py: recebe dict com os dados e grava no clientes.json."""
    gravar_cliente(dados)
    return dados

def atualizar_cliente_dados(cpf: str, novos_dados: dict) -> dict | None:
    """Alias usado pelo server.py: atualiza campos do cliente pelo CPF."""
    listaDeClientes = carregar_clientes()
    for i, c in enumerate(listaDeClientes):
        if c["cpf"] == cpf:
            listaDeClientes[i].update(novos_dados)
            with open(ARQUIVO, 'w', encoding="utf-8") as arquivo:
                json.dump(listaDeClientes, arquivo, ensure_ascii=False, indent=2)
            return listaDeClientes[i]
    return None

def excluir_cliente_por_cpf(cpf: str) -> bool:
    """Alias usado pelo server.py: remove cliente pelo CPF."""
    listaDeClientes = carregar_clientes()
    nova_lista = [c for c in listaDeClientes if c["cpf"] != cpf]
    if len(nova_lista) == len(listaDeClientes):
        return False  # não encontrado
    with open(ARQUIVO, 'w', encoding="utf-8") as arquivo:
        json.dump(nova_lista, arquivo, ensure_ascii=False, indent=2)
    return True

# ─── Ponto de entrada (menu interativo) ──────────────────────────────────────

if __name__ == "__main__":
    while True: 
        # limpa_tela()
        print("========== Escolha uma opção: ======")
        opcao = input("1 - Cadastrar | 2 - Listar | 3- Excluir | 4 - Atualizar | 0 - Sair : ")
        if opcao == "1": 
            cadastrar_cliente()
        elif opcao == "2":
            listar_clientes()
        elif opcao == "3":
            excluir_cliente()
        elif opcao == "4":
            atualizar_cliente()
        elif opcao == "0": 
            break
        else:
            print("Opção inválida")

