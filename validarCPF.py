def validar_cpf(cpf: str) -> str | None:
    # 1. Limpa o texto: fica só com os números
    numeros = "".join(caractere for caractere in cpf if caractere.isdigit())

    # 2. Precisa ter exatamente 11 dígitos
    if len(numeros) != 11:
        return None

    # 3. Rejeita CPFs com todos os dígitos iguais (111.111.111-11 etc.)
    if numeros == numeros[0] * 11:
        return None

    # 4. Calcula e confere os dois dígitos verificadores
    for posicao in (9, 10):
        soma = sum(int(numeros[i]) * (posicao + 1 - i) for i in range(posicao))
        digito = (soma * 10) % 11 % 10
        if digito != int(numeros[posicao]):
            return None

    return numeros