const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Rutas de archivos
const PRODUCTOS_FILE = path.join(__dirname, 'productos.json');
const PEDIDOS_FILE = path.join(__dirname, 'pedidos.json');
const FRONTEND_DIR = path.join(__dirname, '../FRONTEND');

// Crear carpeta y archivos si no existen
if (!fs.existsSync(PRODUCTOS_FILE)) {
    fs.writeFileSync(PRODUCTOS_FILE, '[]');
}

if (!fs.existsSync(PEDIDOS_FILE)) {
    fs.writeFileSync(PEDIDOS_FILE, '[]');
}

// Configuración
app.use(express.json());
app.use(express.static(FRONTEND_DIR));

// Lectura de archivos JSON
function leerJSON(archivo) {
    try {
        return JSON.parse(fs.readFileSync(archivo, 'utf8'));
    } catch (error) {
        console.error('Error al leer:', archivo, error);
        throw new Error('No fue posible leer los datos.');
    }
}

// Escritura de archivos JSON
function guardarJSON(archivo, datos) {
    fs.writeFileSync(
        archivo,
        JSON.stringify(datos, null, 2),
        'utf8'
    );
}

// Generar identificador de pedido
function generarFolio() {
    const fecha = new Date();
    const marcaTiempo = fecha.getTime().toString().slice(-7);
    const aleatorio = Math.floor(100 + Math.random() * 900);

    return `PT-${marcaTiempo}-${aleatorio}`;
}

// Comprobar que los datos sean correctos
function validarTexto(valor, maximo = 150) {
    return typeof valor === 'string' &&
        valor.trim().length > 0 &&
        valor.trim().length <= maximo;
}

// ======================================
// RUTA PRINCIPAL
// ======================================

app.get('/', (req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// ======================================
// ESTADO DEL SERVIDOR
// ======================================

app.get('/api/estado', (req, res) => {
    res.json({
        servidor: 'funcionando',
        baseDeDatos: false,
        almacenamiento: 'Archivos JSON',
        sistema: 'Papelería Toxqui'
    });
});

// ======================================
// OBTENER PRODUCTOS
// ======================================

app.get('/api/productos', (req, res) => {
    try {
        const productos = leerJSON(PRODUCTOS_FILE);
        res.json(productos);
    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al obtener los productos.'
        });
    }
});

// ======================================
// REGISTRAR PEDIDO
// ======================================

app.post('/api/pedidos', (req, res) => {
    try {
        const {
            cliente,
            telefono,
            entrega,
            direccion,
            pago,
            productos
        } = req.body;

        // Validar información del cliente
        if (!validarTexto(cliente, 100)) {
            return res.status(400).json({
                mensaje: 'Ingresa un nombre válido.'
            });
        }

        if (!validarTexto(telefono, 20)) {
            return res.status(400).json({
                mensaje: 'Ingresa un teléfono válido.'
            });
        }

        if (!['recoger', 'domicilio'].includes(entrega)) {
            return res.status(400).json({
                mensaje: 'Selecciona una forma de entrega válida.'
            });
        }

        if (entrega === 'domicilio' && !validarTexto(direccion, 250)) {
            return res.status(400).json({
                mensaje: 'Ingresa una dirección válida.'
            });
        }

        if (!['efectivo', 'simulado'].includes(pago)) {
            return res.status(400).json({
                mensaje: 'Selecciona una forma de pago válida.'
            });
        }

        if (!Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({
                mensaje: 'El carrito está vacío.'
            });
        }

        // Leer catálogo y pedidos
        const catalogo = leerJSON(PRODUCTOS_FILE);
        const pedidos = leerJSON(PEDIDOS_FILE);

        let total = 0;
        const detalle = [];

        // Validar productos contra el catálogo del servidor
        for (const item of productos) {
            const producto = catalogo.find(
                p => p.id === Number(item.id)
            );

            const cantidad = Number(item.cantidad);

            if (
                !producto ||
                !Number.isInteger(cantidad) ||
                cantidad < 1 ||
                cantidad > 99
            ) {
                return res.status(400).json({
                    mensaje: 'Uno de los productos no es válido.'
                });
            }

            if (cantidad > producto.stock) {
                return res.status(400).json({
                    mensaje: `No hay suficiente existencia de ${producto.nombre}.`
                });
            }

            detalle.push({
                id: producto.id,
                nombre: producto.nombre,
                precio: producto.precio,
                cantidad,
                subtotal: producto.precio * cantidad
            });

            total += producto.precio * cantidad;
        }

        // Descontar existencias
        for (const item of detalle) {
            const producto = catalogo.find(
                p => p.id === item.id
            );

            producto.stock -= item.cantidad;
        }

        const nuevoPedido = {
            folio: generarFolio(),
            cliente: cliente.trim(),
            telefono: telefono.trim(),
            entrega,
            direccion: entrega === 'domicilio'
                ? direccion.trim()
                : 'Recoger en tienda',
            pago,
            estado: 'Pendiente',
            fecha: new Date().toISOString(),
            productos: detalle,
            total
        };

        pedidos.push(nuevoPedido);

        // Guardar cambios
        guardarJSON(PRODUCTOS_FILE, catalogo);
        guardarJSON(PEDIDOS_FILE, pedidos);

        res.status(201).json({
            mensaje: 'Pedido registrado correctamente.',
            pedido: nuevoPedido
        });

    } catch (error) {
        console.error('Error al registrar pedido:', error);

        res.status(500).json({
            mensaje: 'No se pudo registrar el pedido.'
        });
    }
});

// ======================================
// CONSULTAR PEDIDOS DE UN CLIENTE
// ======================================

app.get('/api/pedidos', (req, res) => {
    try {
        const telefono = String(req.query.telefono || '').trim();

        if (!validarTexto(telefono, 20)) {
            return res.status(400).json({
                mensaje: 'Debes proporcionar un teléfono válido.'
            });
        }

        const pedidos = leerJSON(PEDIDOS_FILE);

        const pedidosCliente = pedidos
            .filter(p => p.telefono === telefono)
            .reverse();

        res.json(pedidosCliente);

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al consultar los pedidos.'
        });
    }
});

// ======================================
// INICIAR SERVIDOR
// ======================================

app.listen(PORT, () => {
    console.log('================================');
    console.log(' PAPELERÍA TOXQUI');
    console.log(' Servidor iniciado correctamente');
    console.log(` Puerto: ${PORT}`);
    console.log('================================');
});
