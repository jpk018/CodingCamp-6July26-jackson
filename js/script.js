// ===== Global State =====
let transactions = [];
let currentSort = 'default';
let threshold = 50;
let theme = 'light';
let pieChartInstance = null;

// ===== Constants =====
const CATEGORY_COLORS = {
    Food: '#4f46e5',
    Transport: '#10b981',
    Fun: '#f59e0b'
};

// ===== Storage Functions =====

/**
 * Check if localStorage is available
 */
function isLocalStorageAvailable() {
    try {
        const test = '__test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Save transactions to localStorage
 */
function saveTransactions() {
    if (!isLocalStorageAvailable()) return;
    try {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    } catch (e) {
        console.error('Failed to save transactions:', e);
    }
}

/**
 * Load transactions from localStorage
 */
function loadTransactions() {
    if (!isLocalStorageAvailable()) return [];
    try {
        const data = localStorage.getItem('transactions');
        if (!data) return [];
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
            console.error('Invalid transaction data, starting with empty list.');
            return [];
        }
        return parsed;
    } catch (e) {
        console.error('Failed to load transactions:', e);
        return [];
    }
}

/**
 * Save threshold to localStorage
 */
function saveThreshold(value) {
    if (!isLocalStorageAvailable()) return;
    try {
        localStorage.setItem('threshold', value.toString());
    } catch (e) {
        console.error('Failed to save threshold:', e);
    }
}

/**
 * Load threshold from localStorage
 */
function loadThreshold() {
    if (!isLocalStorageAvailable()) return 50;
    try {
        const value = localStorage.getItem('threshold');
        if (!value) return 50;
        const parsed = parseFloat(value);
        return isNaN(parsed) || parsed < 0 ? 50 : parsed;
    } catch (e) {
        console.error('Failed to load threshold:', e);
        return 50;
    }
}

/**
 * Save sort mode to localStorage
 */
function saveSortMode(mode) {
    if (!isLocalStorageAvailable()) return;
    try {
        localStorage.setItem('sortMode', mode);
    } catch (e) {
        console.error('Failed to save sort mode:', e);
    }
}

/**
 * Load sort mode from localStorage
 */
function loadSortMode() {
    if (!isLocalStorageAvailable()) return 'default';
    try {
        const value = localStorage.getItem('sortMode');
        const validModes = ['default', 'high-to-low', 'low-to-high', 'category-az'];
        return validModes.includes(value) ? value : 'default';
    } catch (e) {
        console.error('Failed to load sort mode:', e);
        return 'default';
    }
}

/**
 * Save theme to localStorage
 */
function saveTheme(value) {
    if (!isLocalStorageAvailable()) return;
    try {
        localStorage.setItem('theme', value);
    } catch (e) {
        console.error('Failed to save theme:', e);
    }
}

/**
 * Load theme from localStorage
 */
function loadTheme() {
    if (!isLocalStorageAvailable()) return 'light';
    try {
        const value = localStorage.getItem('theme');
        return value === 'dark' ? 'dark' : 'light';
    } catch (e) {
        console.error('Failed to load theme:', e);
        return 'light';
    }
}

// ===== Validation Functions =====

/**
 * Validate transaction input
 */
function validateTransactionInput(name, amountStr, category) {
    const errors = [];
    
    // Validate name
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length === 0) {
        errors.push('Item Name tidak boleh kosong.');
    }
    if (trimmedName.length > 100) {
        errors.push('Item Name tidak boleh lebih dari 100 karakter.');
    }
    
    // Validate amount
    const amount = parseFloat(amountStr);
    if (!amountStr || amountStr.trim() === '') {
        errors.push('Amount tidak boleh kosong.');
    } else if (isNaN(amount)) {
        errors.push('Amount harus berupa angka.');
    } else if (amount <= 0) {
        errors.push('Amount harus lebih dari 0.');
    } else if (amount > 999999999) {
        errors.push('Amount tidak boleh melebihi 999,999,999.');
    }
    
    // Validate category
    if (!category || !['Food', 'Transport', 'Fun'].includes(category)) {
        errors.push('Category tidak valid.');
    }
    
    return {
        valid: errors.length === 0,
        errors: errors
    };
}

// ===== Compute / Pure Functions =====

/**
 * Compute total balance from all transactions
 */
