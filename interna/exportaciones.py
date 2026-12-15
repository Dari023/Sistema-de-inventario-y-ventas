from django.db.models import Q
from django.core.exceptions import BadRequest
from django.http import HttpResponse, HttpResponseBadRequest
from openpyxl import Workbook
from django.contrib.auth.decorators import login_required, permission_required
from django.views.decorators.cache import never_cache
from openpyxl.styles import Alignment, Font, PatternFill
from django.utils import timezone
from .models import Producto, MateriaPrima, Pedido, OrdenCompra

def _excel(nombre, encabezados, filas, formatos=None):
    wb = Workbook()
    ws = wb.active
    ws.title = nombre.replace('_', ' ').capitalize()
    ws.append(encabezados)
    for fila in filas:
        ws.append(fila)

    encabezado = PatternFill(fill_type='solid', fgColor='51394A')
    fila_alterna = PatternFill(fill_type='solid', fgColor='F7EFF3')

    for celda in ws[1]:
        celda.fill = encabezado
        celda.font = Font(bold=True, color='FFFFFF')
        celda.alignment = Alignment(vertical='center')

    ws.row_dimensions[1].height = 24
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = ws.dimensions

    for numero, fila in enumerate(ws.iter_rows(min_row=2), start=2):
        for celda in fila:
            if numero % 2 == 0:
                celda.fill = fila_alterna

    for letra, formato in (formatos or {}).items():
        for celda in ws[letra][1:]:
            celda.number_format = formato

    for columna in ws.columns:
        ancho = max(
            len(str(celda.value)) if celda.value is not None else 0
            for celda in columna
        )
        ws.column_dimensions[columna[0].column_letter].width = min(max(ancho + 4, 14), 48)

    respuesta = HttpResponse(
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    respuesta['Content-Disposition'] = f'attachment; filename="{nombre}.xlsx"'

    resumen = wb.create_sheet('Información')
    resumen.append(['Fecha y Hora de Generación', timezone.localtime().replace(tzinfo=None)])
    resumen['B1'].number_format = 'dd/mm/yyyy hh:mm'
    resumen.column_dimensions['A'].width = 30
    resumen.column_dimensions['B'].width = 22

    wb.save(respuesta)
    return respuesta

def _filas_para_exportar(request, queryset):
    if request.method != 'POST':
        return queryset

    ids_recibidos = request.POST.get('registro_ids', '')

    try:
        ids = [int(valor) for valor in ids_recibidos.split(',')] if ids_recibidos else []
    except ValueError as error:
        raise BadRequest('La Selección de Registros no es Válida') from error

    registros = queryset.in_bulk(ids)
    return [registros[pk] for pk in dict.fromkeys(ids) if pk in registros]

@never_cache
@login_required
@permission_required('interna.view_producto', raise_exception=True)
def producto_exportar(request):
    productos = Producto.objects.select_related('categoria').prefetch_related('variantes')
    productos = _filas_para_exportar(request, productos)

    filas = [
        [
            producto.nombre,
            producto.categoria.nombre,
            int(producto.precio_final),
            producto.stock_para_mostrar,
            'Activo' if producto.activo else 'Deshabilitado'
        ]
        for producto in productos
    ]

    return _excel('productos', ['Nombre', 'Categoría', 'Precio', 'Stock total', 'Estado'], filas, formatos={'C': '"$"#,##0'})

@never_cache
@login_required
@permission_required('interna.view_materiaprima', raise_exception=True)
def materia_prima_exportar(request):
    materias_primas = _filas_para_exportar(request, MateriaPrima.objects.all())
    filas = [[m.nombre, m.cantidad_actual, m.cantidad_critica, m.unidad_de_medida,
              m.costo_unitario, 'Activo' if m.estado else 'Deshabilitado']
             for m in materias_primas]
    return _excel('materias_primas',
                  ['Nombre', 'Stock actual', 'Stock crítico', 'Unidad', 'Costo unitario', 'Estado'], filas)

@never_cache
@login_required
@permission_required('interna.view_pedido', raise_exception=True)
def pedido_exportar(request):
    pedidos = (Pedido.objects
               .filter(Q(tipo_pedido='normal', estado='pagado') | Q(tipo_pedido='personalizado'))
               .select_related('cliente')
               .prefetch_related('detallepedido_set', 'detalles_personalizados')
               .order_by('-fecha_pedido'))
    pedidos = _filas_para_exportar(request, pedidos)
    filas = [[str(p.id_compra),
              timezone.localtime(p.fecha_pedido).strftime('%d/%m/%Y %H:%M'),
              f'{p.cliente.nombre} {p.cliente.apellido}' if p.cliente else (p.nombre_invitado or 'Invitado'),
              int(p.total),
              p.get_estado_display(),
              p.get_etapa_display() or '—'] for p in pedidos]
    return _excel('pedidos', ['Código', 'Fecha', 'Comprador', 'Total', 'Estado', 'Etapa'], filas)

@never_cache
@login_required
@permission_required('interna.view_ordencompra', raise_exception=True)
def orden_compra_exportar(request):
    ordenes = OrdenCompra.objects.select_related('proveedor').prefetch_related('detalles')
    ordenes = _filas_para_exportar(request, ordenes)

    filas = [
        [
            f'OC-{orden.pk}',
            timezone.localtime(orden.fecha).replace(tzinfo=None),
            orden.proveedor.nombre,
            orden.get_tipo_documento_display(),
            orden.numero_documento,
            orden.total,
            orden.get_estado_display()
        ]
        for orden in ordenes
    ]

    return _excel(
        'ordenes_de_compra', ['Orden', 'Fecha y hora', 'Proveedor', 'Tipo de documento', 'Número de documento', 'Total', 'Estado'],
        filas,
        formatos={'B': 'dd/mm/yyyy hh:mm', 'F': '"$"#,##0.00'}
    )