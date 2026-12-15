from django.core.validators import MinValueValidator
from django.db import migrations, models
from django.db.models import OuterRef, Subquery


def copiar_stock_critico(apps, schema_editor):
    Producto = apps.get_model('interna', 'Producto')
    ProductoVariante = apps.get_model('interna', 'ProductoVariante')
    alias = schema_editor.connection.alias

    stock_producto = (
        Producto.objects.using(alias)
        .filter(pk=OuterRef('producto_id'))
        .values('stock_critico')
    )

    ProductoVariante.objects.using(alias).update(
        stock_critico=Subquery(stock_producto)
    )


class Migration(migrations.Migration):
    dependencies = [
        ('interna', '0040_detallepedido_precio_unitario'),
    ]

    operations = [
        migrations.AddField(
            model_name='productovariante',
            name='stock_critico',
            field=models.IntegerField(null=True),
        ),
        migrations.RunPython(copiar_stock_critico, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='productovariante',
            name='stock_critico',
            field=models.IntegerField(validators=[MinValueValidator(0)]),
        ),
        migrations.RemoveField(
            model_name='producto',
            name='modalidad_de_venta',
        ),
    ]