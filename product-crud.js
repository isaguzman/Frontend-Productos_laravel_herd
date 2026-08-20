// Configuración dinámica del Backend API
let API_BASE_URL = window.API_BASE_URL || (
    window.location.hostname.endsWith('.test') 
        ? 'http://tienda-api.test/api' 
        : (window.location.port === '8000' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
            ? 'http://127.0.0.1:8000/api' 
            : 'http://tienda-api.test/api')
);

// Estado de la aplicación (100% datos del Backend)
let products = [];
let sales = [];

// Elementos del DOM
const dialog = document.querySelector("#product-dialog");
const form = document.querySelector("#product-form");
const tableBody = document.querySelector("#products-table-body");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const showInactiveCheckbox = document.querySelector("#show-inactive-checkbox");
const dialogTitle = document.querySelector("#dialog-title");
const productsView = document.querySelector("#products");
const salesView = document.querySelector("#sales");
const salesTableBody = document.querySelector("#sales-table-body");
const salesEmptyState = document.querySelector("#sales-empty-state");
const salesSearchInput = document.querySelector("#sales-search-input");
const saleDialog = document.querySelector("#sale-dialog");
const saleForm = document.querySelector("#sale-form");
const saleProduct = document.querySelector("#sale-product");
const saleQuantity = document.querySelector("#sale-quantity");
const saleTotalPreview = document.querySelector("#sale-total-preview");
const saleDetailDialog = document.querySelector("#sale-detail-dialog");
const sidebarFooter = document.querySelector(".sidebar-footer");

const fields = {
    id: document.querySelector("#product-id"),
    name: document.querySelector("#product-name"),
    description: document.querySelector("#product-description"),
    price: document.querySelector("#product-price"),
    stock: document.querySelector("#product-stock"),
    is_active: document.querySelector("#product-active"),
};

// Cliente HTTP con reintentos y soporte para Laravel Herd / Artisan Serve
async function apiRequest(endpoint, options = {}) {
    const urlsToTry = [
        API_BASE_URL,
        'http://tienda-api.test/api',
        'http://127.0.0.1:8000/api',
        'http://localhost:8000/api'
    ];
    const uniqueUrls = [...new Set(urlsToTry)];

    let lastError = null;

    for (const baseUrl of uniqueUrls) {
        try {
            const url = `${baseUrl}${endpoint}`;
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...(options.headers || {})
                }
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                let errorMsg = data?.message;
                if (data?.errors) {
                    const validationMessages = Object.values(data.errors).flat().join('\n');
                    errorMsg = validationMessages || errorMsg;
                }
                const error = new Error(errorMsg || `Error ${response.status}: ${response.statusText}`);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            API_BASE_URL = baseUrl;
            updateConnectionStatus(true);
            return data;
        } catch (error) {
            if (error.status) {
                // Error de validación o del backend, no es error de red
                throw error;
            }
            lastError = error;
        }
    }

    updateConnectionStatus(false);
    throw lastError || new Error('No se pudo establecer conexión con el servidor backend.');
}

function updateConnectionStatus(isConnected) {
    if (!sidebarFooter) return;
    if (isConnected) {
        sidebarFooter.innerHTML = `<span class="status-dot"></span> Backend conectado`;
        const dot = sidebarFooter.querySelector('.status-dot');
        if (dot) {
            dot.style.background = '#67d6a5';
            dot.style.boxShadow = '0 0 0 4px rgba(103,214,165,.12)';
        }
    } else {
        sidebarFooter.innerHTML = `<span class="status-dot"></span> Backend sin conexión`;
        const dot = sidebarFooter.querySelector('.status-dot');
        if (dot) {
            dot.style.background = '#e65c5c';
            dot.style.boxShadow = '0 0 0 4px rgba(230,92,92,.12)';
        }
    }
}

function formatPrice(price) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "USD",
    }).format(Number(price) || 0);
}

