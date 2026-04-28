/**
 * Haiti Moda - Logique Principale (French)
 */

import { products as initialProducts } from './products.js';

// --- État Global ---
let products = JSON.parse(localStorage.getItem('haiti_moda_products')) || initialProducts;
let cart = JSON.parse(localStorage.getItem('haiti_moda_cart')) || [];

// Sauvegarde dans le localStorage
const saveState = () => {
  localStorage.setItem('haiti_moda_products', JSON.stringify(products));
  localStorage.setItem('haiti_moda_cart', JSON.stringify(cart));
};

// Mise à jour de l'affichage du compteur du panier
const updateCartCount = () => {
  const count = cart.reduce((acc, item) => acc + item.quantity, 0);
  const elements = document.querySelectorAll('#cartCount');
  elements.forEach(el => el.textContent = count);
};

// --- Mobile Menu ---
const initMobileMenu = () => {
  const toggle = document.getElementById('mobileMenuToggle');
  const close = document.getElementById('closeMobileMenu');
  const menu = document.getElementById('mobileMenu');
  const backdrop = document.getElementById('mobileBackdrop');

  if (!toggle || !menu || !backdrop) return;

  const toggleMenu = (show) => {
    menu.classList.toggle('active', show);
    backdrop.classList.toggle('active', show);
    document.body.style.overflow = show ? 'hidden' : '';
  };

  toggle.addEventListener('click', () => toggleMenu(true));
  close.addEventListener('click', () => toggleMenu(false));
  backdrop.addEventListener('click', () => toggleMenu(false));

  // Fermer le menu si on clique sur un lien (utile pour SPA, mais ici on change de page)
  const links = menu.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', () => toggleMenu(false));
  });
};

// --- Fonctions Utilitaires ---
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' HTG';
};

const getProductById = (id) => products.find(p => p.id === id);

// --- Opérations du Panier ---
const addToCart = (productId, size, quantity = 1) => {
  const product = getProductById(productId);
  if (!product) return;

  const existingItem = cart.find(item => item.id === productId && item.size === size);
  
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      size: size,
      quantity: quantity
    });
  }

  saveState();
  updateCartCount();
  alert(`${product.name} (Taille: ${size}) ajouté au panier !`);
};

const removeFromCart = (id, size) => {
  cart = cart.filter(item => !(item.id === id && item.size === size));
  saveState();
  updateCartCount();
  renderCart();
};

const updateCartQuantity = (id, size, delta) => {
  const item = cart.find(i => i.id === id && i.size === size);
  if (item) {
    item.quantity += delta;
    if (item.quantity < 1) item.quantity = 1;
    saveState();
    updateCartCount();
    renderCart();
  }
};

// --- Fonctions de Rendu ---

// Rendu d'une carte produit
const createProductCard = (product) => {
  const card = document.createElement('div');
  card.className = 'product-card';
  card.innerHTML = `
    <div class="product-image">
      <img src="${product.image}" alt="${product.name}">
      ${product.oldPrice ? `<span class="product-badge">Promo</span>` : ''}
    </div>
    <div class="product-info">
      <div class="product-category">${product.category} > ${product.type}</div>
      <h3 class="product-name">${product.name}</h3>
      <p class="product-price">
        ${formatCurrency(product.price)}
        ${product.oldPrice ? `<span class="price-old">${formatCurrency(product.oldPrice)}</span>` : ''}
      </p>
      <div class="product-actions">
        <a href="product.html?id=${product.id}" class="btn btn-outline" style="flex: 1; text-align: center;">Détails</a>
        <button class="btn btn-primary btn-add-fast" data-id="${product.id}" style="flex: 1;">+ Panier</button>
      </div>
    </div>
  `;

  // Ajout rapide au panier (utilise la première taille par défaut)
  card.querySelector('.btn-add-fast').addEventListener('click', (e) => {
    e.preventDefault();
    const size = product.availableSizes[0] || 'N/A';
    addToCart(product.id, size);
  });

  return card;
};

const renderProducts = (containerId, filteredProducts) => {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  
  if (filteredProducts.length === 0) {
    container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">Aucun produit ne correspond à vos critères.</p>';
    return;
  }

  filteredProducts.forEach(product => {
    container.appendChild(createProductCard(product));
  });
};

