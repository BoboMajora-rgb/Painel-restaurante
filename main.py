print("Hello wold") # escrever Hello world no teminal 

#Soma de dois valores
num1 = 10 # tipo int
num2 = 2.5 #tipo float (flutuante)
nome = "Gabriel Gomes" # tipo str (string = texto)
possuiCNH = False # tipo bool (booleano = verdadeiro ou falso)

print(type(nome))

# Perguntar nome do cliente e mostrar mensagem de boas vindas
cliente = input("Informe seu nome:")
print(f"Olá, {cliente} seja bem-vindo!")

# Perguntar valor do item em quantidade e mostrar resultado
valorIntem = input("Informe o valo do produto: ")
quantidade = int(input("Quantos itens são? "))

print(f"O valor total é {valorIntem * quantidade}")