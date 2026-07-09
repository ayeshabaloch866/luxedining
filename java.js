// Add scroll effect to navbar
window.addEventListener('scroll', function () {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        if (window.scrollY > 10) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }
});

// State of current order items (Checkout Page)
let orderItems = {};

// Menu Pages & Checkout Functionality
document.addEventListener('DOMContentLoaded', function () {
    const isCheckoutPage = window.location.pathname.includes('order.html');
    const dishCards = document.querySelectorAll('.dish-card');
    
    if (dishCards.length > 0) {
        dishCards.forEach(card => {
            // Find elements
            const titleEl = card.querySelector('h5, .dish-name');
            const priceEl = card.querySelector('p, .dish-price');
            const imgEl = card.querySelector('img');
            
            if (!titleEl || !priceEl) return;
            
            const name = titleEl.textContent.trim();
            const priceText = priceEl.textContent.trim();
            const price = parseFloat(priceText.replace(/[^0-9.]/g, '')) || 0;
            const imgSec = imgEl ? imgEl.getAttribute('src') : '';
            
            // Remove any existing buttons
            const existingBtn = card.querySelector('button');
            if (existingBtn) {
                existingBtn.remove();
            }
            
            // Create circular "+" button
            const plusBtn = document.createElement('button');
            plusBtn.className = 'btn-add-to-cart-circular';
            plusBtn.innerHTML = '+';
            plusBtn.type = 'button';
            plusBtn.title = 'Add to order';
            
            if (isCheckoutPage) {
                plusBtn.classList.add('pos-top-right');
            } else {
                plusBtn.classList.add('pos-bottom-right');
            }
            
            // Wrap image in a relative wrapper and add the plus button inside it
            if (imgEl) {
                const wrapper = document.createElement('div');
                wrapper.className = 'dish-img-wrapper';
                
                imgEl.parentNode.insertBefore(wrapper, imgEl);
                wrapper.appendChild(imgEl);
                wrapper.appendChild(plusBtn);
            } else {
                card.appendChild(plusBtn);
            }
            
            if (isCheckoutPage) {
                // Checkout page click handler for plus button
                plusBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    addOrderItem(name, price);
                    animatePlusButton(plusBtn);
                });
                
                // Clicking the card itself on checkout page also triggers adding the item
                card.addEventListener('click', function (e) {
                    if (e.target.closest('.btn-add-to-cart-circular')) return;
                    addOrderItem(name, price);
                    animatePlusButton(plusBtn);
                });
                
            } else {
                // Menu pages: clicking plus button directly adds to cart without modal redirect
                plusBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    addToCart(name, price, imgSec, 1);
                    animatePlusButton(plusBtn);
                });
                
                // Clicking the card body opens details modal
                card.addEventListener('click', function (e) {
                    if (e.target.closest('.btn-add-to-cart-circular')) return;
                    openDetailsModal({ name, price, imgSec });
                });
            }
        });
    }
    
    // 2. Initialize checkout page prefill if on order.html
    if (isCheckoutPage) {
        prefillOrderForm();
        setupCheckoutFormCleanup();
    }
});

// Helper for button feedback animation
function animatePlusButton(btn) {
    const origHTML = btn.innerHTML;
    btn.innerHTML = '✓';
    btn.classList.add('added-success');
    btn.style.transform = 'scale(1.15)';
    
    setTimeout(() => {
        btn.innerHTML = origHTML;
        btn.classList.remove('added-success');
        btn.style.transform = '';
    }, 800);
}

// Cart Utility Functions
function addToCart(name, price, image, quantity) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingIndex = cart.findIndex(item => item.name === name);
    
    if (existingIndex > -1) {
        cart[existingIndex].quantity += quantity;
    } else {
        cart.push({ name, price, quantity, image });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Set checkoutItem to represent the active checkout context
    localStorage.setItem('checkoutItem', JSON.stringify({
        name: name,
        price: price,
        quantity: existingIndex > -1 ? cart[existingIndex].quantity : quantity,
        image: image
    }));
}

