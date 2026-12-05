
const API = '/api';

let productos = [];
let carrito = JSON.parse(localStorage.getItem('toxqui_carrito')) || [];

// =========================================
// FUNCIONES GENERALES
// =========================================

function formatoPrecio(cantidad) {
    return Number(cantidad).toLocaleString('es-MX', {
        style: 'currency',
        currency: 'MXN'
    });
}

function escaparHTML(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caracter]);
}

function guardarCarrito() {
    localStorage.setItem('toxqui_carrito', JSON.stringify(carrito));
    actualizarContador();
}

function mostrarNotificacion(mensaje, error = false) {
    const notificacion = document.getElementById('notificacion');

    notificacion.textContent = mensaje;
    notificacion.classList.toggle('error', error);
    notificacion.classList.add('visible');

    clearTimeout(window.temporizadorNotificacion);

    window.temporizadorNotificacion = setTimeout(() => {
        notificacion.classList.remove('visible');
    }, 3000);
}

function abrirModal(id) {
    document.getElementById(id).classList.add('visible');
}

function cerrarModal(id) {
    document.getElementById(id).classList.remove('visible');
}

// =========================================
// CARGAR PRODUCTOS DESDE EL BACKEND
// =========================================

async function cargarProductos() {
    try {
        const respuesta = await fetch(`${API}/productos`);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los productos.');
        }

        productos = await respuesta.json();

        mostrarProductos();
        actualizarContador();

    } catch (error) {
        console.error(error);
        mostrarNotificacion('Error al cargar el catálogo.', true);
    }
}

// =========================================
// MOSTRAR PRODUCTOS
// =========================================

function mostrarProductos() {
    const catalogoArticulos = document.querySelector('#articulos .grid-productos');
    const catalogoPapel = document.querySelector('#papel .grid-productos');

    catalogoArticulos.innerHTML = '';
    catalogoPapel.innerHTML = '';

    productos.forEach(producto => {

        const imagen = escaparHTML(producto.imagen || '');
        const nombre = escaparHTML(producto.nombre);
        const descripcion = escaparHTML(producto.descripcion);
        const etiqueta = producto.etiqueta
            ? `<div class="etiqueta-oferta">${escaparHTML(producto.etiqueta)}</div>`
            : '';

        const agotado = Number(producto.stock) <= 0;

        const tarjeta = `
            <article class="producto">

                ${etiqueta}

                <img
                    src="${imagen}"
                    alt="${nombre}"
                    onerror="this.src='https://placehold.co/400x300?text=Producto'"
                >

                <div class="info-producto">

                    <h4>${nombre}</h4>

                    <p>${descripcion}</p>

                    <span class="precio">
                        ${formatoPrecio(producto.precio)} MXN
                    </span>

                    <button
                        onclick="agregarCarrito(${Number(producto.id)})"
                        ${agotado ? 'disabled' : ''}
                    >
                        ${agotado ? 'Agotado' : 'Agregar al carrito'}
                    </button>

                    <p class="estado-texto">
                        ${agotado ? 'Sin existencias' : `Disponibles: ${Number(producto.stock)}`}
                    </p>

                </div>
            </article>
        `;

        if (producto.categoria === 'Artículos') {
            catalogoArticulos.insertAdjacentHTML('beforeend', tarjeta);
        } else {
            catalogoPapel.insertAdjacentHTML('beforeend', tarjeta);
        }
    });
}

// =========================================
// AGREGAR PRODUCTOS AL CARRITO
// =========================================

function agregarCarrito(id) {
    const producto = productos.find(p => Number(p.id) === Number(id));

    if (!producto) {
        mostrarNotificacion('Producto no encontrado.', true);
        return;
    }

    const existente = carrito.find(p => Number(p.id) === Number(id));

    const cantidadActual = existente ? Number(existente.cantidad) : 0;

    if (cantidadActual >= Number(producto.stock)) {
        mostrarNotificacion('No hay más existencias disponibles.', true);
        return;
    }

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            id: producto.id,
            cantidad: 1
        });
    }

    guardarCarrito();

    mostrarNotificacion(`${producto.nombre} agregado al carrito.`);
}

// =========================================
// CONTADOR DEL CARRITO
// =========================================

function actualizarContador() {
    const contador = document.getElementById('contadorCarrito');

    const cantidad = carrito.reduce(
        (total, producto) => total + Number(producto.cantidad),
        0
    );

    contador.textContent = cantidad;
}

// =========================================
// ABRIR CARRITO
// =========================================

function abrirCarrito() {
    mostrarCarrito();
    abrirModal('modalCarrito');
}

// =========================================
// MOSTRAR CONTENIDO DEL CARRITO
// =========================================

