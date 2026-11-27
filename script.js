const PAYSTACK_PUBLIC_KEY = 'pk_test_b2b96677589473d60b1a57c9b0ed6923973ebe6c';

document.body.classList.add('js');

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    revealElements.forEach((element) => revealObserver.observe(element));
} else {
    revealElements.forEach((element) => element.classList.add('is-visible'));
}

const mapContainer = document.getElementById('about-map');
const mapStatus = document.getElementById('map-status');
const mapModeButtons = Array.from(document.querySelectorAll('[data-map-mode]'));
const mapFocusButton = document.getElementById('map-focus-location');
const mapZoomButtons = document.querySelectorAll('[data-map-zoom]');
const safeHeavenLocation = { longitude: 7.4863048, latitude: 6.398972 };
let mapInitialized = false;
let applyMapMode = null;

function initializeAboutMap() {
    if (!mapContainer || mapInitialized) return;
    if (!window.maplibregl) {
        if (mapStatus) {
            mapStatus.textContent = 'The interactive map is unavailable. Please check your connection and try again.';
        }
        return;
    }

    mapInitialized = true;
    const map = new window.maplibregl.Map({
        container: mapContainer,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [safeHeavenLocation.longitude, safeHeavenLocation.latitude],
        zoom: 2.4,
        minZoom: 1.5,
        maxZoom: 19,
        projection: { type: 'globe' },
        attributionControl: false
    });

    let activeMapMode = 'satellite';
    let mapReady = false;
    let mapErrorReported = false;
    let streetLayerVisibility = [];

    function setMapMode(mode) {
        activeMapMode = mode;
        mapModeButtons.forEach((button) => {
            const isActive = button.dataset.mapMode === mode;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-pressed', String(isActive));
        });

        if (!mapReady) return;
        const isSatellite = mode === 'satellite';
        map.setLayoutProperty('satellite-basemap', 'visibility', isSatellite ? 'visible' : 'none');
        streetLayerVisibility.forEach(({ id, type, visibility }) => {
            const showLayer = !isSatellite || type === 'line' || type === 'symbol';
            map.setLayoutProperty(id, 'visibility', showLayer ? visibility : 'none');
        });
    }

    applyMapMode = setMapMode;
    mapModeButtons.forEach((button) => {
        button.addEventListener('click', () => setMapMode(button.dataset.mapMode));
    });

    if (mapFocusButton) {
        mapFocusButton.addEventListener('click', () => {
            map.flyTo({
                center: [safeHeavenLocation.longitude, safeHeavenLocation.latitude],
                zoom: 17,
                duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500
            });
        });
    }

    mapZoomButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const direction = button.dataset.mapZoom === 'in' ? 1 : -1;
            map.zoomTo(map.getZoom() + direction, { duration: 250 });
        });
    });

    map.on('error', (event) => {
        if (mapErrorReported || !event.error) return;
        mapErrorReported = true;
        if (mapStatus) {
            mapStatus.textContent = 'Some map details could not be loaded. Please check your connection.';
        }
        console.error('Interactive map error:', event.error);
    });

    map.on('load', () => {
        const styleLayers = map.getStyle().layers;
        streetLayerVisibility = styleLayers.map((layer) => ({
            id: layer.id,
            type: layer.type,
            visibility: map.getLayoutProperty(layer.id, 'visibility') || 'visible'
        }));

        map.addSource('satellite-imagery', {
            type: 'raster',
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            tileSize: 256,
            maxzoom: 19,
            attribution: 'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community'
        });

        const firstMapLayer = styleLayers.find((layer) => layer.type !== 'background');
        map.addLayer({
            id: 'satellite-basemap',
            type: 'raster',
            source: 'satellite-imagery',
            layout: { visibility: 'none' }
        }, firstMapLayer?.id);

        mapReady = true;
        setMapMode(activeMapMode);

        const markerElement = document.createElement('button');
        markerElement.className = 'map-location-marker';
        markerElement.type = 'button';
        markerElement.setAttribute('aria-label', 'Open Safe Heaven Children Center location');
        markerElement.title = 'Safe Heaven Children Center';

        const markerVisual = document.createElement('span');
        markerVisual.className = 'map-location-marker__child';
        markerVisual.setAttribute('aria-hidden', 'true');
        markerVisual.innerHTML = `
            <svg viewBox="0 0 48 64" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="24" cy="59" rx="11" ry="3" fill="rgba(24, 14, 8, .45)" />
                <path d="M19 23h10l2 8H17z" fill="#9a5d3b" />
                <path d="M17 29c1-3 3-5 7-5s7 2 8 5l4 15-6 2-1-8v10H19V38l-1 8-6-2z"
                    fill="#f1c98e" stroke="#513321" stroke-linejoin="round" stroke-width="1.5" />
                <path d="M19 47h10l2 7-5 1-3-4-3 4-5-1z" fill="#6d4934" stroke="#513321" stroke-linejoin="round" stroke-width="1.5" />
                <path d="m18 54-2 4c0 1 4 1 7 0l-1-3m8-1 2 4c0 1-4 1-7 0l1-3"
                    fill="#f1d5a5" stroke="#513321" stroke-linejoin="round" stroke-width="1.5" />
                <circle cx="24" cy="15" r="8" fill="#9a5d3b" stroke="#513321" stroke-width="1.5" />
                <path d="M16.5 14c.4-5.3 3.2-8 7.7-8 4.1 0 6.7 2.7 7.3 7-2.6-.3-4.5-1.6-5.8-3.1-1.8 2-4.8 3.3-9.2 4.1Z"
                    fill="#24170f" />
                <circle cx="21" cy="16" r=".8" fill="#24170f" />
                <circle cx="27" cy="16" r=".8" fill="#24170f" />
                <path d="M22 19c1.2 1 2.8 1 4 0" fill="none" stroke="#513321" stroke-linecap="round" stroke-width="1" />
            </svg>`;
        markerElement.appendChild(markerVisual);

        const popupContent = document.createElement('div');
        popupContent.className = 'map-location-popup';
        const popupTitle = document.createElement('strong');
        popupTitle.textContent = 'Safe Heaven Children Center';
        const popupAddress = document.createElement('p');
        popupAddress.textContent = 'One Day Road, Awkunanaw, Idaw River, Enugu North LGA, Enugu State, Nigeria';
        const popupNote = document.createElement('small');
        popupNote.textContent = 'Approximate map pin; please confirm the exact premises with the center.';
        popupContent.append(popupTitle, popupAddress, popupNote);

        const popup = new window.maplibregl.Popup({ offset: 28, maxWidth: '280px' })
            .setDOMContent(popupContent);
        new window.maplibregl.Marker({ element: markerElement, anchor: 'bottom' })
            .setLngLat([safeHeavenLocation.longitude, safeHeavenLocation.latitude])
            .setPopup(popup)
            .addTo(map);
    });
}