// Modal Functions
function openDetailsModal(item) {
    injectModalHTML();
    
    const modal = document.getElementById('itemDetailsModal');
    if (!modal) return;
    
    document.getElementById('modalItemImage').src = item.imgSec;
    document.getElementById('modalItemName').textContent = item.name;
    document.getElementById('modalItemPrice').textContent = '$' + item.price.toFixed(2);
    
    // Select placeholder description based on category
    const category = detectCategory();
    let desc = "A signature culinary masterpiece, prepared with the finest selected ingredients, showcasing exceptional flavor profiles and exquisite culinary craftsmanship.";
    if (category === 'starters') {
        desc = "Begin your dining experience with this exquisite starter. Light, fresh, and beautifully balanced, it's the perfect prelude to your main course.";
    } else if (category === 'mains') {
        desc = "A premium signature creation cooked to absolute perfection. Rich in savory flavors, it represents the pinnacle of our chef's culinary expertise.";
    } else if (category === 'salads') {
        desc = "A crisp and refreshing combination of premium greens, organic seasonal vegetables, and our chef's signature house dressing.";
    } else if (category === 'drinks') {
        desc = "A sophisticated, premium beverage option. Carefully selected and prepared to complement your meal with its refined taste profile.";
    } else if (category === 'desserts') {
        desc = "Indulge in a perfect sweet ending. Hand-crafted with premium ingredients, this dessert offers an exquisite texture and rich flavor harmony.";
    }
    document.getElementById('modalItemDescription').textContent = desc;
    
    // Reset quantity to 1
    const qtyVal = modal.querySelector('.qty-val');
    if (qtyVal) qtyVal.textContent = '1';
    
    // Store item attributes in the modal Add to Cart button
    const modalAddBtn = modal.querySelector('.btn-add-to-cart-modal');
    if (modalAddBtn) {
        modalAddBtn.setAttribute('data-name', item.name);
        modalAddBtn.setAttribute('data-price', item.price);
        modalAddBtn.setAttribute('data-image', item.imgSec);
        modalAddBtn.classList.remove('added-success');
        modalAddBtn.innerHTML = '<span class="cart-btn-icon">🍽️</span> Add to Order';
    }
    
    // Display the modal
    modal.style.display = 'flex';
}

