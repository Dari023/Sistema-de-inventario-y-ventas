from django.db.models import Q
from django.core.exceptions import BadRequest
from django.http import HttpResponse, HttpResponseBadRequest
from openpyxl import Workbook
from django.contrib.auth.decorators import login_required, permission_required
from django.views.decorators.cache import never_cache
from openpyxl.styles import Alignment, Font, PatternFill
from django.utils import timezone
from .models import Producto, MateriaPrima, Pedido, OrdenCompra
from datetime import date
from .views import _movimientos_inventario, _reporte_fabricaciones
from django.views.decorators.http import require_POST

def _excel(nombre, encabezados, filas, formatos=None, informacion=()):
    wb = Workbook()
    ws = wb.active
    ws.title = nombre.replace('_', ' ').capitalize()
    ws.append(encabezados)
    for fila in filas:
        ws.append(fila)

        for celda in ws[ws.max_row]:
            if celda.data_type == 'f':
                celda.data_type = 's'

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

    for etiqueta, valor in informacion:
        resumen.append([etiqueta, valor])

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

@never_cache
@login_required
@permission_required('interna.view_movimientomateriaprima', raise_exception=True)
@require_POST
def movimientos_exportar(request):
    desde = request.POST.get('desde', '')
    hasta = request.POST.get('hasta', '')
    clase = request.POST.get('clase', '')

    try:
        fecha_desde = date.fromisoformat(desde) if desde else None
        fecha_hasta = date.fromisoformat(hasta) if hasta else None
    except ValueError:
        return HttpResponseBadRequest('Las Fechas Ingresadas no son Válidas')

    if fecha_desde and fecha_hasta and fecha_desde > fecha_hasta:
        return HttpResponseBadRequest('La Fecha Desde no Puede ser Posterior a Hasta')

    etiquetas = {
        '': 'Todos',
        'insumo': 'Insumo',
        'producto': 'Producto Terminado',
        'fabricaciones': 'Fabricaciones'
    }
    if clase not in etiquetas:
        return HttpResponseBadRequest('La Vista Seleccionada no es Válida')

    filtros = {}
    if fecha_desde:
        filtros['fecha__date__gte'] = fecha_desde
    if fecha_hasta:
        filtros['fecha__date__lte'] = fecha_hasta

    ids = dict.fromkeys(request.POST.get('registro_ids', '').split(','))
    informacion = [
        ('Vista', etiquetas[clase]),
        ('Desde', fecha_desde.strftime('%d/%m/%Y') if fecha_desde else 'Sin límite'),
        ('Hasta', fecha_hasta.strftime('%d/%m/%Y') if fecha_hasta else 'Sin límite'),
    ]

    if clase == 'fabricaciones':
        fabricaciones = _reporte_fabricaciones(
            filtros,
            incluir_encargos=request.user.has_perm('interna.view_pedido'),
        )
        por_id = {fila['registro_id']: fila for fila in fabricaciones}
        filas = []

        for registro_id in ids:
            fila = por_id.get(registro_id)
            if fila is None:
                continue

            filas.append([
                timezone.localtime(fila['fecha']).replace(tzinfo=None),
                fila['articulo'],
                f"Encargo #{fila['pedido_id']}" if fila['pedido_id'] else fila['origen'],
                fila['cantidad'],
                fila['costo_por_unidad'],
                fila['costo_total'],
                fila['responsable'].get_username() if fila['responsable'] else 'Sin responsable',
            ])

        return _excel(
            'fabricaciones',
            ['Fecha y hora', 'Artículo', 'Origen', 'Unidades',
             'Costo de materiales por unidad', 'Costo total de materiales',
             'Responsable'],
            filas,
            formatos={'A': 'dd/mm/yyyy hh:mm', 'E': '"$"#,##0.00', 'F': '"$"#,##0.00'},
            informacion=informacion,
        )

    movimientos = _movimientos_inventario(filtros, clase)
    por_id = {movimiento.registro_id: movimiento for movimiento in movimientos}
    filas = []

    for registro_id in ids:
        movimiento = por_id.get(registro_id)
        if movimiento is None:
            continue

        if registro_id.startswith('insumo:'):
            articulo = movimiento.materia_prima.nombre
            unidad = movimiento.materia_prima.unidad_de_medida
            clase_articulo = 'Insumo'
        else:
            articulo = movimiento.producto.nombre
            if movimiento.variante:
                articulo += f' · Talla {movimiento.variante.get_talla_display()}'
            unidad = 'UN'
            clase_articulo = 'Producto terminado'

        observacion = getattr(movimiento, 'observacion', '')
        pedido_id = getattr(movimiento, 'pedido_id', None)
        if pedido_id:
            observacion = f'Pedido #{pedido_id}'

        responsable = movimiento.responsable
        filas.append([
            timezone.localtime(movimiento.fecha).replace(tzinfo=None),
            articulo,
            clase_articulo,
            movimiento.get_tipo_display(),
            movimiento.get_motivo_display(),
            movimiento.cantidad,
            unidad,
            movimiento.costo_unitario,
            movimiento.saldo_resultante,
            responsable.get_username() if responsable else 'Sin responsable',
            observacion,
        ])

    return _excel(
        'movimientos',
        ['Fecha y hora', 'Artículo', 'Clase', 'Tipo', 'Motivo', 'Cantidad',
         'Unidad', 'Costo unitario', 'Saldo resultante', 'Responsable', 'Observación'],
        filas,
        formatos={'A': 'dd/mm/yyyy hh:mm', 'H': '"$"#,##0.00'},
        informacion=informacion,
    )