// --- Logique Spécifique aux Pages ---

// PAGE D'ACCUEIL
const initHomePage = () => {
  const featured = products.slice(0, 16); // Display up to 16 products on home
  renderProducts('featuredProducts', featured);
};

// PAGE BOUTIQUE
const initShopPage = () => {
  const shopProductsContainer = document.getElementById('shopProducts');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const clearFiltersBtn = document.getElementById('clearFilters');
  const checkboxes = document.querySelectorAll('.filter-checkbox');
  const productCountDisplay = document.getElementById('productCount');

  // Paramètres URL pour filtrage initial
  const urlParams = new URLSearchParams(window.location.search);
  const initialGender = urlParams.get('gender');
  const initialAge = urlParams.get('ageGroup');

  if (initialGender) {
    const cb = document.querySelector(`.filter-checkbox[value="${initialGender}"]`);
    if (cb) cb.checked = true;
  }
  if (initialAge) {
    const cb = document.querySelector(`.filter-checkbox[value="${initialAge}"]`);
    if (cb) cb.checked = true;
  }

  const applyFilters = () => {
    let filtered = [...products];

    // Recherche
    const searchTerm = searchInput.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.shortDescription.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
      );
    }

    // Groupes de cases à cocher
    const getActiveFilters = (type) => {
      return Array.from(document.querySelectorAll(`.filter-checkbox[data-type="${type}"]:checked`)).map(cb => cb.value);
    };

    const genders = getActiveFilters('gender');
    const ages = getActiveFilters('ageGroup');
    const types = getActiveFilters('type');
    const sizes = getActiveFilters('size');

    if (genders.length > 0) filtered = filtered.filter(p => genders.includes(p.gender));
    if (ages.length > 0) filtered = filtered.filter(p => ages.includes(p.ageGroup));
    if (types.length > 0) filtered = filtered.filter(p => types.includes(p.type));
    if (sizes.length > 0) {
      filtered = filtered.filter(p => p.availableSizes.some(s => sizes.includes(s)));
    }

    // Tri
    const sortVal = sortSelect.value;
    if (sortVal === 'price-low') filtered.sort((a, b) => a.price - b.price);
    if (sortVal === 'price-high') filtered.sort((a, b) => b.price - a.price);
    if (sortVal === 'newest') filtered.reverse();

    renderProducts('shopProducts', filtered);
    if (productCountDisplay) productCountDisplay.textContent = `Affichage de ${filtered.length} produits`;
  };

  searchInput.addEventListener('input', applyFilters);
  sortSelect.addEventListener('change', applyFilters);
  checkboxes.forEach(cb => cb.addEventListener('change', applyFilters));
  clearFiltersBtn.addEventListener('click', () => {
    checkboxes.forEach(cb => cb.checked = false);
    searchInput.value = '';
    sortSelect.value = 'featured';
    applyFilters();
  });

  applyFilters();
};

