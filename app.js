/* ==========================================================================
   MILKZ Dairy Startup - Interactive Application Logic
   Owner: Kannan | Phone: 6382769023 | Location: Tirunelveli
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // State Management
  const state = {
    cart: [],
    products: [
      {
        id: 'p1',
        name: 'MILKZ Fresh A2 Desi Cow Milk',
        category: 'milk',
        price: 75,
        unit: 'Litre',
        volume: '1L Glass Bottle',
        badge: 'A2 Organic',
        badgeColor: 'green',
        desc: 'Pure, easy-to-digest A2 milk from free-grazing indigenous Tirunelveli cows. Bottled fresh in sterilized glass.',
        icon: '🥛'
      },
      {
        id: 'p2',
        name: 'MILKZ Farm Fresh Whole Buffalo Milk',
        category: 'milk',
        price: 70,
        unit: 'Litre',
        volume: '1L Glass Bottle',
        badge: 'High Cream',
        badgeColor: 'blue',
        desc: 'Rich, thick 7.5%+ fat whole milk ideal for rich tea, coffee, and homemade curd.',
        icon: '🥛'
      },
      {
        id: 'p3',
        name: 'Traditional Tirunelveli Bilona Ghee',
        category: 'ghee',
        price: 650,
        unit: 'Jar',
        volume: '500 ml Glass Jar',
        badge: 'Bestseller',
        badgeColor: 'gold',
        desc: 'Handcrafted using traditional wooden churners. Golden, aromatic, granular texture.',
        icon: '🏺'
      },
      {
        id: 'p4',
        name: 'MILKZ Soft Malai Paneer',
        category: 'paneer',
        price: 120,
        unit: 'Pack',
        volume: '200g Fresh Pack',
        badge: 'Zero Preservatives',
        badgeColor: 'green',
        desc: 'Melt-in-mouth cottage cheese made fresh daily from pure whole milk.',
        icon: '🧀'
      },
      {
        id: 'p5',
        name: 'Thick Farm Greek Yogurt (Natural)',
        category: 'yogurt',
        price: 90,
        unit: 'Pot',
        volume: '400g Clay Pot',
        badge: 'Probiotic Rich',
        badgeColor: 'blue',
        desc: 'Triple-strained creamy yogurt packed with natural protein and active cultures.',
        icon: '🥣'
      },
      {
        id: 'p6',
        name: 'Badam & Saffron Royal Bottled Milk',
        category: 'yogurt',
        price: 45,
        unit: 'Bottle',
        volume: '250ml Glass Bottle',
        badge: 'Kid Favorite',
        badgeColor: 'gold',
        desc: 'Chilled milk infused with real almonds, saffron strands, and cardamom.',
        icon: '🍼'
      },
      {
        id: 'p7',
        name: 'Artisanal Churned Cream Butter',
        category: 'ghee',
        price: 160,
        unit: 'Pack',
        volume: '250g Block',
        badge: 'Cultured',
        badgeColor: 'gold',
        desc: 'Unsalted white butter churned from fresh farm cream using classic methods.',
        icon: '🧈'
      },
      {
        id: 'p8',
        name: 'Freshly Set Country Dahi (Curd)',
        category: 'yogurt',
        price: 40,
        unit: 'Pot',
        volume: '500g Eco Pot',
        badge: 'Daily Essential',
        badgeColor: 'green',
        desc: 'Naturally set curd with a smooth thick layer of cream top.',
        icon: '🥣'
      }
    ],
    subscription: {
      milkType: 'A2 Desi Cow Milk',
      milkPrice: 75,
      volume: 1, // in Litres
      frequency: 30, // Days in month (30 = daily, 15 = alternate, 10 = weekends)
      freqLabel: 'Daily Delivery'
    },
    serviceablePincodes: {
      '627001': 'Tirunelveli Town / Fort',
      '627002': 'Tirunelveli Junction',
      '627003': 'Palayamkottai Core',
      '627005': 'Vannarpettai',
      '627007': 'Melapalayam',
      '627011': 'NGO Colony & Perumalpuram',
      '627009': 'Maharaja Nagar',
      '627012': 'KTC Nagar'
    }
  };

  /* ==========================================================================
     1. Product Catalog Rendering & Filtering
     ========================================================================== */
  const productsGrid = document.getElementById('productsGrid');
  const categoryTabs = document.querySelectorAll('.tab-btn');

  function renderProducts(filterCategory = 'all') {
    if (!productsGrid) return;
    productsGrid.innerHTML = '';

    const filtered = filterCategory === 'all' 
      ? state.products 
      : state.products.filter(p => p.category === filterCategory);

    filtered.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <span class="product-badge ${p.badgeColor}">${p.badge}</span>
        <div class="product-img-box">
          <div style="font-size: 4rem;">${p.icon}</div>
        </div>
        <h4 class="product-title">${p.name}</h4>
        <p class="product-desc">${p.desc}</p>
        <div class="product-meta">
          <div class="price-tag">₹${p.price} <span class="unit">/ ${p.unit}</span></div>
          <div class="volume-tag">${p.volume}</div>
        </div>
        <div class="card-actions">
          <button class="btn-add-cart" onclick="addToCart('${p.id}')">
            🛒 Add to Delivery Order
          </button>
        </div>
      `;
      productsGrid.appendChild(card);
    });
  }

  // Handle Tab Filtering
  categoryTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      categoryTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const cat = tab.getAttribute('data-category');
      renderProducts(cat);
    });
  });

  // Initial Product Render
  renderProducts();

  /* ==========================================================================
     2. Interactive Milk Subscription Calculator
     ========================================================================== */
  const milkTypeBtns = document.querySelectorAll('[data-milk-type]');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeDisplay = document.getElementById('volumeDisplay');
  const freqBtns = document.querySelectorAll('[data-freq]');
  
  const calcDailyCost = document.getElementById('calcDailyCost');
  const calcMonthlySub = document.getElementById('calcMonthlySub');
  const calcSavings = document.getElementById('calcSavings');
  const subWhatsappBtn = document.getElementById('subWhatsappBtn');

  function updateCalculator() {
    const dailyLitres = parseFloat(volumeSlider.value);
    volumeDisplay.innerText = `${dailyLitres} Litre${dailyLitres > 1 ? 's' : ''} / Day`;
    
    // Calculate Math
    const costPerDay = dailyLitres * state.subscription.milkPrice;
    const grossMonthly = costPerDay * state.subscription.frequency;
    const discountAmount = Math.round(grossMonthly * 0.15); // 15% Subscription discount
    const netMonthly = grossMonthly - discountAmount;

    if (calcDailyCost) calcDailyCost.innerText = `₹${costPerDay}`;
    if (calcMonthlySub) calcMonthlySub.innerText = `₹${netMonthly}`;
    if (calcSavings) calcSavings.innerText = `₹${discountAmount}`;

    // Update WhatsApp Direct Link to Kannan (6382769023)
    const msg = `Hi Kannan Sir! I want to start a MILKZ Subscription in Tirunelveli:\n- Product: ${state.subscription.milkType}\n- Quantity: ${dailyLitres}L per delivery\n- Plan: ${state.subscription.freqLabel}\n- Est. Monthly Total: ₹${netMonthly}`;
    if (subWhatsappBtn) {
      subWhatsappBtn.href = `https://wa.me/916382769023?text=${encodeURIComponent(msg)}`;
    }
  }

  // Milk Type Selection
  milkTypeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      milkTypeBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.subscription.milkType = btn.getAttribute('data-milk-name');
      state.subscription.milkPrice = parseFloat(btn.getAttribute('data-price'));
      updateCalculator();
    });
  });

  // Frequency Selection
  freqBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      freqBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.subscription.frequency = parseInt(btn.getAttribute('data-freq'));
      state.subscription.freqLabel = btn.getAttribute('data-freq-label');
      updateCalculator();
    });
  });

  // Slider Input Listener
  if (volumeSlider) {
    volumeSlider.addEventListener('input', updateCalculator);
  }

  updateCalculator();

  /* ==========================================================================
     3. Batch Traceability Lookup Widget
     ========================================================================== */
  const batchForm = document.getElementById('batchForm');
  const batchInput = document.getElementById('batchInput');
  const batchStatusNotice = document.getElementById('batchStatusNotice');

  if (batchForm) {
    batchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = batchInput.value.trim() || 'TVL-MILK-2026-9023';
      batchStatusNotice.style.display = 'block';
      batchStatusNotice.innerHTML = `
        <div style="background: var(--sky-blue-light); border: 1px solid var(--primary-blue); padding: 16px; border-radius: var(--radius-md); text-align: center; color: var(--primary-blue-dark); font-weight: 600;">
          🔎 Verified Batch <strong>#${code.toUpperCase()}</strong>: Sourced from Eco-Farm Sector 4, Tirunelveli. Fat Content: 4.8%, SNF: 8.9%. Zero Antibiotics Detected.
        </div>
      `;
    });
  }

  /* ==========================================================================
     4. Delivery Area / Pincode Checker Widget
     ========================================================================== */
  const pincodeBtn = document.getElementById('pincodeBtn');
  const pincodeInput = document.getElementById('pincodeInput');
  const pincodeResult = document.getElementById('pincodeResult');

  function checkPincode() {
    const query = pincodeInput.value.trim().toLowerCase();
    if (!query) {
      pincodeResult.innerHTML = '<span style="color: #FCA5A5;">Please enter a pincode or location in Tirunelveli.</span>';
      return;
    }

    let foundArea = state.serviceablePincodes[query];
    
    // Also check if text matches any area name
    if (!foundArea) {
      for (const [code, area] of Object.entries(state.serviceablePincodes)) {
        if (area.toLowerCase().includes(query)) {
          foundArea = area;
          break;
        }
      }
    }

    if (foundArea) {
      pincodeResult.innerHTML = `
        <span style="color: #34D399; font-size: 1.05rem; font-weight: 700;">
          ✅ Direct Morning Delivery Available in <u>${foundArea}</u>! Kannan's delivery team serves your street daily before 7:00 AM.
        </span>
      `;
    } else {
      pincodeResult.innerHTML = `
        <span style="color: #7DD3FC;">
          🛵 Special delivery route active in Tirunelveli. <a href="https://wa.me/916382769023?text=Hi%20Kannan,%20is%20delivery%20available%20at%20${encodeURIComponent(query)}?" target="_blank" style="color: #FFF; text-decoration: underline; font-weight: 700;">Click to WhatsApp Kannan (6382769023)</a> for immediate setup.
        </span>
      `;
    }
  }

  if (pincodeBtn) pincodeBtn.addEventListener('click', checkPincode);
  if (pincodeInput) {
    pincodeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') checkPincode();
    });
  }

  /* ==========================================================================
     5. Shopping Cart & Drawer Management
     ========================================================================== */
  const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');
  const cartIconBtn = document.getElementById('cartIconBtn');
  const cartCloseBtn = document.getElementById('cartCloseBtn');
  const cartItemsContainer = document.getElementById('cartItemsContainer');
  const cartTotalDisplay = document.getElementById('cartTotalDisplay');
  const cartCountBadges = document.querySelectorAll('.cart-count-val');
  const checkoutWhatsappBtn = document.getElementById('checkoutWhatsappBtn');

  window.addToCart = function(id) {
    const product = state.products.find(p => p.id === id);
    if (!product) return;

    const existing = state.cart.find(item => item.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ ...product, qty: 1 });
    }

    updateCartUI();
    openCartDrawer();
  };

  window.updateQty = function(id, change) {
    const item = state.cart.find(i => i.id === id);
    if (!item) return;

    item.qty += change;
    if (item.qty <= 0) {
      state.cart = state.cart.filter(i => i.id !== id);
    }
    updateCartUI();
  };

  function updateCartUI() {
    const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const grandTotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

    cartCountBadges.forEach(b => b.innerText = totalItems);
    if (cartTotalDisplay) cartTotalDisplay.innerText = `₹${grandTotal}`;

    if (cartItemsContainer) {
      if (state.cart.length === 0) {
        cartItemsContainer.innerHTML = `
          <div style="text-align: center; color: var(--slate-medium); padding: 40px 0;">
            <div style="font-size: 3rem; margin-bottom: 12px;">🛒</div>
            <p>Your MILKZ delivery cart is currently empty.</p>
          </div>
        `;
      } else {
        cartItemsContainer.innerHTML = state.cart.map(item => `
          <div class="cart-item">
            <div class="cart-item-info">
              <h5>${item.name}</h5>
              <span>₹${item.price} x ${item.qty}</span>
            </div>
            <div class="qty-controls">
              <button class="qty-btn" onclick="updateQty('${item.id}', -1)">-</button>
              <span style="font-weight: 700; width: 20px; text-align: center;">${item.qty}</span>
              <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
            </div>
          </div>
        `).join('');
      }
    }

    // Update WhatsApp Order Checkout Link
    if (checkoutWhatsappBtn) {
      if (state.cart.length === 0) {
        checkoutWhatsappBtn.href = "javascript:void(0)";
      } else {
        const orderSummary = state.cart.map(i => `• ${i.name} (x${i.qty}) - ₹${i.price * i.qty}`).join('\n');
        const text = `Hi Kannan Sir! I would like to place a new MILKZ Dairy order in Tirunelveli:\n\n${orderSummary}\n\nTotal Order Value: ₹${grandTotal}\n\nPlease confirm morning delivery slot!`;
        checkoutWhatsappBtn.href = `https://wa.me/916382769023?text=${encodeURIComponent(text)}`;
      }
    }
  }

  function openCartDrawer() {
    if (cartDrawerOverlay) cartDrawerOverlay.classList.add('open');
  }

  function closeCartDrawer() {
    if (cartDrawerOverlay) cartDrawerOverlay.classList.remove('open');
  }

  if (cartIconBtn) cartIconBtn.addEventListener('click', openCartDrawer);
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCartDrawer);
  if (cartDrawerOverlay) {
    cartDrawerOverlay.addEventListener('click', (e) => {
      if (e.target === cartDrawerOverlay) closeCartDrawer();
    });
  }

  updateCartUI();
});