// Carga de productos desde el backend (GET /api/products o GET /api/products/all)
async function fetchProducts() {
    try {
        const endpoint = showInactiveCheckbox?.checked ? "/products/all" : "/products";
        const responseData = await apiRequest(endpoint);
        const list = Array.isArray(responseData) ? responseData : (responseData?.data || []);
        products = list.map(item => ({
            id: Number(item.id),
            name: item.name || "",
            description: item.description || "",
            price: Number(item.price) || 0,
            stock: Number(item.stock) || 0,
            is_active: Boolean(item.is_active),
            created_at: item.created_at,
            updated_at: item.updated_at
        }));
        renderProducts();
        return products;
    } catch (error) {
        console.error("Error al obtener productos:", error);
        alert("Error al cargar productos desde la API: " + error.message);
        renderProducts();
    }
}

// Carga de ventas desde el backend (GET /api/sales)
async function fetchSales() {
    try {
        const responseData = await apiRequest("/sales");
        const list = responseData?.data || (Array.isArray(responseData) ? responseData : []);
        sales = list.map(item => {
            const createdAt = item.created_at ? new Date(item.created_at) : new Date();
            const prodName = item.product?.name || (products.find(p => p.id === item.product_id)?.name) || `Producto #${item.product_id}`;
            return {
                id: item.id,
                productId: item.product_id,
                productName: prodName,
                quantity: Number(item.quantity) || 0,
                unit_price: Number(item.unit_price) || 0,
                total_amount: Number(item.total_amount) || 0,
                date: createdAt.toLocaleDateString("es-MX", { dateStyle: "medium" }),
                time: createdAt.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
                rawDate: createdAt,
                product: item.product
            };
        });
        renderSales();
        return sales;
    } catch (error) {
        console.error("Error al obtener ventas:", error);
        alert("Error al cargar ventas desde la API: " + error.message);
        renderSales();
    }
}

function renderProducts() {
    const query = searchInput.value.trim().toLowerCase();
    const filteredProducts = products.filter((product) =>
        `${product.name} ${product.description}`.toLowerCase().includes(query)
    );

    tableBody.innerHTML = filteredProducts.map((product) => `
        <tr>
            <td class="product-name">${escapeHtml(product.name)}</td>
            <td class="product-description" title="${escapeHtml(product.description)}">${escapeHtml(product.description || "Sin descripción")}</td>
            <td class="price">${formatPrice(product.price)}</td>
            <td class="${product.stock < 10 ? "stock-low" : ""}">${product.stock} unidades</td>
            <td><span class="badge ${product.is_active ? "active" : "inactive"}">${product.is_active ? "Activo" : "Inactivo"}</span></td>
            <td>
                <div class="actions">
                    ${product.is_active ? `
                        <button class="icon-button" type="button" data-action="edit" data-id="${product.id}" aria-label="Editar ${escapeHtml(product.name)}" title="Editar producto">✎</button>
                        <button class="icon-button delete" type="button" data-action="delete" data-id="${product.id}" aria-label="Desactivar ${escapeHtml(product.name)}" title="Desactivar producto">⌫</button>
                    ` : `
                        <button class="icon-button activate" type="button" data-action="activate" data-id="${product.id}" aria-label="Dar de alta ${escapeHtml(product.name)}" title="Dar de alta producto">✓</button>
                    `}
                </div>
            </td>
        </tr>
    `).join("");

    emptyState.hidden = filteredProducts.length > 0;
    document.querySelector("#total-products").textContent = products.length;
    document.querySelector("#active-products").textContent = products.filter((product) => product.is_active).length;
    document.querySelector("#low-stock-products").textContent = products.filter((product) => product.stock < 10).length;
}

function renderSales() {
    const query = salesSearchInput.value.trim().toLowerCase();
    const filteredSales = sales.filter((sale) => `${sale.id} ${sale.productName}`.toLowerCase().includes(query));
    salesTableBody.innerHTML = filteredSales.map((sale) => `
        <tr>
            <td class="sale-number">#${sale.id}</td>
            <td class="sale-date">${sale.date}</td>
            <td class="price">${formatPrice(sale.total_amount)}</td>
            <td><button class="icon-button view-button" type="button" data-action="view-sale" data-id="${sale.id}" aria-label="Ver detalle de venta ${sale.id}">👁️</button></td>
        </tr>
    `).join("");
    salesEmptyState.hidden = filteredSales.length > 0;
    document.querySelector("#total-sales").textContent = sales.length;
    document.querySelector("#total-revenue").textContent = formatPrice(sales.reduce((sum, sale) => sum + sale.total_amount, 0));
    document.querySelector("#total-units").textContent = sales.reduce((sum, sale) => sum + sale.quantity, 0);
}

