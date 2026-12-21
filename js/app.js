/**
 * Lojinha do Dev - Frontend Application
 * Design aconchegante (cozy), grid 100% uniforme, galeria detalhada e checkout WhatsApp.
 */

// Configurações Globais
const CONFIG = {
  WHATSAPP_LINK: 'https://wa.me/message/J35MROUDUL3YF1',
  STORAGE_CART_KEY: 'lojinha_dev_cart_v1',
  STORAGE_CIDADE_KEY: 'lojinha_dev_cidade_v1',
  DATA_URL: './produtos.json',
  FRETE_EXTRA_NACIONAL: 10  // R$ a mais para entregas fora de Porto Velho
};

// Estado da Aplicação
const state = {
  allProducts: [],
  filteredProducts: [],
  currentCategory: 'todos',
  cart: [],
  activeModalBook: null,
  modalAngles: [],
  cidade: null  // 'porto-velho' | 'nacional'
};

// Nomes amigáveis para o cabeçalho
const CATEGORY_NAMES = {
  'todos': '📚 Todos os Livros',
  'especiais': '⭐ Edições Especiais',
  'programação': '💻 Livros de Programação',
  'filosofia': '🏛️ Livros de Filosofia',
  'ciência': '🔬 Livros de Ciência',
  'ficção': '📖 Livros de Ficção',
  'concursos': '⚖️ Livros para Concursos Públicos'
};

// ==========================================================================
// Utilitário de Preço por Cidade
// ==========================================================================
function hasBookPrice(book) {
  return Number(book.valor) > 0;
}

function getBookPrice(book) {
  if (!hasBookPrice(book)) return 0;
  const base = Number(book.valor);
  if (state.cidade === 'nacional') return base + CONFIG.FRETE_EXTRA_NACIONAL;
  return base;  // porto-velho ou ainda não escolheu
}

function formatBookPrice(book) {
  return hasBookPrice(book) ? formatBRL(getBookPrice(book)) : 'A combinar';
}

function getCidadeLabel() {
  if (state.cidade === 'porto-velho') return '<img src="images/pvh-icon.png" alt="Porto Velho" class="pvh-icon"> Porto Velho';
  if (state.cidade === 'nacional') return '🇧🇷 Outra cidade do Brasil';
  return '';
}

