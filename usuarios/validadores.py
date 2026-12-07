import re
from django.core.exceptions import ValidationError
from django.db.models import F, Value
from django.db.models.functions import Replace, Upper


def normalizar_rut(valor):
    texto = re.sub(r'[.\s]', '', str(valor or '')).upper()
    coincidencia = re.fullmatch(r'([0-9]{1,8})-?([0-9K])', texto)

    if not coincidencia:
        raise ValidationError('Ingresa un RUT Válido, Ejemplo: 12345678-5')

    cuerpo, verificador = coincidencia.groups()
    cuerpo = str(int(cuerpo))

    if cuerpo == '0':
        raise ValidationError('El RUT no Puede ser Cero')

    suma = sum(int(digito) * (2 + indice % 6) for indice, digito in enumerate(reversed(cuerpo)))

    esperado = '0123456789K'[(-suma) % 11]

    if verificador != esperado:
        raise ValidationError('El RUT no es Válido')

    return f'{cuerpo}-{verificador}'


def rut_en_uso(queryset, rut):
    expresion = Upper(F('rut'))

    for separador in ('.', '-', ' '):
        expresion = Replace(expresion, Value(separador), Value(''))

    return queryset.annotate(rut_comparable=expresion).filter(rut_comparable=rut.replace('-', '')).exists()