// PAGE PRODUIT
const initProductPage = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  const product = getProductById(id);
  const detailContainer = document.getElementById('productDetail');

  if (!product) {
    if (detailContainer) detailContainer.innerHTML = '<h2>Produit non trouvé.</h2>';
    return;
  }

  // Mise à jour du titre de la page
  document.title = `${product.name} | Haiti Moda`;

  detailContainer.innerHTML = `
    <div class="gallery-container">
      <img src="${product.image}" alt="${product.name}" class="main-img" id="mainDetailImg">
      <div class="thumbs">
        ${product.gallery.map((img, index) => `
          <img src="${img}" class="thumb ${index === 0 ? 'active' : ''}" onclick="changeMainImage('${img}', this)">
        `).join('')}
      </div>
    </div>
    <div class="product-info-detail">
      <div class="product-category">${product.category} > ${product.type}</div>
      <h1 style="font-size: 2.5rem; margin-bottom: 1rem;">${product.name}</h1>
      <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
        <span class="product-price" style="font-size: 2rem;">${formatCurrency(product.price)}</span>
        ${product.oldPrice ? `<span class="price-old" style="font-size: 1.2rem;">${formatCurrency(product.oldPrice)}</span>` : ''}
      </div>
      
      <p style="color: var(--text-muted); margin-bottom: 2rem;">${product.shortDescription}</p>

      <div style="margin-bottom: 2rem;">
        <p style="font-weight: 600; margin-bottom: 0.5rem;">Choisir la taille :</p>
        <div class="filter-options" style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          ${product.availableSizes.map(size => `
            <label class="size-label" style="cursor: pointer;">
              <input type="radio" name="size" value="${size}" style="display:none;" ${product.availableSizes[0] === size ? 'checked' : ''}>
              <span class="size-chip" style="padding: 0.5rem 1rem; border: 1px solid #d1d5db; border-radius: var(--radius-md); display: inline-block;">${size}</span>
            </label>
          `).join('')}
        </div>
      </div>

      <div style="margin-bottom: 2rem;">
        <p style="font-weight: 600; margin-bottom: 0.5rem;">Quantité :</p>
        <div class="qty-control">
          <button id="qtyMinus"><i data-lucide="minus" style="width: 16px;"></i></button>
          <span id="qtyVal">1</span>
          <button id="qtyPlus"><i data-lucide="plus" style="width: 16px;"></i></button>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <button id="addToCartBtn" class="btn btn-primary" style="padding: 1rem;">Ajouter au Panier</button>
        <button id="waOrderBtn" class="btn btn-whatsapp" style="padding: 1rem;">
          <i data-lucide="phone"></i> Commander via WhatsApp
        </button>
      </div>

      <div class="product-desc-full">
        <h3 style="margin-bottom: 1rem;">Description</h3>
        <p>${product.fullDescription}</p>
        <ul style="margin-top: 1rem; padding-left: 1.5rem; list-style: disc;">
          <li>Matière : Tissus Premium</li>
          <li>Couleur : ${product.color}</li>
          <li>En Stock : ${product.stock} unités</li>
          <li>Genre : ${product.gender}</li>
          <li>Cible : ${product.ageGroup}</li>
        </ul>
      </div>
    </div>
  `;

  // Logique du style des tailles
  const sizeInputs = detailContainer.querySelectorAll('input[name="size"]');
  const updateSizeUI = () => {
    sizeInputs.forEach(input => {
      const chip = input.nextElementSibling;
      if (input.checked) {
        chip.style.borderColor = 'var(--primary-blue)';
        chip.style.backgroundColor = 'var(--bg-light)';
        chip.style.fontWeight = '600';
      } else {
        chip.style.borderColor = '#d1d5db';
        chip.style.backgroundColor = 'transparent';
        chip.style.fontWeight = '400';
      }
    });
  };
  sizeInputs.forEach(input => input.addEventListener('change', updateSizeUI));
  updateSizeUI();

  // Logique de quantité
  let qty = 1;
  const qtyVal = document.getElementById('qtyVal');
  document.getElementById('qtyMinus').onclick = () => { if(qty > 1) { qty--; qtyVal.textContent = qty; } };
  document.getElementById('qtyPlus').onclick = () => { qty++; qtyVal.textContent = qty; };

  // Ajouter au Panier
  document.getElementById('addToCartBtn').onclick = () => {
    const selectedSize = document.querySelector('input[name="size"]:checked').value;
    addToCart(product.id, selectedSize, qty);
  };

  // Logique WhatsApp
  document.getElementById('waOrderBtn').onclick = () => {
    const selectedSize = document.querySelector('input[name="size"]:checked').value;
    const text = `Bonjour Haiti Moda ! Je voudrais commander :
Produit : ${product.name}
Taille : ${selectedSize}
Quantité : ${qty}
Prix : ${formatCurrency(product.price * qty)}
Lien : ${window.location.href}`;
    window.open(`https://wa.me/50930000000?text=${encodeURIComponent(text)}`);
  };

  // Produits liés
  const related = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  renderProducts('relatedProducts', related);
  
  if (typeof lucide !== 'undefined') lucide.createIcons();
};

window.changeMainImage = (src, thumb) => {
  document.getElementById('mainDetailImg').src = src;
  const allThumbs = document.querySelectorAll('.thumb');
  allThumbs.forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
};