// ==========================================================================
// Elementos do DOM
// ==========================================================================
const DOM = {
  productGrid: document.getElementById('productGrid'),
  catalogCount: document.getElementById('catalogCount'),
  currentCategoryHeading: document.getElementById('currentCategoryHeading'),
  emptyCatalogState: document.getElementById('emptyCatalogState'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  resetSearchBtn: document.getElementById('resetSearchBtn'),
  sortSelect: document.getElementById('sortSelect'),
  categoriesNav: document.getElementById('categoriesNav'),

  // Modal
  bookModal: document.getElementById('bookModal'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  galleryMainImg: document.getElementById('galleryMainImg'),
  galleryCurrentBadge: document.getElementById('galleryCurrentBadge'),
  galleryCaptionBox: document.getElementById('galleryCaptionBox'),
  galleryCaptionText: document.getElementById('galleryCaptionText'),
  galleryThumbs: document.getElementById('galleryThumbs'),
  modalBookCondition: document.getElementById('modalBookCondition'),
  modalBookTitle: document.getElementById('modalBookTitle'),
  modalBookAuthor: document.getElementById('modalBookAuthor'),
  modalBookPrice: document.getElementById('modalBookPrice'),
  modalBookDescription: document.getElementById('modalBookDescription'),
  modalBuyNowBtn: document.getElementById('modalBuyNowBtn'),
  modalAddToCartBtn: document.getElementById('modalAddToCartBtn'),

  // Sacola
  cartToggleBtn: document.getElementById('cartToggleBtn'),
  cartDrawerBackdrop: document.getElementById('cartDrawerBackdrop'),
  cartCloseBtn: document.getElementById('cartCloseBtn'),
  cartItemsList: document.getElementById('cartItemsList'),
  cartEmptyState: document.getElementById('cartEmptyState'),
  cartFooter: document.getElementById('cartFooter'),
  cartCountBadge: document.getElementById('cartCountBadge'),
  cartTotalItemsCount: document.getElementById('cartTotalItemsCount'),
  cartSubtotalValue: document.getElementById('cartSubtotalValue'),
  cartTotalValue: document.getElementById('cartTotalValue'),
  cartCheckoutBtn: document.getElementById('cartCheckoutBtn'),
  cartClearBtn: document.getElementById('cartClearBtn'),
  cartStartShoppingBtn: document.getElementById('cartStartShoppingBtn'),

  toastContainer: document.getElementById('toastContainer'),

  // Modal de Cidade
  cityModal: document.getElementById('cityModal'),
  cityBtnPortoVelho: document.getElementById('cityBtnPortoVelho'),
  cityBtnNacional: document.getElementById('cityBtnNacional'),

  // Chip de cidade no topo
  cityChip: document.getElementById('cityChip'),
  cityChipLabel: document.getElementById('cityChipLabel')
};

// Formatação BRL
function formatBRL(value) {
  const number = Number(value) || 0;
  return number.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

// Normalização para filtros
function normalizeText(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Retorna sempre um array de categorias
function getBookCategories(book) {
  if (Array.isArray(book.categorias)) return book.categorias;
  if (Array.isArray(book.categoria)) return book.categoria;
  if (typeof book.categorias === 'string' && book.categorias.trim()) {
    return book.categorias.split(',').map(c => c.trim());
  }
  if (typeof book.categoria === 'string' && book.categoria.trim()) {
    return book.categoria.split(',').map(c => c.trim());
  }
  return [];
}

// ==========================================================================
// 1. Inicialização
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  loadCartFromStorage();
  loadCidadeFromStorage();
  fetchProducts();
  setupEventListeners();
  setupCityModal();
});

// ==========================================================================
// 2. Carregamento dos Produtos (produtos.json)
// ==========================================================================
async function fetchProducts() {
  try {
    const res = await fetch(`${CONFIG.DATA_URL}?_=${Date.now()}`);
    if (!res.ok) throw new Error(`Erro HTTP: ${res.status}`);
    const rawData = await res.json();

    // Filtra vendidos: se vendido for true, NUNCA aparece na loja
    state.allProducts = (Array.isArray(rawData) ? rawData : [])
      .filter(item => item && item.vendido !== true && item.vendido !== 'true');

    applyFiltersAndSort();
  } catch (error) {
    console.error('Falha ao carregar catálogo:', error);
    DOM.productGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Ops! Não conseguimos carregar a estante.</h3>
        <p>Verifique sua conexão ou recarregue a página.</p>
        <button onclick="location.reload()" class="btn btn-secondary">Tentar Novamente</button>
      </div>
    `;
    DOM.catalogCount.textContent = 'Indisponível no momento';
  }
}

// ==========================================================================
// 3. Filtros (Múltiplas Categorias, Busca e Ordenação)
// ==========================================================================
function applyFiltersAndSort() {
  const query = (DOM.searchInput.value || '').trim().toLowerCase();
  const sort = DOM.sortSelect.value;
  const activeCat = state.currentCategory;

  let list = state.allProducts.filter(book => {
    // 1. Filtro por Categoria
    if (activeCat !== 'todos') {
      const bookCats = getBookCategories(book).map(c => normalizeText(c));
      const targetCat = normalizeText(activeCat);
      if (!bookCats.includes(targetCat)) {
        return false;
      }
    }

    // 2. Filtro por Busca Textual
    if (query) {
      const title = (book.nome || '').toLowerCase();
      const author = (book.autor || '').toLowerCase();
      const desc = (book.descricao || '').toLowerCase();
      const catsString = getBookCategories(book).join(' ').toLowerCase();
      if (!title.includes(query) && !author.includes(query) && !desc.includes(query) && !catsString.includes(query)) {
        return false;
      }
    }

    return true;
  });

  // 3. Ordenação
  if (sort === 'price-asc') {
    list.sort((a, b) => Number(a.valor || 0) - Number(b.valor || 0));
  } else if (sort === 'price-desc') {
    list.sort((a, b) => Number(b.valor || 0) - Number(a.valor || 0));
  } else if (sort === 'name-asc') {
    list.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  }

  state.filteredProducts = list;
  renderCatalog();
}

// ==========================================================================
// 4. Renderização do Catálogo (Grid 100% Uniforme & Alinhado)
// ==========================================================================
function renderCatalog() {
  const count = state.filteredProducts.length;
  DOM.catalogCount.textContent = `${count} ${count === 1 ? 'livro disponível' : 'livros disponíveis'}`;
  DOM.currentCategoryHeading.textContent = CATEGORY_NAMES[state.currentCategory] || 'Todos os Livros';
  DOM.clearSearchBtn.style.display = DOM.searchInput.value ? 'block' : 'none';

  if (count === 0) {
    DOM.productGrid.style.display = 'none';
    DOM.emptyCatalogState.style.display = 'block';
    return;
  }

  DOM.emptyCatalogState.style.display = 'none';
  DOM.productGrid.style.display = 'grid';

  DOM.productGrid.innerHTML = state.filteredProducts.map(book => {
    const coverUrl = (book.imagens && book.imagens.frente) ? book.imagens.frente : 'images/placeholder-book.svg';
    const condition = book.estado || 'Seminovo';
    const author = book.autor || 'Autor não informado';

    return `
      <article class="book-card" data-id="${book.id}">
        <div class="book-card__cover-wrap" onclick="openBookModal('${book.id}')">
          <span class="book-card__condition-badge">${condition}</span>

          <img 
            src="${coverUrl}" 
            alt="Capa de ${book.nome}" 
            class="book-card__cover" 
            loading="lazy"
            onerror="this.src='images/placeholder-book.svg'"
          >
          <span class="book-card__inspect-hint">🔍 Ver fotos</span>
        </div>

        <div class="book-card__body">
          <h3 class="book-card__title" onclick="openBookModal('${book.id}')" title="${book.nome}">
            ${book.nome}
          </h3>
          <p class="book-card__author">${author}</p>

          <div class="book-card__footer">
            <div class="book-card__price">${formatBookPrice(book)}</div>

            <div class="book-card__actions">
              <button class="btn btn-secondary btn-sm" onclick="openBookModal('${book.id}')" title="Ver fotos deste livro">
                🔍 Fotos
              </button>
              <button class="btn btn-primary btn-sm" onclick="handleAddToCart('${book.id}')" title="Adicionar à sacola">
                + Sacola
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// ==========================================================================
// 5. Modal de Detalhes e Fotos do Livro
// ==========================================================================
window.openBookModal = function(bookId) {
  const book = state.allProducts.find(b => String(b.id) === String(bookId));
  if (!book) return;

  state.activeModalBook = book;

  DOM.modalBookTitle.textContent = book.nome;
  DOM.modalBookAuthor.textContent = book.autor ? `Por ${book.autor}` : '';
  DOM.modalBookPrice.textContent = formatBookPrice(book);
  DOM.modalBookCondition.textContent = book.estado || 'Exemplar físico';
  DOM.modalBookDescription.textContent = book.descricao || 'Exemplar bem cuidado, pronto para leitura e pronta entrega.';

  // Fotos e ângulos
  const angles = [];
  const imgs = book.imagens || {};

  if (imgs.frente) angles.push({ label: 'Frente', url: imgs.frente, isDetail: false });
  if (imgs.verso) angles.push({ label: 'Verso', url: imgs.verso, isDetail: false });
  if (imgs.lombada1) angles.push({ label: 'Lombada 1', url: imgs.lombada1, isDetail: false });
  if (imgs.lombada2) angles.push({ label: 'Lombada 2', url: imgs.lombada2, isDetail: false });
  if (imgs.folhas) angles.push({ label: 'Folhas', url: imgs.folhas, isDetail: false });

  if (Array.isArray(imgs.detalhes)) {
    imgs.detalhes.forEach((det, idx) => {
      if (det && det.url) {
        angles.push({
          label: `Detalhe ${idx + 1}`,
          url: det.url,
          isDetail: true,
          caption: det.legenda || 'Observação do estado físico deste exemplar.'
        });
      }
    });
  }

  if (angles.length > 0) {
    DOM.galleryThumbs.innerHTML = angles.map((item, i) => `
      <button 
        type="button" 
        class="gallery-thumb-btn ${i === 0 ? 'is-active' : ''}" 
        data-index="${i}"
        onclick="selectGalleryAngle(${i})"
        title="${item.label}"
      >
        <img src="${item.url}" alt="${item.label}">
        <span class="thumb-label">${item.label}</span>
      </button>
    `).join('');

    state.modalAngles = angles;
    selectGalleryAngle(0);
  } else {
    DOM.galleryThumbs.innerHTML = '<span style="font-size:0.8rem;color:#888;">Sem outras fotos disponíveis.</span>';
    DOM.galleryMainImg.src = 'images/placeholder-book.svg';
    DOM.galleryCurrentBadge.textContent = 'Sem foto';
    DOM.galleryCaptionBox.style.display = 'none';
  }

  DOM.modalBuyNowBtn.onclick = () => buySingleBookViaWhatsApp(book);
  DOM.modalAddToCartBtn.onclick = () => handleAddToCart(book.id);

  DOM.bookModal.classList.add('is-open');
  DOM.bookModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
};

window.selectGalleryAngle = function(index) {
  const angle = (state.modalAngles || [])[index];
  if (!angle) return;

  const thumbBtns = DOM.galleryThumbs.querySelectorAll('.gallery-thumb-btn');
  thumbBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === index));

  DOM.galleryMainImg.style.opacity = '0.35';
  setTimeout(() => {
    DOM.galleryMainImg.src = angle.url;
    DOM.galleryMainImg.alt = `${state.activeModalBook.nome} - ${angle.label}`;
    DOM.galleryCurrentBadge.textContent = angle.label;
    DOM.galleryMainImg.style.opacity = '1';
  }, 100);

  if (angle.isDetail && angle.caption) {
    DOM.galleryCaptionBox.style.display = 'block';
    DOM.galleryCaptionText.textContent = angle.caption;
  } else {
    DOM.galleryCaptionBox.style.display = 'none';
    DOM.galleryCaptionText.textContent = '';
  }
};

function closeBookModal() {
  DOM.bookModal.classList.remove('is-open');
  DOM.bookModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  state.activeModalBook = null;
}

// ==========================================================================
// 6. Carrinho de Compras em localStorage
// ==========================================================================
function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_CART_KEY);
    state.cart = raw ? JSON.parse(raw) : [];
  } catch (e) {
    state.cart = [];
  }
  updateCartUI();
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CONFIG.STORAGE_CART_KEY, JSON.stringify(state.cart));
  } catch (e) {
    console.error('Erro ao salvar no localStorage:', e);
  }
  updateCartUI();
}