const mainPage = document.querySelector('.main-page');
const aboutPage = document.querySelector('.about-page');
const aboutNavLink = document.querySelector('.nav a[href="#about"]');
const homeDocumentTitle = document.title;
let isFirstRouteRender = true;

if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
}

function scrollToPageTop() {
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
}

window.addEventListener('pageshow', () => {
    window.requestAnimationFrame(scrollToPageTop);
});

function renderHashRoute() {
    if (!mainPage || !aboutPage) return;
    const isInitialRender = isFirstRouteRender;
    isFirstRouteRender = false;
    const isAboutPage = window.location.hash === '#about';
    document.title = isAboutPage ? 'About | Safe Heaven Children Center' : homeDocumentTitle;
    mainPage.hidden = isAboutPage;
    aboutPage.hidden = !isAboutPage;

    if (aboutNavLink) {
        if (isAboutPage) aboutNavLink.setAttribute('aria-current', 'page');
        else aboutNavLink.removeAttribute('aria-current');
    }

    if (isAboutPage) {
        window.scrollTo(0, 0);
        initializeAboutMap();
        if (applyMapMode) applyMapMode('satellite');
        window.requestAnimationFrame(() => window.scrollTo(0, 0));
        return;
    }

    if (isInitialRender) {
        scrollToPageTop();
        return;
    }

    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
        window.requestAnimationFrame(() => target.scrollIntoView({ behavior: 'auto' }));
    } else {
        window.scrollTo(0, 0);
    }
}

window.addEventListener('hashchange', renderHashRoute);
if (aboutNavLink) {
    aboutNavLink.addEventListener('click', (event) => {
        if (window.location.hash === '#about') {
            event.preventDefault();
            window.scrollTo(0, 0);
        }
    });
}
renderHashRoute();