// PAGE PANIER
const renderCart = () => {
  const tableBody = document.getElementById('cartTableBody');
  const emptyCart = document.getElementById('emptyCart');
  const cartContent = document.getElementById('cartContent');
  const subtotalEl = document.getElementById('cartSubtotal');
  const totalEl = document.getElementById('cartTotal');

  if (!tableBody) return;

  if (cart.length === 0) {
    emptyCart.style.display = 'block';
    cartContent.style.display = 'none';
    return;
  }

  emptyCart.style.display = 'none';
  cartContent.style.display = 'block';
  tableBody.innerHTML = '';

  let subtotal = 0;

  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}" class="cart-item-img">
          <div>
            <div style="font-weight: 600;">${item.name}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">ID : ${item.id}</div>
          </div>
        </div>
      </td>
      <td>${item.size}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>
        <div class="qty-control">
          <button onclick="changeQty('${item.id}', '${item.size}', -1)"><i data-lucide="minus" style="width: 14px;"></i></button>
          <span>${item.quantity}</span>
          <button onclick="changeQty('${item.id}', '${item.size}', 1)"><i data-lucide="plus" style="width: 14px;"></i></button>
        </div>
      </td>
      <td>${formatCurrency(itemTotal)}</td>
      <td>
        <button onclick="remove('${item.id}', '${item.size}')" style="color: #ef4444;"><i data-lucide="trash-2"></i></button>
      </td>
    `;
    tableBody.appendChild(row);
  });

  subtotalEl.textContent = formatCurrency(subtotal);
  totalEl.textContent = formatCurrency(subtotal + 500); // 500 livraison
  
  if (typeof lucide !== 'undefined') lucide.createIcons();
};

window.changeQty = (id, size, delta) => updateCartQuantity(id, size, delta);
window.remove = (id, size) => removeFromCart(id, size);

// PAGE CAISSE
const initCheckoutPage = () => {
  const checkoutItems = document.getElementById('checkoutItems');
  const subtotalEl = document.getElementById('summarySubtotal');
  const totalEl = document.getElementById('summaryTotal');
  const checkoutForm = document.getElementById('checkoutForm');

  if (!checkoutItems) return;

  if (cart.length === 0) {
    window.location.href = 'cart.html';
    return;
  }

  let subtotal = 0;
  checkoutItems.innerHTML = '';
  
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
    const div = document.createElement('div');
    div.style.display = 'flex';
    div.style.justifyContent = 'space-between';
    div.style.marginBottom = '0.5rem';
    div.innerHTML = `
      <span>${item.name} (x${item.quantity})</span>
      <span>${formatCurrency(item.price * item.quantity)}</span>
    `;
    checkoutItems.appendChild(div);
  });

  subtotalEl.textContent = formatCurrency(subtotal);
  totalEl.textContent = formatCurrency(subtotal + 500);

  checkoutForm.onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('fullName').value;
    const phone = document.getElementById('phone').value;
    const payment = document.querySelector('input[name="payment"]:checked').value;
    
    const text = `Nouvelle Commande Haiti Moda !
Client : ${name}
Tél : ${phone}
Paiement : ${payment}
Total : ${formatCurrency(subtotal + 500)}

Articles :
${cart.map(i => `- ${i.name} (${i.size}) x${i.quantity}`).join('\n')}`;

    window.open(`https://wa.me/50930000000?text=${encodeURIComponent(text)}`);
    
    // Vider le panier après la commande
    cart = [];
    saveState();
    updateCartCount();
    alert('Merci pour votre commande ! Redirection vers l\'accueil...');
    window.location.href = 'index.html';
  };
};