function populateSaleProducts() {
    const availableProducts = products.filter((product) => product.is_active && product.stock > 0);
    saleProduct.innerHTML = availableProducts.length
        ? availableProducts.map((product) => `<option value="${product.id}">${escapeHtml(product.name)} · ${formatPrice(product.price)} · ${product.stock} disponibles</option>`).join("")
        : '<option value="">No hay productos disponibles</option>';
    updateSaleTotal();
}

function updateSaleTotal() {
    const product = products.find((item) => item.id === Number(saleProduct.value));
    saleTotalPreview.textContent = product ? formatPrice(product.price * Number(saleQuantity.value || 0)) : formatPrice(0);
}

function openSaleForm() {
    saleForm.reset();
    saleQuantity.value = 1;
    populateSaleProducts();
    openDialog(saleDialog);
}

function openDialog(targetDialog) {
    if (typeof targetDialog.showModal === "function") {
        targetDialog.showModal();
    } else {
        targetDialog.setAttribute("open", "");
    }
}

function closeDialog(targetDialog) {
    if (typeof targetDialog.close === "function") {
        targetDialog.close();
    } else {
        targetDialog.removeAttribute("open");
    }
}

function showSaleDetail(sale) {
    if (!sale) return;
    document.querySelector("#sale-detail-content").innerHTML = `
        <div class="detail-status"><span class="badge active">Venta completada</span><strong>#${sale.id}</strong></div>
        <div class="detail-product"><div class="detail-product-icon">▤</div><div><strong>${escapeHtml(sale.productName)}</strong><span>Producto vendido</span></div></div>
        <div class="detail-grid"><div><span>Fecha de venta</span><strong>${sale.date}</strong></div><div><span>Hora de venta</span><strong>${sale.time}</strong></div><div><span>Cantidad vendida</span><strong>${sale.quantity} unidades</strong></div><div><span>Precio por unidad</span><strong>${formatPrice(sale.unit_price)}</strong></div><div class="detail-total-cell"><span>Total por cantidad</span><strong class="detail-total">${formatPrice(sale.total_amount)}</strong></div></div>
    `;
    openDialog(saleDetailDialog);
}

function escapeHtml(value = "") {
    return String(value).replace(/[&<>'"]/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
    })[character]);
}

function openForm(product = null) {
    form.reset();
    fields.id.value = product?.id || "";
    fields.name.value = product?.name || "";
    fields.description.value = product?.description || "";
    fields.price.value = product != null ? product.price : "";
    fields.stock.value = product != null ? product.stock : "";
    fields.is_active.checked = product ? product.is_active : true;
    dialogTitle.textContent = product ? "Editar producto" : "Nuevo producto";
    openDialog(dialog);
    fields.name.focus();
}

function closeForm() {
    closeDialog(dialog);
}

// Event Listeners
document.querySelector("#new-product-button").addEventListener("click", () => openForm());
document.querySelector("#close-dialog-button").addEventListener("click", closeForm);
document.querySelector("#cancel-button").addEventListener("click", closeForm);
searchInput.addEventListener("input", renderProducts);
showInactiveCheckbox?.addEventListener("change", fetchProducts);

document.querySelector("#sales-nav").addEventListener("click", (event) => {
    event.preventDefault();
    productsView.hidden = true;
    salesView.hidden = false;
    document.body.classList.add("sales-mode");
    document.querySelector("#sales-nav").classList.add("active");
    document.querySelector(".nav-item.active[href='#products']")?.classList.remove("active");
    fetchSales();
});