function computeTotal(txList) {
    return txList.reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Compute total amount per category
 */
function computeCategoryTotals(txList) {
    const totals = {};
    
    txList.forEach(tx => {
        if (!totals[tx.category]) {
            totals[tx.category] = 0;
        }
        totals[tx.category] += tx.amount;
    });
    
    return Object.entries(totals).map(([category, total]) => ({
        category,
        total
    }));
}

/**
 * Sort transactions based on sort mode
 */
function sortTransactions(txList, sortMode) {
    const sorted = [...txList];
    
    switch (sortMode) {
        case 'high-to-low':
            sorted.sort((a, b) => {
                if (b.amount !== a.amount) {
                    return b.amount - a.amount;
                }
                return b.timestamp - a.timestamp;
            });
            break;
            
        case 'low-to-high':
            sorted.sort((a, b) => {
                if (a.amount !== b.amount) {
                    return a.amount - b.amount;
                }
                return b.timestamp - a.timestamp;
            });
            break;
            
        case 'category-az':
            sorted.sort((a, b) => {
                const catA = a.category.toLowerCase();
                const catB = b.category.toLowerCase();
                if (catA !== catB) {
                    return catA.localeCompare(catB);
                }
                return b.timestamp - a.timestamp;
            });
            break;
            
        case 'default':
        default:
            sorted.sort((a, b) => b.timestamp - a.timestamp);
            break;
    }
    
    return sorted;
}

/**
 * Check if transaction should be highlighted
 */
function isHighlighted(tx, thresholdValue) {
    return tx.amount > thresholdValue;
}

/**
 * Format number as currency
 */
function formatCurrency(amount) {
    const isNegative = amount < 0;
    const absAmount = Math.abs(amount);
    
    const formatted = absAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    
    return isNegative ? `-$${formatted}` : `$${formatted}`;
}

// ===== Action Functions =====

/**
 * Add new transaction
 */
function addTransaction(name, amount, category) {
    const transaction = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        amount: amount,
        category: category,
        timestamp: Date.now()
    };
    
    transactions.push(transaction);
    saveTransactions();
    
    // Reset form
    document.getElementById('item-name').value = '';
    document.getElementById('item-amount').value = '';
    document.getElementById('item-category').value = 'Food';
    
    // Hide error message
    hideError();
    
    renderAll();
}

/**
 * Delete transaction by id
 */
function deleteTransaction(id) {
    transactions = transactions.filter(tx => tx.id !== id);
    saveTransactions();
    renderAll();
}

/**
 * Change sort mode
 */
function changeSortMode(mode) {
    currentSort = mode;
    saveSortMode(mode);
    renderAll();
}

/**
 * Change threshold value
 */
function changeThreshold(value) {
    threshold = value;
    saveThreshold(value);
    renderAll();
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    saveTheme(theme);
    applyTheme();
}

// ===== Render Functions =====

/**
 * Main render function - calls all sub-renders
 */
function renderAll() {
    renderBalance();
    renderTransactionList();
    renderChart();
}

/**
 * Render balance display
 */
function renderBalance() {
    const total = computeTotal(transactions);
    const balanceElement = document.getElementById('balance-display');
    balanceElement.textContent = formatCurrency(total);
}

/**
 * Render transaction list
 */
function renderTransactionList() {
    const listElement = document.getElementById('transaction-list');
    const emptyMessage = document.getElementById('empty-message');
    
    // Clear list
    listElement.innerHTML = '';
    
    if (transactions.length === 0) {
        emptyMessage.classList.remove('hidden');
        return;
    }
    
    emptyMessage.classList.add('hidden');
    
    // Sort transactions
    const sorted = sortTransactions(transactions, currentSort);
    
    // Create list items
    sorted.forEach(tx => {
        const element = createTransactionElement(tx);
        listElement.appendChild(element);
    });
}

/**
 * Create transaction list item element
 */
function createTransactionElement(tx) {
    const li = document.createElement('li');
    li.className = 'transaction-item';
    
    // Add highlight if amount exceeds threshold
    if (isHighlighted(tx, threshold)) {
        li.classList.add('transaction-item--highlight');
    }
    
    // Create info section
    const infoDiv = document.createElement('div');
    infoDiv.className = 'transaction-item__info';
    
    const nameDiv = document.createElement('div');
    nameDiv.className = 'transaction-item__name';
    nameDiv.textContent = tx.name;
    
    const detailsDiv = document.createElement('div');
    detailsDiv.className = 'transaction-item__details';
    
    const amountSpan = document.createElement('span');
    amountSpan.className = 'transaction-item__amount';
    amountSpan.textContent = formatCurrency(tx.amount);
    
    const categorySpan = document.createElement('span');
    categorySpan.className = `transaction-item__category category-${tx.category.toLowerCase()}`;
    categorySpan.textContent = tx.category;
    
    detailsDiv.appendChild(amountSpan);
    detailsDiv.appendChild(categorySpan);
    
    infoDiv.appendChild(nameDiv);
    infoDiv.appendChild(detailsDiv);
    
    // Create delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'transaction-item__delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('data-id', tx.id);
    
    li.appendChild(infoDiv);
    li.appendChild(deleteBtn);
    
    return li;
}

/**
 * Render pie chart
 */
