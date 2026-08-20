const initialProducts = [
    {
        id: 1,
        name: "Camiseta básica",
        description: "Camiseta de algodón para uso diario.",
        price: 24.99,
        stock: 34,
        is_active: true,
    },
    {
        id: 2,
        name: "Mochila urbana",
        description: "Mochila resistente con compartimento acolchado.",
        price: 59.50,
        stock: 8,
        is_active: true,
    },
    {
        id: 3,
        name: "Termo de acero",
        description: "Termo térmico de 500 ml.",
        price: 18.00,
        stock: 0,
        is_active: false,
    },
];

let products = [...initialProducts];
let sales = [];

const dialog = document.querySelector("#product-dialog");
const form = document.querySelector("#product-form");
const tableBody = document.querySelector("#products-table-body");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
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

const fields = {
    id: document.querySelector("#product-id"),
    name: document.querySelector("#product-name"),
    description: document.querySelector("#product-description"),
    price: document.querySelector("#product-price"),
    stock: document.querySelector("#product-stock"),
    is_active: document.querySelector("#product-active"),
};

function formatPrice(price) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "USD",
    }).format(price);
}

function renderProducts() {
    const query = searchInput.value.trim().toLowerCase();
    const filteredProducts = products.filter((product) =>
        `${product.name} ${product.description}`.toLowerCase().includes(query),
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
                    <button class="icon-button" type="button" data-action="edit" data-id="${product.id}" aria-label="Editar ${escapeHtml(product.name)}">✎</button>
                    <button class="icon-button delete" type="button" data-action="delete" data-id="${product.id}" aria-label="Eliminar ${escapeHtml(product.name)}">⌫</button>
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
    return value.replace(/[&<>'"]/g, (character) => ({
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
    fields.price.value = product?.price || "";
    fields.stock.value = product?.stock ?? "";
    fields.is_active.checked = product ? product.is_active : true;
    dialogTitle.textContent = product ? "Editar producto" : "Nuevo producto";
    dialog.showModal();
    fields.name.focus();
}

function closeForm() {
    dialog.close();
}

document.querySelector("#new-product-button").addEventListener("click", () => openForm());
document.querySelector("#close-dialog-button").addEventListener("click", closeForm);
document.querySelector("#cancel-button").addEventListener("click", closeForm);
searchInput.addEventListener("input", renderProducts);
document.querySelector("#sales-nav").addEventListener("click", (event) => { event.preventDefault(); productsView.hidden = true; salesView.hidden = false; document.querySelector("#sales-nav").classList.add("active"); document.querySelector(".nav-item.active[href='#products']")?.classList.remove("active"); renderSales(); });
function showProductsView() { document.body.classList.remove("sales-mode"); salesView.hidden = true; productsView.hidden = false; document.querySelector("#sales-nav").classList.remove("active"); document.querySelector(".nav-item[href='#products']").classList.add("active"); }
document.querySelector("#sales-nav").addEventListener("click", () => document.body.classList.add("sales-mode"));
document.querySelector(".nav-item[href='#products']").addEventListener("click", (event) => { event.preventDefault(); showProductsView(); });
document.querySelector("#back-to-products-button").addEventListener("click", showProductsView);
document.querySelector("#new-sale-button").addEventListener("click", openSaleForm);
document.querySelector("#close-sale-button").addEventListener("click", () => saleDialog.close());
document.querySelector("#cancel-sale-button").addEventListener("click", () => saleDialog.close());
document.querySelector("#close-detail-button").addEventListener("click", () => saleDetailDialog.close());
saleProduct.addEventListener("change", updateSaleTotal);
saleQuantity.addEventListener("input", updateSaleTotal);
salesSearchInput.addEventListener("input", renderSales);

tableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    const product = products.find((item) => item.id === id);
    if (button.dataset.action === "edit") openForm(product);
    if (button.dataset.action === "delete" && product && confirm(`¿Eliminar "${product.name}"?`)) {
        products = products.filter((item) => item.id !== id);
        renderProducts();
    }
});

salesTableBody.addEventListener("click", (event) => {
    const button = event.target.closest?.("button[data-action='view-sale']");
    if (!button) return;
    const sale = sales.find((item) => String(item.id) === String(button.dataset.id));
    showSaleDetail(sale);
});

saleForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const product = products.find((item) => item.id === Number(saleProduct.value));
    const quantity = Number(saleQuantity.value);
    if (!product || quantity < 1 || quantity > product.stock) {
        alert("La cantidad no puede superar el stock disponible.");
        return;
    }
    product.stock -= quantity;
    const saleDate = new Date();
    sales.unshift({ id: Date.now().toString().slice(-6), productId: product.id, productName: product.name, quantity, unit_price: product.price, total_amount: product.price * quantity, date: saleDate.toLocaleDateString("es-MX", { dateStyle: "medium" }), time: saleDate.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) });
    saleDialog.close();
    renderProducts();
    renderSales();
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const productData = {
        name: fields.name.value.trim(),
        description: fields.description.value.trim(),
        price: Number(fields.price.value),
        stock: Number(fields.stock.value),
        is_active: fields.is_active.checked,
    };
    const id = Number(fields.id.value);

    if (id) {
        products = products.map((product) => product.id === id ? { ...product, ...productData } : product);
    } else {
        products.push({ id: Date.now(), ...productData });
    }

    closeForm();
    renderProducts();
});

renderProducts();
renderSales();