function mostrarCarrito() {
    const contenido = document.getElementById('contenidoCarrito');
    const totalElemento = document.getElementById('totalCarrito');

    if (carrito.length === 0) {
        contenido.innerHTML = `
            <div class="carrito-vacio">
                <h3>Tu carrito está vacío</h3>
                <p>Agrega productos para comenzar tu compra.</p>
            </div>
        `;

        totalElemento.textContent = formatoPrecio(0);
        return;
    }

    let total = 0;

    contenido.innerHTML = carrito.map(item => {

        const producto = productos.find(
            p => Number(p.id) === Number(item.id)
        );

        if (!producto) return '';

        const subtotal = Number(producto.precio) * Number(item.cantidad);

        total += subtotal;

        return `
            <div class="item-carrito">

                <div class="info-item-carrito">

                    <h4>${escaparHTML(producto.nombre)}</h4>

                    <p>
                        ${formatoPrecio(producto.precio)} por unidad
                    </p>

                    <p>
                        Subtotal: <strong>${formatoPrecio(subtotal)}</strong>
                    </p>

                </div>

                <div class="controles-cantidad">

                    <button
                        onclick="cambiarCantidad(${Number(item.id)}, -1)"
                    >
                        −
                    </button>

                    <span>${Number(item.cantidad)}</span>

                    <button
                        onclick="cambiarCantidad(${Number(item.id)}, 1)"
                    >
                        +
                    </button>

                </div>

                <button
                    class="eliminar"
                    onclick="eliminarCarrito(${Number(item.id)})"
                >
                    Eliminar
                </button>

            </div>
        `;

    }).join('');

    totalElemento.textContent = formatoPrecio(total);
}

// =========================================
// MODIFICAR CANTIDADES
// =========================================

function cambiarCantidad(id, cambio) {
    const item = carrito.find(
        p => Number(p.id) === Number(id)
    );

    const producto = productos.find(
        p => Number(p.id) === Number(id)
    );

    if (!item || !producto) return;

    const nuevaCantidad = Number(item.cantidad) + cambio;

    if (nuevaCantidad <= 0) {
        eliminarCarrito(id);
        return;
    }

    if (nuevaCantidad > Number(producto.stock)) {
        mostrarNotificacion('No hay suficiente inventario.', true);
        return;
    }

    item.cantidad = nuevaCantidad;

    guardarCarrito();
    mostrarCarrito();
}

// =========================================
// ELIMINAR PRODUCTOS
// =========================================

function eliminarCarrito(id) {
    carrito = carrito.filter(
        p => Number(p.id) !== Number(id)
    );

    guardarCarrito();
    mostrarCarrito();

    mostrarNotificacion('Producto eliminado del carrito.');
}

// =========================================
// CALCULAR TOTAL
// =========================================

function calcularTotal() {
    return carrito.reduce((total, item) => {

        const producto = productos.find(
            p => Number(p.id) === Number(item.id)
        );

        if (!producto) return total;

        return total +
            Number(producto.precio) * Number(item.cantidad);

    }, 0);
}


// =========================================
// PANTALLA DE PEDIDO EXITOSO
// =========================================

