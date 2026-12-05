// ======================================
// CONFIGURACIÓN
// ======================================

const API = '/api';

let productos = [];
let carrito = JSON.parse(localStorage.getItem('toxqui_carrito')) || [];
let categoriaActual = 'Todos';

// ======================================
// FUNCIONES GENERALES
// ======================================

function formatoPrecio(cantidad) {
    return Number(cantidad).toLocaleString('es-MX', {
        style: 'currency',
        currency: 'MXN'
    });
}

function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, caracter => ({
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

function mostrarNotificacion(mensaje) {
    const notificacion = document.getElementById('notificacion');

    notificacion.textContent = mensaje;
    notificacion.classList.add('visible');

    setTimeout(() => {
        notificacion.classList.remove('visible');
    }, 3000);
}

function abrirModal(id) {
    document.getElementById(id).classList.add('visible');
}

function cerrarModal(id) {
    document.getElementById(id).classList.remove('visible');
}

// Cerrar modal al presionar fuera de su contenido
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', event => {
        if (event.target === modal) {
            modal.classList.remove('visible');
        }
    });
});

// ======================================
// CARGAR PRODUCTOS DEL BACKEND
// ======================================

async function cargarProductos() {
    const catalogo = document.getElementById('catalogo');

    try {
        const respuesta = await fetch(`${API}/productos`);

        if (!respuesta.ok) {
            throw new Error('No fue posible consultar el catálogo.');
        }

        productos = await respuesta.json();

        mostrarProductos();
        actualizarContador();

    } catch (error) {
        console.error(error);

        catalogo.innerHTML = `
            <p class="cargando">
                No se pudo conectar con el servidor.
                Intenta nuevamente más tarde.
            </p>
        `;
    }
}

// ======================================
// MOSTRAR CATÁLOGO
// ======================================

function mostrarProductos() {
    const catalogo = document.getElementById('catalogo');

    const productosFiltrados = categoriaActual === 'Todos'
        ? productos
        : productos.filter(
            producto => producto.categoria === categoriaActual
        );

    if (productosFiltrados.length === 0) {
        catalogo.innerHTML = `
            <p class="cargando">No hay productos en esta categoría.</p>
        `;
        return;
    }

    catalogo.innerHTML = productosFiltrados.map(producto => `
        <article class="producto">

            <img
                src="${escaparHTML(producto.imagen)}"
                alt="${escaparHTML(producto.nombre)}"
                loading="lazy"
                onerror="this.src='https://placehold.co/600x400?text=Producto'">

            <div class="producto-info">

                <span class="producto-categoria">
                    ${escaparHTML(producto.categoria)}
                </span>

                <h3>${escaparHTML(producto.nombre)}</h3>

                <p>${escaparHTML(producto.descripcion)}</p>

                <div class="producto-precio">
                    ${formatoPrecio(producto.precio)}
                </div>

                <div class="producto-stock">
                    Disponibles: ${producto.stock}
                </div>

                <button
                    class="btn-agregar"
                    onclick="agregarCarrito(${producto.id})"
                    ${producto.stock <= 0 ? 'disabled' : ''}>

                    ${producto.stock <= 0
                        ? 'Agotado'
                        : 'Agregar al carrito'}

                </button>

            </div>
        </article>
    `).join('');
}

// ======================================
// FILTRAR PRODUCTOS
// ======================================

function filtrarProductos(categoria, boton) {
    categoriaActual = categoria;

    document.querySelectorAll('.filtro').forEach(filtro => {
        filtro.classList.remove('activo');
    });

    boton.classList.add('activo');

    mostrarProductos();
}

// ======================================
// CARRITO
// ======================================

