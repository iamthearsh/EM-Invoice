/**
 * EM Invoice - Main Application JavaScript
 */

// Invoice Data
let invoiceData = {
    business: { name: '', email: '', phone: '', address: '' },
    client: { name: '', email: '', address: '' },
    invoice: { number: '', date: '', dueDate: '' },
    currency: '$',
    taxRate: 0,
    taxName: 'Tax',
    notes: '',
    items: []
};

let currentTemplate = 'modern';
let accentColor = '#667eea';
let itemIdCounter = 0;

// Initialize
document.addEventListener('DOMContentLoaded', function () {
    initInputListeners();
    initTemplateSelection();
    initColorPicker();
    setDefaultDates();
    loadFromStorage();
    addItem(); // Start with one item
    renderInvoice();
});

// Set default dates
function setDefaultDates() {
    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(dueDate.getDate() + 30);

    document.getElementById('invoice-date').value = formatDate(today);
    document.getElementById('due-date').value = formatDate(dueDate);

    invoiceData.invoice.date = formatDate(today);
    invoiceData.invoice.dueDate = formatDate(dueDate);
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

function formatDisplayDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Input Listeners
function initInputListeners() {
    // Business fields
    ['business-name', 'business-email', 'business-phone', 'business-address'].forEach(id => {
        const field = id.replace('business-', '');
        document.getElementById(id).addEventListener('input', function () {
            invoiceData.business[field] = this.value;
            saveToStorage();
            renderInvoice();
        });
    });

    // Client fields
    ['client-name', 'client-email', 'client-address'].forEach(id => {
        const field = id.replace('client-', '');
        document.getElementById(id).addEventListener('input', function () {
            invoiceData.client[field] = this.value;
            saveToStorage();
            renderInvoice();
        });
    });

    // Invoice fields
    document.getElementById('invoice-number').addEventListener('input', function () {
        invoiceData.invoice.number = this.value;
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('invoice-date').addEventListener('input', function () {
        invoiceData.invoice.date = this.value;
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('due-date').addEventListener('input', function () {
        invoiceData.invoice.dueDate = this.value;
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('currency').addEventListener('change', function () {
        invoiceData.currency = this.value;
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('tax-rate').addEventListener('input', function () {
        invoiceData.taxRate = parseFloat(this.value) || 0;
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('tax-name').addEventListener('input', function () {
        invoiceData.taxName = this.value || 'Tax';
        saveToStorage();
        renderInvoice();
    });

    document.getElementById('notes').addEventListener('input', function () {
        invoiceData.notes = this.value;
        saveToStorage();
        renderInvoice();
    });
}

// Template Selection
function initTemplateSelection() {
    document.querySelectorAll('.template-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentTemplate = this.dataset.template;
            saveToStorage();
            renderInvoice();
        });
    });
}

// Color Picker
function initColorPicker() {
    document.getElementById('accent-color').addEventListener('input', function () {
        accentColor = this.value;
        saveToStorage();
        renderInvoice();
    });
}

// Add Item
function addItem() {
    const id = ++itemIdCounter;
    invoiceData.items.push({
        id: id,
        description: '',
        quantity: 1,
        rate: 0
    });

    renderItemsTable();
    saveToStorage();
}

// Remove Item
function removeItem(id) {
    invoiceData.items = invoiceData.items.filter(item => item.id !== id);
    renderItemsTable();
    renderInvoice();
    saveToStorage();
}

// Update Item
function updateItem(id, field, value) {
    const item = invoiceData.items.find(i => i.id === id);
    if (item) {
        if (field === 'quantity' || field === 'rate') {
            item[field] = parseFloat(value) || 0;
        } else {
            item[field] = value;
        }
        renderInvoice();
        saveToStorage();
    }
}

// Render Items Table
function renderItemsTable() {
    const tbody = document.getElementById('items-body');
    tbody.innerHTML = invoiceData.items.map(item => `
        <tr>
            <td>
                <input type="text" value="${item.description}" placeholder="Item description" 
                    onchange="updateItem(${item.id}, 'description', this.value)">
            </td>
            <td>
                <input type="number" value="${item.quantity}" min="1" style="width:60px;text-align:right;"
                    onchange="updateItem(${item.id}, 'quantity', this.value)">
            </td>
            <td>
                <input type="number" value="${item.rate}" min="0" step="0.01" style="width:80px;text-align:right;"
                    onchange="updateItem(${item.id}, 'rate', this.value)">
            </td>
            <td style="font-weight:500;">
                ${invoiceData.currency}${(item.quantity * item.rate).toFixed(2)}
            </td>
            <td>
                <button class="btn-remove" onclick="removeItem(${item.id})">✕</button>
            </td>
        </tr>
    `).join('');
}

// Calculate Totals
function calculateTotals() {
    const subtotal = invoiceData.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
    const tax = subtotal * (invoiceData.taxRate / 100);
    const total = subtotal + tax;

    return { subtotal, tax, total };
}

// Render Invoice
function renderInvoice() {
    const preview = document.getElementById('invoice-preview');
    preview.className = 'invoice-preview ' + currentTemplate;
    preview.style.setProperty('--invoice-accent', accentColor);

    const { subtotal, tax, total } = calculateTotals();
    const b = invoiceData.business;
    const c = invoiceData.client;
    const inv = invoiceData.invoice;
    const cur = invoiceData.currency;

    let headerHTML = '';
    let detailsHTML = '';

    if (currentTemplate === 'modern') {
        headerHTML = `
            <div class="invoice-header">
                <div class="business-info">
                    <h1>${b.name || 'Your Business'}</h1>
                    ${b.email ? `<p>📧 ${b.email}</p>` : ''}
                    ${b.phone ? `<p>📱 ${b.phone}</p>` : ''}
                    ${b.address ? `<p>📍 ${b.address.replace(/\n/g, ', ')}</p>` : ''}
                </div>
                <div class="invoice-title">
                    <h2>INVOICE</h2>
                    <p class="invoice-number">${inv.number || 'INV-001'}</p>
                </div>
            </div>
            <div class="invoice-details">
                <div class="client-info">
                    <h3>Bill To</h3>
                    <p><strong>${c.name || 'Client Name'}</strong></p>
                    ${c.email ? `<p>${c.email}</p>` : ''}
                    ${c.address ? `<p>${c.address.replace(/\n/g, '<br>')}</p>` : ''}
                </div>
                <div class="dates-info">
                    <h3>Invoice Details</h3>
                    <p><strong>Date:</strong> ${formatDisplayDate(inv.date)}</p>
                    <p><strong>Due Date:</strong> ${formatDisplayDate(inv.dueDate)}</p>
                </div>
            </div>
        `;
    } else {
        headerHTML = `
            <div class="invoice-header">
                <div class="business-info">
                    <h1>${b.name || 'Your Business'}</h1>
                    <p>${[b.email, b.phone].filter(Boolean).join(' | ')}</p>
                    ${b.address ? `<p>${b.address.replace(/\n/g, ', ')}</p>` : ''}
                </div>
                <div class="invoice-title">
                    <h2>INVOICE</h2>
                    <p>${inv.number || 'INV-001'}</p>
                </div>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:30px;">
                <div>
                    <p style="color:#64748b;font-size:12px;margin-bottom:5px;">BILL TO</p>
                    <p><strong>${c.name || 'Client Name'}</strong></p>
                    ${c.email ? `<p>${c.email}</p>` : ''}
                </div>
                <div style="text-align:right;">
                    <p><strong>Date:</strong> ${formatDisplayDate(inv.date)}</p>
                    <p><strong>Due:</strong> ${formatDisplayDate(inv.dueDate)}</p>
                </div>
            </div>
        `;
    }

    // Render only header and details (items table is always visible for editing)
    preview.innerHTML = headerHTML + `
        <div class="items-section">
            <table class="items-table" id="items-table">
                <thead>
                    <tr>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>Amount</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody id="items-body"></tbody>
            </table>
            <button class="btn-add-item" onclick="addItem()">+ Add Item</button>
        </div>
        <div class="totals-section">
            <table class="totals-table">
                <tr>
                    <td>Subtotal</td>
                    <td>${cur}${subtotal.toFixed(2)}</td>
                </tr>
                ${invoiceData.taxRate > 0 ? `
                <tr>
                    <td>${invoiceData.taxName} (${invoiceData.taxRate}%)</td>
                    <td>${cur}${tax.toFixed(2)}</td>
                </tr>
                ` : ''}
                <tr class="total-row">
                    <td>Total</td>
                    <td>${cur}${total.toFixed(2)}</td>
                </tr>
            </table>
        </div>
        ${invoiceData.notes ? `
        <div class="notes-section">
            <h4>Notes</h4>
            <p>${invoiceData.notes.replace(/\n/g, '<br>')}</p>
        </div>
        ` : ''}
    `;

    renderItemsTable();
}

// Print
function printInvoice() {
    window.print();
}

// Download PDF (browser print)
function downloadPDF() {
    window.print();
}

// Save Draft
function saveDraft() {
    saveToStorage();
    alert('Draft saved successfully!');
}

// Clear All
function clearAll() {
    if (confirm('Are you sure you want to clear all data?')) {
        localStorage.removeItem('em-invoice-data');
        location.reload();
    }
}

// LocalStorage
function saveToStorage() {
    const data = {
        invoiceData,
        currentTemplate,
        accentColor
    };
    localStorage.setItem('em-invoice-data', JSON.stringify(data));
}

function loadFromStorage() {
    const saved = localStorage.getItem('em-invoice-data');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            invoiceData = data.invoiceData || invoiceData;
            currentTemplate = data.currentTemplate || 'modern';
            accentColor = data.accentColor || '#667eea';

            // Populate form
            document.getElementById('business-name').value = invoiceData.business.name || '';
            document.getElementById('business-email').value = invoiceData.business.email || '';
            document.getElementById('business-phone').value = invoiceData.business.phone || '';
            document.getElementById('business-address').value = invoiceData.business.address || '';
            document.getElementById('client-name').value = invoiceData.client.name || '';
            document.getElementById('client-email').value = invoiceData.client.email || '';
            document.getElementById('client-address').value = invoiceData.client.address || '';
            document.getElementById('invoice-number').value = invoiceData.invoice.number || '';
            document.getElementById('invoice-date').value = invoiceData.invoice.date || '';
            document.getElementById('due-date').value = invoiceData.invoice.dueDate || '';
            document.getElementById('currency').value = invoiceData.currency || '$';
            document.getElementById('tax-rate').value = invoiceData.taxRate || 0;
            document.getElementById('tax-name').value = invoiceData.taxName || '';
            document.getElementById('notes').value = invoiceData.notes || '';
            document.getElementById('accent-color').value = accentColor;

            document.querySelectorAll('.template-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.template === currentTemplate);
            });

            // Set item counter to avoid ID conflicts
            if (invoiceData.items.length) {
                itemIdCounter = Math.max(...invoiceData.items.map(i => i.id));
            }
        } catch (e) { }
    }
}