const scrollProgress = document.querySelector('.scroll-progress');
const depthScenes = Array.from(document.querySelectorAll('.depth-scene'));
if (scrollProgress) {
    let scrollUpdatePending = false;

    function updateDepthScenes() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const viewportHeight = window.innerHeight || 1;
        depthScenes.forEach((scene) => {
            const section = scene.closest('.depth-section');
            if (!section) return;

            const bounds = section.getBoundingClientRect();
            const range = (bounds.top + bounds.height / 2 - viewportHeight / 2) / (viewportHeight / 2 + bounds.height / 2);
            const progress = Math.max(-1, Math.min(1, range));
            scene.style.setProperty('--depth-shift', `${-progress * 54}px`);
            scene.style.setProperty('--depth-tilt', `${progress * 5}deg`);
        });
    }

    function updateScrollProgress() {
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
        scrollProgress.style.setProperty('--scroll-progress', `${progress}%`);
        updateDepthScenes();
        scrollUpdatePending = false;
    }

    window.addEventListener('scroll', () => {
        if (!scrollUpdatePending) {
            scrollUpdatePending = true;
            window.requestAnimationFrame(updateScrollProgress);
        }
    }, { passive: true });

    window.addEventListener('resize', updateDepthScenes, { passive: true });
    updateScrollProgress();
}

const donateButton = document.querySelector('.donate-btn');
const modal = document.getElementById('paystackModal');
const donationForm = document.getElementById('donationForm');
const amountInput = document.getElementById('donationAmount');
const donationCurrencySelect = document.getElementById('donationCurrency');
const currencySymbol = document.querySelector('.currency-symbol');
const currencyInput = document.getElementById('currencyCode');
const cancelDonation = document.getElementById('cancelDonation');
const closeModalButton = document.querySelector('.close-modal');
const paystackPanel = document.getElementById('paystackDonationPanel');
const bankTransferPanel = document.getElementById('bankTransferPanel');
const paymentEyebrow = document.getElementById('payment-eyebrow');
const paymentTitle = document.getElementById('payment-title');
const modalDonationAmount = document.getElementById('modalDonationAmount');
const transferDonationAmount = document.getElementById('transferDonationAmount');
const bankCopyStatus = document.getElementById('bankCopyStatus');
const donationCurrencies = ['NGN', 'USD', 'EUR', 'GBP'];
const paystackCurrencies = ['NGN'];
const currencySettings = {
    NGN: { locale: 'en-NG', symbol: '₦' },
    USD: { locale: 'en-US', symbol: '$' },
    EUR: { locale: 'en-LU', symbol: '€' },
    GBP: { locale: 'en-GB', symbol: '£' }
};
const bankTransferDetails = {
    USD: {
        bankName: { label: 'Bank name', value: 'Lead Bank' },
        bankAddress: { label: 'Bank address', value: '1801 Main St., Kansas City, MO 64108' },
        accountNumber: { label: 'Account number', value: '211564389297' },
        routingNumber: { label: 'Routing number', value: '101019644' }
    },
    EUR: {
        bankName: { label: 'Bank name', value: 'Banking Circle S.A.' },
        bankAddress: { label: 'Bank address', value: '2 Boulevard de la Foire, L-1528 Luxembourg' },
        bic: { label: 'BIC', value: 'BCIRLULL' },
        iban: { label: 'IBAN', value: 'LU974080000048468700' }
    },
    GBP: {
        beneficiary: { label: 'Beneficiary name', value: 'Bridge Building S.A.' },
        bankName: { label: 'Bank name', value: 'Banking Circle S.A.' },
        bankAddress: { label: 'Bank address', value: '2 Boulevard de la Foire, L-1528 Luxembourg' },
        accountNumber: { label: 'Account number', value: '75784549' },
        sortCode: { label: 'Sort code', value: '608382' }
    }
};
const bankDetailElementIds = {
    beneficiary: 'bankBeneficiary',
    bankName: 'bankName',
    bankAddress: 'bankAddress',
    bic: 'bankBic',
    iban: 'bankIban',
    accountNumber: 'bankAccountNumber',
    sortCode: 'bankSortCode',
    routingNumber: 'bankRoutingNumber'
};
let modalReturnFocus = null;

function normalizeCurrency(value) {
    const normalized = (value || 'NGN').toUpperCase().trim();
    return donationCurrencies.includes(normalized) ? normalized : 'NGN';
}

function getSelectedDonationCurrency() {
    return normalizeCurrency(donationCurrencySelect?.value || currencyInput?.value);
}

function formatDonationAmount(currency) {
    const amount = Number(amountInput?.value || 0);
    if (!Number.isFinite(amount) || amount <= 0) return 'Choose any amount';
    return new Intl.NumberFormat(currencySettings[currency].locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2
    }).format(amount);
}

function updateDonationAmountSummary() {
    const currency = getSelectedDonationCurrency();
    const formattedAmount = formatDonationAmount(currency);
    if (modalDonationAmount) modalDonationAmount.value = formattedAmount;
    if (transferDonationAmount) transferDonationAmount.textContent = formattedAmount;
}