function showProductsView() {
    document.body.classList.remove("sales-mode");
    salesView.hidden = true;
    productsView.hidden = false;
    document.querySelector("#sales-nav").classList.remove("active");
    document.querySelector(".nav-item[href='#products']").classList.add("active");
    fetchProducts();
}

document.querySelector(".nav-item[href='#products']").addEventListener("click", (event) => {
    event.preventDefault();
    showProductsView();
});
document.querySelector("#back-to-products-button").addEventListener("click", showProductsView);
document.querySelector("#new-sale-button").addEventListener("click", openSaleForm);
document.querySelector("#close-sale-button").addEventListener("click", () => closeDialog(saleDialog));
document.querySelector("#cancel-sale-button").addEventListener("click", () => closeDialog(saleDialog));
document.querySelector("#close-detail-button").addEventListener("click", () => closeDialog(saleDetailDialog));
saleProduct.addEventListener("change", updateSaleTotal);
saleQuantity.addEventListener("input", updateSaleTotal);
salesSearchInput.addEventListener("input", renderSales);

// Acciones en la tabla de productos (Editar / Desactivar / Dar de alta)
tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    const product = products.find((item) => item.id === id);

    // Editar solo si está activo
    if (button.dataset.action === "edit" && product?.is_active) {
        openForm(product);
    }
    
    // Desactivar producto activo
    if (button.dataset.action === "delete" && product && confirm(`¿Desactivar "${product.name}"?`)) {
        try {
            await apiRequest(`/products/${id}`, {
                method: "DELETE",
            });
            await fetchProducts();
        } catch (error) {
            console.error("Error al desactivar producto:", error);
            alert("No se pudo desactivar el producto: " + error.message);
        }
    }

    // Dar de alta / reactivar producto inactivo
    if (button.dataset.action === "activate" && product && confirm(`¿Dar de alta el producto "${product.name}"?`)) {
        try {
            await apiRequest(`/products/${id}/activate`, {
                method: "PATCH",
            });
            await fetchProducts();
        } catch (error) {
            console.error("Error al dar de alta producto:", error);
            alert("No se pudo dar de alta el producto: " + error.message);
        }
    }
});

// Acciones en la tabla de ventas (Ver detalle)
salesTableBody.addEventListener("click", (event) => {
    const button = event.target.closest?.("button[data-action='view-sale']");
    if (!button) return;
    const sale = sales.find((item) => String(item.id) === String(button.dataset.id));
    showSaleDetail(sale);
});

// Registrar venta (POST /api/sales)
saleForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const productId = Number(saleProduct.value);
    const quantity = Number(saleQuantity.value);
    const product = products.find((item) => item.id === productId);

    if (!product || quantity < 1 || quantity > product.stock) {
        alert("La cantidad no puede superar el stock disponible.");
        return;
    }

    try {
        await apiRequest("/sales", {
            method: "POST",
            body: JSON.stringify({
                product_id: productId,
                quantity: quantity,
            }),
        });

        closeDialog(saleDialog);
        // Actualizamos inventario y ventas
        await Promise.all([fetchProducts(), fetchSales()]);
    } catch (error) {
        console.error("Error al registrar la venta:", error);
        alert("No se pudo registrar la venta: " + error.message);
    }
});

// Guardar producto nuevo o existente (POST /api/products o PUT /api/products/{id})
form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const productData = {
        name: fields.name.value.trim(),
        description: fields.description.value.trim() || null,
        price: Number(fields.price.value),
        stock: Number(fields.stock.value),
        is_active: fields.is_active.checked,
    };
    const id = fields.id.value;

    try {
        if (id) {
            await apiRequest(`/products/${id}`, {
                method: "PUT",
                body: JSON.stringify(productData),
            });
        } else {
            await apiRequest("/products", {
                method: "POST",
                body: JSON.stringify(productData),
            });
        }

        closeForm();
        await fetchProducts();
    } catch (error) {
        console.error("Error al guardar producto:", error);
        alert("No se pudo guardar el producto: " + error.message);
    }
});

// Inicialización
fetchProducts();
fetchSales();