window.handleAddToCart = function(bookId) {
  const book = state.allProducts.find(b => String(b.id) === String(bookId));
  if (!book) return;

  const existing = state.cart.find(item => String(item.id) === String(bookId));
  if (existing) {
    showToast(`O livro "${book.nome}" já está na sua sacola! ☕`);
    openCartDrawer();
    return;
  }

  state.cart.push({
    id: book.id,
    nome: book.nome,
    autor: book.autor || '',
    valor: getBookPrice(book),
    imagem: (book.imagens && book.imagens.frente) ? book.imagens.frente : ''
  });

  saveCartToStorage();
  showToast(`"${book.nome}" adicionado à sacola! 📖`);
};

window.removeFromCart = function(bookId) {
  state.cart = state.cart.filter(item => String(item.id) !== String(bookId));
  saveCartToStorage();
};

function updateCartUI() {
  const count = state.cart.length;
  DOM.cartCountBadge.textContent = count;
  DOM.cartTotalItemsCount.textContent = count;

  DOM.cartCountBadge.style.transform = 'scale(1.25)';
  setTimeout(() => {
    DOM.cartCountBadge.style.transform = 'scale(1)';
  }, 180);

  if (count === 0) {
    DOM.cartItemsList.style.display = 'none';
    DOM.cartFooter.style.display = 'none';
    DOM.cartEmptyState.style.display = 'flex';
    return;
  }

  DOM.cartEmptyState.style.display = 'none';
  DOM.cartItemsList.style.display = 'flex';
  DOM.cartFooter.style.display = 'flex';

  DOM.cartItemsList.innerHTML = state.cart.map(item => `
    <div class="cart-item">
      <img src="${item.imagem}" alt="${item.nome}" class="cart-item__cover" onerror="this.src='images/placeholder-book.svg'">
      <div class="cart-item__info">
        <h4 class="cart-item__title">${item.nome}</h4>
        <div class="cart-item__price">${formatBRL(item.valor)}</div>
      </div>
      <button class="cart-item__remove-btn" onclick="removeFromCart('${item.id}')" title="Remover da sacola" aria-label="Remover">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18"></path>
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
        </svg>
      </button>
    </div>
  `).join('');

  const total = state.cart.reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
  DOM.cartSubtotalValue.textContent = formatBRL(total);
  DOM.cartTotalValue.textContent = formatBRL(total);
}