function mostrarPedidoExitoso(pedido) {

    if (!pedido) {
        mostrarNotificacion('El pedido se registró, pero no se recibió su detalle.', true);
        return;
    }

    const fecha = new Date(pedido.fecha);

    const fechaFormato = fecha.toLocaleString('es-MX', {
        dateStyle: 'long',
        timeStyle: 'short'
    });

    const metodoPago = {
        efectivo: 'Efectivo',
        simulado: 'Pago electrónico simulado'
    };

    const tipoEntrega = pedido.entrega === 'domicilio'
        ? 'Entrega a domicilio'
        : 'Recoger en tienda';

    const detalleProductos = (pedido.productos || []).map(item => `
        <div class="exito-producto">
            <div>
                <strong>${escaparHTML(item.nombre)}</strong>
                <p>${Number(item.cantidad)} × ${formatoPrecio(item.precio)}</p>
            </div>

            <strong>${formatoPrecio(item.subtotal)}</strong>
        </div>
    `).join('');

    const pantalla = document.createElement('div');

    pantalla.id = 'pantallaPedidoExitoso';

    pantalla.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 10000;
        background: #f4f7fa;
        overflow-y: auto;
        padding: 30px 15px;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        font-family: Arial, sans-serif;
    `;

    pantalla.innerHTML = `
        <div style="
            background: white;
            width: 100%;
            max-width: 700px;
            margin: auto;
            padding: 30px;
            border-radius: 14px;
            box-shadow: 0 5px 25px rgba(0,0,0,0.10);
        ">

            <div style="text-align:center; margin-bottom:25px;">

                <div style="
                    width:75px;
                    height:75px;
                    border-radius:50%;
                    background:#e5f7eb;
                    color:#239b56;
                    font-size:48px;
                    line-height:75px;
                    margin:0 auto 15px;
                ">✓</div>

                <h1 style="color:#239b56; margin-bottom:10px;">
                    ¡Pedido exitoso!
                </h1>

                <p style="color:#555;">
                    Tu compra se registró correctamente en Papelería Toxqui.
                </p>

                <div style="
                    background:#eaf2f8;
                    padding:12px;
                    border-radius:8px;
                    margin-top:20px;
                ">
                    <p style="margin:0 0 5px; color:#555;">
                        Folio de tu pedido
                    </p>

                    <strong style="
                        font-size:22px;
                        color:#1b4f72;
                    ">
                        ${escaparHTML(pedido.folio)}
                    </strong>
                </div>

            </div>

            <h3 style="color:#1b4f72; border-bottom:2px solid #eee; padding-bottom:10px;">
                Información del cliente
            </h3>

            <p><strong>Nombre:</strong> ${escaparHTML(pedido.cliente)}</p>
            <p><strong>Teléfono:</strong> ${escaparHTML(pedido.telefono)}</p>
            <p><strong>Fecha:</strong> ${escaparHTML(fechaFormato)}</p>

            <h3 style="color:#1b4f72; border-bottom:2px solid #eee; padding-bottom:10px; margin-top:25px;">
                Información de entrega
            </h3>

            <p><strong>Tipo de entrega:</strong> ${tipoEntrega}</p>

            <p>
                <strong>Dirección:</strong>
                ${escaparHTML(pedido.direccion || 'Recoger en tienda')}
            </p>

            <p>
                <strong>Método de pago:</strong>
                ${metodoPago[pedido.pago] || escaparHTML(pedido.pago)}
            </p>

            <h3 style="color:#1b4f72; border-bottom:2px solid #eee; padding-bottom:10px; margin-top:25px;">
                Detalle de productos
            </h3>

            ${detalleProductos}

            <div style="
                background:#f4f7fa;
                padding:18px;
                border-radius:8px;
                margin-top:20px;
            ">

                <div style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    margin-bottom:12px;
                ">
                    <strong>Total de la compra:</strong>

                    <strong style="font-size:24px; color:#239b56;">
                        ${formatoPrecio(pedido.total)} MXN
                    </strong>
                </div>

                <div style="text-align:right;">
                    <span style="
                        display:inline-block;
                        background:#fff3cd;
                        color:#856404;
                        padding:7px 15px;
                        border-radius:20px;
                        font-weight:bold;
                    ">
                        Estado: ${escaparHTML(pedido.estado || 'Pendiente')}
                    </span>
                </div>

            </div>

            <p style="
                text-align:center;
                color:#666;
                margin-top:25px;
                line-height:1.5;
            ">
                Gracias por comprar en Papelería Toxqui.
                Conserva tu folio para consultar el estado de tu pedido.
            </p>

            <button
                id="btnVolverCatalogo"
                style="
                    width:100%;
                    padding:15px;
                    background:#1b4f72;
                    color:white;
                    border:none;
                    border-radius:8px;
                    font-size:16px;
                    font-weight:bold;
                    cursor:pointer;
                    margin-top:15px;
                "
            >
                Volver al catálogo
            </button>

        </div>
    `;

    document.body.appendChild(pantalla);

    document.getElementById('btnVolverCatalogo').addEventListener('click', () => {
        pantalla.remove();
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// =========================================
// INICIAR CHECKOUT
// =========================================

function abrirCheckout() {
    if (carrito.length === 0) {
        mostrarNotificacion('Agrega productos antes de continuar.', true);
        return;
    }

    document.getElementById('totalCheckout').textContent =
        formatoPrecio(calcularTotal());

    cerrarModal('modalCarrito');
    abrirModal('modalCheckout');
}

// =========================================
// MOSTRAR / OCULTAR DIRECCIÓN
// =========================================

document.getElementById('entrega').addEventListener('change', function () {

    const contenedor = document.getElementById('contenedorDireccion');
    const direccion = document.getElementById('direccion');

    if (this.value === 'domicilio') {
        contenedor.classList.remove('oculto');
        direccion.required = true;
    } else {
        contenedor.classList.add('oculto');
        direccion.required = false;
        direccion.value = '';
    }

});

// =========================================
// REGISTRAR PEDIDO
// =========================================

document.getElementById('formCompra').addEventListener('submit', async function (evento) {

    evento.preventDefault();

    if (carrito.length === 0) {
        mostrarNotificacion('Tu carrito está vacío.', true);
        return;
    }

    const boton = document.getElementById('btnConfirmar');

    const datos = {
        cliente: document.getElementById('cliente').value.trim(),
        telefono: document.getElementById('telefono').value.trim(),
        entrega: document.getElementById('entrega').value,
        direccion: document.getElementById('direccion').value.trim(),
        pago: document.getElementById('pago').value,
        productos: carrito.map(item => ({
            id: item.id,
            cantidad: Number(item.cantidad)
        }))
    };

    if (!datos.cliente || !datos.telefono || !datos.entrega || !datos.pago) {
        mostrarNotificacion('Completa todos los campos.', true);
        return;
    }

    if (datos.entrega === 'domicilio' && !datos.direccion) {
        mostrarNotificacion('Ingresa tu dirección de entrega.', true);
        return;
    }

    boton.disabled = true;
    boton.textContent = 'Registrando pedido...';

    try {
        const respuesta = await fetch(`${API}/pedidos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || resultado.error || 'No se pudo registrar el pedido.');
        }

        
        // Guardar los datos del pedido recibido del servidor
        const pedidoRegistrado = resultado.pedido;

        if (!pedidoRegistrado) {
            throw new Error('No se recibió la información del pedido.');
        }

        // Vaciar el carrito
        carrito = [];
        guardarCarrito();

        // Actualizar inventario del catálogo
        await cargarProductos();

        // Cerrar formulario
        cerrarModal('modalCheckout');

        document.getElementById('formCompra').reset();
        document.getElementById('contenedorDireccion').classList.add('oculto');

        // Guardar teléfono para futuras consultas
        localStorage.setItem('toxqui_telefono', datos.telefono);

        // Mostrar pantalla de compra exitosa
        mostrarPedidoExitoso(pedidoRegistrado);

    } catch (error) {
        console.error(error);
        mostrarNotificacion(error.message, true);

    } finally {
        boton.disabled = false;
        boton.textContent = 'Confirmar pedido';
    }

});