function renderChart() {
    const canvas = document.getElementById('pie-chart');
    const emptyMessage = document.getElementById('chart-empty-message');
    
    // Check if Chart.js is available
    if (typeof Chart === 'undefined') {
        canvas.classList.add('hidden');
        emptyMessage.textContent = 'Visualisasi tidak tersedia (Chart.js tidak dapat dimuat).';
        emptyMessage.classList.remove('hidden');
        return;
    }
    
    const categoryTotals = computeCategoryTotals(transactions);
    
    // Show empty message if no data
    if (categoryTotals.length === 0) {
        if (pieChartInstance) {
            pieChartInstance.destroy();
            pieChartInstance = null;
        }
        canvas.classList.add('hidden');
        emptyMessage.textContent = 'Belum ada data untuk divisualisasikan.';
        emptyMessage.classList.remove('hidden');
        return;
    }
    
    // Hide empty message, show canvas
    emptyMessage.classList.add('hidden');
    canvas.classList.remove('hidden');
    
    // Destroy previous instance
    if (pieChartInstance) {
        pieChartInstance.destroy();
        pieChartInstance = null;
    }
    
    // Get category colors
    const colors = categoryTotals.map(ct => CATEGORY_COLORS[ct.category] || '#6b7280');
    
    // Create new chart
    const ctx = canvas.getContext('2d');
    pieChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: categoryTotals.map(ct => ct.category),
            datasets: [{
                data: categoryTotals.map(ct => ct.total),
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: theme === 'dark' ? '#1a1a2e' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: theme === 'dark' ? '#eaeaea' : '#1a1a1a',
                        padding: 15,
                        font: {
                            size: 12,
                            weight: 600
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const value = context.parsed;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${context.label}: ${formatCurrency(value)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Apply theme to DOM
 */
function applyTheme() {
    const html = document.documentElement;
    const themeLabel = document.getElementById('theme-label');
    
    if (theme === 'dark') {
        html.classList.add('dark');
        themeLabel.textContent = 'Dark';
    } else {
        html.classList.remove('dark');
        themeLabel.textContent = 'Light';
    }
    
    // Re-render chart to update colors
    if (pieChartInstance) {
        renderChart();
    }
}

// ===== Event Handlers =====

/**
 * Handle add transaction form submission
 */
function handleAddTransaction(event) {
    event.preventDefault();
    
    const nameInput = document.getElementById('item-name');
    const amountInput = document.getElementById('item-amount');
    const categoryInput = document.getElementById('item-category');
    
    const name = nameInput.value;
    const amountStr = amountInput.value;
    const category = categoryInput.value;
    
    // Validate input
    const validation = validateTransactionInput(name, amountStr, category);
    
    if (!validation.valid) {
        showError(validation.errors.join(' '));
        return;
    }
    
    // Add transaction
    const amount = parseFloat(amountStr);
    addTransaction(name, amount, category);
}

/**
 * Handle delete transaction
 */
function handleDeleteTransaction(event) {
    if (event.target.classList.contains('transaction-item__delete')) {
        const id = event.target.getAttribute('data-id');
        if (id) {
            deleteTransaction(id);
        }
    }
}

/**
 * Handle sort change
 */
function handleSortChange(event) {
    const mode = event.target.value;
    changeSortMode(mode);
}

/**
 * Handle threshold change
 */
function handleThresholdChange(event) {
    const value = parseFloat(event.target.value);
    if (!isNaN(value) && value >= 0) {
        changeThreshold(value);
    }
}

// ===== Error Display Functions =====

/**
 * Show error message
 */
function showError(message) {
    const errorElement = document.getElementById('error-message');
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
}

/**
 * Hide error message
 */
function hideError() {
    const errorElement = document.getElementById('error-message');
    errorElement.classList.add('hidden');
}

// ===== Attach Event Listeners =====

function attachEventListeners() {
    // Form submission
    const form = document.getElementById('transaction-form');
    form.addEventListener('submit', handleAddTransaction);
    
    // Delete transaction (event delegation)
    const listElement = document.getElementById('transaction-list');
    listElement.addEventListener('click', handleDeleteTransaction);
    
    // Sort control
    const sortControl = document.getElementById('sort-control');
    sortControl.addEventListener('change', handleSortChange);
    
    // Threshold input
    const thresholdInput = document.getElementById('threshold-value');
    thresholdInput.addEventListener('input', handleThresholdChange);
    
    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    themeToggle.addEventListener('click', toggleTheme);
}

// ===== Initialization =====

function init() {
    // Check localStorage availability
    if (!isLocalStorageAvailable()) {
        console.warn('localStorage tidak tersedia. Data tidak akan tersimpan secara permanen.');
    }
    
    // Load saved data
    theme = loadTheme();
    applyTheme();
    
    transactions = loadTransactions();
    threshold = loadThreshold();
    currentSort = loadSortMode();
    
    // Update form controls with loaded values
    document.getElementById('threshold-value').value = threshold;
    document.getElementById('sort-control').value = currentSort;
    
    // Initial render
    renderAll();
    
    // Attach event listeners
    attachEventListeners();
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