function agregarCarrito(id) {
    const producto = productos.find(p => p.id === id);

    if (!producto) {
        mostrarNotificacion('Producto no encontrado.');
        return;
    }

    const existente = carrito.find(item => item.id === id);
    const cantidadActual = existente ? existente.cantidad : 0;

    if (cantidadActual >= producto.stock) {
        mostrarNotificacion('No hay más existencias disponibles.');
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
    mostrarNotificacion('Producto agregado al carrito.');
}

function actualizarContador() {
    const cantidad = carrito.reduce(
        (total, item) => total + item.cantidad,
        0
    );

    document.getElementById('contadorCarrito').textContent = cantidad;
}

function abrirCarrito() {
    mostrarCarrito();
    abrirModal('modalCarrito');
}

function mostrarCarrito() {
    const contenido = document.getElementById('contenidoCarrito');
    const totalElemento = document.getElementById('totalCarrito');

    let total = 0;

    if (carrito.length === 0) {
        contenido.innerHTML = `
            <div class="carrito-vacio">
                <span>🛒</span>
                <p>Tu carrito está vacío.</p>
            </div>
        `;

        totalElemento.textContent = formatoPrecio(0);
        return;
    }

    contenido.innerHTML = carrito.map(item => {
        const producto = productos.find(p => p.id === item.id);

        if (!producto) return '';

        const subtotal = producto.precio * item.cantidad;
        total += subtotal;

        return `
            <div class="item-carrito">

                <div>
                    <h4>${escaparHTML(producto.nombre)}</h4>
                    <small>
                        ${formatoPrecio(producto.precio)} por unidad
                    </small>
                    <p>
                        Subtotal: ${formatoPrecio(subtotal)}
                    </p>
                </div>

                <div class="controles-cantidad">

                    <button onclick="cambiarCantidad(${producto.id}, -1)">
                        -
                    </button>

                    <strong>${item.cantidad}</strong>

                    <button onclick="cambiarCantidad(${producto.id}, 1)">
                        +
                    </button>

                    <button
                        class="eliminar"
                        onclick="eliminarCarrito(${producto.id})">
                        ×
                    </button>

                </div>

            </div>
        `;
    }).join('');

    totalElemento.textContent = formatoPrecio(total);
}

function cambiarCantidad(id, cambio) {
    const item = carrito.find(p => p.id === id);
    const producto = productos.find(p => p.id === id);

    if (!item || !producto) return;

    const nuevaCantidad = item.cantidad + cambio;

    if (nuevaCantidad <= 0) {
        eliminarCarrito(id);
        return;
    }

    if (nuevaCantidad > producto.stock) {
        mostrarNotificacion('No hay suficientes existencias.');
        return;
    }

    item.cantidad = nuevaCantidad;

    guardarCarrito();
    mostrarCarrito();
}

function eliminarCarrito(id) {
    carrito = carrito.filter(item => item.id !== id);

    guardarCarrito();
    mostrarCarrito();

    mostrarNotificacion('Producto eliminado.');
}

// ======================================
// FINALIZAR COMPRA
// ======================================

function calcularTotal() {
    return carrito.reduce((total, item) => {
        const producto = productos.find(p => p.id === item.id);

        return total + (
            producto
                ? producto.precio * item.cantidad
                : 0
        );
    }, 0);
}

function abrirCheckout() {
    if (carrito.length === 0) {
        mostrarNotificacion('Agrega productos antes de comprar.');
        return;
    }

    cerrarModal('modalCarrito');

    document.getElementById('totalCheckout').textContent =
        formatoPrecio(calcularTotal());

    abrirModal('modalCheckout');
}

// Mostrar u ocultar dirección
document.getElementById('entrega').addEventListener('change', event => {
    const contenedor = document.getElementById('contenedorDireccion');
    const direccion = document.getElementById('direccion');

    const esDomicilio = event.target.value === 'domicilio';

    contenedor.classList.toggle('oculto', !esDomicilio);
    direccion.required = esDomicilio;

    if (!esDomicilio) {
        direccion.value = '';
    }
});

// ======================================
// ENVIAR PEDIDO AL BACKEND
// ======================================

document.getElementById('formCompra').addEventListener(
    'submit',
    async event => {

        event.preventDefault();

        if (carrito.length === 0) {
            mostrarNotificacion('Tu carrito está vacío.');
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
                cantidad: item.cantidad
            }))
        };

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
                throw new Error(
                    resultado.mensaje || 'No se pudo registrar el pedido.'
                );
            }

            const pedido = resultado.pedido;

            // Guardar el teléfono para facilitar futuras consultas
            localStorage.setItem(
                'toxqui_telefono',
                datos.telefono
            );

            // Vaciar carrito después de confirmar el pedido
            carrito = [];
            guardarCarrito();

            cerrarModal('modalCheckout');

            document.getElementById('formCompra').reset();

            document.getElementById('contenedorDireccion')
                .classList.add('oculto');

            await cargarProductos();

            mostrarNotificacion(
                `¡Pedido registrado! Folio: ${pedido.folio}`
            );

            // Mostrar confirmación
            alert(
                `¡Gracias por tu compra!\n\n` +
                `Folio: ${pedido.folio}\n` +
                `Cliente: ${pedido.cliente}\n` +
                `Total: ${formatoPrecio(pedido.total)}\n` +
                `Estado: ${pedido.estado}\n\n` +
                `Tu pedido quedó registrado correctamente.`
            );

        } catch (error) {
            console.error(error);
            mostrarNotificacion(error.message);
        } finally {
            boton.disabled = false;
            boton.textContent = 'Confirmar pedido';
        }
    }
);