// PAGE ADMIN
const initAdminPage = () => {
  const tableBody = document.getElementById('adminProductsTable');
  const statTotalProducts = document.getElementById('statTotalProducts');
  const statTotalCategories = document.getElementById('statTotalCategories');
  const dashboardView = document.getElementById('dashboardView');
  const productsView = document.getElementById('productsView');
  const btnDashboard = document.getElementById('btnDashboard');
  const btnProducts = document.getElementById('btnProducts');
  const productModal = document.getElementById('productModal');
  const addBtn = document.getElementById('addBtn');
  const closeModal = document.getElementById('closeModal');
  const productForm = document.getElementById('productForm');

  if (!tableBody) return;

  const renderAdminProducts = () => {
    tableBody.innerHTML = '';
    products.forEach(p => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><img src="${p.image}" style="width: 40px; height: 40px; border-radius: 4px; object-fit: cover;"></td>
        <td>${p.name}</td>
        <td>${p.category}</td>
        <td>${formatCurrency(p.price)}</td>
        <td>${p.stock}</td>
        <td>
          <button onclick="editProduct('${p.id}')" style="color: var(--primary-blue); margin-right: 0.5rem;"><i data-lucide="edit"></i></button>
          <button onclick="deleteProduct('${p.id}')" style="color: #ef4444;"><i data-lucide="trash-2"></i></button>
        </td>
      `;
      tableBody.appendChild(row);
    });
    
    statTotalProducts.textContent = products.length;
    statTotalCategories.textContent = [...new Set(products.map(p => p.category))].length;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  };

  btnDashboard.onclick = () => {
    dashboardView.style.display = 'block';
    productsView.style.display = 'none';
    btnDashboard.classList.add('active');
    btnProducts.classList.remove('active');
  };

  btnProducts.onclick = () => {
    dashboardView.style.display = 'none';
    productsView.style.display = 'block';
    btnDashboard.classList.remove('active');
    btnProducts.classList.add('active');
    renderAdminProducts();
  };

  addBtn.onclick = () => {
    document.getElementById('modalTitle').textContent = 'Ajouter un produit';
    document.getElementById('editId').value = '';
    productForm.reset();
    productModal.classList.add('active');
  };

  closeModal.onclick = () => productModal.classList.remove('active');

  productForm.onsubmit = (e) => {
    e.preventDefault();
    const id = document.getElementById('editId').value;
    const name = document.getElementById('pName').value;
    const category = document.getElementById('pCategory').value;
    const type = document.getElementById('pType').value;
    const price = parseInt(document.getElementById('pPrice').value);
    const stock = parseInt(document.getElementById('pStock').value);
    const image = document.getElementById('pImg').value;
    const desc = document.getElementById('pDesc').value;

    if (id) {
      // Modification
      const index = products.findIndex(p => p.id === id);
      products[index] = { ...products[index], name, category, type, price, stock, image, shortDescription: desc };
    } else {
      // Création
      const newProduct = {
        id: 'p' + (Date.now()),
        name, category, type, price, stock, image,
        shortDescription: desc,
        fullDescription: desc,
        gender: category, 
        ageGroup: 'Adultes',
        availableSizes: category === 'Enfants' ? ["2", "4", "6", "8", "10"] : ["S", "M", "L", "XL"],
        gallery: [image],
        color: 'Standard',
        rating: 5.0
      };
      products.push(newProduct);
    }

    saveState();
    renderAdminProducts();
    productModal.classList.remove('active');
  };

  window.deleteProduct = (id) => {
    if (confirm('Voulez-vous vraiment supprimer ce produit ?')) {
      products = products.filter(p => p.id !== id);
      saveState();
      renderAdminProducts();
    }
  };

  window.editProduct = (id) => {
    const p = products.find(p => p.id === id);
    if (!p) return;
    document.getElementById('modalTitle').textContent = 'Modifier le produit';
    document.getElementById('editId').value = p.id;
    document.getElementById('pName').value = p.name;
    document.getElementById('pCategory').value = p.category;
    document.getElementById('pType').value = p.type;
    document.getElementById('pPrice').value = p.price;
    document.getElementById('pStock').value = p.stock;
    document.getElementById('pImg').value = p.image;
    document.getElementById('pDesc').value = p.shortDescription;
    productModal.classList.add('active');
  };

  renderAdminProducts();
};

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  initMobileMenu();
  
  const path = window.location.pathname;
  if (path.includes('index.html') || path === '/' || path.endsWith('/')) initHomePage();
  if (path.includes('shop.html')) initShopPage();
  if (path.includes('product.html')) initProductPage();
  if (path.includes('cart.html')) renderCart();
  if (path.includes('checkout.html')) initCheckoutPage();
  if (path.includes('admin.html')) initAdminPage();
});