function openCartDrawer() {
  DOM.cartDrawerBackdrop.classList.add('is-open');
  DOM.cartDrawerBackdrop.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  DOM.cartDrawerBackdrop.classList.remove('is-open');
  DOM.cartDrawerBackdrop.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

// ==========================================================================
// 7. Integração e Checkout via WhatsApp
// ==========================================================================
function buySingleBookViaWhatsApp(book) {
  const bookName = book.nome || 'Livro';
  const price = formatBookPrice(book);
  const freteInfo = state.cidade === 'porto-velho'
    ? 'Frete: GRATIS (entrega em Porto Velho - Registro Modico Correios)'
    : state.cidade === 'nacional'
    ? 'Frete: GRATIS para todo o Brasil (Registro Modico Correios) - ja incluso no valor'
    : 'Frete: GRATIS (Registro Modico Correios)';

  const message = [
    `*Lojinha do Dev - Pedido*`,
    ``,
    `Ola! Gostaria de comprar o seguinte livro:`,
    ``,
    `- Livro: *${bookName}*`,
    `- Valor: ${price}`,
    `- ${freteInfo}`,
    ``,
    `O exemplar ainda esta disponivel? Como combinamos o pagamento e o envio?`
  ].join('\n');

  sendWhatsAppMessage(message);
}

function checkoutCartViaWhatsApp() {
  if (state.cart.length === 0) return;

  const total = state.cart.reduce((sum, item) => sum + (Number(item.valor) || 0), 0);
  const totalFormatted = formatBRL(total);

  const lines = [
    `*Lojinha do Dev - Pedido*`,
    ``,
    `Ola! Gostaria de fazer o pedido dos seguintes livros:`,
    ``,
    `[Itens Escolhidos (${state.cart.length})]:`
  ];

  state.cart.forEach((item, index) => {
    lines.push(`${index + 1}. *${item.nome}* - ${formatBRL(item.valor)}`);
  });

  lines.push(``);
  lines.push(`- *Total:* ${totalFormatted}`);
  const freteInfo = state.cidade === 'porto-velho'
    ? 'Frete: GRATIS (entrega em Porto Velho - Registro Modico Correios)'
    : state.cidade === 'nacional'
    ? 'Frete: GRATIS para todo o Brasil (Registro Modico Correios) - ja incluso no valor'
    : 'Frete: GRATIS (Registro Modico Correios)';
  lines.push(`- *${freteInfo}*`);
  lines.push(``);
  lines.push(`Os livros ainda estao disponiveis? Como combinamos o pagamento e o envio?`);

  sendWhatsAppMessage(lines.join('\n'));
}

function sendWhatsAppMessage(text) {
  const encodedText = encodeURIComponent(text);
  const url = `${CONFIG.WHATSAPP_LINK}?text=${encodedText}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

// Toast
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>✨</span> <span>${message}</span>`;

  DOM.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// Event Listeners
function setupEventListeners() {
  const categoryPills = DOM.categoriesNav.querySelectorAll('.category-pill');
  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      categoryPills.forEach(p => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      state.currentCategory = pill.dataset.category;
      applyFiltersAndSort();
    });
  });

  DOM.searchInput.addEventListener('input', applyFiltersAndSort);
  DOM.clearSearchBtn.addEventListener('click', () => {
    DOM.searchInput.value = '';
    applyFiltersAndSort();
    DOM.searchInput.focus();
  });
  DOM.resetSearchBtn.addEventListener('click', () => {
    DOM.searchInput.value = '';
    state.currentCategory = 'todos';
    categoryPills.forEach(p => p.classList.toggle('is-active', p.dataset.category === 'todos'));
    applyFiltersAndSort();
  });

  DOM.sortSelect.addEventListener('change', applyFiltersAndSort);

  DOM.modalCloseBtn.addEventListener('click', closeBookModal);
  DOM.bookModal.addEventListener('click', (e) => {
    if (e.target === DOM.bookModal) closeBookModal();
  });

  DOM.cartToggleBtn.addEventListener('click', openCartDrawer);
  DOM.cartCloseBtn.addEventListener('click', closeCartDrawer);
  DOM.cartDrawerBackdrop.addEventListener('click', (e) => {
    if (e.target === DOM.cartDrawerBackdrop) closeCartDrawer();
  });

  DOM.cartStartShoppingBtn.addEventListener('click', () => closeCartDrawer());
  DOM.cartCheckoutBtn.addEventListener('click', checkoutCartViaWhatsApp);

  DOM.cartClearBtn.addEventListener('click', () => {
    if (confirm('Deseja realmente esvaziar todos os itens da sacola?')) {
      state.cart = [];
      saveCartToStorage();
      showToast('Sacola esvaziada.');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (DOM.bookModal.classList.contains('is-open')) closeBookModal();
      else if (DOM.cartDrawerBackdrop.classList.contains('is-open')) closeCartDrawer();
    }
  });
}

