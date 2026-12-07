# Cotizador Gamers Colony

App web estática (HTML, CSS y JavaScript) para crear cotizaciones en PDF con los logotipos de Gamers Colony. Todo se procesa en el navegador: ningún dato ni imagen se envía a un servidor.

## Cómo se usa

1. Completa la fecha y el nombre del asesor (obligatorios).
2. Por cada producto sube la imagen y escribe nombre, precio unitario y cantidad (obligatorios; en venta completa no se pide precio por producto). El código y la descripción son opcionales.
3. Agrega más productos con **+ Agregar producto**.
4. Cuando todo lo obligatorio está completo se habilita **Generar cotización** y se descarga el PDF.

Opcionales: número de cotización (se sugiere uno automático), días de validez, nombre, documento/NIT y contacto del cliente, moneda, porcentaje de IVA (19 % por defecto, con precios con IVA incluido) y observaciones.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (por ejemplo `cotizador-gamers-colony`).
2. Sube todo el contenido de esta carpeta a la raíz del repositorio (debe quedar `index.html` en la raíz).
3. En el repositorio ve a **Settings → Pages**, en *Source* elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y guarda.
4. En uno o dos minutos la app queda en `https://<tu-usuario>.github.io/cotizador-gamers-colony/`.

También funciona abriendo `index.html` directamente desde el computador, sin internet (solo la fuente tipográfica se carga desde Google Fonts).

## Personalizar

En `js/app.js`, el bloque `CONFIG` al inicio permite cambiar el sitio web, y agregar teléfono y correo que aparecen en el pie del PDF.

## Estructura

```
index.html            Página de la app
css/styles.css        Estilos
js/app.js             Lógica del formulario y generación del PDF
js/logos.js           Logotipos embebidos para el PDF
assets/               Logotipos e ícono
vendor/               jsPDF 2.5.2 y jsPDF-AutoTable 3.8.4 (licencia MIT)
```