// =========================================
// CONSULTAR PEDIDOS
// =========================================

function mostrarPedidos() {
    document.getElementById('listaPedidos').innerHTML = '';

    const telefonoGuardado = localStorage.getItem('toxqui_telefono');

    if (telefonoGuardado) {
        document.getElementById('telefonoConsulta').value = telefonoGuardado;
    }

    abrirModal('modalPedidos');
}

document.getElementById('formConsultarPedidos').addEventListener('submit', async function (evento) {

    evento.preventDefault();

    const telefono = document.getElementById('telefonoConsulta').value.trim();
    const lista = document.getElementById('listaPedidos');

    lista.innerHTML = '<p>Consultando pedidos...</p>';

    try {
        const respuesta = await fetch(
            `${API}/pedidos?telefono=${encodeURIComponent(telefono)}`
        );

        const pedidos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(pedidos.mensaje || 'No se pudieron consultar los pedidos.');
        }

        if (!Array.isArray(pedidos) || pedidos.length === 0) {
            lista.innerHTML = `
                <div class="carrito-vacio">
                    <p>No encontramos pedidos asociados a ese teléfono.</p>
                </div>
            `;
            return;
        }

        lista.innerHTML = pedidos.map(pedido => {

            const productosPedido = (pedido.productos || []).map(item => `
                <p>
                    ${escaparHTML(item.nombre || 'Producto')}
                    × ${Number(item.cantidad)}
                </p>
            `).join('');

            return `
                <div class="pedido-card">

                    <h3>Pedido ${escaparHTML(pedido.folio)}</h3>

                    <p>
                        <strong>Fecha:</strong>
                        ${escaparHTML(pedido.fecha || 'No disponible')}
                    </p>

                    <p>
                        <strong>Cliente:</strong>
                        ${escaparHTML(pedido.cliente)}
                    </p>

                    <p>
                        <strong>Productos:</strong>
                    </p>

                    ${productosPedido}

                    <p>
                        <strong>Total:</strong>
                        ${formatoPrecio(pedido.total)}
                    </p>

                    <p>
                        <strong>Entrega:</strong>
                        ${pedido.entrega === 'domicilio'
                            ? 'A domicilio'
                            : 'Recoger en tienda'}
                    </p>

                    <span class="pedido-estado">
                        ${escaparHTML(pedido.estado || 'Registrado')}
                    </span>

                </div>
            `;

        }).join('');

    } catch (error) {
        console.error(error);
        lista.innerHTML = `<p>${escaparHTML(error.message)}</p>`;
    }

});

// =========================================
// CERRAR MODALES AL HACER CLIC FUERA
// =========================================

document.querySelectorAll('.modal').forEach(modal => {

    modal.addEventListener('click', function (evento) {

        if (evento.target === modal) {
            modal.classList.remove('visible');
        }

    });

});

// =========================================
// INICIALIZACIÓN
// =========================================

document.addEventListener('DOMContentLoaded', async () => {

    const telefonoGuardado = localStorage.getItem('toxqui_telefono');

    if (telefonoGuardado) {
        document.getElementById('telefono').value = telefonoGuardado;
        document.getElementById('telefonoConsulta').value = telefonoGuardado;
    }

    await cargarProductos();

});