// ======================================
// CONSULTAR PEDIDOS
// ======================================

function mostrarPedidos() {
    document.getElementById('listaPedidos').innerHTML = '';

    const telefonoGuardado = localStorage.getItem('toxqui_telefono');

    if (telefonoGuardado) {
        document.getElementById('telefonoConsulta').value =
            telefonoGuardado;
    }

    abrirModal('modalPedidos');
}

document.getElementById('formConsultarPedidos').addEventListener(
    'submit',
    async event => {

        event.preventDefault();

        const telefono = document.getElementById(
            'telefonoConsulta'
        ).value.trim();

        const lista = document.getElementById('listaPedidos');

        lista.innerHTML = '<p>Consultando pedidos...</p>';

        try {
            const respuesta = await fetch(
                `${API}/pedidos?telefono=${encodeURIComponent(telefono)}`
            );

            const pedidos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    pedidos.mensaje || 'No fue posible consultar los pedidos.'
                );
            }

            if (pedidos.length === 0) {
                lista.innerHTML = `
                    <div class="carrito-vacio">
                        <span>📦</span>
                        <p>No encontramos pedidos con ese teléfono.</p>
                    </div>
                `;
                return;
            }

            lista.innerHTML = pedidos.map(pedido => `
                <article class="pedido-card">

                    <h3>Pedido ${escaparHTML(pedido.folio)}</h3>

                    <p>
                        <strong>Fecha:</strong>
                        ${new Date(pedido.fecha).toLocaleString('es-MX')}
                    </p>

                    <p>
                        <strong>Cliente:</strong>
                        ${escaparHTML(pedido.cliente)}
                    </p>

                    <p>
                        <strong>Entrega:</strong>
                        ${pedido.entrega === 'domicilio'
                            ? 'A domicilio'
                            : 'Recoger en tienda'}
                    </p>

                    <p>
                        <strong>Dirección:</strong>
                        ${escaparHTML(pedido.direccion)}
                    </p>

                    <p>
                        <strong>Productos:</strong>
                    </p>

                    ${pedido.productos.map(item => `
                        <p>
                            ${item.cantidad} x ${escaparHTML(item.nombre)}
                            — ${formatoPrecio(item.subtotal)}
                        </p>
                    `).join('')}

                    <span class="pedido-estado">
                        ${escaparHTML(pedido.estado)}
                    </span>

                    <p>
                        <strong>Total:</strong>
                        ${formatoPrecio(pedido.total)}
                    </p>

                    <p>
                        <strong>Pago:</strong>
                        ${pedido.pago === 'simulado'
                            ? 'Pago electrónico simulado'
                            : 'Efectivo'}
                    </p>

                </article>
            `).join('');

        } catch (error) {
            console.error(error);

            lista.innerHTML = `
                <p>${escaparHTML(error.message)}</p>
            `;
        }
    }
);

// ======================================
// INICIALIZAR SISTEMA
// ======================================

document.addEventListener('DOMContentLoaded', () => {
    cargarProductos();

    document.getElementById('telefonoConsulta').value =
        localStorage.getItem('toxqui_telefono') || '';
});