function closeDetailsModal() {
    const modal = document.getElementById('itemDetailsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function detectCategory() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('appetizers')) return 'starters';
    if (path.includes('salads')) return 'salads';
    if (path.includes('desserts')) return 'desserts';
    if (path.includes('wines')) return 'drinks';
    if (path.includes('chefs-specials') || path.includes('signature-dish')) return 'mains';
    
    // Fallback based on document title
    const title = document.title.toLowerCase();
    if (title.includes('starter') || title.includes('appetizer')) return 'starters';
    if (title.includes('salad')) return 'salads';
    if (title.includes('dessert')) return 'desserts';
    if (title.includes('wine') || title.includes('beverage') || title.includes('drink')) return 'drinks';
    if (title.includes('special') || title.includes('dish') || title.includes('main')) return 'mains';
    
    return 'generic';
}

function injectModalHTML() {
    if (document.getElementById('itemDetailsModal')) return;
    
    const modalHTML = `
    <div id="itemDetailsModal" class="custom-modal" style="display: none;">
        <div class="custom-modal-overlay"></div>
        <div class="custom-modal-content">
            <button class="custom-modal-close" type="button">&times;</button>
            <div class="custom-modal-body">
                <div class="custom-modal-img-container">
                    <img id="modalItemImage" src="" alt="">
                </div>
                <div class="custom-modal-info">
                    <h3 id="modalItemName"></h3>
                    <div id="modalItemPrice" class="price-text mb-3"></div>
                    <p id="modalItemDescription" class="desc-text mb-4"></p>
                    
                    <div class="d-flex align-items-center mb-4 flex-wrap">
                        <div class="qty-selector mr-3 mb-2">
                            <button class="qty-btn minus-btn" type="button">&minus;</button>
                            <span class="qty-val">1</span>
                            <button class="qty-btn plus-btn" type="button">+</button>
                        </div>
                        <button class="btn btn-gold btn-add-to-cart-modal mb-2" type="button">
                            <span class="cart-btn-icon">🍽️</span> Add to Order
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Event listeners
    const modal = document.getElementById('itemDetailsModal');
    modal.querySelector('.custom-modal-close').addEventListener('click', closeDetailsModal);
    modal.querySelector('.custom-modal-overlay').addEventListener('click', closeDetailsModal);
    
    // Qty adjustment
    const minusBtn = modal.querySelector('.minus-btn');
    const plusBtn = modal.querySelector('.plus-btn');
    const qtyVal = modal.querySelector('.qty-val');
    
    minusBtn.addEventListener('click', function () {
        let val = parseInt(qtyVal.textContent) || 1;
        if (val > 1) {
            qtyVal.textContent = val - 1;
        }
    });
    
    plusBtn.addEventListener('click', function () {
        let val = parseInt(qtyVal.textContent) || 1;
        qtyVal.textContent = val + 1;
    });
    
    // Modal Add to Cart and Redirect
    const modalAddBtn = modal.querySelector('.btn-add-to-cart-modal');
    modalAddBtn.addEventListener('click', function () {
        const name = modalAddBtn.getAttribute('data-name');
        const price = parseFloat(modalAddBtn.getAttribute('data-price')) || 0;
        const image = modalAddBtn.getAttribute('data-image');
        const quantity = parseInt(qtyVal.textContent) || 1;
        
        addToCart(name, price, image, quantity);
        
        modalAddBtn.innerHTML = '✓ Added';
        modalAddBtn.classList.add('added-success');
        
        // Wait slightly for visual confirmation then redirect
        setTimeout(() => {
            window.location.href = 'order.html';
        }, 500);
    });
}

// Checkout Form Receipt Duplication Cleanup
function setupCheckoutFormCleanup() {
    const orderForm = document.getElementById('orderForm');
    if (orderForm) {
        orderForm.addEventListener('submit', function () {
            // Clean up double quantity display on modal after the page's handler runs
            setTimeout(() => {
                const recDish = document.getElementById('recDish');
                if (recDish) {
                    let text = recDish.textContent.trim();
                    if (text.endsWith(' x1')) {
                        // Check if it already has quantity formats inside the item list (e.g. contains comma or multiple "x" suffixes)
                        const hasMultipleQuantities = (text.match(/x\d+/g) || []).length > 1;
                        const hasMultipleItems = text.includes(', ');
                        
                        if (hasMultipleQuantities || hasMultipleItems) {
                            recDish.textContent = text.slice(0, -3).trim();
                        }
                    }
                }
            }, 50);
        });
    }
}

// Checkout Form pre-fill logic
function prefillOrderForm() {
    // Primary: seed from the full cart array (all items added across any menu page)
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (cart.length > 0) {
        cart.forEach(item => {
            if (orderItems[item.name]) {
                // Keep the higher quantity if the item was already added on this page
                orderItems[item.name].quantity = Math.max(orderItems[item.name].quantity, item.quantity);
            } else {
                orderItems[item.name] = {
                    price: item.price,
                    quantity: item.quantity
                };
            }
        });
    } else {
        // Fallback: single checkoutItem entry (legacy path when cart is empty)
        const checkoutItem = JSON.parse(localStorage.getItem('checkoutItem'));
        if (checkoutItem) {
            orderItems[checkoutItem.name] = {
                price: checkoutItem.price,
                quantity: checkoutItem.quantity
            };
        }
    }
    
    updateCheckoutState();
}

// Checkout items selection handling
function addOrderItem(name, price) {
    if (orderItems[name]) {
        orderItems[name].quantity += 1;
    } else {
        orderItems[name] = { price: price, quantity: 1 };
    }
    updateCheckoutState();
}

window.removeCheckoutItem = function (name) {
    if (orderItems[name]) {
        if (orderItems[name].quantity > 1) {
            orderItems[name].quantity -= 1;
        } else {
            delete orderItems[name];
        }
        updateCheckoutState();
    }
};

function updateCheckoutState() {
    const summaryList = document.getElementById('summaryItemsList');
    const totalVal = document.getElementById('summaryTotalVal');
    const dishSelect = document.getElementById('dishSelect');
    const qtyInput = document.getElementById('quantity');
    
    if (!summaryList || !totalVal) return;
    
    // Clear list
    summaryList.innerHTML = '';
    
    let total = 0;
    let itemsDescription = [];
    const itemNames = Object.keys(orderItems);
    
    if (itemNames.length === 0) {
        summaryList.innerHTML = '<p style="font-style: italic; margin-bottom: 0;">No items selected. Click the "+" on any item card on the left to add items.</p>';
        totalVal.textContent = '$0.00';
        
        // Reset form hidden inputs
        if (dishSelect) dishSelect.value = '';
        if (qtyInput) qtyInput.value = '1';
        return;
    }
    
    itemNames.forEach(name => {
        const item = orderItems[name];
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        itemsDescription.push(`${name} x${item.quantity}`);
        
        // Render item row
        const row = document.createElement('div');
        row.className = 'd-flex justify-content-between align-items-center mb-2';
        row.style.borderBottom = '1px solid #2d2d2d';
        row.style.paddingBottom = '6px';
        row.innerHTML = `
            <div>
                <span style="color: #f5f5f5; font-weight: 500;">${name}</span>
                <span style="color: #c8903c; margin-left: 8px;">x${item.quantity}</span>
            </div>
            <div class="d-flex align-items-center">
                <span style="color: #aaaaaa; margin-right: 12px;">$${itemTotal.toFixed(2)}</span>
                <button class="btn btn-sm btn-outline-danger p-0 d-flex align-items-center justify-content-center" 
                        type="button" 
                        style="width: 20px; height: 20px; border-radius: 50%; font-size: 0.8rem; border-color: #555; color: #aaa; cursor: pointer;"
                        onclick="removeCheckoutItem('${name.replace(/'/g, "\\'")}')">&minus;</button>
            </div>
        `;
        summaryList.appendChild(row);
    });
    
    // Update total display
    totalVal.textContent = '$' + total.toFixed(2);
    
    // Connect to hidden form elements for existing PDF/submit logic
    const combinedName = itemsDescription.join(', ');
    
    // Register the price dynamically in window.dishPrices
    if (typeof window.dishPrices !== 'undefined') {
        window.dishPrices[combinedName] = total;
    }
    
    // Set selection in dropdown
    if (dishSelect) {
        // Clear dynamic options first
        let found = false;
        for (let i = 0; i < dishSelect.options.length; i++) {
            if (dishSelect.options[i].value === combinedName) {
                found = true;
                break;
            }
        }
        
        if (!found) {
            const opt = document.createElement('option');
            opt.value = combinedName;
            opt.textContent = combinedName;
            dishSelect.appendChild(opt);
        }
        
        dishSelect.value = combinedName;
    }
    
    // Set quantity to 1 (since the price of combinedName is the total price, quantity 1 yields total * 1)
    if (qtyInput) {
        qtyInput.value = '1';
    }
}