function updateBankTransferDetails(currency) {
    if (!bankTransferPanel) return;
    const details = bankTransferDetails[currency] || {};

    bankTransferPanel.querySelectorAll('[data-bank-detail]').forEach((row) => {
        const detail = details[row.dataset.bankDetail];
        row.hidden = !detail;
        if (!detail) return;

        row.querySelector('dt').textContent = detail.label;
        row.querySelector(`#${bankDetailElementIds[row.dataset.bankDetail]}`).textContent = detail.value;
    });
}

function updateDonationCurrency() {
    const currency = getSelectedDonationCurrency();
    if (donationCurrencySelect) donationCurrencySelect.value = currency;
    if (currencyInput) currencyInput.value = currency;
    if (currencySymbol) currencySymbol.textContent = currencySettings[currency].symbol;
    if (donateButton) {
        donateButton.textContent = paystackCurrencies.includes(currency)
            ? 'Donate Today'
            : `View ${currency} transfer details`;
    }
    updateDonationAmountSummary();
}

function setDonationModalMode(currency) {
    const isBankTransfer = !paystackCurrencies.includes(currency);
    if (paystackPanel) paystackPanel.hidden = isBankTransfer;
    if (bankTransferPanel) bankTransferPanel.hidden = !isBankTransfer;
    if (paymentEyebrow) paymentEyebrow.textContent = isBankTransfer ? `${currency} bank transfer` : 'Secure donation';
    if (paymentTitle) paymentTitle.textContent = isBankTransfer ? 'Your transfer details' : 'Complete your donation';
    if (isBankTransfer) updateBankTransferDetails(currency);
    if (bankCopyStatus) bankCopyStatus.textContent = '';
    updateDonationAmountSummary();
}

function setModalState(isOpen) {
    if (!modal) return;
    modal.classList.toggle('active', isOpen);
    modal.inert = !isOpen;
    modal.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
}

function openDonationModal() {
    if (!modal) return;
    modalReturnFocus = document.activeElement;
    const currency = getSelectedDonationCurrency();
    setDonationModalMode(currency);
    setModalState(true);
    window.requestAnimationFrame(() => closeModalButton?.focus());
}

function closeDonationModal() {
    setModalState(false);
    if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') {
        modalReturnFocus.focus();
    }
    modalReturnFocus = null;
}

if (donateButton) {
    donateButton.addEventListener('click', openDonationModal);
}

if (donationCurrencySelect) {
    donationCurrencySelect.addEventListener('change', updateDonationCurrency);
}

if (amountInput) {
    amountInput.addEventListener('input', updateDonationAmountSummary);
}

if (cancelDonation) {
    cancelDonation.addEventListener('click', closeDonationModal);
}

if (closeModalButton) {
    closeModalButton.addEventListener('click', closeDonationModal);
}

if (modal) {
    modal.addEventListener('click', (event) => {
        if (event.target && event.target.dataset.closeModal === 'true') {
            closeDonationModal();
        }
    });

    modal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeDonationModal();
            return;
        }

        if (event.key !== 'Tab') return;
        const focusableElements = Array.from(modal.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]'
        )).filter((element) => !element.closest('[hidden]'));
        if (focusableElements.length === 0) {
            event.preventDefault();
            return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    });
}

if (bankTransferPanel) {
    bankTransferPanel.addEventListener('click', async (event) => {
        if (!(event.target instanceof Element)) return;
        const copyButton = event.target.closest('[data-copy-target]');
        if (!copyButton) return;

        const detail = document.getElementById(copyButton.dataset.copyTarget);
        if (!detail || !bankCopyStatus) {
            console.error('Unable to find the requested bank detail to copy.');
            return;
        }

        if (!navigator.clipboard?.writeText) {
            bankCopyStatus.textContent = 'Clipboard access is unavailable. Select and copy the number manually.';
            return;
        }

        try {
            await navigator.clipboard.writeText(detail.textContent.trim());
            const detailLabel = copyButton.getAttribute('aria-label')?.replace(/^Copy\s+/, '') || 'Bank detail';
            bankCopyStatus.textContent = `${detailLabel.charAt(0).toUpperCase()}${detailLabel.slice(1)} copied.`;
        } catch (error) {
            bankCopyStatus.textContent = 'Copy failed. Select and copy the number manually.';
            console.error('Unable to copy donation bank detail:', error);
        }
    });
}