// ==========================================================================
// 10. Seleção de Cidade e Preços Dinâmicos
// ==========================================================================
function loadCidadeFromStorage() {
  try {
    const saved = localStorage.getItem(CONFIG.STORAGE_CIDADE_KEY);
    if (saved === 'porto-velho' || saved === 'nacional') {
      state.cidade = saved;
    }
  } catch (e) {
    state.cidade = null;
  }
  updateCidadeUI();
}

function saveCidade(cidade) {
  state.cidade = cidade;
  try {
    localStorage.setItem(CONFIG.STORAGE_CIDADE_KEY, cidade);
  } catch (e) {
    console.error('Erro ao salvar cidade:', e);
  }
  updateCidadeUI();
  applyFiltersAndSort();  // re-renderiza com novos preços
}

function updateCidadeUI() {
  if (!DOM.cityChip || !DOM.cityChipLabel) return;
  if (state.cidade) {
    DOM.cityChipLabel.innerHTML = getCidadeLabel();
    DOM.cityChip.style.display = 'inline-flex';
  } else {
    DOM.cityChip.style.display = 'none';
  }
}

function setupCityModal() {
  if (!DOM.cityModal) return;

  // Mostra o modal se cidade ainda não foi escolhida
  if (!state.cidade) {
    openCityModal();
  }

  DOM.cityBtnPortoVelho.addEventListener('click', () => {
    saveCidade('porto-velho');
    closeCityModal();
    showToast('📍 Preços para Porto Velho aplicados!');
  });

  DOM.cityBtnNacional.addEventListener('click', () => {
    saveCidade('nacional');
    closeCityModal();
    showToast('🇧🇷 Preços para todo o Brasil aplicados!');
  });

  // Clique no chip abre o modal novamente para trocar
  if (DOM.cityChip) {
    DOM.cityChip.addEventListener('click', openCityModal);
  }
}

function openCityModal() {
  if (!DOM.cityModal) return;
  DOM.cityModal.classList.add('is-open');
  DOM.cityModal.setAttribute('aria-hidden', 'false');
}

function closeCityModal() {
  if (!DOM.cityModal) return;
  DOM.cityModal.classList.remove('is-open');
  DOM.cityModal.setAttribute('aria-hidden', 'true');
}