if (donationForm) {
    donationForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const email = document.getElementById('email')?.value.trim();
        const firstName = document.getElementById('firstName')?.value.trim() || '';
        const lastName = document.getElementById('lastName')?.value.trim() || '';
        const amount = Number(amountInput?.value || 0);
        const rawCurrency = currencyInput?.value || 'NGN';
        const currency = normalizeCurrency(rawCurrency);

        if (!email || !email.includes('@')) {
            alert('Please enter a valid email address.');
            return;
        }

        if (!amount || amount <= 0) {
            alert('Please select a valid donation amount greater than 0.');
            return;
        }

        if (!paystackCurrencies.includes(currency)) {
            alert(`For ${currency} donations, use the bank transfer details shown in the ${currency} donation option.`);
            return;
        }

        if (!PAYSTACK_PUBLIC_KEY || !PAYSTACK_PUBLIC_KEY.startsWith('pk_')) {
            alert('Please paste a valid Paystack public key starting with pk_ in script.js before testing the payment flow.');
            return;
        }

        if (!window.PaystackPop) {
            alert('Paystack script did not load. Please refresh the page and try again.');
            return;
        }

        closeDonationModal();

        const payment = window.PaystackPop.setup({
            key: PAYSTACK_PUBLIC_KEY,
            email,
            amount: Math.round(amount * 100),
            currency,
            ref: `SAFEHAVEN_${Date.now()}`,
            firstname: firstName,
            lastname: lastName,
            metadata: {
                custom_fields: [
                    {
                        display_name: 'Organization',
                        variable_name: 'organization',
                        value: 'Safe Heaven Children Center'
                    },
                    {
                        display_name: 'Project',
                        variable_name: 'project',
                        value: 'Children Center Donation'
                    }
                ]
            },
            callback: function (response) {
                alert(`Payment successful! Reference: ${response.reference}`);
            },
            onClose: function () {
                alert('Donation window closed. No charge was made.');
            }
        });

        payment.openIframe();
    });
}

if (amountInput) {
    amountInput.value = '';
}

if (donationCurrencySelect) {
    donationCurrencySelect.value = 'NGN';
}

if (currencyInput) {
    currencyInput.value = 'NGN';
}

updateDonationCurrency();
setModalState(false);

const campaignModal = document.getElementById('campaignModal');
const campaignReadMoreButton = document.querySelector('.campaign-read-more');
const campaignDonateLink = document.querySelector('.campaign-donate-link');
const campaignCloseButton = document.querySelector('.campaign-modal-close');
let campaignReturnFocus = null;

function openCampaignModal() {
    if (!campaignModal) return;
    campaignReturnFocus = document.activeElement;
    campaignModal.hidden = false;
    campaignModal.inert = false;
    campaignModal.classList.add('is-open');
    campaignModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => campaignCloseButton?.focus());
}

function closeCampaignModal(restoreFocus = true) {
    if (!campaignModal) return;
    campaignModal.classList.remove('is-open');
    campaignModal.inert = true;
    campaignModal.hidden = true;
    campaignModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (restoreFocus && campaignReturnFocus instanceof HTMLElement) {
        campaignReturnFocus.focus();
    }
    campaignReturnFocus = null;
}

if (campaignReadMoreButton) {
    campaignReadMoreButton.addEventListener('click', openCampaignModal);
}

if (campaignDonateLink) {
    campaignDonateLink.addEventListener('click', () => closeCampaignModal(false));
}

if (campaignModal) {
    campaignModal.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest('[data-campaign-close]')) {
            closeCampaignModal();
        }
    });

    campaignModal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeCampaignModal();
            return;
        }

        if (event.key !== 'Tab') return;
        const focusableElements = Array.from(campaignModal.querySelectorAll(
            'button:not([disabled]), a[href]'
        )).filter((element) => !element.closest('[hidden]'));
        if (focusableElements.length === 0) {
            event.preventDefault();
            return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    });
}

const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
const galleryPrev = document.querySelector('.gallery-prev');
const galleryNext = document.querySelector('.gallery-next');

if (galleryItems.length > 0) {
    let galleryIndex = 0;

    function renderGallery(index) {
        galleryItems.forEach((item, i) => {
            item.classList.remove('active', 'prev', 'next');

            const diff = (i - index + galleryItems.length) % galleryItems.length;

            if (diff === 0) {
                item.classList.add('active');
            } else if (diff === 1) {
                item.classList.add('next');
            } else if (diff === galleryItems.length - 1) {
                item.classList.add('prev');
            }
        });
    }

    function goToGallery(direction) {
        galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
        renderGallery(galleryIndex);
    }

    if (galleryPrev) {
        galleryPrev.addEventListener('click', () => goToGallery(-1));
    }

    if (galleryNext) {
        galleryNext.addEventListener('click', () => goToGallery(1));
    }

    renderGallery(galleryIndex);
}
