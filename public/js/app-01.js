
        // ========== SPARKS ==========
        function sparkBurst(x, y, color) {
            const add = (cls, props) => {
                const el = document.createElement('div');
                el.className = cls;
                el.style.left = x + 'px';
                el.style.top = y + 'px';
                el.style.setProperty('--c', color);
                Object.keys(props || {}).forEach(k => el.style.setProperty(k, props[k]));
                el.addEventListener('animationend', () => el.remove());
                document.body.appendChild(el);
            };
            add('spark-ring');
            const rays = 8;
            for (let i = 0; i < rays; i++) {
                const a = (360 / rays) * i + 22.5;
                add('spark-ray', { '--a': a + 'deg', '--d': (46 + (i % 2) * 12) + 'px' });
                if (i % 2 === 0) add('spark-dot', { '--a': (a + 22.5) + 'deg', '--d': '52px' });
            }
        }
        function themeOfElement(el) {
            const lp = el.closest && el.closest('#learn-page');
            if (lp) return { skin: 'skincare', lip: 'makeup', hair: 'haircare', body: 'bodycare', supp: 'supplements' }[lp.dataset.cat] || 'skincare';
            const card = el.closest && el.closest('.product-display-card');
            if (card) {
                if (card.dataset.theme) return card.dataset.theme;
                const pg = card.closest('.page');
                const t = pg ? themeForPage(pg.id) : null;
                if (t) return t;
            }
            return THEMES.find(t => document.body.classList.contains(t + '-theme')) || 'skincare';
        }
        function sparkFrom(el, kind) {
            if (!el || !el.getBoundingClientRect) return;
            const r = el.getBoundingClientRect();
            const x = r.left + r.width / 2, y = r.top + r.height / 2;
            // neutral blue for skincare, soft pink for makeup (remove = a lighter tone of the same hue)
            const palette = {
                skincare: { add: '#6f9bc4', remove: '#a9c3da' },
                makeup:   { add: '#ee7fa0', remove: '#f6b3c6' },
                haircare: { add: '#8f74bd', remove: '#c3b2de' },
                bodycare: { add: '#d98c5f', remove: '#efc0a3' },
                supplements: { add: '#c29a2b', remove: '#e3cd85' }
            };
            sparkBurst(x, y, palette[themeOfElement(el)][kind === 'add' ? 'add' : 'remove']);
        }

        // ========== PHOTO ZOOM ==========
        document.addEventListener('click', function (e) {
            const img = e.target.closest && e.target.closest('.product-photo');
            if (!img) return;
            const box = document.createElement('div');
            box.className = 'photo-zoom';
            box.innerHTML = '<img src="' + img.src + '" alt="' + (img.alt || '').replace(/"/g, '&quot;') + '"><span>Tap anywhere to close</span>';
            box.onclick = function () { box.remove(); };
            document.body.appendChild(box);
        });

        // ========== CART SYSTEM ==========
        const CART_KEY = 'newria_cart', CART_MAX_AGE = 24 * 3600 * 1000;
        let cart = loadCart();
        function loadCart() {
            try {
                const d = JSON.parse(localStorage.getItem(CART_KEY));
                if (!d || Date.now() - d.at > CART_MAX_AGE) return [];
                return d.items.filter(i => i && typeof i.id === 'string' && typeof i.name === 'string' && i.price > 0 && i.qty > 0).map(i => {
                    // single-size products always take today's price from the page
                    const card = i.id.indexOf('|') < 0 ? [...document.querySelectorAll('.product-display-card')].find(c => c.dataset.id === i.id) : null;
                    return card && +card.dataset.price ? Object.assign(i, { price: +card.dataset.price }) : i;
                });
            } catch (e) { return []; }
        }
        function saveCart() {
            try { localStorage.setItem(CART_KEY, JSON.stringify({ at: Date.now(), items: cart })); } catch (e) {}
        }

        function addToCart(btn, sparkEl) {
            const card = btn.closest('.product-display-card');
            const id = card.dataset.id;
            const name = card.dataset.name;
            const brand = card.dataset.brand;
            const price = parseInt(card.dataset.price, 10);
            if (card.dataset.avail === 'o') return;
            const pre = card.dataset.avail === 'p';

            const vol = card.dataset.vol || '';
            const shade = card.dataset.shade || '';
            const key = (vol ? id + '|' + vol : id) + (shade ? '|' + shade.replace(/[^a-z0-9]/gi, '') : '') + (pre ? '|pre' : '');
            const fullName = (vol ? name + ' · ' + vol : name) + (shade ? ' · ' + shade : '') + (pre ? ' · Pre order' : '');
            const existing = cart.find(item => item.id === key) || cart.find(item => item.brand === brand && item.name === fullName);
            if (existing) {
                existing.qty += 1;
            } else {
                const frontImg = card.querySelector('.product-photo');
                cart.push({ id: key, name: (vol ? name + ' · ' + vol : name) + (shade ? ' · ' + shade : '') + (pre ? ' · Pre order' : ''), brand, price, qty: 1, img: frontImg ? (frontImg.getAttribute('src') || '') : '' });
            }

            // Newria add to cart feel (js/nw-cartfx.js): blush "Added" with a heart, the photo floats into the cart
            const shown = sparkEl === undefined ? btn : sparkEl;
            if (window.nwCartFx) { if (shown) window.nwCartFx(shown, card); }
            else {
                sparkFrom(shown, 'add');
                btn.classList.add('added');
                setTimeout(() => btn.classList.remove('added'), 1200);
            }

            updateCartBadge();
            renderCart();
        }

        function updateCartBadge() {
            saveCart();
            const badge = document.getElementById('cartBadge');
            const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
            if (totalQty > 0) {
                badge.textContent = totalQty;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }

        function renderCart() {
            const itemsContainer = document.getElementById('cartItemsContainer');
            const summaryContainer = document.getElementById('cartSummaryContainer');

            if (cart.length === 0) {
                itemsContainer.innerHTML = '<div class="empty-cart-msg"><span class="big-icon">🛍️</span>Your cart is empty.<br>Add some products to get started.</div>';
                summaryContainer.innerHTML = '';
                return;
            }

            itemsContainer.innerHTML = cart.map(item => `
                <div class="cart-item">
                    ${item.img ? `<img class="cart-item-img" src="${String(item.img).replace(/"/g, '&quot;')}" alt="${String(item.name).replace(/"/g, '&quot;')}" width="64" height="64" decoding="async">` : ''}
                    <div class="cart-item-info">
                        <div class="cart-item-brand">${item.brand}</div>
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">LKR ${item.price.toLocaleString()}</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="qty-controls">
                            <button class="qty-btn" onclick="changeQty('${item.id}', -1, this)">−</button>
                            <span class="qty-num">${item.qty}</span>
                            <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
                        </div>
                        <button class="remove-btn" onclick="removeFromCart('${item.id}', this)">Remove</button>
                    </div>
                </div>
            `).join('');

            const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
            summaryContainer.innerHTML = `
                <div class="cart-total-row">
                    <span>Total</span>
                    <span>LKR ${total.toLocaleString()}</span>
                </div>
                <button class="checkout-btn" onclick="checkout()">Proceed to Checkout</button>
                <p class="billing-note">A Delivery Fee is added at checkout. Delivery is free on orders over LKR ${Number(CHECKOUT_CONFIG.freeDeliveryOver).toLocaleString('en-US')}.<br>Payment methods: Cash On Delivery, Bank Transfer.</p>
            `;
        }

        function changeQty(id, delta, el) {
            const item = cart.find(i => i.id === id);
            if (!item) return;
            item.qty += delta;
            if (item.qty <= 0) {
                sparkFrom(el, 'remove');
                cart = cart.filter(i => i.id !== id);
            }
            updateCartBadge();
            renderCart();
        }

        function removeFromCart(id, el) {
            sparkFrom(el, 'remove');
            cart = cart.filter(i => i.id !== id);
            updateCartBadge();
            renderCart();
        }

        // ========== CHECKOUT FLOW: cart > shipping > payment > confirmation ==========
        const CHECKOUT_CONFIG = {
            discountCodes: { 'NN10%': 10 },               // Discount codes and the percentage taken off the items subtotal. Add more like 'CODE': 15.
            deliveryFees: { colombo: 300, other: 400 },   // LKR. Colombo district orders pay 'colombo', every other district pays 'other'.
            freeDeliveryOver: 10000,      // LKR. Free delivery when the items (after any discount code) come to more than this.
            maxPointsPerOrder: 200,       // most points one order can use (the server checks this too: orders.js)
            orderWhatsApp: '',            // Your WhatsApp number with country code, e.g. '94771234567'. When set, customers can send their order to you on WhatsApp.
            bank: { bank: '', accountName: '', accountNumber: '', branch: '' }   // Fill in to show your bank details on the bank transfer option.
        };
        /* what the owner saved in Admin dashboard > Shop settings replaces the values above */
        (function (s) {
            if (s.codes) CHECKOUT_CONFIG.discountCodes = s.codes;
            if (s.delivery) { CHECKOUT_CONFIG.deliveryFees = { colombo: s.delivery.colombo, other: s.delivery.other }; CHECKOUT_CONFIG.freeDeliveryOver = s.delivery.freeOver; }
            if (s.bankInfo) CHECKOUT_CONFIG.bank = s.bankInfo;
            if (s.whatsapp) CHECKOUT_CONFIG.orderWhatsApp = s.whatsapp;
            window.nwBannerData = s.banners;
            function apply() {
                var over = 'LKR ' + Number(CHECKOUT_CONFIG.freeDeliveryOver).toLocaleString('en-US');
                if (s.delivery) document.querySelectorAll('p').forEach(function (p) {
                    if (p.textContent.indexOf('10,000') < 0 || !/free/i.test(p.textContent)) return;
                    [].forEach.call(p.childNodes, function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace('LKR 10,000', over); });
                });
                var text = s.pause || s.banner, home = document.getElementById('home');
                if (window.nwBar) window.nwBar(s.bar, text);
                /* each payment method is on or off as the owner set it in Shop settings */
                var WHAT = { bank: 'Confirmed once your transfer is received', cod: 'Pay in cash when your order arrives', koko: 'Pay later, we send you a payment link', mintpay: 'Pay later, we send you a payment link', payzy: 'Pay later, we send you a payment link', card: 'We send you a secure card payment link' };
                Object.keys(WHAT).forEach(function (m) {
                    var l = document.querySelector('.co-method[data-method="' + m + '"]'); if (!l) return;
                    var on = payOn(m);
                    l.classList.toggle('co-off', !on); l.classList.remove('disabled'); l.setAttribute('aria-disabled', on ? 'false' : 'true');
                    var i = l.querySelector('input'); i.disabled = !on; i.tabIndex = 0; l.querySelector('small').textContent = on ? WHAT[m] : 'Currently unavailable';
                });
                setPayMethod(coState.method);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
        })(window.NEWRIA_SHOP || {});
        /* asks the shop whether this order can be taken (ordering paused, payment method off, paused account) */
        async function shopStop(order) {
            try {
                const s = order.shipping || {};
                const r = await fetch((window.NEWRIA_API || '') + '/api/shop-check', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: s.email, phone: s.phone, method: order.method }) });
                return r.ok ? (await r.json()).stop || '' : '';
            } catch (e) { return ''; }
        }
        const coState = { shipping: null, method: 'bank', order: null, discount: null };
        const coEsc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const coMoney = n => 'LKR ' + Number(n).toLocaleString();
        const coEl = id => document.getElementById(id);

        // The district being used right now: the live dropdown while the customer is filling in shipping, otherwise the saved one.
        function coDistrict() {
            const pg = document.getElementById('checkout-details');
            if (pg && pg.classList.contains('active')) return coEl('shipDistrict').value;
            return (coState.shipping && coState.shipping.district) || '';
        }
        function coTotals() {
            const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
            const district = coDistrict();
            const pending = !district;     // fee is added as soon as a district is chosen
            const w = !!(coState.welcome && currentUser && subtotal);
            const d = w ? null : coState.discount;
            let discount = (d && subtotal) ? Math.round(subtotal * d.percent / 100) : 0;
            const free = subtotal - discount > CHECKOUT_CONFIG.freeDeliveryOver;
            const delivery = (subtotal === 0 || pending || free) ? 0 : (district === 'Colombo' ? CHECKOUT_CONFIG.deliveryFees.colombo : CHECKOUT_CONFIG.deliveryFees.other);
            const points = (!d && coState.points) ? Math.min(coState.points, subtotal, CHECKOUT_CONFIG.maxPointsPerOrder) : 0;   // loyalty points: 1 point = LKR 1 off (not with a discount code)
            if (w) discount = Math.round((subtotal - points + delivery) * 10 / 100);   // first order: 10% off the whole bill
            const giftFee = window.nwGiftFee ? window.nwGiftFee() : 0;   // gift wrap (js/nw-extras.js)
            const before = subtotal - discount - points + delivery + giftFee;
            const voucher = window.nwVoucherPay ? window.nwVoucherPay(before) : 0;   // gift voucher (js/nw-extras.js); the server checks it again
            return { subtotal, delivery, free, pending, district, discount, discountCode: w ? 'FIRST ORDER' : d ? d.code : '', points, giftFee, voucher, voucherCode: voucher && window.nwVoucherCode ? window.nwVoucherCode() : '', total: before - voucher };
        }
        function coSummaryHTML(items, t, hideDelivery) {
            const lines = items.map(i => `<div class="co-line-item co-prod">${i.img ? `<img class="co-thumb" src="${coEsc(i.img)}" alt="${coEsc(i.name)}" width="44" height="44" loading="lazy" decoding="async">` : ''}<span class="co-prod-name">${coEsc(i.name)} &times; ${i.qty}</span><span>${coMoney(i.price * i.qty)}</span></div>`).join('') +
                `<div class="co-line-item"><span>Subtotal</span><span>${coMoney(t.subtotal)}</span></div>`;
            if (hideDelivery) return lines;
            return lines + (t.discount ? `<div class="co-line-item co-disc"><span>${t.discountCode === 'FIRST ORDER' ? 'First order discount (10%)' : 'Discount (' + coEsc(t.discountCode) + ')'}</span><span>&minus; ${coMoney(t.discount)}</span></div>` : '') + (t.points ? `<div class="co-line-item co-disc"><span>Points used (${t.points})</span><span>&minus; ${coMoney(t.points)}</span></div>` : '') + `<div class="co-line-item"><span>Delivery Fee</span><span>${!t.delivery && t.subtotal && (t.free || !t.pending) ? 'Free' : coMoney(t.delivery)}</span></div>` + (t.giftFee ? `<div class="co-line-item"><span>Gift wrap</span><span>${coMoney(t.giftFee)}</span></div>` : '') + (t.voucher ? `<div class="co-line-item co-disc"><span>Gift voucher</span><span>&minus; ${coMoney(t.voucher)}</span></div>` : '') +
                `<div class="co-line-item total"><span>Total</span><span>${coMoney(t.total)}</span></div>`;
        }

        // Cart > Shipping
        function checkout() {
            if (cart.length === 0) return;
            showPage('checkout-details');
        }

        // ---- Step 2: shipping details ----
        // ---- City / district check: a known town must belong to the district that was selected ----
        const DISTRICT_TOWNS = {
            'Ampara': 'Ampara,Akkaraipattu,Kalmunai,Sainthamaruthu,Sammanthurai,Pottuvil,Uhana,Damana,Dehiattakandiya,Padiyathalawa,Addalaichenai,Nintavur,Karaitivu,Thirukkovil,Lahugala,Navithanveli,Central Camp,Maha Oya',
            'Anuradhapura': 'Anuradhapura,Kekirawa,Tambuttegama,Medawachchiya,Eppawala,Galenbindunuwewa,Mihintale,Padaviya,Thalawa,Rambewa,Nochchiyagama,Horowpothana,Kebithigollewa,Galnewa,Palugaswewa,Rajanganaya,Thirappane,Nachchaduwa',
            'Badulla': 'Badulla,Bandarawela,Haputale,Welimada,Mahiyanganaya,Mahiyangana,Passara,Ella,Diyatalawa,Hali Ela,Lunugala,Soranathota,Uva Paranagama,Kandaketiya,Meegahakivula,Rideemaliyadda,Ridimaliyadda,Demodara,Bogahakumbura,Boralanda,Haldummulla',
            'Batticaloa': 'Batticaloa,Kattankudy,Eravur,Valaichchenai,Kalkudah,Chenkalady,Oddamavadi,Kaluwanchikudy,Kalawanchikudy,Pasikudah,Vakarai,Vaharai',
            'Colombo': 'Colombo,Dehiwala,Mount Lavinia,Moratuwa,Maharagama,Nugegoda,Kotte,Sri Jayawardenepura Kotte,Pita Kotte,Rajagiriya,Battaramulla,Kaduwela,Homagama,Piliyandala,Kesbewa,Boralesgamuwa,Kolonnawa,Avissawella,Padukka,Hanwella,Malabe,Nawala,Pelawatta,Thalawathugoda,Kottawa,Pannipitiya,Athurugiriya,Ratmalana,Kohuwala,Wellawatte,Bambalapitiya,Kollupitiya,Dematagoda,Borella,Kirulapone,Mattegoda,Madiwela,Kalubowila,Mutwal,Pettah,Maradana,Cinnamon Gardens,Havelock Town,Narahenpita,Kotikawatta,Mulleriyawa,Hokandara,Meegoda,Angoda,Orugodawatta',
            'Galle': 'Galle,Hikkaduwa,Ambalangoda,Baddegama,Elpitiya,Bentota,Karapitiya,Unawatuna,Habaraduwa,Ahangama,Welitara,Balapitiya,Akmeemana,Neluwa,Nagoda,Yakkalamulla,Imaduwa,Koggala,Boossa,Karandeniya',
            'Gampaha': 'Gampaha,Negombo,Ja Ela,Wattala,Kelaniya,Kadawatha,Ragama,Minuwangoda,Divulapitiya,Nittambuwa,Veyangoda,Mirigama,Katunayake,Seeduwa,Kiribathgoda,Peliyagoda,Ekala,Biyagama,Dalugama,Kandana,Katana,Kochchikade,Delgoda,Yakkala,Kirindiwela,Attanagalla,Mahara,Hendala,Bopitiya,Pamunugama,Welisara,Pugoda,Weliweriya,Udugampola,Gonawala,Ganemulla,Imbulgoda,Pasyala',
            'Hambantota': 'Hambantota,Tangalle,Tangalla,Tissamaharama,Ambalantota,Beliatta,Weeraketiya,Sooriyawewa,Walasmulla,Angunakolapelessa,Lunugamvehera,Ranna,Katuwana,Mattala,Hungama,Middeniya',
            'Jaffna': 'Jaffna,Chavakachcheri,Point Pedro,Nallur,Kopay,Tellippalai,Karainagar,Velanai,Kayts,Manipay,Chunnakam,Sandilipay,Uduvil,Maruthankerny,Nelliady,Atchuveli,Kankesanthurai,Valvettithurai,Pungudutivu,Delft,Navatkuli',
            'Kalutara': 'Kalutara,Panadura,Horana,Beruwala,Aluthgama,Bandaragama,Matugama,Mathugama,Wadduwa,Ingiriya,Agalawatta,Bulathsinhala,Payagala,Maggona,Dodangoda,Millaniya,Palindanuwara,Kalamulla',
            'Kandy': 'Kandy,Peradeniya,Katugastota,Gampola,Nawalapitiya,Pilimatalawa,Kadugannawa,Digana,Akurana,Galagedara,Teldeniya,Wattegama,Pallekele,Kundasale,Hasalaka,Harispattuwa,Gelioya,Pussellawa,Ulapane,Tennekumbura,Ampitiya,Heerassagala,Gurudeniya,Haragama,Rajawella,Medamahanuwara,Poojapitiya,Rikillagaskada,Menikhinna',
            'Kegalle': 'Kegalle,Mawanella,Warakapola,Rambukkana,Ruwanwella,Dehiowita,Galigamuwa,Yatiyantota,Deraniyagala,Bulathkohupitiya,Aranayake,Hemmathagama,Kithulgala,Kitulgala,Karawanella,Thulhiriya,Ussapitiya,Molagoda',
            'Kilinochchi': 'Kilinochchi,Paranthan,Poonakary,Elephant Pass,Mulankavil',
            'Kurunegala': 'Kurunegala,Kuliyapitiya,Narammala,Pannala,Polgahawela,Wariyapola,Alawwa,Maho,Nikaweratiya,Galgamuwa,Mawathagama,Melsiripura,Ibbagamuwa,Hettipola,Bingiriya,Giriulla,Rideegama,Ganewatta,Bamunakotuwa,Kobeigane,Polpithigama,Dambadeniya,Ambanpola,Udubaddawa',
            'Mannar': 'Mannar,Nanattan,Murunkan,Madhu,Pesalai,Talaimannar,Adampan,Vankalai',
            'Matale': 'Matale,Dambulla,Sigiriya,Galewela,Rattota,Ukuwela,Naula,Pallepola,Yatawatta,Wilgamuwa,Laggala,Elkaduwa',
            'Matara': 'Matara,Weligama,Akuressa,Deniyaya,Hakmana,Kamburupitiya,Dikwella,Dickwella,Devinuwara,Mirissa,Thihagoda,Kotapola,Pitabeddara,Malimbada,Morawaka,Urubokka,Gandara,Kekanadura',
            'Monaragala': 'Monaragala,Moneragala,Wellawaya,Bibile,Buttala,Medagama,Siyambalanduwa,Madulla,Thanamalwila,Sevanagala,Badalkumbura,Okkampitiya,Kumbukkana,Dambagalla',
            'Mullaitivu': 'Mullaitivu,Puthukkudiyiruppu,Oddusuddan,Mallavi,Thunukkai,Nedunkerny,Mulliyawalai',
            'Nuwara Eliya': 'Nuwara Eliya,Hatton,Talawakele,Nanu Oya,Ragala,Kotagala,Maskeliya,Hanguranketha,Walapane,Kotmale,Dikoya,Bogawantalawa,Pundaluoya,Lindula,Norwood,Agarapathana,Ambagamuwa,Ramboda,Kandapola,Watawala,Maturata',
            'Polonnaruwa': 'Polonnaruwa,Kaduruwela,Hingurakgoda,Medirigiriya,Dimbulagala,Welikanda,Aralaganwila,Minneriya,Manampitiya,Bakamuna,Lankapura,Giritale',
            'Puttalam': 'Puttalam,Chilaw,Marawila,Nattandiya,Dankotuwa,Anamaduwa,Kalpitiya,Madampe,Nawagaththegama,Pallama,Mahawewa,Arachchikattuwa,Wanathavilluwa,Karuwalagaswewa,Madurankuliya,Katuneriya,Mundel,Lunuwila',
            'Ratnapura': 'Ratnapura,Balangoda,Embilipitiya,Pelmadulla,Eheliyagoda,Kuruwita,Rakwana,Kalawana,Godakawela,Opanayake,Nivithigala,Kahawatta,Ayagama,Kolonna,Weligepola,Imbulpe,Kiriella,Kalthota,Belihuloya,Pallebedda',
            'Trincomalee': 'Trincomalee,Kinniya,Mutur,Muttur,Kantale,Kuchchaveli,Nilaveli,Seruwila,Gomarankadawala,Morawewa,Thambalagamuwa,Padavi Siripura,Sampur',
            'Vavuniya': 'Vavuniya,Cheddikulam,Omanthai,Settikulam,Puliyankulam,Poonthoddam,Vengalacheddikulam'
        };
        const _townKey = t => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const TOWN_DISTRICT = (function () {
            const m = {};
            Object.keys(DISTRICT_TOWNS).forEach(d => { m[_townKey(d).replace(/ /g, '')] = d; DISTRICT_TOWNS[d].split(',').forEach(t => { m[_townKey(t).replace(/ /g, '')] = d; }); });
            return m;
        })();
        // ---- Postal codes: every code must belong to the selected district and a known town must use its own code ----
        const PC_MSG = 'Please check your information';
        const DISTRICT_POSTAL_RANGES = {
            'Colombo': [[100, 1500], [10000, 10999]], 'Gampaha': [[11000, 11999]], 'Kalutara': [[12000, 12999]],
            'Kandy': [[20000, 20999]], 'Matale': [[21000, 21999]], 'Nuwara Eliya': [[22000, 22999]],
            'Batticaloa': [[30000, 30999]], 'Trincomalee': [[31000, 31999]], 'Ampara': [[32000, 32999]],
            'Jaffna': [[40000, 40999]], 'Mannar': [[41000, 41999]], 'Mullaitivu': [[42000, 42999]], 'Vavuniya': [[43000, 43999]], 'Kilinochchi': [[44000, 44999]],
            'Anuradhapura': [[50000, 50999]], 'Polonnaruwa': [[51000, 51999]],
            'Kurunegala': [[60000, 60999]], 'Puttalam': [[61000, 61999]],
            'Ratnapura': [[70000, 70999]], 'Kegalle': [[71000, 71999]],
            'Galle': [[80000, 80999]], 'Matara': [[81000, 81999]], 'Hambantota': [[82000, 82999]],
            'Badulla': [[90000, 90999]], 'Monaragala': [[91000, 91999]]
        };
        // Exact codes for towns we are sure of. A town that is not listed here is only checked against its district range.
        const POSTAL_BY_DISTRICT = {
            'Colombo': { 'Dehiwala': '10350', 'Mount Lavinia': '10370', 'Moratuwa': '10400', 'Maharagama': '10280', 'Nugegoda': '10250', 'Kotte': '10100', 'Sri Jayawardenepura Kotte': '10100', 'Pita Kotte': '10100', 'Rajagiriya': '10100', 'Battaramulla': '10120', 'Malabe': '10115', 'Kaduwela': '10640', 'Homagama': '10200', 'Piliyandala': '10300', 'Kesbewa': '10220', 'Boralesgamuwa': '10290', 'Kolonnawa': '10600', 'Avissawella': '10700', 'Padukka': '10500', 'Hanwella': '10650', 'Pannipitiya': '10230', 'Kottawa': '10230', 'Athurugiriya': '10150', 'Ratmalana': '10390', 'Thalawathugoda': '10116', 'Hokandara': '10118',
                'Slave Island': '00200', 'Kollupitiya': '00300', 'Bambalapitiya': '00400', 'Havelock Town': '00500', 'Narahenpita': '00500', 'Wellawatte': '00600', 'Kirulapone': '00600', 'Cinnamon Gardens': '00700', 'Borella': '00800', 'Dematagoda': '00900', 'Maradana': '01000', 'Pettah': '01100', 'Hulftsdorp': '01200', 'Kotahena': '01300', 'Grandpass': '01400', 'Mutwal': '01500', 'Mattakkuliya': '01500', 'Modara': '01500' },
            'Gampaha': { 'Gampaha': '11000', 'Ragama': '11010', 'Ganemulla': '11020', 'Attanagalla': '11120', 'Veyangoda': '11160', 'Mirigama': '11200', 'Divulapitiya': '11250', 'Wattala': '11300', 'Hendala': '11300', 'Welisara': '11300', 'Kandana': '11320', 'Ja Ela': '11350', 'Pamunugama': '11370', 'Ekala': '11380', 'Seeduwa': '11410', 'Katunayake': '11450', 'Negombo': '11500', 'Katana': '11510', 'Minuwangoda': '11550', 'Kelaniya': '11600', 'Kiribathgoda': '11600', 'Peliyagoda': '11600', 'Biyagama': '11650', 'Delgoda': '11700', 'Weliweriya': '11700', 'Kirindiwela': '11730', 'Kadawatha': '11850', 'Imbulgoda': '11856', 'Yakkala': '11870', 'Nittambuwa': '11880' },
            'Kalutara': { 'Kalutara': '12000', 'Payagala': '12020', 'Beruwala': '12070', 'Aluthgama': '12080', 'Matugama': '12100', 'Mathugama': '12100', 'Agalawatta': '12200', 'Bulathsinhala': '12300', 'Horana': '12400', 'Ingiriya': '12440', 'Panadura': '12500', 'Bandaragama': '12530', 'Wadduwa': '12560' },
            'Kandy': { 'Kandy': '20000', 'Galagedara': '20100', 'Pallekele': '20168', 'Kundasale': '20168', 'Digana': '20180', 'Kadugannawa': '20300', 'Peradeniya': '20400', 'Pilimatalawa': '20450', 'Gampola': '20500', 'Nawalapitiya': '20650', 'Katugastota': '20800', 'Akurana': '20850', 'Wattegama': '20870', 'Teldeniya': '20960' },
            'Matale': { 'Matale': '21000', 'Dambulla': '21100', 'Sigiriya': '21120', 'Galewela': '21200', 'Ukuwela': '21300' },
            'Nuwara Eliya': { 'Hatton': '22000', 'Maskeliya': '22070', 'Talawakele': '22100', 'Nuwara Eliya': '22200' },
            'Galle': { 'Galle': '80000', 'Akmeemana': '80090', 'Baddegama': '80200', 'Hikkaduwa': '80240', 'Karapitiya': '80250', 'Ambalangoda': '80300', 'Elpitiya': '80400', 'Bentota': '80500', 'Balapitiya': '80550', 'Unawatuna': '80600', 'Habaraduwa': '80630', 'Koggala': '80640', 'Ahangama': '80650' },
            'Matara': { 'Matara': '81000', 'Kamburupitiya': '81100', 'Dikwella': '81200', 'Dickwella': '81200', 'Thihagoda': '81280', 'Hakmana': '81300', 'Akuressa': '81400', 'Morawaka': '81470', 'Deniyaya': '81500', 'Weligama': '81700', 'Mirissa': '81740' },
            'Hambantota': { 'Hambantota': '82000', 'Ambalantota': '82100', 'Tangalle': '82200', 'Tangalla': '82200', 'Beliatta': '82400', 'Tissamaharama': '82600' },
            'Kurunegala': { 'Kurunegala': '60000', 'Narammala': '60100', 'Pannala': '60160', 'Kuliyapitiya': '60200', 'Polgahawela': '60300', 'Wariyapola': '60400', 'Ibbagamuwa': '60500', 'Maho': '60600' },
            'Puttalam': { 'Chilaw': '61000', 'Puttalam': '61300' },
            'Kegalle': { 'Kegalle': '71000', 'Rambukkana': '71100', 'Ruwanwella': '71300', 'Mawanella': '71500', 'Warakapola': '71600' },
            'Ratnapura': { 'Ratnapura': '70000', 'Balangoda': '70100' },
            'Badulla': { 'Badulla': '90000', 'Bandarawela': '90100' },
            'Monaragala': { 'Monaragala': '91000', 'Moneragala': '91000' },
            'Jaffna': { 'Jaffna': '40000' }, 'Mannar': { 'Mannar': '41000' }, 'Mullaitivu': { 'Mullaitivu': '42000' }, 'Vavuniya': { 'Vavuniya': '43000' }, 'Kilinochchi': { 'Kilinochchi': '44000' },
            'Anuradhapura': { 'Anuradhapura': '50000' }, 'Polonnaruwa': { 'Polonnaruwa': '51000' },
            'Batticaloa': { 'Batticaloa': '30000' }, 'Trincomalee': { 'Trincomalee': '31000' }, 'Ampara': { 'Ampara': '32000' }
        };
        const TOWN_POSTAL = {};
        Object.keys(POSTAL_BY_DISTRICT).forEach(d => Object.keys(POSTAL_BY_DISTRICT[d]).forEach(t => {
            const k = _townKey(t).replace(/ /g, '');
            TOWN_POSTAL[k] = POSTAL_BY_DISTRICT[d][t];
            if (!TOWN_DISTRICT[k]) TOWN_DISTRICT[k] = d;
        }));
        // Postal codes the typed city points to. "Colombo 2" -> 00200. bad = a Colombo number that does not exist (e.g. Colombo 16).
        function cityPostalCodes(city) {
            const out = new Set(); let bad = false;
            String(city).split(/[,\/]/).forEach(part => {
                const m = part.match(/colombo\s*[-.]?\s*0*(\d{1,2})\b/i);
                if (m) { const n = +m[1]; if (n >= 1 && n <= 15) out.add(String(n * 100).padStart(5, '0')); else bad = true; return; }
                const words = _townKey(part).split(' ').filter(Boolean);
                const whole = TOWN_POSTAL[words.join('')];
                if (whole) { out.add(whole); return; }
                for (let n = Math.min(3, words.length); n >= 1; n--) {
                    for (let i = 0; i + n <= words.length; i++) { const c = TOWN_POSTAL[words.slice(i, i + n).join('')]; if (c) out.add(c); }
                }
            });
            return { codes: [...out], bad: bad };
        }
        function postalCheck() {
            const postal = coEl('shipPostal').value.trim(), dist = coEl('shipDistrict').value, city = coEl('shipCity').value.trim();
            if (!postal) return 'Please enter your postal code';
            if (!/^\d{5}$/.test(postal)) return PC_MSG;
            const n = +postal;
            const inRange = d => (DISTRICT_POSTAL_RANGES[d] || []).some(r => n >= r[0] && n <= r[1]);
            if (n >= 100 && n <= 1500 && n % 100 !== 0) return PC_MSG;        // Colombo 1-15 are 00100, 00200 ... 01500 only
            if (dist) { if (!inRange(dist)) return PC_MSG; }
            else {
                const ds = city ? cityDistricts(city) : [];
                if (!(ds.length ? ds : Object.keys(DISTRICT_POSTAL_RANGES)).some(inRange)) return PC_MSG;
            }
            const c = cityPostalCodes(city);
            if (c.bad) return PC_MSG;
            if (c.codes.length && !c.codes.includes(postal)) return PC_MSG;
            return true;
        }
        // Districts that the typed city points to (can be several if the text is like "Nugegoda, Colombo"). Empty = town not in our list.
        function cityDistricts(city) {
            const found = new Set();
            String(city).split(/[,\/]/).forEach(part => {
                const words = _townKey(part).split(' ').filter(Boolean);
                const whole = TOWN_DISTRICT[words.join('')];
                if (whole) { found.add(whole); return; }
                for (let n = Math.min(3, words.length); n >= 1; n--) {
                    for (let i = 0; i + n <= words.length; i++) { const d = TOWN_DISTRICT[words.slice(i, i + n).join('')]; if (d) found.add(d); }
                }
            });
            return [...found];
        }
        function cityDistrictCheck() {
            const city = coEl('shipCity').value.trim(), dist = coEl('shipDistrict').value;
            if (!city || !dist) return true;
            const ds = cityDistricts(city);
            if (!ds.length || ds.includes(dist)) return true;
            return PC_MSG;
        }
        // ---- Address lines must agree with City, District and Postal code ----
        const ADDR_MSG = 'Address does not match your city, district or postal code';
        function addrMismatch(text) {
            const t = String(text || '').trim();
            if (!t) return false;
            const city = coEl('shipCity').value.trim(), dist = coEl('shipDistrict').value, postal = coEl('shipPostal').value.trim();
            if (!city && !dist && !postal) return false;
            const cm = t.match(/colombo\s*[-.]?\s*0*(\d{1,2})\b/i);
            if (cm && +cm[1] >= 1 && +cm[1] <= 15) {
                const n = +cm[1];
                if (dist && dist !== 'Colombo') return true;
                if (postal && postal !== String(n * 100).padStart(5, '0')) return true;
                if (city) {
                    const m = city.match(/colombo\s*[-.]?\s*0*(\d{1,2})\b/i);
                    if (m ? +m[1] !== n : !/colombo/i.test(city)) return true;
                }
                return false;
            }
            const hit = scanAddress(t);
            if (!hit) return false;
            if (dist && hit.district !== dist) return true;
            const hk = _townKey(hit.city).replace(/ /g, '');
            if (city) {
                const ck = _townKey(city).replace(/ /g, '');
                const isDistrictName = Object.keys(DISTRICT_TOWNS).some(d => _townKey(d).replace(/ /g, '') === ck);
                if (ck && !isDistrictName && TOWN_DISTRICT[ck] && ck !== hk && !ck.includes(hk) && !hk.includes(ck)) return true;
            }
            const pc = cityPostalCodes(hit.city).codes;
            if (postal && pc.length === 1 && postal !== pc[0]) return true;
            return false;
        }
        const CO_RULES = {
            shipName:     v => /^\p{L}[\p{L} .'\-]+$/u.test(v.trim()) || 'Enter your full name using letters only',
            shipPhone:    v => { const d = v.replace(/\D/g, ''), n = d.startsWith('94') ? d.slice(2) : d.startsWith('0') ? d.slice(1) : d; return (/^\+?[0-9\s-]{9,15}$/.test(v.trim()) && /^[1-9]\d{8}$/.test(n)) || 'Enter a valid phone number'; },
            shipEmail:    v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email address',
            shipAddr1:    v => v.trim().length < 4 ? 'Please enter your address' : (addrMismatch(v) ? ADDR_MSG : true),
            shipAddr2:    v => addrMismatch(v) ? ADDR_MSG : true,
            shipCity:     v => (/\p{L}{2}/u.test(v) ? (cityPostalCodes(v).bad ? PC_MSG : cityDistrictCheck()) : 'Please enter your city'),
            shipDistrict: v => !v ? 'Please select your district' : cityDistrictCheck(),
            shipPostal:   v => postalCheck()
        };
        function setFieldError(input, msg) {
            const f = input.closest('.co-field');
            if (!f) return;
            f.classList.toggle('invalid', !!msg);
            const e = f.querySelector('.co-err');
            if (e) e.textContent = msg || '';
        }
        function validateShipField(id) {
            const el = coEl(id), r = CO_RULES[id](el.value);
            const msg = r === true ? '' : r;
            setFieldError(el, msg);
            return msg ? el : null;
        }
        function updateShipSummary() {
            const t = coTotals();
            coEl('coSummaryShipTotal').textContent = coMoney(t.subtotal);
            coEl('coSummaryShipBody').innerHTML = coSummaryHTML(cart, t, true);
        }
        // "Save this information for next time": kept only in this browser on this device. Card details are never saved.
        const SAVED_KEY = 'newria_saved_shipping';
        function getSavedShipping() { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || null; } catch (e) { return null; } }
        function fillShipping(s) {
            coEl('shipName').value = s.name || ''; coEl('shipPhone').value = s.phone || ''; formatPhone(coEl('shipPhone')); coEl('shipEmail').value = s.email || '';
            coEl('shipAddr1').value = s.address1 || ''; coEl('shipAddr2').value = s.address2 || ''; coEl('shipCity').value = s.city || '';
            coEl('shipDistrict').value = s.district || ''; coEl('shipPostal').value = s.postal || ''; coEl('shipNotes').value = s.notes || '';
        }
        function renderCheckoutDetails() {
            rotateExamples();
            const s = coState.shipping, saved = getSavedShipping();
            if (!coEl('shipName').value) {
                if (s) fillShipping(s);
                else if (saved) fillShipping(saved);
            }
            /* signed in: the name, phone number and email from the customer's account fill any empty boxes, so they are not typed again
               (the customer can still change them for this order) */
            if (currentUser) {
                const u = acctMergeLocal(currentUser), nn = acctNames(u);
                const full = (u.name || [nn.first, nn.last].filter(Boolean).join(' ')).trim();
                if (!coEl('shipName').value && full) coEl('shipName').value = full;
                if (!coEl('shipPhone').value && u.phone) { coEl('shipPhone').value = u.phone; formatPhone(coEl('shipPhone')); }
                if (!coEl('shipEmail').value && u.email) coEl('shipEmail').value = u.email;
            }
            coEl('saveInfo').checked = !!saved;
            updateShipSummary();
        }
        function submitShipping(e) {
            e.preventDefault();
            let first = null;
            Object.keys(CO_RULES).forEach(id => { const bad = validateShipField(id); if (bad && !first) first = bad; });
            if (first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
            coState.shipping = {
                name: coEl('shipName').value.trim(), phone: coEl('shipPhone').value.trim(), email: coEl('shipEmail').value.trim(),
                address1: coEl('shipAddr1').value.trim(), address2: coEl('shipAddr2').value.trim(), city: coEl('shipCity').value.trim(),
                district: coEl('shipDistrict').value, postal: coEl('shipPostal').value.trim(), notes: coEl('shipNotes').value.trim()
            };
            try {
                if (coEl('saveInfo').checked) localStorage.setItem(SAVED_KEY, JSON.stringify(coState.shipping));
                else localStorage.removeItem(SAVED_KEY);
            } catch (err) { /* storage unavailable: nothing to save */ }
            if (cityDistrictCheck() !== true) { validateShipField('shipCity'); validateShipField('shipDistrict'); return; }
            if (addrMismatch(coEl('shipAddr1').value) || addrMismatch(coEl('shipAddr2').value)) { validateShipField('shipAddr1'); validateShipField('shipAddr2'); return; }
            showPage('checkout-payment');
        }

        // ---- Discount code: each code can be used once per customer (matched by phone number or email) ----
        const USED_KEY = 'newria_used_codes';
        function customerKeys(sh) {
            const k = [];
            if (sh && sh.phone) { const d = String(sh.phone).replace(/\D/g, ''); if (d.length >= 9) k.push('p:' + d.slice(-9)); }
            if (sh && sh.email) k.push('e:' + String(sh.email).trim().toLowerCase());
            return k;
        }
        function usedCodes() { try { return JSON.parse(localStorage.getItem(USED_KEY)) || {}; } catch (e) { return {}; } }
        function discountUsed(code, sh) { const u = usedCodes()[code] || []; return customerKeys(sh).some(k => u.includes(k)); }
        function markDiscountUsed(code, sh) {
            const all = usedCodes(), u = all[code] || [];
            customerKeys(sh).forEach(k => { if (!u.includes(k)) u.push(k); });
            all[code] = u;
            try { localStorage.setItem(USED_KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ }
        }
        const DISC_USED_MSG = 'This code has already been used by this customer.';
        function toggleDiscount(open) {
            coEl('discForm').hidden = !open; coEl('discOpen').hidden = open; coEl('discMsg').hidden = true;
            if (open) coEl('discCode').focus();
        }
        function applyDiscount() {
            const raw = coEl('discCode').value.trim().toUpperCase();
            const pct = CHECKOUT_CONFIG.discountCodes[raw];
            const msg = coEl('discMsg');
            if (!raw) { msg.textContent = 'Enter your discount code.'; msg.hidden = false; return; }
            if (!pct) { msg.textContent = 'That code is not valid.'; msg.hidden = false; return; }
            if (discountUsed(raw, coState.shipping)) { msg.textContent = DISC_USED_MSG; msg.hidden = false; return; }
            if (coState.points) { msg.textContent = 'You are using your points on this order. Remove them first to use a discount code instead.'; msg.hidden = false; return; }
            coState.discount = { code: raw, percent: pct };
            coEl('discCode').value = '';
            renderCheckoutPayment();
        }
        function removeDiscount() { coState.discount = null; renderCheckoutPayment(); }
        // asks the server whether this account is placing its first order
        async function checkWelcome() {
            let ok = false;
            if (currentUser) { try { const sh = coState.shipping || {}; const r = await acctApi('orders', { action: 'welcome', shipping: { phone: sh.phone || '', email: sh.email || '', address1: sh.address1 || '', city: sh.city || '' } }); ok = !!(r && r.eligible); } catch (e) { ok = false; } }
            if (ok === !!coState.welcome) return;
            coState.welcome = ok;
            const p = document.querySelector('.page.active');
            if (p && p.id === 'checkout-payment') renderCheckoutPayment();
        }
        function renderDiscount(t) {
            if (t.discountCode === 'FIRST ORDER') { coEl('discChip').hidden = coEl('discOpen').hidden = coEl('discForm').hidden = coEl('discMsg').hidden = true; return; }
            const on = !!t.discount;
            coEl('discChip').hidden = !on;
            coEl('discChip').innerHTML = on ? '<span>' + coEsc(t.discountCode) + ' applied &middot; ' + coState.discount.percent + '% off</span><button type="button" onclick="removeDiscount()">Remove</button>' : '';
            coEl('discOpen').hidden = on || !coEl('discForm').hidden;
            if (on) { coEl('discForm').hidden = true; coEl('discMsg').hidden = true; }
        }

        // ---- Step 3: payment ----
        function renderCheckoutPayment() {
            const t = coTotals(), s = coState.shipping;
            coEl('payTotal').textContent = coMoney(t.total);
            renderDiscount(t);
            coEl('payFee').innerHTML = '<span>Delivery Fee</span><b>' + (t.free ? 'Free' : coMoney(t.delivery)) + '</b>';
            coEl('payShipMini').innerHTML = s ? 'Deliver to <b>' + coEsc(s.name) + '</b><br>' + coEsc(s.address1) + ', ' + coEsc(s.city) : '';
            coEl('coSummaryPayItems').textContent = (function (n) { return n + (n === 1 ? ' item' : ' items'); })(cart.reduce((n, i) => n + i.qty, 0));
            coEl('coSummaryPayBody').innerHTML = coSummaryHTML(cart, t);
            const b = CHECKOUT_CONFIG.bank;
            coEl('bankInfo').innerHTML = (b.accountNumber)
                ? '<b>Transfer ' + coMoney(t.total) + ' to:</b><dl><dt>Bank</dt><dd>' + coEsc(b.bank) + '</dd><dt>Account name</dt><dd>' + coEsc(b.accountName) + '</dd><dt>Account no.</dt><dd>' + coEsc(b.accountNumber) + '</dd><dt>Branch</dt><dd>' + coEsc(b.branch) + '</dd></dl><p>After transferring, send us the slip on Instagram (@newria.lk). Your order is confirmed once we receive it.</p>'
                : '<b>Pay by bank transfer.</b><p>Place your order and we will message you our bank details. Send us the transfer slip on Instagram (@newria.lk) and your order is confirmed once it is received.</p>';
            // Cash on delivery: only for orders under LKR 20000; the full amount (with delivery) is paid in cash when the order arrives
            const codOk = t.total < COD_LIMIT, codEl = document.querySelector('.co-method[data-method="cod"]');
            if (codEl) {
                codEl.classList.toggle('co-off', !codOk || !payOn('cod'));
                codEl.setAttribute('aria-disabled', codOk ? 'false' : 'true');
                codEl.querySelector('input').disabled = !codOk || !payOn('cod');
                codEl.querySelector('small').textContent = !payOn('cod') ? 'Currently unavailable' : codOk ? 'Pay in cash when your order arrives' : 'Only for orders under LKR 20,000';
            }
            const bankLines = b.accountNumber ? '<dl><dt>Bank</dt><dd>' + coEsc(b.bank) + '</dd><dt>Account name</dt><dd>' + coEsc(b.accountName) + '</dd><dt>Account no.</dt><dd>' + coEsc(b.accountNumber) + '</dd><dt>Branch</dt><dd>' + coEsc(b.branch) + '</dd></dl>' : '';
            coEl('codInfo').innerHTML = '<b>Pay when it arrives.</b><p>No payment is needed now. Please keep ' + coMoney(t.total) + ' (including delivery) ready for the delivery rider. We will confirm your order by phone.</p>';
            if (t.voucher && t.total === 0) { const all = '<b>Your gift voucher pays for the whole order.</b><p>There is nothing more to pay. Place your order and the Newria team will confirm it.</p>'; coEl('bankInfo').innerHTML = all; coEl('codInfo').innerHTML = all; }
            setPayMethod(coState.method);
        }
        (function () { const st = document.createElement('style'); st.textContent = '.co-slip{border:2px solid #25d366}.co-slip h4{margin-bottom:6px}.co-slip p{font-size:14px;line-height:1.5;margin:0 0 12px}.co-slip .co-btn{margin-top:8px;width:100%}.co-slip-no{display:inline-block;background:#f3f3f3;border-radius:8px;padding:2px 8px;font-variant-numeric:tabular-nums}.co-slip-note{font-size:12.5px!important;color:#6e6e73;margin:12px 0 0!important}'; document.head.append(st); })();
        function payOn(m) { const s = window.NEWRIA_SHOP || {}; return m === 'bank' || m === 'cod' ? s[m] !== false : (s.pay || []).indexOf(m) > -1; }
        const COD_LIMIT = 20000;   // cash on delivery only for orders under this total (LKR)
        function setPayMethod(m) {
            const usable = x => payOn(x) && !(x === 'cod' && coTotals().total >= COD_LIMIT);   // cash on delivery only under LKR 20000
            if (!usable(m)) m = ['bank', 'cod', 'koko', 'mintpay', 'payzy', 'card'].find(usable) || '';
            coState.method = m;
            document.querySelectorAll('.co-method').forEach(el => {
                const on = el.dataset.method === m;
                el.classList.toggle('active', on);
                el.querySelector('input').checked = on;
            });
            document.querySelectorAll('#checkout-payment .co-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === m));
        }
        function formatPhone(el) {
            const v = el.value;
            if (/^\s*\+/.test(v)) return;                 // international numbers are left as typed
            const d = v.replace(/\D/g, '').slice(0, 10);
            el.value = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(' ');
        }
        function buildOrder(method, ref) {
            const t = coTotals(), d = new Date();
            return { no: '', date: d, items: cart.map(i => ({ ...i })), subtotal: t.subtotal, discount: t.discount, discountCode: t.discountCode, points: t.points, delivery: t.delivery, giftFee: t.giftFee || 0, gift: window.nwGiftChoice ? window.nwGiftChoice() : null, voucher: t.voucher || 0, voucherCode: t.voucherCode || '', total: t.total, shipping: { ...coState.shipping }, method, ref: ref || '' };
        }
        function submitOffline(method) {
            if (method === 'cod' && coTotals().total >= COD_LIMIT) { setPayMethod('bank'); return; }   // cash on delivery only under LKR 20000
            placeOrder(method);
        }
        let orderBusy = false, orderRetry = null, orderWhy = '';
        async function placeOrder(method) {
            if (orderBusy || !cart.length) return;
            orderBusy = true;
            const btn = document.querySelector('#checkout-payment .co-panel.active .co-btn');
            let err = document.getElementById('orderSendErr');
            if (err) err.remove();
            const label = btn ? btn.textContent : '';
            if (btn) { btn.disabled = true; btn.textContent = 'Placing order...'; }
            try {
                if (!(await finishOrder(buildOrder(method, ''))) && btn) {
                    err = document.createElement('p');
                    err.id = 'orderSendErr'; err.className = 'acct-msg show err'; err.setAttribute('role', 'alert');
                    err.textContent = orderWhy || 'We could not send your order. Please check your connection and try again. Your cart is safe.';
                    btn.after(err);
                }
            } finally {
                orderBusy = false;
                if (btn) { btn.disabled = false; btn.textContent = label; }
            }
        }
        // A long code for this one order, so a second try after a slow connection is recognised and never saved twice.
        // The number the customer sees is short (#NW and 5 digits) and comes from the shop server when the order is saved.
        const _orderSeen = new Set();
        function nextOrderNo() {
            const d = new Date(), pad = x => String(x).padStart(2, '0');
            const day = String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate());
            let no;
            do {
                const r = (crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296);
                no = '#NW' + day + r.toString(36).toUpperCase().padStart(5, '0').slice(-5);
            } while (_orderSeen.has(no));
            _orderSeen.add(no);
            return no;
        }
        // Example text for the City and Postal code boxes.
        function rotateExamples() {
            const c = coEl('shipCity'), pc = coEl('shipPostal'), d = coEl('shipDistrict');
            if (c) c.removeAttribute('placeholder');
            if (pc) pc.removeAttribute('placeholder');
            if (d && d.options[0]) d.options[0].textContent = 'District';
        }
        // The order counts as received only when the shop server saves it. The server emails the shop and the customer.
        async function deliverOrder(order) {
            const sig = JSON.stringify([order.items.map(i => [i.id, i.qty]), order.total, order.method, order.shipping]);
            // a retry of the same order keeps the same number, so it is not counted twice
            orderWhy = '';
            const gone = window.NewriaUnavailable ? await window.NewriaUnavailable(order.items).catch(() => '') : '';
            if (gone) { orderWhy = gone + ' is out of stock. Please remove it from your cart.'; return false; }
            const stop = await shopStop(order);
            if (stop) { orderWhy = stop; return false; }
            order.no = orderRetry && orderRetry.sig === sig ? orderRetry.no : nextOrderNo();
            orderRetry = { sig: sig, no: order.no };
            const limit = p => Promise.race([Promise.resolve(p), new Promise(res => setTimeout(() => res(false), 20000))]);
            window.NewriaOrderWhy = '';
            order.short = true;   // the shop server answers with the short order number (#NW and 5 digits)
            const ok = await limit(window.NewriaOrders ? NewriaOrders.save(order) : false);
            if (!ok) { orderWhy = window.NewriaOrderWhy || ''; return false; }
            orderRetry = null;
            if (order.points && window.NewriaPointsChanged) window.NewriaPointsChanged();
            return true;
        }
        async function finishOrder(order) {
            if (!(await deliverOrder(order))) return false;
            coState.order = order;
            if (order.discountCode) markDiscountUsed(order.discountCode, order.shipping);
            coState.discount = null;
            coState.welcome = false;
            coState.points = 0;
            // remove only what was ordered, in case something was added while sending
            order.items.forEach(o => { const i = cart.find(x => x.id === o.id); if (i) i.qty -= o.qty; });
            cart = cart.filter(i => i.qty > 0);
            updateCartBadge();
            renderCart();
            showPage('order-confirmation');
            return true;
        }

        // Never run out: a one tap reorder of one product from My shelf. It goes through the same order steps as the checkout,
        // then puts back whatever was already in the customer's cart.
        window.NewriaReorder = async function (o) {
            const keep = { cart: cart.slice(), discount: coState.discount, points: coState.points, shipping: coState.shipping, method: coState.method };
            const back = () => { cart = keep.cart; coState.discount = keep.discount; coState.points = keep.points; coState.shipping = keep.shipping; coState.method = keep.method; updateCartBadge(); renderCart(); };
            try {
                cart = [Object.assign({}, o.item)]; coState.discount = null; coState.points = Math.max(0, o.points || 0); coState.shipping = Object.assign({}, o.shipping);
                const t = coTotals();
                if (o.method === 'cod' && t.total >= COD_LIMIT) { back(); return { error: 'cod' }; }
                const order = buildOrder(o.method === 'cod' ? 'cod' : 'bank', ''); order.reorder = !!o.reorder;
                coState.method = order.method;
                back();   // the customer's own cart is put back before sending
                if (!(await deliverOrder(order))) return { error: 'failed' };
                coState.points = 0; coState.order = order;
                showPage('order-confirmation');
                return { ok: true, order: order };
            } catch (e) { back(); return { error: 'failed' }; }
        };
        window.NewriaReorderTotals = function (item, district, points) {
            const sub = item.price * item.qty, used = Math.min(Math.max(0, points || 0), sub, CHECKOUT_CONFIG.maxPointsPerOrder);
            const delivery = district && sub <= CHECKOUT_CONFIG.freeDeliveryOver ? (district === 'Colombo' ? CHECKOUT_CONFIG.deliveryFees.colombo : CHECKOUT_CONFIG.deliveryFees.other) : 0;
            return { subtotal: sub, points: used, delivery, free: sub > CHECKOUT_CONFIG.freeDeliveryOver, total: sub - used + delivery, codLimit: COD_LIMIT };
        };

        // ---- Step 4: confirmation ----
        window.NewriaSlipLink = function (o) {
            /* the WhatsApp number set in the owner safe (Admin › Shop settings), or the one in the website's own settings */
            const s = o.shipping || {}, wa = String(CHECKOUT_CONFIG.orderWhatsApp || (window.NEWRIA_SHOP || {}).whatsapp || '').replace(/\D/g, '').replace(/^0/, '94');
            const text = 'Hi Newria! Here is my payment slip for order ' + o.no + ' (' + coMoney(o.total) + ').' + (s.name ? '\nName: ' + s.name : '') + (s.phone ? '\nPhone: ' + s.phone : '') + '\n(The slip photo is attached)';
            if (wa) return { href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text), label: 'Send my payment slip on WhatsApp', text: text };
            return { href: 'https://ig.me/m/newria.lk', label: 'Send my payment slip on Instagram', text: text, copy: true };
        };
        /* Upload a payment slip: Newria AI reads it and checks it against the order (see slips.js) */
        function slipShrink(file) {
            return new Promise(function (ok, bad) {
                if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic)$/i.test(file.name || '')) return bad(new Error('Please choose a photo or screenshot of your slip.'));
                const url = URL.createObjectURL(file), im = new Image();
                im.onload = function () {
                    const max = 2000, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
                    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
                    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
                    URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.9));
                };
                im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('This photo could not be opened. Please try a screenshot or a JPG photo.')); };
                im.src = url;
            });
        }
        window.NewriaSlipShrink = slipShrink;
        window.NewriaSlipBox = function (o, contact, opt) {
            opt = opt || {};
            const box = document.createElement('div'); box.className = 'slip-box';
            const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
            const b = document.createElement('button'); b.type = 'button'; b.className = 'co-btn' + (opt.secondary ? ' secondary' : ''); b.textContent = opt.label || 'Upload my payment slip';
            const msg = document.createElement('p'); msg.className = 'slip-msg'; msg.setAttribute('role', 'status');
            b.onclick = function () { inp.value = ''; inp.click(); };
            inp.onchange = async function () {
                const f = inp.files && inp.files[0]; if (!f) return;
                b.disabled = true; msg.className = 'slip-msg busy'; msg.textContent = 'Uploading your slip… this takes a few seconds.';
                try {
                    const image = await slipShrink(f);
                    const r = await acctApi('slips', { action: 'upload', no: o.no, contact: contact || '', image: image });
                    b.disabled = false;
                    if (!r.ok) { msg.className = 'slip-msg bad'; msg.textContent = r.error || 'Please try again.'; return; }
                    msg.className = 'slip-msg ' + (r.state === 'retry' ? 'bad' : 'ok'); msg.textContent = r.message;
                    if (r.title) { const t = document.createElement('b'); t.className = 'slip-t'; t.textContent = r.title; msg.prepend(t); }
                    if (r.state === 'retry') b.textContent = 'Upload another photo'; else b.style.display = 'none';
                    if (opt.onDone) opt.onDone(r);
                } catch (e) { b.disabled = false; msg.className = 'slip-msg bad'; msg.textContent = e.message || 'Please try again.'; }
            };
            box.append(inp, b, msg);
            return box;
        };
        window.NewriaSlipCopy = function (b) {
            const o = coState.order; if (!o) return;
            const t = NewriaSlipLink(o).text;
            (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied ✓ Paste it with your slip'; }).catch(() => { b.textContent = o.no; });
        };
        function renderConfirmation() {
            const o = coState.order;
            if (!o) { showPage('home', false); return; }
            const s = o.shipping, first = s.name.split(' ')[0];
            const later = { card: 'card', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy' }[o.method];
            const msg = o.method === 'cod' ? 'Your order is placed. No payment is needed now. Please keep ' + coMoney(o.total) + ' ready to pay in cash on delivery.'
                : later ? 'Your order is reserved. We will message you a ' + later + ' payment link to complete your purchase. We confirm your order once the payment is approved.'
                : 'Your order is pending. Please transfer ' + coMoney(o.total) + ' and upload your payment slip below. Your order will be confirmed once the Newria team has verified your transfer.';
            const methodLabel = { card: 'Card Payment', bank: 'Bank Transfer', cod: 'Cash On Delivery', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy' }[o.method];
            const status = o.method === 'cod' ? '<span class="co-status pending">Pay on delivery</span>' : later ? '<span class="co-status pending">Awaiting payment</span>' : '<span class="co-status pending">Pending payment</span>';
            const when = o.date.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            const addrLines = [s.address1, s.address2, s.city + ', ' + s.district + ' ' + s.postal].filter(Boolean).map(coEsc).join('<br>');
            let wa = '';
            if (CHECKOUT_CONFIG.orderWhatsApp) {
                const text = 'New Newria order ' + o.no + '\n' + o.items.map(i => i.name + ' x' + i.qty + ': ' + coMoney(i.price * i.qty)).join('\n') +
                    '\nTotal: ' + coMoney(o.total) + ' (' + methodLabel + ')\n\nName: ' + s.name + '\nPhone: ' + s.phone + '\nAddress: ' + [s.address1, s.address2, s.city, s.district, s.postal].filter(Boolean).join(', ');
                wa = '<a class="co-btn secondary" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/' + CHECKOUT_CONFIG.orderWhatsApp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text) + '">Send this order on WhatsApp</a>';
            }
            const slip = window.NewriaSlipLink ? NewriaSlipLink(o) : null;
            const byVoucher = !!(o.voucher && o.total === 0);   // a gift voucher paid for everything
            const slipCard = !slip || later || byVoucher ? ''
                : o.method === 'bank'
                    ? '<div class="co-card co-slip"><h4>Next step: upload your payment slip</h4><p>Please transfer <b>' + coMoney(o.total) + '</b> and add your order number <b class="co-slip-no">' + coEsc(o.no) + '</b> to the transfer remarks. Then upload a photo or screenshot of the slip here.</p><div id="coSlipUp"></div><p class="co-slip-or">or send it to us</p><a class="co-btn secondary" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="' + coEsc(slip.href) + '">' + coEsc(slip.label) + '</a>' + '<button type="button" class="co-btn secondary" onclick="NewriaSlipCopy(this)">Copy my message</button>' + '<p class="co-slip-note">Your order will be confirmed once the Newria team has verified your transfer.</p></div>'
                    : '<div class="co-card co-slip"><h4>Nothing to pay now</h4><p>Pay ' + coMoney(o.total) + ' in cash when your order arrives. If you already paid by bank transfer, upload the slip for order <b class="co-slip-no">' + coEsc(o.no) + '</b> so the rider does not collect cash.</p><div id="coSlipUp"></div></div>';
            coEl('orderConfirmBody').innerHTML =
                '<div class="co-done"><div class="co-check"></div><h2>Thank you, ' + coEsc(first) + '!</h2><p>' + coEsc(byVoucher ? 'Your gift voucher paid for the whole order. The Newria team will confirm it soon.' : msg) + '</p><span class="co-orderno">Order ' + coEsc(o.no) + '</span><p style="font-size:11.5px">' + coEsc(when) + '</p></div>' +
                slipCard +
                '<div class="co-card"><h4>Order summary</h4>' + coSummaryHTML(o.items, o) + '</div>' +
                '<div class="co-card"><h4>Shipping details</h4><div class="co-addr"><b>' + coEsc(s.name) + '</b><br>' + coEsc(s.phone) + '<br>' + coEsc(s.email) + '<br>' + addrLines + (s.notes ? '<br><span style="color:var(--text-gray)">Note: ' + coEsc(s.notes) + '</span>' : '') + '</div></div>' +
                '<div class="co-card"><h4>Payment</h4><div class="co-addr">' + (byVoucher ? 'Gift voucher' : coEsc(methodLabel) + ' &nbsp;' + status) + (o.ref ? '<br><span style="color:var(--text-gray);font-size:12px">Reference ' + coEsc(o.ref) + (o.ref.startsWith('DEMO') ? ' (demo payment)' : '') + '</span>' : '') + '</div></div>' +
                '<div class="co-actions"><button type="button" class="co-btn" onclick="resetToHome()">Continue shopping</button>' + wa + '<button type="button" class="co-btn secondary" onclick="NewriaOrders.track(' + coEsc(JSON.stringify(o.no)) + ')">Track this order</button></div>';
            const up = coEl('coSlipUp');
            if (up && window.NewriaSlipBox) up.append(NewriaSlipBox(o, s.phone || s.email, o.method === 'cod' ? { secondary: true, label: 'I already paid: upload my slip' } : {}));
        }
        (function wireCheckoutFields() {
            Object.keys(CO_RULES).forEach(id => {
                const el = coEl(id);
                if (el) { el.addEventListener('blur', () => validateShipField(id)); el.addEventListener('input', () => { if (el.closest('.co-field').classList.contains('invalid')) validateShipField(id); }); }
            });
            // City and district depend on each other: check both whenever either one changes
            ['shipCity', 'shipDistrict'].forEach(id => {
                const el = coEl(id), other = id === 'shipCity' ? 'shipDistrict' : 'shipCity';
                const both = () => { if (coEl('shipCity').value.trim() && coEl('shipDistrict').value) { validateShipField('shipCity'); validateShipField('shipDistrict'); } };
                el.addEventListener('change', both);
                el.addEventListener('blur', both);
                if (id === 'shipCity') el.addEventListener('input', () => { if (coEl(other).closest('.co-field').classList.contains('invalid')) both(); });
            });
        })();

        // ---- Postal code: auto-fill from the city, re-check when city/district change and the finder ----
        function autoFillPostal() {
            const cityEl = coEl('shipCity'), dEl = coEl('shipDistrict'), pEl = coEl('shipPostal');
            const city = cityEl.value.trim();
            if (!city) return;
            const c = cityPostalCodes(city), ds = cityDistricts(city);
            if (!dEl.value && ds.length === 1) { dEl.value = ds[0]; updateShipSummary(); }
            if (c.codes.length === 1 && (pEl.value.trim() === '' || pEl.dataset.auto === '1')) {
                pEl.value = c.codes[0]; pEl.dataset.auto = '1'; setFieldError(pEl, '');
            } else if (pEl.dataset.auto === '1' && c.codes.length !== 1) {
                pEl.value = ''; pEl.dataset.auto = ''; setFieldError(pEl, '');
            }
        }
        function recheckPostal() {
            const pEl = coEl('shipPostal');
            if (pEl.value.trim() && (coEl('shipCity').value.trim() || coEl('shipDistrict').value)) validateShipField('shipPostal');
        }
        (function wireAddressCheck() {
            ['shipCity', 'shipDistrict', 'shipPostal'].forEach(id => {
                const el = coEl(id); if (!el) return;
                const recheck = () => ['shipAddr1', 'shipAddr2'].forEach(a => {
                    const ae = coEl(a);
                    if (ae && ae.value.trim() && (ae.closest('.co-field').classList.contains('invalid') || addrMismatch(ae.value))) validateShipField(a);
                });
                el.addEventListener('change', recheck); el.addEventListener('blur', recheck);
                el.addEventListener('input', () => { ['shipAddr1', 'shipAddr2'].forEach(a => { const ae = coEl(a); if (ae && ae.closest('.co-field').classList.contains('invalid')) validateShipField(a); }); });
            });
        })();
        (function wirePostal() {
            const cityEl = coEl('shipCity'), dEl = coEl('shipDistrict'), pEl = coEl('shipPostal');
            if (!cityEl || !dEl || !pEl) return;
            pEl.addEventListener('input', () => { pEl.value = pEl.value.replace(/\D/g, '').slice(0, 5); pEl.dataset.auto = ''; });
            cityEl.addEventListener('input', autoFillPostal);
            cityEl.addEventListener('change', () => { autoFillPostal(); recheckPostal(); });
            cityEl.addEventListener('blur', () => { autoFillPostal(); recheckPostal(); });
            dEl.addEventListener('change', () => { autoFillPostal(); recheckPostal(); });
        })();

        // ---- Address lines: fill City, District and Postal code from what the customer types, only when we know them ----
        const TOWN_DISPLAY = (function () {
            const m = {};
            const add = t => { const k = _townKey(t).replace(/ /g, ''); if (k && !m[k]) m[k] = String(t).trim(); };
            Object.keys(DISTRICT_TOWNS).forEach(d => { add(d); DISTRICT_TOWNS[d].split(',').forEach(add); });
            Object.keys(POSTAL_BY_DISTRICT).forEach(d => Object.keys(POSTAL_BY_DISTRICT[d]).forEach(add));
            return m;
        })();
        const ADDR_STREET_WORDS = new Set(['road','rd','street','st','lane','ln','mawatha','mw','avenue','ave','place','pl','junction','junc','drive','dr','path','watte','para']);
        function scanAddress(text) {
            const raw = String(text || '');
            const cm = raw.match(/colombo\s*[-.]?\s*0*(\d{1,2})\b/i);
            if (cm && +cm[1] >= 1 && +cm[1] <= 15) return { city: 'Colombo ' + (+cm[1]), district: 'Colombo' };
            const words = _townKey(raw).split(' ').filter(Boolean);
            for (let e = words.length; e >= 1; e--) {
                if (ADDR_STREET_WORDS.has(words[e])) continue;          // "Galle Road" is a street, not the town
                for (let n = Math.min(3, e); n >= 1; n--) {
                    const key = words.slice(e - n, e).join('');
                    const d = TOWN_DISTRICT[key];
                    if (d) return { city: TOWN_DISPLAY[key] || words.slice(e - n, e).join(' '), district: d };
                }
            }
            return null;
        }
        function autoFillFromAddress() {
            const cityEl = coEl('shipCity'), dEl = coEl('shipDistrict'), pEl = coEl('shipPostal');
            const hit = scanAddress(coEl('shipAddr1').value + ' , ' + coEl('shipAddr2').value);
            const cityFree = cityEl.value.trim() === '' || cityEl.dataset.auto === '1';
            const distFree = dEl.value === '' || dEl.dataset.auto === '1';
            if (!hit) {
                if (cityEl.dataset.auto === '1') { cityEl.value = ''; cityEl.dataset.auto = ''; setFieldError(cityEl, ''); }
                if (dEl.dataset.auto === '1') { dEl.value = ''; dEl.dataset.auto = ''; setFieldError(dEl, ''); }
                if (pEl.dataset.auto === '1') { pEl.value = ''; pEl.dataset.auto = ''; setFieldError(pEl, ''); }
                updateShipSummary();
                return;
            }
            if (cityFree) { cityEl.value = hit.city; cityEl.dataset.auto = '1'; setFieldError(cityEl, ''); }
            if (distFree) { dEl.value = hit.district; dEl.dataset.auto = '1'; setFieldError(dEl, ''); }
            if (cityEl.dataset.auto === '1') {
                // postal code follows the town, but only if we are sure of it
                const c = cityPostalCodes(cityEl.value);
                if (c.codes.length === 1 && (pEl.value.trim() === '' || pEl.dataset.auto === '1')) { pEl.value = c.codes[0]; pEl.dataset.auto = '1'; setFieldError(pEl, ''); }
                else if (pEl.dataset.auto === '1' && c.codes.length !== 1) { pEl.value = ''; pEl.dataset.auto = ''; setFieldError(pEl, ''); }
            }
            updateShipSummary();
        }
        (function wireAddressAutofill() {
            const cityEl = coEl('shipCity'), dEl = coEl('shipDistrict');
            ['shipAddr1', 'shipAddr2'].forEach(id => {
                const el = coEl(id); if (!el) return;
                el.addEventListener('input', autoFillFromAddress);
                el.addEventListener('change', autoFillFromAddress);
            });
            // anything the customer types or picks themselves is never overwritten
            cityEl.addEventListener('input', () => { cityEl.dataset.auto = ''; });
            dEl.addEventListener('change', () => { dEl.dataset.auto = ''; });
        })();

        let pcItems = null;
        function pcNorm(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
        function pcBuildItems() {
            const items = [];
            for (let n = 1; n <= 15; n++) items.push({ name: 'Colombo ' + n, district: 'Colombo', code: String(n * 100).padStart(5, '0') });
            Object.keys(POSTAL_BY_DISTRICT).forEach(d => Object.keys(POSTAL_BY_DISTRICT[d]).forEach(t => items.push({ name: t, district: d, code: POSTAL_BY_DISTRICT[d][t] })));
            items.forEach(i => { i.key = pcNorm(i.name); });
            return items;
        }
        function renderPostalFinder() {
            const q = pcNorm(coEl('pcSearch').value), dist = coEl('pcDistrict').value, list = coEl('pcList');
            if (!pcItems) pcItems = pcBuildItems();
            if (!q && !dist) { list.innerHTML = '<li class="pc-empty">Type your town or area or choose a district.</li>'; return; }
            let res = pcItems.filter(i => (!dist || i.district === dist) && (!q || i.key.includes(q) || i.code.startsWith(q.replace(/ /g, ''))));
            res.sort((a, b) => ((b.key === q) - (a.key === q)) || ((b.key.startsWith(q)) - (a.key.startsWith(q))) || a.name.localeCompare(b.name, undefined, { numeric: true }));
            res = res.slice(0, 40);
            list.innerHTML = res.length
                ? res.map((i, idx) => '<li><button type="button" class="pc-item" data-i="' + idx + '"><span>' + coEsc(i.name) + '<small>' + coEsc(i.district) + ' district</small></span><b>' + coEsc(i.code) + '</b></button></li>').join('')
                : '<li class="pc-empty">No match. Please check the spelling or try a nearby larger town.</li>';
            list.querySelectorAll('.pc-item').forEach(btn => btn.addEventListener('click', () => pickPostal(res[+btn.dataset.i])));
        }
        function pickPostal(i) {
            const cityEl = coEl('shipCity'), dEl = coEl('shipDistrict'), pEl = coEl('shipPostal');
            cityEl.value = i.name; dEl.value = i.district; pEl.value = i.code; pEl.dataset.auto = '1'; cityEl.dataset.auto = ''; dEl.dataset.auto = '';
            ['shipCity', 'shipDistrict', 'shipPostal'].forEach(id => setFieldError(coEl(id), ''));
            updateShipSummary();
            closePostalFinder();
        }
        function openPostalFinder() {
            const sel = coEl('pcDistrict');
            if (sel.options.length <= 1) Object.keys(DISTRICT_POSTAL_RANGES).sort().forEach(d => sel.add(new Option(d, d)));
            sel.value = coEl('shipDistrict').value || '';
            const c = coEl('shipCity').value.trim();
            coEl('pcSearch').value = c && !/^\d/.test(c) ? c : '';
            renderPostalFinder();
            coEl('pcFinder').classList.add('open');
            setTimeout(() => coEl('pcSearch').focus(), 50);
        }
        function closePostalFinder() { coEl('pcFinder').classList.remove('open'); }
        coEl('pcSearch').addEventListener('input', renderPostalFinder);
        coEl('pcDistrict').addEventListener('change', renderPostalFinder);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closePostalFinder(); });

        // ========== THEME (blue = skincare, pink = lipcare, lavender = haircare, peach = body care, butter = supplements) ==========
        const THEMES = ['skincare', 'makeup', 'haircare', 'bodycare', 'supplements'];   // "makeup" is the pink theme lip care uses
        function themeForPage(id) {
            if (id === 'home') return '';
            if (id === 'cart-page') return null; // keep current theme
            if (id === 'routine-page') return '';
            if (id === 'learn-page') return themeOfElement(document.querySelector('#learnFlow'));
            if (/(^|-)lip/.test(id)) return 'makeup';
            if (/(^|-)hair/.test(id)) return 'haircare';
            if (/(^|-)body/.test(id)) return 'bodycare';
            if (/(^|-)supp/.test(id)) return 'supplements';
            if (id.includes('skincare') || id.startsWith('products-type-')) return 'skincare';
            return null;
        }
        function setTheme(theme) {
            THEMES.forEach(t => document.body.classList.remove(t + '-theme'));
            if (theme) document.body.classList.add(theme + '-theme');
        }
        function applyTheme(id) {
            const theme = themeForPage(id);
            if (theme === null) return;
            setTheme(theme);
        }


        // ========== CUSTOMER ACCOUNTS (talks to server.js) ==========
        const ACCT_EMAIL_KEY = 'newria_login_email';
        let currentUser = null;

        async function acctApi(path, body) {
            let res;
            try {
                res = await fetch((window.NEWRIA_API || '') + '/api/' + path, {
                    method: body === undefined ? 'GET' : 'POST',
                    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: body === undefined ? undefined : JSON.stringify(body)
                });
            } catch (e) {
                return { ok: false, status: 0, error: 'Cannot reach the server. Please check your connection and try again.' };
            }
            let data = {}, parsed = false;
            try { data = await res.json(); parsed = true; } catch (e) {}
            return Object.assign({ ok: res.ok, status: res.status, _json: parsed }, data, res.ok ? {} : { error: data.error || 'Something went wrong. Please try again.' });
        }
        function acctMsg(id, text, kind) {
            const el = document.getElementById(id); if (!el) return;
            el.textContent = text || '';
            el.className = 'acct-msg' + (text ? ' show ' + (kind || 'err') : '');
        }
        function acctBusy(btnId, busy, label) {
            const b = document.getElementById(btnId); if (!b) return;
            if (busy) { b.dataset.label = b.textContent; b.textContent = label || 'Please wait...'; }
            else if (b.dataset.label) b.textContent = b.dataset.label;
            b.disabled = busy;
        }
        const ACCT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        const acctNormEmail = e => String(e || '').trim().toLowerCase();
        const ACCT_DUP_RE = /already|exist|registered|taken|in use|duplicate|unique/i;
        function acctIsDuplicate(r) { return !r.ok && (r.status === 409 || ACCT_DUP_RE.test(r.error || '')); }

        function openContact() { document.getElementById('contactSheet').hidden = false; }
        function closeContact() { document.getElementById('contactSheet').hidden = true; }
        // ---------- Avatars (animated, generated from gender) ----------
        function avatarSVG(g) {
            // blink: the whole eye (lid line and lashes too) squashes shut around its own centre line, works in every browser
            const blink = (cy, inner) => `<g transform="translate(0 ${cy})"><g><animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.08;1 1;1 1" keyTimes="0;0.88;0.92;0.96;1" dur="4s" repeatCount="indefinite"/><g transform="translate(0 ${-cy})">${inner}</g></g></g>`;
            const eyeF = blink(47, `<ellipse cx="42" cy="47" rx="3.8" ry="3.7" fill="#fff"/><ellipse cx="42" cy="47.2" rx="3" ry="3.1" fill="#7a4a2c"/><circle cx="42" cy="47.3" r="1.35" fill="#24150f"/><circle cx="43.1" cy="46" r=".85" fill="#fff"/><path d="M37.8 46.2Q42 42 46.2 46.2" stroke="#24170f" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M38.1 45.7l-2.2-1.3M39.1 44.5l-1.5-2" stroke="#24170f" stroke-width=".8" stroke-linecap="round"/>`);
            const eyeM = blink(47, `<ellipse cx="42" cy="47" rx="3.7" ry="3.6" fill="#fff"/><ellipse cx="42" cy="47.2" rx="2.9" ry="3" fill="#7b5438"/><circle cx="42" cy="47.3" r="1.3" fill="#24170f"/><circle cx="43" cy="46" r=".8" fill="#fff"/><path d="M37.9 46.3Q42 42.2 46.1 46.3" stroke="#241913" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
            const mirror = e => `<g transform="translate(100 0) scale(-1 1)">${e}</g>`;
                        const faceM = `<path d="M50 20C60 20 67 26 68.5 36C69.5 45 66 55 60 61C57 64.5 53.5 67 50 67C46.5 67 43 64.5 40 61C34 55 30.5 45 31.5 36C33 26 40 20 50 20z" fill="#f6d9bf"/>`;
            const faceF = faceM;
            const nose = `<path d="M48.7 55.2q1.3 1.2 2.6 0" stroke="#d29c78" stroke-width="1" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="54.2" rx="1.5" ry="1" fill="#ecbd9a" opacity=".7"/>`;
            const ears = `<ellipse cx="31" cy="46" rx="2.8" ry="4.3" fill="#f0cba9"/><ellipse cx="31.2" cy="46.3" rx="1.3" ry="2.4" fill="#e3b690"/><ellipse cx="69" cy="46" rx="2.8" ry="4.3" fill="#f0cba9"/><ellipse cx="68.8" cy="46.3" rx="1.3" ry="2.4" fill="#e3b690"/>`;
            const shadow = `<path d="M43 67Q50 72 57 67V58H43z" fill="#b98159" opacity=".3"/>`;
            if (g === 'female') {
                const P = t => { const u = 1 - t; return [u * u * 44 + 2 * u * t * 50 + t * t * 56, u * u * 67 + 2 * u * t * 90 + t * t * 67]; };
                const pts = []; let len = 0, prev = P(0); pts.push([0, prev]);
                for (let i = 1; i <= 200; i++) { const q = P(i / 200); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); pts.push([len, q]); prev = q; }
                const r = 1.25, step = 2 * r, n = Math.floor(len / step);
                const off = (len - n * step) / 2 + r;
                let beads = '';
                for (let i = 0; i <= n - 1; i++) {
                    const d = off + i * step; let k = 0; while (k < pts.length - 1 && pts[k][0] < d) k++;
                    const q = pts[k][1];
                    beads += `<circle cx="${q[0].toFixed(2)}" cy="${q[1].toFixed(2)}" r="${r}" fill="${i % 2 ? '#ffffff' : '#ff9ec0'}" stroke="#f2b5cb" stroke-width=".3"/>`;
                }
                return `<svg class="av-svg" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#fde2ea"/><g class="av-float">` +
                    `<path d="M24 52C20 24 34 10 50 10s30 14 26 42c2 16 1 34-1 52H25c-2-18-3-36-1-52z" fill="#5b3a29"/>` +
                    `<path d="M14 100C16 84 28 76 36 73Q50 92 64 73C72 76 84 84 86 100z" fill="#f06c9b"/><rect x="14" y="98" width="72" height="16" fill="#f06c9b"/>` +
                    `<path d="M43 56H57V68C57 71 60 72 64 73Q50 92 36 73C40 72 43 71 43 68z" fill="#eec9a8"/>` +
                    `<path d="M36 73Q50 92 64 73" stroke="#f9a8c3" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
                    `<path d="M44 67Q50 90 56 67" stroke="#f2b5cb" stroke-width=".6" fill="none"/>` + beads +
                    `<g transform="translate(0 1.4)"><path d="M50 88.5C43.5 83.5 45.3 79.3 48 79.7C49.3 79.9 49.9 80.8 50 81.6C50.1 80.8 50.7 79.9 52 79.7C54.7 79.3 56.5 83.5 50 88.5z" fill="#e8457f" stroke="#fff" stroke-width=".6"/><circle cx="48.4" cy="81.8" r=".7" fill="#fff" opacity=".8"/></g>` +
                    `<path d="M24 50C22 72 23 92 25 110H39C37 92 34 70 31 50z" fill="#5b3a29"/><path d="M76 50C78 72 77 92 75 110H61C63 92 66 70 69 50z" fill="#5b3a29"/>` +
                    ears + shadow + faceF +
                    `<path d="M29 43C29 25 40 18 51 18s20 7 21 25c-8-4-15-10-19-16-3 7-12 13-23 16z" fill="#5b3a29"/>` +
                    `<path d="M36 20C42 14 56 13 64 18M32 56C31 72 32 88 34 100M68 56C69 72 68 88 66 100" stroke="#8a5d42" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".7"/>` +
                    eyeF + mirror(eyeF) +
                    `<path d="M36.5 40.6Q41.5 37.8 47 39.8M63.5 40.6Q58.5 37.8 53 39.8" stroke="#4a3026" stroke-width="1.7" fill="none" stroke-linecap="round"/>` +
                    nose +
                    `<path d="M43.6 59.4Q50 62 56.4 59.4Q50 67.2 43.6 59.4z" fill="#ee7fa4"/>` +
                    `<path d="M64 17C57 9 55 18 58.5 23C61 24 63.5 20 64 17z" fill="#f8c9d8" stroke="#f1a9c1" stroke-width=".6"/><path d="M64 17C71 9 73 18 69.5 23C67 24 64.5 20 64 17z" fill="#f8c9d8" stroke="#f1a9c1" stroke-width=".6"/><circle cx="64" cy="17.5" r="2.3" fill="#f4b3c9" stroke="#f1a9c1" stroke-width=".5"/>` +
                    `</g></svg>`;
            }
            return `<svg class="av-svg" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#d3e5f7"/><g class="av-float">` +
                `<path d="M29.6 41C28.8 31 31.5 18 50 12.2C68.5 18 71.5 31 70.5 41C66 42 34 42 29.6 41z" fill="#2f2523"/>` +
                `<path d="M14 100C15.5 86 26 75 36.5 70C38 84 61 84 62.5 70C74 75 84.5 86 86 100z" fill="#4a86c8"/><rect x="14" y="98" width="72" height="16" fill="#4a86c8"/>` +
                `<path d="M43 56H57V68C57 69.3 60 69.8 62.5 70C61 84 38 84 36.5 70C40 69.8 43 69.3 43 68z" fill="#eec9a8"/>` +
                `<path d="M36.2 70.6C37.7 84.8 61.3 84.8 62.8 70.6" stroke="#305d8f" stroke-width="2.1" fill="none" stroke-linecap="round"/>` +
                ears + shadow + faceM +
                `<path d="M32.2 48C31.2 46 30.4 43.6 29.9 41.5C28.6 39 28 36.3 28.2 33.5C28 25 32 15.5 38.8 13.7Q44 11.3 50 11.3Q56 11.3 61.2 13C66 15 69.8 19 70.2 22C71.8 26 72.3 30 72.1 33.5C72.2 36.5 71.4 39.2 70.1 41.5C69.6 43.6 68.8 46 67.8 48C66.6 46.8 65.9 44 65.6 41L65.3 36.4Q62 34.4 57 33.7Q51 33 46.6 31.6Q43 30.4 40.4 30.6Q37.4 33 35.2 37L34.4 41C34.2 44.5 33.4 46.7 32.2 48z" fill="#2f2523"/>` +
                `<path d="M38 16.4Q50 12 62 15M46.7 19.6Q55 21 62.5 25.3" stroke="#5a4640" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/>` +
                eyeM + mirror(eyeM) +
                `<path d="M36.5 40.6Q41.5 37.9 47 39.8M63.5 40.6Q58.5 37.9 53 39.8" stroke="#2c2220" stroke-width="1.7" fill="none" stroke-linecap="round"/>` +
                nose +
                `<path d="M43.8 59.6Q50 62.2 56.2 59.6Q50 66.5 43.8 59.6z" fill="#d98580"/>` +
                `</g></svg>`;
        }
        /* the gender the customer chose, for the picture: '' when the owner switched the cartoon pictures off in
           Admin › Website extras, so only the customer's initials show */
        function acctAvatarG(u) {
            const X = (window.NEWRIA_SHOP || {}).extras || {};
            return X.avatars && X.avatars.on === false ? '' : acctGender(u);
        }
        function acctGender(u) {
            const g = String((u && u.gender) || '').trim().toLowerCase();
            return (g === 'male' || g === 'm') ? 'male' : (g === 'female' || g === 'f') ? 'female' : '';
        }
        function acctNames(u) {
            const parts = (u.name || '').trim().split(/\s+/).filter(Boolean);
            return { first: u.firstName || parts[0] || '', last: u.lastName || parts.slice(1).join(' ') };
        }
        function acctParseDob(v) {
            v = String(v || '').trim(); let m;
            if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return { y: m[1], m: m[2].padStart(2, '0'), d: m[3].padStart(2, '0') };
            if ((m = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))) return { y: m[3], m: m[2].padStart(2, '0'), d: m[1].padStart(2, '0') };
            return { y: '', m: '', d: '' };
        }
        function acctGreeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning!' : h < 17 ? 'Good afternoon!' : 'Good evening!'; }

        // Local copy of profile edits (used when the server has no /api/profile route yet)
        const ACCT_LOCAL_PREFIX = 'newria_profile_';
        function acctKey(u) { if (!u.__k) u.__k = String(u.id || u.userId || u.email || '').toLowerCase(); return u.__k; }
        function acctMergeLocal(u) {
            try {
                const raw = localStorage.getItem(ACCT_LOCAL_PREFIX + acctKey(u));
                if (raw) { const o = JSON.parse(raw); delete o.email; return Object.assign({}, u, o, { __k: u.__k }); }
            } catch (e) {}
            return u;
        }

        let profEditing = false;
        let profGenderDraft = '';
        const PF_PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>';
        const PF_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>';

        function setProfileAvatar(g, u) {
            const box = document.getElementById('profAvatar');
            if (g) { box.innerHTML = avatarSVG(g); box.style.background = 'transparent'; box.dataset.g = g; return; }
            const n = acctNames(u || {});
            box.style.background = ''; delete box.dataset.g;
            box.textContent = (n.last ? n.first.charAt(0) + n.last.charAt(0) : n.first.slice(0, 2)).toUpperCase();
        }
        // Contact number: spaced as it is typed (077 123 4567 or +94 77 123 4567) and limited to the right number of digits
        function fmtAcctPhone(v) {
            v = String(v || '');
            let d = v.replace(/\D/g, '');
            const plus = /^\s*\+/.test(v) || (d.startsWith('94') && d.length > 9);   // 94771234567 typed without the + is treated as +94
            if (plus) {
                if (d.startsWith('94')) { d = d.slice(0, 11); return '+' + [d.slice(0, 2), d.slice(2, 4), d.slice(4, 7), d.slice(7, 11)].filter(Boolean).join(' '); }
                return '+' + d.slice(0, 15);
            }
            d = d.slice(0, d.charAt(0) === '0' ? 10 : 9);
            return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
        }
        function formatAcctPhone(el) {
            const raw = el.value, pos = el.selectionStart, out = fmtAcctPhone(raw);
            if (out === raw) return;
            const before = raw.slice(0, pos == null ? raw.length : pos).replace(/\D/g, '').length, atEnd = pos == null || pos >= raw.length;
            el.value = out;
            let i = 0, n = 0;
            if (atEnd) i = out.length; else for (; i < out.length && n < before; i++) if (/\d/.test(out[i])) n++;
            try { el.setSelectionRange(i, i); } catch (e) {}
        }
        function acctPhoneOk(p) {
            p = String(p || '').trim();
            if (!p) return true;
            const d = p.replace(/\D/g, '');
            if (p.charAt(0) === '+') return d.startsWith('94') ? /^94[1-9]\d{8}$/.test(d) : (d.length >= 8 && d.length <= 15);
            return /^0\d{9}$/.test(d) || /^[1-9]\d{8}$/.test(d);
        }
        function fillProfile() {
            const u = currentUser; if (!u) return;
            const n = acctNames(u), dob = acctParseDob(u.birthdate || u.birthDate || u.dob);
            const g = acctGender(u);
            document.getElementById('pfHi').textContent = acctGreeting();
            document.getElementById('profFirstName').textContent = n.first;
            document.getElementById('pfFirst').value = n.first;
            document.getElementById('pfLast').value = n.last;
            document.getElementById('pfEmail').value = u.email || '';
            document.getElementById('pfPhone').value = fmtAcctPhone(u.phone || '');
            pfBuildDob();
            const yySel = document.getElementById('pfYY');
            if (dob.y && ![].some.call(yySel.options, o => o.value === dob.y)) yySel.add(new Option(dob.y, dob.y));   // very old / unusual years still show
            document.getElementById('pfDD').value = dob.d;
            document.getElementById('pfMM').value = dob.m;
            yySel.value = dob.y;
            profGenderDraft = g ? (g === 'male' ? 'Male' : 'Female') : '';
            acctMarkGender();
            pfMarkEmpty();
            setProfileAvatar(acctAvatarG(u), u);
        }
        // Date / Month / Year dropdowns (same options as the Create an account page)
        function pfBuildDob() {
            const dd = document.getElementById('pfDD'), mm = document.getElementById('pfMM'), yy = document.getElementById('pfYY');
            if (!dd || dd.options.length > 1) return;
            const p2 = n => String(n).padStart(2, '0');
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            for (let d = 1; d <= 31; d++) dd.add(new Option(p2(d), p2(d)));
            months.forEach((m, i) => mm.add(new Option(m, p2(i + 1))));
            for (let y = new Date().getFullYear(); y >= 1920; y--) yy.add(new Option(String(y), String(y)));
            ['pfDD', 'pfMM', 'pfYY', 'pfGender'].forEach(id => document.getElementById(id).addEventListener('change', pfMarkEmpty));
        }
        // grey placeholder look while a dropdown has nothing chosen
        function pfMarkEmpty() {
            ['pfDD', 'pfMM', 'pfYY', 'pfGender'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle('is-empty', !el.value); });
        }
        function acctMarkGender() {
            const sel = document.getElementById('pfGender');
            if (sel) sel.value = profGenderDraft;
        }
        function acctPickGender(g) {
            profGenderDraft = g || ''; acctMarkGender();
            setProfileAvatar(g ? g.toLowerCase() : '', currentUser);   // live preview
            pfMarkEmpty();
        }
        function acctSetEditing(on) {
            profEditing = on;
            document.getElementById('pfCard').classList.toggle('editing', on);
            document.getElementById('pfActions').hidden = !on;
            ['pfFirst', 'pfLast', 'pfEmail', 'pfPhone'].forEach(id => { document.getElementById(id).readOnly = !on; });
            ['pfDD', 'pfMM', 'pfYY', 'pfGender'].forEach(id => { document.getElementById(id).disabled = !on; });
            const btn = document.getElementById('pfEditBtn');
            btn.innerHTML = on ? PF_CHECK : PF_PENCIL;
            btn.setAttribute('aria-label', on ? 'Save changes' : 'Edit profile');
        }
        function acctToggleEdit() {
            if (!currentUser) return;
            if (!profEditing) { acctMsg('profileMsg', ''); acctSetEditing(true); document.getElementById('pfFirst').focus(); }
            else acctSaveProfile();
        }
        function acctCancelEdit(silent) {
            if (!profEditing) return;
            acctSetEditing(false);
            fillProfile();
            if (!silent) acctMsg('profileMsg', '');
        }
        async function acctSaveProfile() {
            if (!currentUser || !profEditing) return false;
            const v = id => document.getElementById(id).value.trim();
            const first = v('pfFirst'), last = v('pfLast'), email = acctNormEmail(v('pfEmail')), phone = v('pfPhone');
            const dd = v('pfDD'), mm = v('pfMM'), yy = v('pfYY');
            const fail = t => (acctMsg('profileMsg', t), false);
            if (!first) return fail('Please enter your first name.');
            if (!ACCT_EMAIL_RE.test(email)) return fail('Please enter a valid email address.');
            if (phone && !acctPhoneOk(phone)) return fail('Please enter a valid contact number.');
            let birthdate = '';
            if (dd || mm || yy) {
                const d = +dd, m = +mm, y = +yy, dt = new Date(y, m - 1, d);
                if (!/^\d{1,2}$/.test(dd) || !/^\d{1,2}$/.test(mm) || !/^\d{4}$/.test(yy) || y < 1900 ||
                    dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return fail('Please choose the date, month and year of your birthdate or leave all three empty.');
                if (dt > new Date()) return fail('Birthdate cannot be in the future.');
                birthdate = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            }
            const payload = { name: (first + ' ' + last).trim(), firstName: first, lastName: last, email, phone, birthdate, gender: profGenderDraft };
            acctMsg('profileMsg', ''); acctBusy('pfSaveBtn', true, 'Saving...');
            const r = await acctApi('profile', payload);
            acctBusy('pfSaveBtn', false);
            const key = acctKey(currentUser);
            if (r.ok && r._json) {
                currentUser = Object.assign({}, currentUser, payload, r.user || {}, { __k: key });
                try { localStorage.removeItem(ACCT_LOCAL_PREFIX + key); } catch (e) {}
            } else if (acctIsDuplicate(r)) {
                return fail('This email is already used by another account. Please use a different email address.');
            } else if (r.ok || r.status === 404 || r.status === 405) {
                // The server has no profile route yet: keep the changes on this device.
                // The login email lives on the server, so it cannot be changed from here.
                if (email !== acctNormEmail(currentUser.email)) return fail('Your email cannot be changed right now. Please contact us at newria.lk@gmail.com.');
                currentUser = Object.assign({}, currentUser, payload, { __k: key });
                try { localStorage.setItem(ACCT_LOCAL_PREFIX + key, JSON.stringify(payload)); } catch (e) {}
            } else return fail(r.error || 'Could not save your details. Please try again.');
            acctSetEditing(false);
            renderAccountState();
            acctMsg('profileMsg', 'Your details have been saved.', 'ok');
            return true;
        }
        function renderAccountState() {
            const dot = document.getElementById('acctDot');
            const btn = document.getElementById('profileBtn');
            const hav = document.getElementById('hdrAvatar');
            if (currentUser) { currentUser = acctMergeLocal(currentUser); nwWho(currentUser.id || currentUser.email); }
            const g = currentUser ? acctAvatarG(currentUser) : '';
            let ini = '';
            if (currentUser && !g) { const nn = acctNames(currentUser); ini = (nn.last ? nn.first.charAt(0) + nn.last.charAt(0) : nn.first.slice(0, 2)).toUpperCase(); }
            if (g) document.body.dataset.g = g; else delete document.body.dataset.g;
            if (btn) { btn.classList.toggle('has-avatar', !!g || !!ini); btn.classList.toggle('has-initials', !g && !!ini); if (g) btn.dataset.g = g; else delete btn.dataset.g; }
            if (hav) { if (g) hav.innerHTML = avatarSVG(g); else hav.textContent = ini; }
            if (dot) dot.classList.toggle('hidden', !currentUser || !!g || !!ini);
            if (currentUser && !profEditing) fillProfile();
            /* owner and staff accounts see the admin dashboard instead of the customer cards */
            document.body.classList.toggle('nw-admin', !!(currentUser && currentUser.isAdmin));
        }
        function openAccount() {
            if (currentUser) { renderAccountState(); showPage('account-profile'); }
            else {
                try {
                    const saved = localStorage.getItem(ACCT_EMAIL_KEY);
                    if (saved && !document.getElementById('loginEmail').value) {
                        document.getElementById('loginEmail').value = saved;
                        document.getElementById('loginRemember').checked = true;
                    }
                } catch (e) {}
                showPage('account-login');
            }
        }
        // Newria AI keeps a separate friendship and chat history for each account (js/nw-ai-script.js)
        function nwWho(id) { window.__nwWho = String(id || ''); if (window.NewriaCat && NewriaCat.who) NewriaCat.who(window.__nwWho); }
        async function acctInit() {
            const r = await acctApi('me');
            currentUser = r.ok && r.user ? r.user : null;
            renderAccountState();
            if (r.ok && !r.user) nwWho('');
            // Reset link from email: /?reset=TOKEN
            const token = new URLSearchParams(location.search).get('reset');
            if (token) {
                window.__resetToken = token;
                history.replaceState(history.state, '', location.pathname);
                showPage('account-reset');
            }
        }
        async function acctLoginResend() {
            const email = acctNormEmail(document.getElementById('loginEmail').value), password = document.getElementById('loginPassword').value;
            if (!ACCT_EMAIL_RE.test(email) || !password) return acctMsg('loginMsg', 'Please enter your email and password first.');
            const r = await acctApi('login', { email, password, resend: true });
            r.error ? acctMsg('loginMsg', r.error) : acctMsg('loginMsg', r.info || 'We sent you a new code. Please check your email.', 'ok');
        }
        async function acctLogin(e) {
            e.preventDefault();
            const email = acctNormEmail(document.getElementById('loginEmail').value);
            const password = document.getElementById('loginPassword').value;
            const remember = document.getElementById('loginRemember').checked;
            if (!ACCT_EMAIL_RE.test(email)) return acctMsg('loginMsg', 'Please enter a valid email address.'), false;
            if (!password) return acctMsg('loginMsg', 'Please enter your password.'), false;
            const codeWrap = document.getElementById('loginCodeWrap'), codeEl = document.getElementById('loginCode');
            const code = codeWrap.hidden ? '' : codeEl.value.replace(/\D/g, '');
            if (!codeWrap.hidden && code.length !== 6) return acctMsg('loginMsg', 'Please enter the 6 digit code from your email.'), false;
            acctMsg('loginMsg', ''); acctBusy('loginBtn', true, 'Logging in...');
            const r = await acctApi('login', code ? { email, password, remember, code } : { email, password, remember });
            acctBusy('loginBtn', false);
            /* owner and staff accounts: a sign in code is emailed each time */
            if (r.needCode) {
                codeWrap.hidden = false; setTimeout(() => codeEl.focus(), 50);
                if (r.error) return acctMsg('loginMsg', r.error), false;
                acctMsg('loginMsg', r.info || 'We emailed you a sign in code.', 'ok'); return false;
            }
            if (!r.ok) return acctMsg('loginMsg', r.error), false;
            codeWrap.hidden = true; codeEl.value = '';
            try { remember ? localStorage.setItem(ACCT_EMAIL_KEY, email) : localStorage.removeItem(ACCT_EMAIL_KEY); } catch (e2) {}
            document.getElementById('loginPassword').value = '';
            acctResetPwEyes(document.getElementById('loginForm'));
            currentUser = r.user; renderAccountState();
            showPage('account-profile');
            return false;
        }
        // Emails already registered from this browser (second safety net next to the server's own check)
        function acctEmailKnown(email) {
            try { return (JSON.parse(localStorage.getItem('newria_known_emails') || '[]')).includes(email); } catch (e) { return false; }
        }
        function acctRememberEmail(email) {
            try { const l = JSON.parse(localStorage.getItem('newria_known_emails') || '[]'); if (!l.includes(email)) { l.push(email); localStorage.setItem('newria_known_emails', JSON.stringify(l)); } } catch (e) {}
        }
        function regBuildDob() {
            const dd = document.getElementById('regDD'), mm = document.getElementById('regMM'), yy = document.getElementById('regYY');
            if (!dd || dd.options.length > 1) return;
            const p2 = n => String(n).padStart(2, '0');
            const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            for (let d = 1; d <= 31; d++) dd.add(new Option(p2(d), p2(d)));
            months.forEach((m, i) => mm.add(new Option(m, p2(i + 1))));
            for (let y = new Date().getFullYear(); y >= 1920; y--) yy.add(new Option(String(y), String(y)));
        }
        window.addEventListener('DOMContentLoaded', regBuildDob);
        async function acctRegister(e) {
            e.preventDefault();
            if (document.getElementById('registerForm').classList.contains('reg-step2')) return acctRegVerify(), false;
            const name = document.getElementById('regName').value.trim();
            const email = acctNormEmail(document.getElementById('regEmail').value);
            const phone = document.getElementById('regPhone').value.trim();
            const pw = document.getElementById('regPassword').value;
            const pw2 = document.getElementById('regPassword2').value;
            const remember = document.getElementById('regRemember').checked;
            const rdd = document.getElementById('regDD').value, rmm = document.getElementById('regMM').value, ryy = document.getElementById('regYY').value;
            let birthdate = '';
            if (rdd || rmm || ryy) {
                if (!rdd || !rmm || !ryy) return acctMsg('registerMsg', 'Please choose the date, month and year of your birthdate or leave all three empty.'), false;
                const bd = new Date(+ryy, +rmm - 1, +rdd);
                if (bd.getFullYear() !== +ryy || bd.getMonth() !== +rmm - 1 || bd.getDate() !== +rdd) return acctMsg('registerMsg', 'Please enter a valid birthdate.'), false;
                if (bd > new Date()) return acctMsg('registerMsg', 'Birthdate cannot be in the future.'), false;
                birthdate = ryy + '-' + rmm + '-' + rdd;
            }
            const gender = document.getElementById('regGender').value;
            if (name.length < 2) return acctMsg('registerMsg', 'Please enter your full name.'), false;
            if (!ACCT_EMAIL_RE.test(email)) return acctMsg('registerMsg', 'Please enter a valid email address.'), false;
            if (phone && !acctPhoneOk(phone)) return acctMsg('registerMsg', 'Please enter a valid contact number.'), false;
            if (pw.length < 8) return acctMsg('registerMsg', 'Password must be at least 8 characters.'), false;
            if (pw !== pw2) return acctMsg('registerMsg', 'The two passwords do not match.'), false;
            acctMsg('registerMsg', ''); acctBusy('registerBtn', true, 'Sending code...');
            const p = { name, email, phone, birthdate, gender, password: pw, remember };
            const c = await acctApi('register-code', { email, name });
            acctBusy('registerBtn', false);
            if (acctIsDuplicate(c)) return acctMsg('registerMsg', 'Email address already exists'), false;
            if (c.status === 404) return acctRegCreate(p, ''), false;      // server without email codes yet: create straight away
            if (!c.ok) return acctMsg('registerMsg', c.error), false;
            regPending = p;
            acctRegShowCode(email);
            return false;
        }
        // ---------- Email verification code (step 2 of creating an account) ----------
        function regOtpDraw() {
            const ci = document.getElementById('regCode'); if (!ci) return;
            const v = ci.value, focused = document.activeElement === ci;
            ci.parentNode.querySelectorAll('i').forEach((b, i) => { b.textContent = v[i] || ''; b.classList.toggle('on', focused && i === Math.min(v.length, 5)); });
        }
        let regPending = null;
        function acctRegShowCode(email) {
            const f = document.getElementById('registerForm');
            f.classList.add('reg-step2');
            document.getElementById('regCodeBox').hidden = false;
            document.getElementById('regCodeTxt').textContent = 'We sent a 6 digit code to ' + email + '. Enter it below to finish creating your account. If you cannot see it, check your Spam or Promotions folder.';
            const ci = document.getElementById('regCode'); ci.value = ''; regOtpDraw();
            acctMsg('registerMsg', '');
            setTimeout(() => { try { ci.focus(); } catch (e) {} }, 50);
        }
        function acctRegBack() {
            regPending = null;
            document.getElementById('registerForm').classList.remove('reg-step2');
            document.getElementById('regCodeBox').hidden = true;
            acctMsg('registerMsg', '');
        }
        async function acctRegResend() {
            if (!regPending) return acctRegBack();
            acctBusy('regResendBtn', true, 'Sending...');
            const c = await acctApi('register-code', { email: regPending.email, name: regPending.name });
            acctBusy('regResendBtn', false);
            if (acctIsDuplicate(c)) return acctMsg('registerMsg', 'Email address already exists');
            if (!c.ok) return acctMsg('registerMsg', c.error);
            document.getElementById('regCode').value = ''; regOtpDraw();
            acctMsg('registerMsg', 'A new code has been sent to ' + regPending.email + '.', 'ok');
        }
        async function acctRegVerify() {
            if (!regPending) return acctRegBack();
            const code = document.getElementById('regCode').value.replace(/\D/g, '');
            if (code.length !== 6) return acctMsg('registerMsg', 'Please enter the 6 digit code from the email.');
            acctMsg('registerMsg', '');
            return acctRegCreate(regPending, code);
        }
        async function acctRegCreate(p, code) {
            const { name, email, phone, birthdate, gender, remember } = p;
            const btn = code ? 'regVerifyBtn' : 'registerBtn';
            acctBusy(btn, true, 'Creating account...');
            const r = await acctApi('register', { name, email, phone, birthdate, gender, password: p.password, remember, code });
            acctBusy(btn, false);
            if (acctIsDuplicate(r)) return acctMsg('registerMsg', 'Email address already exists'), false;
            if (!r.ok) return acctMsg('registerMsg', r.error), false;
            regPending = null;
            document.getElementById('registerForm').classList.remove('reg-step2');
            document.getElementById('regCodeBox').hidden = true;
            acctRememberEmail(email);
            try { remember ? localStorage.setItem(ACCT_EMAIL_KEY, email) : localStorage.removeItem(ACCT_EMAIL_KEY); } catch (e2) {}
            document.getElementById('registerForm').reset(); acctResetPwEyes(document.getElementById('registerForm'));
            currentUser = r.user;
            // If the server did not store the optional details, keep them on this device (same fallback as the profile page)
            if ((birthdate && !currentUser.birthdate && !currentUser.birthDate && !currentUser.dob) || (gender && !currentUser.gender)) {
                const extra = {}; if (birthdate) extra.birthdate = birthdate; if (gender) extra.gender = gender;
                currentUser = Object.assign({}, currentUser, extra);
                try { localStorage.setItem(ACCT_LOCAL_PREFIX + acctKey(currentUser), JSON.stringify(extra)); } catch (e3) {}
            }
            renderAccountState();
            showPage('account-profile');
            acctMsg('profileMsg', 'Your account has been created. Welcome, ' + (r.user.name || '').split(' ')[0] + '!', 'ok');
            return false;
        }
        // ---------- Show / hide password ----------
        function acctTogglePw(btn) {
            const inp = btn.parentElement.querySelector('input'); if (!inp) return;
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            btn.setAttribute('aria-pressed', String(show));
            btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        }
        function acctResetPwEyes(root) {
            root.querySelectorAll('.pw-wrap').forEach(w => {
                const i = w.querySelector('input'), b = w.querySelector('.pw-eye');
                if (i) i.type = 'password';
                if (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Show password'); }
            });
        }
        // ---------- Change password / forgot password (customer profile) ----------
        function pwMsg(text, kind) {
            const el = document.getElementById('pwMsg'); if (!el) return;
            el.textContent = text || '';
            el.className = 'pf-pw-msg' + (text ? ' show ' + (kind || 'err') : '');
        }
        function acctTogglePwForm(force) {
            const box = document.getElementById('pfPw');
            const open = typeof force === 'boolean' ? force : !box.classList.contains('open');
            box.classList.toggle('open', open);
            document.getElementById('pfPwToggle').textContent = open ? 'Close' : 'Change';
            if (!open) {
                ['pwCurrent', 'pwNew', 'pwNew2'].forEach(id => { document.getElementById(id).value = ''; });
                acctResetPwEyes(box); pwMsg('');
            }
        }
        async function acctChangePassword() {
            if (!currentUser) return;
            const cur = document.getElementById('pwCurrent').value;
            const nw = document.getElementById('pwNew').value;
            const nw2 = document.getElementById('pwNew2').value;
            if (!cur) return pwMsg('Please enter your current password.');
            if (nw.length < 8) return pwMsg('New password must be at least 8 characters.');
            if (nw !== nw2) return pwMsg('The new passwords do not match.');
            if (nw === cur) return pwMsg('Your new password must be different from your current password.');
            pwMsg(''); acctBusy('pwSaveBtn', true, 'Updating...');
            const r = await acctApi('change-password', { currentPassword: cur, newPassword: nw, current_password: cur, new_password: nw });
            acctBusy('pwSaveBtn', false);
            if (r.status === 404 || r.status === 405) return pwMsg('Changing the password is not available yet. Please use "Forgot password?" below to reset it by email.');
            if (!r.ok) return pwMsg(r.error);
            acctTogglePwForm(false);
            acctMsg('profileMsg', 'Your password has been changed.', 'ok');
            window.scrollTo(0, 0);
            return true;
        }
        // Always sends the reset link to the email address this account was created with
        async function acctProfileForgot() {
            if (!currentUser) return;
            const email = acctNormEmail(currentUser.email);
            if (!ACCT_EMAIL_RE.test(email)) return pwMsg('We could not find the email address of this account.');
            pwMsg(''); acctBusy('pwForgotBtn', true, 'Sending...');
            const r = await acctApi('forgot-password', { email });
            acctBusy('pwForgotBtn', false);
            if (!r.ok) return pwMsg(r.error);
            pwMsg('A password reset link has been sent to ' + email + '. Check your inbox. The link is valid for 1 hour.', 'ok');
        }
        async function acctForgot(e) {
            e.preventDefault();
            const email = acctNormEmail(document.getElementById('forgotEmail').value);
            if (!ACCT_EMAIL_RE.test(email)) return acctMsg('forgotMsg', 'Please enter a valid email address.'), false;
            acctMsg('forgotMsg', ''); acctBusy('forgotBtn', true, 'Sending...');
            const r = await acctApi('forgot-password', { email });
            acctBusy('forgotBtn', false);
            if (!r.ok) return acctMsg('forgotMsg', r.error), false;
            acctMsg('forgotMsg', 'A password reset link has been sent to ' + email + '. Please check your inbox. This link is valid for 1 hour.', 'ok');
            return false;
        }
        async function acctReset(e) {
            e.preventDefault();
            const pw = document.getElementById('resetPassword').value;
            const pw2 = document.getElementById('resetPassword2').value;
            if (pw.length < 8) return acctMsg('resetMsg', 'Password must be at least 8 characters.'), false;
            if (pw !== pw2) return acctMsg('resetMsg', 'The two passwords do not match.'), false;
            if (!window.__resetToken) return acctMsg('resetMsg', 'This reset link is invalid. Please request a new one.'), false;
            acctMsg('resetMsg', ''); acctBusy('resetBtn', true, 'Saving...');
            const r = await acctApi('reset-password', { token: window.__resetToken, password: pw });
            acctBusy('resetBtn', false);
            if (!r.ok) return acctMsg('resetMsg', r.error), false;
            window.__resetToken = null;
            document.getElementById('resetForm').reset();
            showPage('account-login');
            acctMsg('loginMsg', 'Your password has been changed. Please log in with your new password.', 'ok');
            return false;
        }
        async function acctLogout() {
            await acctApi('logout', {});
            acctSetEditing(false); acctMsg('profileMsg', ''); acctTogglePwForm(false);
            currentUser = null; renderAccountState(); nwWho('');
            showPage('home');
        }
        window.addEventListener('DOMContentLoaded', () => { pfBuildDob(); pfMarkEmpty(); acctSetEditing(false); acctInit(); });

        // ========== NAVIGATION ==========
        // The browser's own history is used, so the browser Back / Forward buttons, the trackpad two-finger swipe,
        // the mouse side buttons and the phone's edge swipe all move between pages of the shop.
        let pageHistory = ['home'];
        let forwardStack = [];
        let navIdx = 0, navPages = ['home'], histPending = false, navCb = null;
        // each results / product view is its own history step, and Back / Forward return to the same scroll position
        const searchViews = {}, scrollAt = {}, topAt = {};
        let freshView = null, shownView = null;
        let backTo = false;
        /* rows settle for a moment after a list is shown again: the same product stays at the same height until then, or until the customer moves */
        let holdT = 0;
        ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(t => window.addEventListener(t, () => clearTimeout(holdT), { passive: true, capture: true }));
        function holdSpot(i, t, ms) {
            clearTimeout(holdT); const end = Date.now() + ms;
            (function go() { holdT = setTimeout(() => { if (navIdx !== i) return; toCard(t); if (Date.now() < end) go(); }, 60); })();
        }
        function restoreScroll(i) {
            const y = scrollAt[i] || 0, t = topAt[i], go = () => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: 'instant' }); if (t) toCard(t); };
            go(); requestAnimationFrame(go);
            if (t) holdSpot(i, t, 900);
        }
        try {
            const st0 = history.state;
            if (st0 && st0.nw && st0.i > 0) navIdx = st0.i;
            navPages = []; navPages[navIdx] = 'home';
            history.replaceState({ nw: 1, page: 'home', i: navIdx }, '', location.href);
            if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        } catch (e) {}

        // Removes any half-finished swipe movement from every page (a page can never stay shifted / faded)
        function clearSwipeStyles() {
            if (window.__nwClearPeek) window.__nwClearPeek();
            document.querySelectorAll('.page.nw-peek').forEach(p => { p.classList.remove('nw-peek'); p.style.top = ''; });
            document.querySelectorAll('.page').forEach(p => {
                if (p.classList.contains('swiping') || p.style.transform || p.style.opacity || p.style.transition || p.style.animation) {
                    p.classList.remove('swiping');
                    p.style.transition = p.style.transform = p.style.opacity = p.style.animation = '';
                }
            });
        }
        function showPage(id, addToHistory = true) {
            const fresh = id === 'search-results-page' ? freshView : null;
            freshView = null;
            if (addToHistory) { scrollAt[navIdx] = fresh ? fresh.y : window.scrollY; topAt[navIdx] = fresh ? fresh.top : topCard(); }
            clearSwipeStyles();
            const page = document.getElementById(id);
            document.querySelectorAll('.page.active').forEach(p => p.classList.remove('active'));
            if (page) page.classList.add('active');
            if (!backTo) window.scrollTo(0, 0);   /* going back goes straight to the saved spot */
            backTo = false;
            applyTheme(id);

            if (addToHistory) {
                const newView = fresh && (!searchViews[navIdx] || searchViews[navIdx].key !== fresh.key);
                if (navPages[navIdx] !== id || newView) {
                    navIdx++;
                    navPages.length = navIdx;   // a new step forgets the old "forward" pages
                    navPages[navIdx] = id;
                    try { history.pushState({ nw: 1, page: id, i: navIdx }, '', location.href); } catch (e) {}
                }
            } else if (id !== navPages[navIdx]) {
                navPages[navIdx] = id;
                try { history.replaceState({ nw: 1, page: id, i: navIdx }, '', location.href); } catch (e) {}
            }

            if (id === 'search-results-page') {
                if (fresh) searchViews[navIdx] = shownView = fresh;
                else if (searchViews[navIdx] && searchViews[navIdx] !== shownView) fillSearch(searchViews[navIdx]);
            }

            document.body.classList.toggle('checkout-mode', /^(checkout-|order-)/.test(id));
            document.body.classList.toggle('hide-about', id === 'order-confirmation');
            document.body.classList.toggle('on-home', id === 'home');
            // The cart is only kept in memory, so on checkout pages policy links open in a new tab and the order is never lost.
            const inCheckout = /^checkout-/.test(id);
            document.querySelectorAll('.policy-links a').forEach(a => {
                if (inCheckout) { a.target = '_blank'; a.rel = 'noopener'; }
                else { a.removeAttribute('target'); a.removeAttribute('rel'); }
            });
            if (id !== 'account-profile' && typeof profEditing !== 'undefined' && profEditing) acctCancelEdit(true);
            if (/^checkout-/.test(id)) checkWelcome();
            if (id === 'checkout-details') renderCheckoutDetails();
            if (id === 'checkout-payment') renderCheckoutPayment();
            if (id === 'order-confirmation') renderConfirmation();

            if (id === 'cart-page') {
                renderCart();
            }
            if (id === 'learn-page') idlePreloadLearn();
        }

        let skipPops = 0;
        /* The place the customer is at is remembered in this tab. If the phone drops the page to free memory, or they come back from
           another page, the same page opens again at the same spot instead of the home page. */
        const PLACE = 'nw_place';
        /* the product at the top of the screen: the place is found by it, because heights can differ a little when a list is opened again */
        function topCard() {
            const pg = document.querySelector('.page.active'); if (!pg || window.scrollY < 40) return null;
            for (const y of [120, 220, 340, 460]) for (const x of [.25, .5, .75]) { const n = document.elementFromPoint(innerWidth * x, y), c = n && n.closest('.page.active .product-display-card'); if (c) return [c.dataset.id, Math.round(c.getBoundingClientRect().top)]; }
            return null;
        }
        function toCard(t) {
            const pg = document.querySelector('.page.active'), c = t && pg && [...pg.querySelectorAll('.product-display-card')].find(x => x.dataset.id === t[0] && x.offsetHeight); if (!c) return false;
            const off = c.getBoundingClientRect().top - t[1]; if (Math.abs(off) > 1) window.scrollBy({ top: off, left: 0, behavior: 'instant' });
            return true;
        }
        function savePlace() {
            try {
                scrollAt[navIdx] = window.scrollY;
                const ns = {}; document.querySelectorAll('.page.nw-win').forEach(p => { if (p.__n > 40) ns[p.id] = p.__n; });
                const views = {}; for (let i = Math.max(0, navIdx - 8); i < navPages.length; i++) { const v = searchViews[i]; if (v && v.entries.length <= 400) views[i] = { title: v.title, sub: v.sub, key: v.key, more: v.moreBrand ? v.moreBrand.key : '', ids: v.entries.map(e => searchProducts.indexOf(e)), n: v === shownView ? (document.getElementById('searchResultsList').__n || 0) : v.n || 0 }; }
                sessionStorage.setItem(PLACE, JSON.stringify({ t: Date.now(), i: navIdx, pages: navPages, at: scrollAt, tops: topAt, ns, views, top: topCard() }));
            } catch (e) {}
        }
        let placeT = 0;
        window.addEventListener('scroll', () => { clearTimeout(placeT); placeT = setTimeout(savePlace, 400); }, { passive: true });
        window.addEventListener('pagehide', savePlace);
        document.addEventListener('visibilitychange', () => { if (document.hidden) savePlace(); });
        function findPlace() {
            try {
                const nav = performance.getEntriesByType('navigation')[0], p = JSON.parse(sessionStorage.getItem(PLACE) || 'null');
                if (!nav || !/reload|back_forward/.test(nav.type) || !p || Date.now() - p.t > 45 * 60e3 || p.i !== navIdx || location.search || location.hash.length > 1 || sessionStorage.getItem('nw_see') || sessionStorage.getItem('nwEditor')) return;
                const id = p.pages[p.i];
                Object.keys(p.views || {}).forEach(k => { const v = p.views[k], entries = v.ids.map(x => searchProducts[x]); if (entries.every(Boolean)) searchViews[k] = { title: v.title, sub: v.sub, key: v.key, moreBrand: v.more ? searchBrands.get(v.more) || null : null, entries, y: 0, n: v.n }; });
                p.pages.forEach((x, k) => { if (x) navPages[k] = x; }); Object.assign(scrollAt, p.at); Object.assign(topAt, p.tops);
                Object.keys(p.ns || {}).forEach(k => { const g = document.getElementById(k); if (g) g.__n = p.ns[k]; });
                if (!id || id === 'home' && !p.at[p.i] || /^(account-|checkout-|order-)/.test(id) || pageBlocked(id) || id === 'search-results-page' && !searchViews[p.i]) { navPages[navIdx] = 'home'; return; }
                try { history.replaceState({ nw: 1, page: id, i: navIdx }, '', location.href); } catch (e) {}
                if (id !== 'home') showPage(id, false);
                /* the products that join a moment later make the page long enough, so the spot is looked for a few times, until the customer moves */
                const y = scrollAt[p.i] || 0, t0 = Date.now(); let moved = false;
                ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(t => window.addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
                (function go() { if (moved || navIdx !== p.i) return; if (!toCard(p.top) && Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, left: 0, behavior: 'instant' }); if (Date.now() - t0 < 2500) setTimeout(go, 120); })();
            } catch (e) { console.error(e); }
        }
        window.addEventListener('DOMContentLoaded', () => setTimeout(findPlace, 0));
        function pageBlocked(id) {
            return !document.getElementById(id) || /^order-/.test(id) || (/^checkout-/.test(id) && cart.length === 0) ||
                (id === 'account-reset' && !window.__resetToken) || (id === 'account-profile' && !currentUser);
        }
        // Moves one step through the browser history. When the target page is known the page changes at once (so swipes
        // feel instant) and the browser history is moved to match; otherwise the browser's popstate event does the work.
        function histMove(delta) {
            const target = navPages[navIdx + delta];
            if (target && !pageBlocked(target)) {
                scrollAt[navIdx] = window.scrollY; topAt[navIdx] = topCard();
                navIdx += delta;
                skipPops++;
                try { history.go(delta); } catch (e) { skipPops = 0; }
                setTimeout(() => { skipPops = 0; }, 800);
                backTo = true; showPage(target, false);
                restoreScroll(navIdx);
                const cb = navCb; navCb = null; if (cb) cb();
                return;
            }
            histPending = true;
            history.go(delta);
            setTimeout(() => { if (histPending) { histPending = false; const cb = navCb; navCb = null; if (cb) cb(); } }, 500);
        }
        function goBack() {
            if (navIdx > 0) histMove(-1);
            else showPage('home', false);
        }

        // Next page the customer already visited (used by swipe left and the forward button)
        function forwardTarget() {
            const t = navPages[navIdx + 1];
            if (!t || !document.getElementById(t)) return null;
            if (/^(account-|order-)/.test(t)) return null;            // never jump into login or a finished order
            if (/^checkout-/.test(t) && cart.length === 0) return null; // nothing left to check out
            return t;
        }
        function goForward() {
            const t = forwardTarget();
            if (!t) return false;
            histMove(1);
            return true;
        }

        function resetToHome() {
            showPage('home');
        }

        // Browser Back / Forward buttons, trackpad swipes, mouse side buttons and the phone's edge swipe
        window.addEventListener('popstate', e => {
            if (skipPops > 0) { skipPops--; return; }   // a swipe already showed this page
            const st = e.state;
            let id = 'home', i = 0;
            if (st && st.nw) { id = st.page; i = st.i; }
            histPending = false;
            scrollAt[navIdx] = window.scrollY; topAt[navIdx] = topCard();
            navIdx = i;
            if (pageBlocked(id) || (id === 'search-results-page' && !searchViews[i])) {
                id = (/^checkout-/.test(id) && cart.length === 0) ? 'cart-page' : 'home';
                try { history.replaceState({ nw: 1, page: id, i: navIdx }, '', location.href); } catch (err) {}
            }
            navPages[navIdx] = id;
            backTo = true; showPage(id, false);
            restoreScroll(i);
            const cb = navCb; navCb = null; if (cb) cb();
        });


        // ========== SIZE OPTIONS ==========
        // Every product shows its volume as a chip in the Volume spot. Products listed here sell in more than one size
        // (checked against brand and retailer listings). Anything not listed is sold in one size, shown as a single chip.
        // 'prices' = exact price for a size (LKR). Other sizes get an ESTIMATED price: replace with real prices here.
        const SIZE_OPTIONS = {
            'rhode|glazing milk ceramide facial essence': { sizes: ['50ml', '65ml', '124ml'], prices: { '50ml': 14890, '65ml': 15690, '124ml': 17901 } },
            'rare beauty|soft pinch liquid blush': { sizes: ['7.5 ml​', '7.5 ml​​', '7.5 ml​​​', '3.2 ml mini​', '3.2 ml mini​​', '3.2 ml mini​​​'], prices: { '7.5 ml​': 16821, '7.5 ml​​': 18690, '7.5 ml​​​': 14841, '3.2 ml mini​': 13690, '3.2 ml mini​​': 12490, '3.2 ml mini​​​': 10341 } },
            'rare beauty|soft pinch tinted lip oil': { sizes: ['3 ml​'], prices: { '3 ml​': 13491 } },
            'rhode|peptide lip tint': { sizes: ['10 ml​'], prices: { '10 ml​': 13041 } },
            'rhode|pocket blush': { sizes: ['5.3 g​'], prices: { '5.3 g​': 15021 } },
            'beauty of joseon|dynasty cream': { sizes: ['50ml', '100ml'], prices: { '50ml': 6200 } },
            'beauty of joseon|green plum refreshing cleanser': { sizes: ['100ml', '200ml'] },
            'cosrx|advanced snail 96 mucin power essence': { sizes: ['25ml', '100ml'] },
            'cosrx|advanced snail 92 all in one cream': { sizes: ['20g', '50g', '100g', '200g'] },
            'cosrx|low ph good morning gel cleanser': { sizes: ['50ml', '150ml'] },
            'skin1004|madagascar centella ampoule': { sizes: ['30ml', '55ml', '100ml'] },
            'skin1004|madagascar centella poremizing fresh ampoule': { sizes: ['30ml', '50ml', '100ml'] },
            'skin1004|madagascar centella light cleansing oil': { sizes: ['30ml', '200ml'] },
            'skin1004|madagascar centella ampoule foam': { sizes: ['20ml', '125ml'] },
            'skin1004|madagascar centella soothing cream': { sizes: ['30ml', '75ml'] },
            'skin1004|madagascar centella hyalu-cica sleeping pack': { sizes: ['30ml', '100ml'] },
            'anua|heartleaf 77 soothing toner': { sizes: ['40ml', '250ml', '500ml'] },
            'anua|heartleaf pore control cleansing oil': { sizes: ['20ml', '200ml'] },
            'anua|3 ceramide panthenol moisture barrier cream': { sizes: ['50ml', '100ml'] },
            'dr. althea|345 relief cream': { sizes: ['15ml', '50ml'] },
            'dr. althea|345 relief cream mist': { sizes: ['60ml', '100ml'] },
            'dr. jart+|ceramidin skin barrier moisturizing cream': { sizes: ['50ml', '75ml'] },
            'laneige|cream skin cerapeptide toner & moisturizer': { sizes: ['15ml', '50ml', '170ml'] },
            'laneige|lip sleeping mask': { sizes: ['3g', '20g'] },
            'laneige|water sleeping mask': { sizes: ['10ml', '70ml'] },
            'laneige|water bank blue hyaluronic cream moisturizer': { sizes: ['10ml', '20ml', '50ml'] },
            'anua|niacinamide 10% + txa 4% serum': { sizes: ['10ml', '30ml'] },
            'cosrx|full fit propolis light ampoule': { sizes: ['10ml', '30ml'] },
            'beauty of joseon|relief sun aqua-fresh: rice + b5 spf 50+': { sizes: ['10ml', '50ml'] },
            'beauty of joseon|revive eye serum: ginseng + retinal': { sizes: ['10ml', '30ml'] },
            'beauty of joseon|glow serum: propolis + niacinamide': { sizes: ['10ml', '30ml', '60ml'] },
            'beauty of joseon|relief sun: rice + probiotics spf 50+': { sizes: ['10ml', '30ml', '50ml'] }
        };
        if (window.nwAliasSizes) nwAliasSizes(SIZE_OPTIONS);
        const volNum = v => parseFloat(v);
        function sizeKey(card) { return (card.dataset.brand + '|' + card.dataset.name).replace(/&amp;/g, '&').toLowerCase(); }
        function sizePrice(card, opt, base, vol) {
            if (opt && opt.prices && opt.prices[vol]) return opt.prices[vol];
            const p0 = parseInt(card.dataset.basePrice, 10);
            if (vol === base) return p0;
            return Math.round(p0 * Math.pow(volNum(vol) / volNum(base), 0.7) / 50) * 50;
        }
        function setCardSize(card, vol) {
            const opt = SIZE_OPTIONS[sizeKey(card)];
            const base = card.dataset.baseVol;
            const price = sizePrice(card, opt, base, vol);
            card.dataset.vol = vol; card.dataset.price = price;
            if (NWCard.isLean(card)) return;
            const tag = card.querySelector('.price-tag'); if (tag) tag.textContent = price.toLocaleString('en-US');
            card.querySelectorAll('.size-chip').forEach(c => c.classList.toggle('active', c.dataset.vol === vol));
        }
        (function initSizes() {
            NWCard.each(card => {
                if (NW_MK[card.dataset.id]) return;
                const item = [...card.querySelectorAll('.meta-item')].find(m => m.querySelector('span') && m.querySelector('span').textContent.trim() === 'Volume');
                if (!item) return;
                const strong = item.querySelector('strong');
                const listed = strong.textContent.trim();
                const opt = SIZE_OPTIONS[sizeKey(card)];
                const sizes = opt ? opt.sizes : [listed];
                if (!card.dataset.basePrice) card.dataset.basePrice = card.dataset.price;
                card.dataset.baseVol = listed;
                if (sizes.indexOf(listed) === -1) sizes.unshift(listed);
                const wrap = document.createElement('div');
                wrap.className = 'vol-chips';
                wrap.innerHTML = sizes.map(v => '<button type="button" class="size-chip" data-vol="' + v + '">' + v + '</button>').join('');
                strong.replaceWith(wrap);
                setCardSize(card, listed);
            }, card => {   /* a card not built yet: only its size and price */
                if (NW_MK[card.dataset.id]) return;
                const listed = NWCard.words(card.dataset.id).vol;
                if (!listed) return;
                card.dataset.basePrice = card.dataset.price;
                card.dataset.baseVol = listed;
                setCardSize(card, listed);
            });
            document.addEventListener('click', function (e) {
                const chip = e.target.closest && e.target.closest('.size-chip');
                if (!chip) return;
                setCardSize(chip.closest('.product-display-card'), chip.dataset.vol);
            });
        })();

        // ========== SHADE OPTIONS ==========
        // Makeup products sold in several colours show a Shade row under Volume. Shade names are the brands' own;
        // the swatch colours are on-screen approximations. Single colour items (black liners, mascaras) have no row.
        // Products that come in one colour only: the shade is shown (not selectable).
        const SINGLE_SHADE = {
            'mac|retro matte lipstick ruby woo': ['Ruby Woo', '#B3141E'],
            'mac|liquidlast 24-hour waterproof liner': ['Black', '#141414'],
            'huda beauty|life liner': ['Black', '#141414'],
            'peripera|ink thin brush liner': ['Black', '#141414'],
            'e.l.f. cosmetics|h2o proof eyeliner pen': ['Black', '#141414'],
            'laneige|edge defining eyeliner': ['Black', '#141414'],
            'mac|stack mascara': ['Black', '#141414'],
            'huda beauty|legit lashes mascara': ['Black', '#141414'],
            'peripera|ink all black cara': ['Black', '#141414'],
            'e.l.f. cosmetics|lash it loud mascara': ['Black', '#141414'],
            'rom&nd|han all fix mascara': ['Black', '#141414'],
            'laneige|neo essential blurring finish powder': ['Translucent', '#F1E7DC'],
            'rom&nd|better than palette': ['Better Than Palette (8 shades)', 'linear-gradient(135deg,#F2D9D0,#D9A08E,#B26F68,#6E3E42)'],
            'huda beauty|the new nude eyeshadow palette': ['The New Nude (18 shades)', 'linear-gradient(135deg,#F3DCC9,#D9A98A,#A8705B,#6B4034)'],
            'huda beauty|rose gold palette remastered': ['Rose Gold Remastered (18 shades)', 'linear-gradient(135deg,#F4D7CF,#D99A8A,#B7677A,#7A3F48)'],
            'mac|amber times nine eyeshadow palette': ['Amber Times Nine (9 shades)', 'linear-gradient(135deg,#E8C28A,#C98A4B,#9A5A2E,#5E3320)'],
            'e.l.f. cosmetics|bite-size eyeshadow rose water': ['Rose Water (4 shades)', 'linear-gradient(135deg,#F5DCDD,#E3AEB6,#C98593,#8E5560)']
        };
        const SHADE_OPTIONS = {"laneige|neo cushion": [["13N1 Ivory", "#F2D6C2"], ["17C1 Cool Vanilla", "#EDCDB8"], ["21C1 Cool Beige", "#E6BC9C"], ["21N1 Beige", "#E0B48C"], ["23N1 Sand", "#D3A079"], ["25N1 Tan", "#C28B60"]], "laneige|neo cushion glow": [["13N1 Ivory", "#F2D6C2"], ["21N1 Beige", "#E0B48C"], ["23N1 Sand", "#D3A079"], ["25N1 Tan", "#C28B60"], ["31N1 Brown", "#A86F49"]], "huda beauty|faux filter luminous matte foundation": [["Fair", "#F3D9C6"], ["Light", "#EBC8A8"], ["Light Medium", "#DDB38C"], ["Medium", "#CC9A72"], ["Tan", "#B7825A"], ["Deep", "#8F5C3C"], ["Rich", "#6B4029"]], "mac|studio fix fluid spf 15": [["NC15", "#EFCFB4"], ["NC20", "#E7C2A0"], ["NW20", "#E2BA98"], ["NC25", "#DDB28A"], ["NC30", "#D0A07A"], ["NW30", "#C9996F"], ["NC37", "#B98560"], ["NC42", "#A87350"], ["NC45", "#946045"], ["NC50", "#6F4331"]], "e.l.f. cosmetics|flawless finish foundation": [["Fair", "#F2D8C4"], ["Light", "#E8C6A8"], ["Medium", "#D3A47C"], ["Tan", "#BC8962"], ["Deep", "#8C5C3E"]], "e.l.f. cosmetics|halo glow liquid filter": [["1 Fair", "#F4DCC8"], ["2 Fair/Light", "#EDCFB6"], ["3 Light", "#E6C3A4"], ["4 Light/Medium", "#DCB38E"], ["5 Medium", "#CDA07A"], ["6 Medium/Tan", "#BC8B66"], ["7 Tan", "#A8775A"], ["8 Tan/Deep", "#8D5F44"], ["9 Deep", "#6E4531"]], "peripera|filter fit milk tone up cushion": [["Ivory", "#F1D9C8"], ["Natural Beige", "#E4BF9F"], ["Sand Beige", "#D2A57E"]], "mac|lustreglass lipstick": [["Syrup", "#B9507F"], ["Spice It Up!", "#8B4A3F"], ["Thanks, It's M·A·C!", "#B98580"], ["Hug Me", "#C4757B"], ["Posh Pit", "#C47A6C"], ["Beam There, Done That", "#B5527B"], ["Business Casual", "#C77D75"], ["Uncensored", "#5A3A35"]], "mac|lipglass": [["Love Child", "#7A4658"], ["Baby's a Vamp", "#8B2540"], ["Spite", "#7B5058"], ["Explicit", "#9A6A4A"], ["Lustrewhite", "#F1E3E3"]], "huda beauty|power bullet matte lipstick": [["Ladies Night", "#7E1F2E"], ["Wedding Day", "#C98A78"], ["Graduation Day", "#B8606B"], ["Promotion Day", "#C8283C"], ["Dirty Thirty", "#8A5368"], ["Prom Night", "#D2A08C"], ["Game Night", "#7A4332"]], "rom&nd|the juicy lasting tint": [["Fig Fig", "#A5465F"], ["Jujube", "#B03A3A"], ["Cherry Bomb", "#C41E3A"], ["Pink Pumpkin", "#DD6E58"], ["Nudy Peanut", "#C07F6B"], ["Apple Brown", "#9A4A3B"], ["Mulled Peach", "#D88062"], ["Almond Rose", "#C4707A"], ["Bare Grape", "#A5617C"], ["Papaya Jam", "#E2705A"]], "rom&nd|zero velvet tint": [["Joyful", "#A8433A"], ["Persired", "#D9533A"], ["Burnt Heart", "#B9566F"], ["Witty", "#B5504F"], ["Deep Soul", "#7A3030"], ["Fizz", "#E0705F"], ["Burny Nude", "#B5705F"], ["Vintage Taupe", "#A98476"], ["Nerd Pink", "#D8708A"]], "rom&nd|blur fudge tint": [["Pomelococo", "#D49A82"], ["Musky", "#B5806E"], ["Peach Down", "#E09A84"], ["Bad Berry", "#8E3B55"]], "rom&nd|glasting melting balm": [["Coco Nude", "#C99A86"], ["Lovey Pink", "#DC8FA0"], ["Kaya Fig", "#9B5A64"], ["Kitten Peach", "#E8A184"]], "rom&nd|better than cheek": [["Nutty Nude", "#C89479"], ["Mango Chip", "#E8A267"], ["Berry Dawn", "#B5586E"], ["Ginger Night", "#B0644A"]], "peripera|ink velvet": [["Good Brick", "#B2432F"], ["Inktude Rose", "#C0707A"], ["Celeb Deep Rose", "#A5495E"], ["Well-Made Nude", "#BE8A7A"]], "peripera|ink airy velvet": [["Sold Out Red", "#C0272D"], ["Dry Rose Brown", "#A5645F"], ["Heart Grapefruit", "#E26A5E"]], "peripera|ink mood glowy tint": [["Rose In Mind", "#C95F78"], ["Pink Youth", "#E0788F"], ["Brown Heaven", "#A56A55"], ["Follow Rose", "#B9566A"]], "huda beauty|easy bake loose baking & setting powder": [["Pound Cake", "#F1E2C6"], ["Cherry Blossom", "#F0D8D0"], ["Banana Bread", "#E7D0A8"], ["Cupcake", "#EAD2C4"], ["Sugar Cookie", "#E9D5BC"]], "mac|eye brows styler": [["Lingering", "#6B5646"], ["Stud", "#4B3B31"], ["Spiked", "#2E2622"], ["Fling", "#8A6E57"], ["Taupe", "#7C6B5E"], ["Strut", "#5E4A3A"]], "huda beauty|#bombbrows microshade brow pencil": [["Blonde", "#B79A6E"], ["Light Brown", "#8D6E4F"], ["Medium Brown", "#6B5240"], ["Dark Brown", "#44342B"], ["Black", "#1F1B1A"]], "e.l.f. cosmetics|instant lift brow pencil": [["Neutral Brown", "#7B6250"], ["Taupe", "#7D6E63"], ["Ash Brown", "#675C54"], ["Auburn", "#7A4A35"], ["Deep Brown", "#43342C"]], "peripera|speedy skinny brow": [["Light Brown", "#8D6E4F"], ["Natural Brown", "#6B5240"], ["Dark Brown", "#44342B"]], "rom&nd|han all sharp brow": [["Light Brown", "#8D6E4F"], ["Natural Brown", "#6B5240"], ["Ash Brown", "#675C54"]], "laneige|glaze craze tinted lip serum": [["Sugar Glaze", "#D9B5A0"], ["Peach Glaze", "#EE9C80"], ["Cinnamon Sugar", "#C48691"], ["Chocolate Frosting", "#8A5642"], ["Strawberry Sprinkles", "#E5707F"], ["Maple Glaze", "#B8774E"], ["Raspberry Jam", "#C8304A"]], "laneige|lip glowy balm": [["Berry", "#D2607F"], ["Sweet Candy", "#EE8FB0"], ["Mango", "#F2A23C"], ["Blueberry", "#8D86C9"], ["Vanilla", "#F3E3CF"]], "laneige|lip sleeping mask": [["Berry", "#D2607F"], ["Vanilla", "#F3E3CF"], ["Sweet Candy", "#EE8FB0"], ["Peach Iced Tea", "#F2B48A"]], "e.l.f. cosmetics|lip plumping gloss": [["Petal Pressed", "#E9B3BE"], ["Mocha Twist", "#A9705E"], ["Pink Cosmo", "#E98AB0"], ["Rose", "#D9788C"], ["Chocolate Glaze", "#7A4636"], ["Mauve Lady", "#B8809A"]], "e.l.f. cosmetics|velvet matte lipstick": [["Bold Berry", "#8E2E55"], ["Flirty Flamingo", "#E56A86"]], "rom&nd|dewyful water tint": [["In Coral", "#EE7A66"], ["Salty Peach", "#F09A7E"], ["If Rose", "#D87286"], ["Chili Up", "#D2452F"], ["Taffy", "#D98A96"], ["Thulian", "#E08AA8"], ["Cherry Way", "#B8203F"], ["Berry Divine", "#A8305F"]], "rom&nd|zero matte lipstick": [["All The Jazz", "#D9633A"], ["Red Hit", "#C4262E"]], "huda beauty|silk balm": [["Bold Gold", "#E8C77A"], ["Goth Gloss", "#8E8C92"]]};
        (function initShades() {
            const shades = card => {
                if (NW_MK[card.dataset.id]) return;
                const key = sizeKey(card);
                const list = SHADE_OPTIONS[key];
                const one = SINGLE_SHADE[key];
                if (!list && !one) return;
                const vol = [...card.querySelectorAll('.meta-item')].find(m => m.querySelector('span') && m.querySelector('span').textContent.trim() === 'Volume');
                if (!vol) return;
                const item = document.createElement('div');
                item.className = 'meta-item shade-item';
                if (!list) {
                    item.innerHTML = '<span>Shade</span><div class="shade-single"><i class="shade-chip active" style="background:' + one[1] + '" aria-hidden="true"></i><div class="shade-name">' + one[0] + '</div></div>';
                    vol.after(item);
                    card.dataset.shade = one[0];
                    return;
                }
                item.innerHTML = '<span>Shade</span><div class="shade-chips">' + list.map(x =>
                    '<button type="button" class="shade-chip" data-shade="' + x[0].replace(/"/g, '&quot;') + '" title="' + x[0].replace(/"/g, '&quot;') + '" aria-label="Shade ' + x[0].replace(/"/g, '&quot;') + '" style="background:' + x[1] + '"></button>').join('') +
                    '</div><div class="shade-name"></div>';
                vol.after(item);
                setCardShade(card, list[0][0]);
            };
            NWCard.each(shades, card => { if (SHADE_OPTIONS[sizeKey(card)] || SINGLE_SHADE[sizeKey(card)]) NWCard.build(card); });
            document.addEventListener('click', function (e) {
                const chip = e.target.closest && e.target.closest('.shade-chip');
                if (!chip) return;
                setCardShade(chip.closest('.product-display-card'), chip.dataset.shade);
            });
        })();
        function setCardShade(card, shade) {
            card.dataset.shade = shade;
            card.querySelectorAll('.shade-chip').forEach(c => c.classList.toggle('active', c.dataset.shade === shade));
            const n = card.querySelector('.shade-name'); if (n) n.textContent = shade;
        }

        // ========== MAKEUP SHADES, SIZES & AVAILABILITY ==========
        // window.NW_MK[id] = [[size label, [[shade, colour, 'i' in stock | 'p' pre order | 'o' out of stock, price]]]]
        (function initMakeup() {
            const CART_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>';
            const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            const WORD = { i: '', p: 'Pre order', o: 'Out of stock' };
            const metaItem = (card, names) => [...card.querySelectorAll('.meta-item')].find(m => m.querySelector('span') && names.includes(m.querySelector('span').textContent.trim()));
            const best = list => { for (const a of 'ipo') { const i = list.findIndex(x => x[2] === a); if (i > -1) return i; } return 0; };
            function set(card, oi, si) {
                const opts = NW_MK[card.dataset.id], o = opts[oi], x = o[1][si];
                const shade = x[0], a = x[2], price = x[3];
                card.dataset.mkOpt = oi; card.dataset.price = price; card.dataset.avail = a;
                card.dataset.vol = x[5] || ((opts.length > 1 || /\d ?(ml|g)\b/.test(o[0])) ? o[0] : '');
                card.dataset.shade = shade;
                card.querySelector('.price-tag').textContent = price.toLocaleString('en-US');
                card.querySelectorAll('.mk-opt').forEach(c => c.classList.toggle('active', +c.dataset.oi === oi));
                card.querySelectorAll('.mk-shade').forEach(c => c.classList.toggle('active', +c.dataset.si === si));
                const n = card.querySelector('.shade-name'); if (n) n.textContent = shade + (a === 'i' ? '' : ' · ' + WORD[a]);
                let st = card.querySelector('.mk-status');
                if (a === 'i') { if (st) st.remove(); }
                else {
                    if (!st) { st = document.createElement('div'); card.querySelector('.price-row').before(st); }
                    st.className = 'mk-status mk-' + a; st.textContent = WORD[a];
                }
                const b = card.querySelector('.add-to-cart-btn');
                b.disabled = a === 'o';
                if (window.NewriaStockLine) window.NewriaStockLine(card);
                b.classList.remove('added');
                b.innerHTML = CART_SVG + (a === 'o' ? 'Out of stock' : a === 'p' ? 'Pre order' : 'Add');
            }
            function shadeRow(card, oi) {
                const old = card.querySelector('.shade-item'); if (old) old.remove();
                const list = NW_MK[card.dataset.id][oi][1];
                if (!list.length || !list[0][0]) return;
                const item = document.createElement('div');
                item.className = 'meta-item shade-item';
                const text = !list[0][1];   // phone models are written out, colours are swatches
                const what = text ? 'iPhone model' : 'Shade';
                item.innerHTML = '<span>' + (list.length > 1 ? what + ' (' + list.length + ')' : what) + '</span><div class="shade-chips">' + list.map((x, i) =>
                    '<button type="button" class="' + (text ? 'size-chip-mk' : 'shade-chip') + ' mk-shade mk-' + x[2] + '" data-si="' + i + '" title="' + attr(x[0] + (WORD[x[2]] ? ' · ' + WORD[x[2]] : '')) + '" aria-label="' + what + ' ' + attr(x[0] + (WORD[x[2]] ? ', ' + WORD[x[2]] : '')) + '" ' + (text ? '>' + attr(x[0].replace('iPhone ', '')) : 'style="background:' + x[1] + '">') + '</button>').join('') +
                    '</div><div class="shade-name"></div>';
                card.querySelector('.meta-grid').appendChild(item);
            }
            NWCard.each(card => {
                const opts = NW_MK[card.dataset.id]; if (!opts) return;
                const item = metaItem(card, ['Volume', 'Version', 'Pack', 'Colour']);
                if (item) {
                    const wrap = document.createElement('div'); wrap.className = 'vol-chips';
                    wrap.innerHTML = opts.map((o, i) => '<button type="button" class="size-chip-mk mk-opt" data-oi="' + i + '">' + attr(o[0]) + '</button>').join('');
                    item.querySelector('strong').replaceWith(wrap);
                }
                let oi = 0, rank = 9;
                opts.forEach((o, i) => { const r = 'ipo'.indexOf(o[1][best(o[1])][2]); if (r < rank) { rank = r; oi = i; } });
                shadeRow(card, oi);
                set(card, oi, best(opts[oi][1]));
            }, card => { if (NW_MK[card.dataset.id]) NWCard.build(card); });
            document.addEventListener('click', function (e) {
                const chip = e.target.closest && e.target.closest('.mk-opt, .mk-shade');
                if (!chip) return;
                const card = chip.closest('.product-display-card');
                card.dataset.mkPicked = '1';
                if (chip.classList.contains('mk-shade')) { set(card, +card.dataset.mkOpt, +chip.dataset.si); return; }
                const oi = +chip.dataset.oi, list = NW_MK[card.dataset.id][oi][1];
                const same = list.findIndex(x => x[0] === card.dataset.shade);
                shadeRow(card, oi);
                set(card, oi, same > -1 ? same : best(list));
            });

            // ---- availability chosen by the admin (saved with the shop's stock on the server) ----
            const sq = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
            const keyFor = (product, size, shade) => {
                let h = 2166136261, s = product + '|' + size + '|' + shade;
                for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
                return 'mkav' + (h >>> 0).toString(36);
            };
            const cards = () => [...document.querySelectorAll('.product-display-card')].filter(c => NW_MK[c.dataset.id]);
            const productOf = {};
            cards().forEach(c => { productOf[c.dataset.id] = sq(c.dataset.brand + c.dataset.name); });
            Object.values(NW_MK).forEach(opts => opts.forEach(o => o[1].forEach(x => { x[4] = x[2]; })));
            window.nwMk = {
                list(product) {
                    const id = Object.keys(productOf).find(i => productOf[i] === product);
                    if (!id) return [];
                    const out = [];
                    NW_MK[id].forEach(o => o[1].forEach(x => out.push({ key: keyFor(product, o[0], x[0]), size: o[0], shade: x[0], sheet: x[4], now: x[2] })));
                    return out;
                },
                apply(map) {
                    Object.keys(NW_MK).forEach(id => NW_MK[id].forEach(o => o[1].forEach(x => {
                        const v = map[keyFor(productOf[id], o[0], x[0])];
                        x[2] = v === 0 ? 'o' : v === 1 ? 'i' : v === 2 ? 'p' : x[4];
                    })));
                    cards().forEach(card => {
                        const opts = NW_MK[card.dataset.id];
                        let oi = +card.dataset.mkOpt, si;
                        if (card.dataset.mkPicked) si = Math.max(0, opts[oi][1].findIndex(x => x[0] === card.dataset.shade));
                        else {
                            let rank = 9;
                            opts.forEach((o, i) => { const r = 'ipo'.indexOf(o[1][best(o[1])][2]); if (r < rank) { rank = r; oi = i; } });
                            si = best(opts[oi][1]);
                        }
                        shadeRow(card, oi);
                        set(card, oi, si);
                    });
                }
            };
        })();

        // ========== LEARN & LAYER GUIDE ==========
        // Five categories. Skincare, lipcare, haircare and body care each have a morning and a night routine.
        const SKIN_TYPES = [['any', 'All'], ['oily', 'Oily'], ['dry', 'Dry'], ['sensitive', 'Sensitive']];
        // st(title, tag, how, look for, [[product kind, button text]], name must match)
        const st = (t, tag, how, look, shops, need) => ({ t, tag, how, pick: typeof look === 'string' ? { any: look } : look, shops, need });
        const GUIDE = {
            am: { cat: 'skin', when: 'AM', label: 'Skincare AM', rule: 'Morning: keep it light and finish with sunscreen.', steps: [
                st('Cleanse', 'Gentle cleanse', 'Massage a coin size amount on damp skin for 30 to 60 seconds, then rinse with lukewarm water.', { any: 'A gentle low pH gel or foam.', oily: 'Gel or foam cleanser to remove excess oil.', dry: 'Creamy or milky cleanser.', sensitive: 'Fragrance free gentle cleanser.' }, [['cleanser', 'cleansers']]),
                st('Tone', 'Prep & hydrate', 'Pat 1 to 2 layers into damp skin with clean hands or a cotton pad.', { any: 'A hydrating, soothing toner.', oily: 'Light watery or BHA toner.', dry: 'Milky or hydrating toner, layer twice.', sensitive: 'Calming toner with no exfoliating acids.' }, [['toner', 'toners']]),
                st('Serum', 'Brighten', 'Press 2 to 3 drops into skin. Vitamin C or niacinamide suit the morning. Wait about a minute.', { any: 'Niacinamide, propolis or hyaluronic acid.', oily: 'Niacinamide or centella.', dry: 'Hyaluronic acid or ceramide.', sensitive: 'Soothing centella.' }, [['serum', 'serums']]),
                st('Moisturise', 'Lock in', 'Smooth a pea to almond size over face and neck to seal everything in.', { any: 'Light gel cream or cream.', oily: 'Gel or water cream.', dry: 'Rich cream or barrier cream.', sensitive: 'Barrier cream with ceramides.' }, [['moisturizer', 'moisturizers']]),
                st('Sunscreen', 'Final step · SPF', 'Last step of the morning. Use about two finger lengths and reapply every 2 to 3 hours in the sun.', { any: 'SPF 50+ PA++++.', oily: 'Watery or fresh finish sunscreen.', dry: 'Hydrating, creamy sunscreen.', sensitive: 'Gentle formula, patch test first.' }, [['sunscreen', 'sunscreens']])
            ] },
            pm: { cat: 'skin', when: 'PM', label: 'Skincare PM', rule: 'Night: cleanse well, apply your serum and lock in moisture. No sunscreen needed.', steps: [
                st('Oil cleanse', 'First cleanse', 'Massage a cleansing oil or balm on dry skin to melt sunscreen, add water, then rinse.', 'A light cleansing oil or balm.', [['cleansing-oil', 'cleansing oils']]),
                st('Cleanse', 'Second cleanse', 'Follow with your gel or foam cleanser on wet skin.', { any: 'A gentle gel or foam.', oily: 'Foam cleanser.', dry: 'Creamy cleanser.', sensitive: 'Fragrance free cleanser.' }, [['cleanser', 'cleansers']]),
                st('Tone', 'Exfoliate 2 to 3 times a week', 'Hydrating toner on most nights. Use an AHA or BHA toner 2 to 3 nights a week and not with other strong actives.', { any: 'A hydrating toner.', oily: 'BHA toner.', dry: 'Hydrating toner.', sensitive: 'Calming toner.' }, [['toner', 'toners']]),
                st('Serum', 'Treatment', 'Apply your treatment serum. If you use two, go thinnest to thickest.', { any: 'A serum for your main concern.', oily: 'Pore or niacinamide serum.', dry: 'Hydrating or propolis serum.', sensitive: 'Soothing centella serum.' }, [['serum', 'serums']]),
                st('Mask', '1 to 2 times a week', 'After serum on mask nights. Sheet masks stay 10 to 15 minutes, then pat in the rest.', { any: 'A hydrating mask.', oily: 'Clarifying mask.', dry: 'Collagen or gel mask.', sensitive: 'Calming mask.' }, [['mask', 'masks']]),
                st('Moisturise', 'Last step', 'Cream seals in all the layers. A sleeping mask can replace it on dry nights.', { any: 'Cream or sleeping mask.', oily: 'Gel cream.', dry: 'Rich cream.', sensitive: 'Barrier repair cream.' }, [['moisturizer', 'moisturizers']])
            ] },
            lam: { cat: 'lip', when: 'AM', label: 'Lipcare AM', rule: 'Morning: soften, protect from the sun, then add tint if you like.', steps: [
                st('Soften', 'Balm first', 'Apply a thin layer of balm while you do your skincare so it has time to soak in.', 'A comforting everyday balm.', [['lip-balm', 'lip balms']]),
                st('Protect', 'SPF', 'Lips burn too. Finish with a lip balm that has SPF and reapply after eating or drinking.', 'A balm that says SPF on the label.', [['lip-balm', 'lip balms']], /spf/i),
                st('Tint', 'Optional colour', 'Add a tinted balm for a soft wash of colour.', 'A tinted or glossy balm.', [['lip-tinted', 'tinted balms']])
            ] },
            lpm: { cat: 'lip', when: 'PM', label: 'Lipcare PM', rule: 'Night: smooth, treat and seal with a lip mask.', steps: [
                st('Scrub', '1 to 2 times a week', 'Massage gently for a few seconds and wipe off. Skip it if your lips are cracked.', 'A gentle sugar scrub.', [['lip-scrub', 'lip scrubs']]),
                st('Treat', 'Serum or treatment', 'Apply a lip serum, oil or treatment on clean lips.', 'Peptides, ceramides or panthenol.', [['lip-treatment', 'treatments'], ['lip-serum', 'lip serums'], ['lip-oil', 'lip oils']]),
                st('Mask', 'Overnight', 'Finish with a thick layer of lip mask and leave it on while you sleep.', 'An overnight lip mask.', [['lip-mask', 'lip masks']])
            ] },
            ham: { cat: 'hair', when: 'AM', label: 'Haircare AM', rule: 'Morning: protect and style on dry or damp hair.', steps: [
                st('Protect', 'Serum or oil', 'Rub a few drops between your palms and smooth over the lengths and ends.', 'A light hair serum or oil.', [['hair-oil', 'hair serums and oils']]),
                st('Style', 'Hold & shape', 'Start with a small amount and add more only if you need it.', 'A gel, cream, wax, mousse or spray.', [['styling', 'styling products']])
            ] },
            hpm: { cat: 'hair', when: 'PM', label: 'Haircare PM', rule: 'Night or wash day: shampoo, condition, then treat.', steps: [
                st('Shampoo', 'Scalp first', 'Massage into the scalp, let the lather run through the lengths and rinse well.', 'A shampoo for your scalp type.', [['shampoo', 'shampoos']]),
                st('Condition', 'Lengths & ends', 'Apply from the ears down, leave for a minute or two and rinse.', 'A conditioner for your hair type.', [['conditioner', 'conditioners']]),
                st('Mask', 'Once a week', 'On one wash a week use a hair mask in place of conditioner and leave it for the time on the pack.', 'A repair or moisture mask.', [['hair-mask', 'hair masks']]),
                st('Oil', 'Overnight care', 'Smooth a little oil or serum on dry ends before bed.', 'A hair oil or serum.', [['hair-oil', 'hair serums and oils']])
            ] },
            bam: { cat: 'body', when: 'AM', label: 'Body care AM', rule: 'Morning: wash, moisturise and freshen up.', steps: [
                st('Wash', 'Shower', 'Lather over wet skin and rinse well.', 'A gentle body wash or soap.', [['bodywash', 'body washes'], ['soap', 'soaps']]),
                st('Moisturise', 'Damp skin', 'Massage lotion in while skin is still slightly damp. Use sunscreen on skin that sees the sun.', 'A body lotion or cream.', [['lotion', 'body lotions']]),
                st('Mouth care', 'Fresh breath', 'Use as the label directs and do not swallow.', 'A mouthwash or oral care product.', [['oral', 'oral care']])
            ] },
            bpm: { cat: 'body', when: 'PM', label: 'Body care PM', rule: 'Night: wash off the day, scrub now and then and moisturise.', steps: [
                st('Wash', 'Shower', 'Wash away sweat and dust with a gentle cleanser.', 'A body wash or soap.', [['bodywash', 'body washes'], ['soap', 'soaps']]),
                st('Scrub', '1 to 2 times a week', 'Massage gently on damp skin and rinse. Avoid broken skin.', 'A body scrub.', [['scrub', 'body scrubs']]),
                st('Moisturise', 'Overnight', 'Apply lotion, paying attention to elbows, knees and heels.', 'A richer lotion or body oil.', [['lotion', 'body lotions']])
            ] },
            sup: { cat: 'supp', when: '', label: 'Supplements', rule: 'Take only as the label says. Ask a doctor or pharmacist first, especially if pregnant, breastfeeding or on medicine.', steps: [
                st('Vitamins', 'With food', 'Take with a meal as the label directs. Do not double up on the same vitamin from two products.', 'A vitamin or mineral supplement.', [['vitamins', 'vitamins']]),
                st('Collagen', 'Daily', 'Take at the same time each day, following the pack dose.', 'A collagen supplement.', [['collagen', 'collagen']]),
                st('Glutathione', 'Check first', 'Follow the pack dose and check with a doctor or pharmacist before you start.', 'A glutathione supplement.', [['gluta', 'glutathione']])
            ] }
        };
        const CATS = [['skin', 'Skincare'], ['lip', 'Lipcare'], ['hair', 'Haircare'], ['body', 'Body care'], ['supp', 'Supplements']];
        const TEXTURES = {
            skin: [['Foam, gel or oil you rinse off', 'Cleanser', 'Step 1'], ['Watery, thin liquid', 'Toner', 'Step 2'], ['Light gel or serum', 'Serum', 'Step 3'], ['Thick cream or gel cream', 'Moisturiser', 'Second to last'], ['Says SPF on the label', 'Sunscreen', 'Last in the morning']],
            lip: [['Grainy', 'Lip scrub', 'Before balm'], ['Thin or glossy liquid', 'Lip oil or serum', 'First layer'], ['Stick or soft balm', 'Lip balm', 'Daytime'], ['Thick, rich balm', 'Lip mask', 'Last at night']],
            hair: [['Lathers', 'Shampoo', 'Step 1'], ['Creamy, rinsed out', 'Conditioner or mask', 'Step 2'], ['Light oil or serum', 'Leave in', 'Step 3'], ['Gel, wax or spray', 'Styling', 'Last']],
            body: [['Lathers', 'Body wash or soap', 'Step 1'], ['Grainy', 'Scrub', '1 to 2 times a week'], ['Lotion or cream', 'Moisturiser', 'Last']],
            supp: [['Tablet or capsule', 'Swallow with water', 'As labelled'], ['Effervescent', 'Dissolve in water', 'As labelled']]
        };
        const ALL_PAGE = { skin: 'products-skincare-allproducts', lip: 'products-lipcare-all', hair: 'products-haircare-all', body: 'products-bodycare-all', supp: 'products-supp-all' };
        const SKIN_PAGE = { any: 'products-skincare-all', oily: 'products-skincare-oily', dry: 'products-skincare-dry', sensitive: 'products-skincare-sensitive' };
        const SKIN_LABEL = { any: 'All skin types', oily: 'Oily / acne prone', dry: 'Dry / dehydrated', sensitive: 'Sensitive' };
                function cardsOnPage(id) {
            const pg = document.getElementById(id), seen = new Set(), out = [];
            if (!pg) return out;
            pg.querySelectorAll('.product-display-card').forEach(c => {
                const k = (c.dataset.brand + '|' + c.dataset.name).toLowerCase();
                if (!seen.has(k)) { seen.add(k); out.push(c); }
            });
            return out;
        }
        // Which products belong to a routine step: the product page they are listed on, narrowed by name where a page holds more than one kind.
        const KIND = {
            'lip-balm': ['lip', 'products-lip-balm'], 'lip-tinted': ['lip', 'products-lip-tinted'], 'lip-mask': ['lip', 'products-lip-mask'], 'lip-oil': ['lip', 'products-lip-oil'],
            'lip-serum': ['lip', 'products-lip-serum'], 'lip-treatment': ['lip', 'products-lip-treatment'], 'lip-scrub': ['lip', 'products-lip-scrub'],
            shampoo: ['hair', 'products-haircare-all', /shampoo/i, /conditioner|dry shampoo|colou?r|dye/i], conditioner: ['hair', 'products-haircare-all', /conditioner/i, /shampoo/i],
            'hair-mask': ['hair', 'products-haircare-all', /\bmask\b|masque|hair pack/i], 'hair-oil': ['hair', 'products-haircare-all', /\boil\b|serum/i, /shampoo|conditioner|colou?r|dye|mask/i],
            styling: ['hair', 'products-hair-styling', null, /straight|neutrali|kit|fiber/i],
            bodywash: ['body', 'products-bodycare-all', /body wash|shower|body cleanser/i, /shampoo/i], soap: ['body', 'products-body-soap'],
            lotion: ['body', 'products-bodycare-all', /lotion|body (cream|milk|butter|moistur|oil)/i, /wash|scrub|baby|soap/i], scrub: ['body', 'products-bodycare-all', /scrub/i, /lip|face|facial/i],
            oral: ['body', 'products-body-oral'],
            vitamins: ['supp', 'products-supp-vitamins'], collagen: ['supp', 'products-supp-collagen'], gluta: ['supp', 'products-supp-gluta']
        };
        const KIND_CAT = k => (KIND[k] || ['skin'])[0];
        const skinOf = c => { if (NWCard.isLean(c)) return NWCard.text(c, 'skin').trim().toLowerCase(); const m = [...c.querySelectorAll('.meta-item')].find(x => x.querySelector('span') && x.querySelector('span').textContent.trim() === 'Skin Type'); return m ? m.querySelector('strong').textContent.trim().toLowerCase() : ''; };
        const _kindCards = {};
        // Every product of one kind. For skincare, products made for the chosen skin type come first, then "all skin types".
        function productsFor(kind, skin, need) {
            const cat = KIND_CAT(kind), def = KIND[kind] || ['skin', 'products-type-' + kind];
            let all = _kindCards[kind];
            if (!all) {
                // Type pages fill only when opened, so read the full list and keep the ids that belong to this page
                const whole = ALL_PAGE[cat], onPage = def[1] === whole ? null : new Set([...((window.NW_IDS || {})[def[1]] || []), ...((window.NW_MORE || {})[def[1]] || []), ...cardsOnPage(def[1]).map(c => c.dataset.id)]);
                all = _kindCards[kind] = cardsOnPage(whole).filter(c => (!onPage || onPage.has(c.dataset.id)) && c.dataset.avail !== 'o' && (!def[2] || def[2].test(c.dataset.name)) && (!def[3] || !def[3].test(c.dataset.name)));
            }
            let list = need ? all.filter(c => need.test(c.dataset.name)) : all;
            if (cat !== 'skin' || skin === 'any') return { list, fellBack: false };
            const want = { oily: /oily|acne/, dry: /dry|dehydrat/, sensitive: /sensitive/ }[skin];
            const exact = list.filter(c => want.test(skinOf(c)) && !/^all/.test(skinOf(c))), general = list.filter(c => /^all/.test(skinOf(c)));
            const out = exact.concat(general);
            return out.length ? { list: out, fellBack: !exact.length } : { list, fellBack: true };
        }
        const stepProducts = (step, skin) => { for (const x of step.shops) { const r = productsFor(x[0], skin, step.need); if (r.list.length) return r.list; } return []; };
        let learnTab = 'am', learnSkin = 'any';
        function renderLearn() {
            const g = GUIDE[learnTab];
            const page = document.getElementById('learn-page');
            page.dataset.tab = learnTab; page.dataset.cat = g.cat;
            if (page.classList.contains('active')) setTheme({ skin: 'skincare', lip: 'makeup', hair: 'haircare', body: 'bodycare', supp: 'supplements' }[g.cat]);
            const times = Object.keys(GUIDE).filter(k => GUIDE[k].cat === g.cat);
            document.getElementById('learnTabs').innerHTML = CATS.map(c => '<button class="' + (c[0] === g.cat ? 'on' : '') + '" onclick="goLearnCat(\'' + c[0] + '\')">' + c[1] + '</button>').join('');
            const time = times.length > 1 ? '<div class="nw-when">' + times.map(k => '<button class="' + (k === learnTab ? 'on' : '') + '" onclick="goLearnTab(\'' + k + '\')">' + (GUIDE[k].when === 'AM' ? '☀️ AM' : '🌙 PM') + '</button>').join('') + '</div>' : '';
            document.getElementById('learnSkin').innerHTML = time + (g.cat === 'skin' ? '<span>My skin:</span>' + SKIN_TYPES.map(a => '<button class="' + (a[0] === learnSkin ? 'on' : '') + '" onclick="learnSkin=\'' + a[0] + '\';renderLearn()">' + a[1] + '</button>').join('') : '');
            const arrow = '<div class="flow-arrow"><svg viewBox="0 0 14 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 1v18M2 14l5 6 5-6"/></svg></div>';
            document.getElementById('learnFlow').innerHTML = g.steps.map((s, i) =>
                '<div class="flow-node"><button class="flow-head" onclick="this.parentNode.classList.toggle(\'open\')"><span class="flow-num">' + (i + 1) + '</span><span class="flow-title">' + s.t + '</span><span class="flow-tag">' + s.tag + '</span><span class="flow-chev">›</span></button>' +
                '<div class="flow-body"><p><b>How to use:</b> ' + s.how + '</p><p><b>Look for:</b> ' + (s.pick[learnSkin] || s.pick.any) + '</p>' + s.shops.map(x => '<button class="flow-shop" onclick="shopStep(' + i + ',\'' + x[0] + '\')">Shop ' + x[1] + '</button>').join(' ') + '</div></div>' + (i < g.steps.length - 1 ? arrow : '')
            ).join('');
            document.getElementById('learnRule').textContent = g.rule;
            renderRoutine();
            idlePreloadLearn();
            document.getElementById('learnTexture').innerHTML = TEXTURES[g.cat].map(r => '<div class="texture-row"><span>' + r[0] + '</span><span class="arr">→</span><span><strong>' + r[1] + '</strong> · ' + r[2] + '</span></div>').join('');
        }
        function goLearnCat(c) { const k = Object.keys(GUIDE).find(k => GUIDE[k].cat === c); if (k && GUIDE[learnTab].cat !== c) goLearnTab(k); }

        // Swipe left/right on Learn & Layer moves through the routines in order
        const _learnReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        let _learnBusy = false;
        function goLearnTab(k, dir) {
            const keys = Object.keys(GUIDE);
            if (k === learnTab || _learnBusy) return;
            if (!dir) dir = keys.indexOf(k) > keys.indexOf(learnTab) ? 1 : -1;
            const slide = document.getElementById('learnSlide');
            if (_learnReduce || !slide) { learnTab = k; renderLearn(); return; }
            _learnBusy = true;
            const w = Math.min(slide.offsetWidth || 320, 420);
            slide.style.transition = 'transform 0.18s cubic-bezier(.4,0,1,1), opacity 0.18s ease';
            slide.style.transform = 'translate3d(' + (-dir * w * 0.45) + 'px,0,0)';
            slide.style.opacity = '0';
            setTimeout(() => {
                learnTab = k; renderLearn();
                slide.style.transition = 'none';
                slide.style.transform = 'translate3d(' + (dir * w * 0.45) + 'px,0,0)';
                void slide.offsetWidth;
                slide.style.transition = 'transform 0.28s cubic-bezier(.2,.8,.2,1), opacity 0.28s ease';
                slide.style.transform = 'translate3d(0,0,0)';
                slide.style.opacity = '1';
                setTimeout(() => { slide.style.transition = ''; slide.style.transform = ''; slide.style.opacity = ''; _learnBusy = false; }, 300);
            }, 180);
        }
        (function initLearnSwipe() {
            const page = document.getElementById('learn-page'), slide = document.getElementById('learnSlide');
            let sx = 0, sy = 0, t0 = 0, mode = '', dx = 0;
            const keys = () => Object.keys(GUIDE);
            const hasNext = d => { const j = keys().indexOf(learnTab) + d; return j >= 0 && j < keys().length; };
            window._learnHasNext = hasNext;
            page.addEventListener('touchstart', e => {
                if (_learnBusy || e.touches.length !== 1 || e.target.closest('input, textarea, select, .seg')) { mode = 'x'; return; }
                const t = e.touches[0]; sx = t.clientX; sy = t.clientY; t0 = Date.now(); dx = 0; mode = '';
            }, { passive: true });
            page.addEventListener('touchmove', e => {
                if (mode === 'x') return;
                const t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
                if (!mode) {
                    if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
                    mode = (Math.abs(mx) > Math.abs(my) * 1.3) ? 'h' : 'x';
                    if (mode === 'h' && !hasNext(mx < 0 ? 1 : -1)) mode = 'x';
                    if (mode === 'h') slide.style.transition = 'none';
                }
                if (mode !== 'h') return;
                dx = mx;
                const shown = !hasNext(dx < 0 ? 1 : -1) ? dx * 0.18 : dx * 0.85;
                slide.style.transform = 'translate3d(' + shown + 'px,0,0)';
                slide.style.opacity = String(Math.max(0.35, 1 - Math.abs(shown) / 420));
            }, { passive: true });
            const end = () => {
                if (mode !== 'h') { mode = ''; return; }
                mode = '';
                const dt = Math.max(1, Date.now() - t0), v = Math.abs(dx) / dt, dir = dx < 0 ? 1 : -1;
                const go = hasNext(dir) && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && v > 0.45));
                if (go) goLearnTab(keys()[keys().indexOf(learnTab) + dir], dir);
                else {
                    slide.style.transition = 'transform 0.3s cubic-bezier(.2,.8,.2,1), opacity 0.3s ease';
                    slide.style.transform = 'translate3d(0,0,0)'; slide.style.opacity = '1';
                    setTimeout(() => { slide.style.transition = ''; slide.style.transform = ''; slide.style.opacity = ''; }, 320);
                }
            };
            page.addEventListener('touchend', end, { passive: true });
            page.addEventListener('touchcancel', end, { passive: true });
        })();

        function shopStep(i, kind) {
            const g = GUIDE[learnTab], s = g.steps[i], r = productsFor(kind, learnSkin, s.need);
            const label = (s.shops.find(x => x[0] === kind) || [0, kind])[1];
            const title = label.charAt(0).toUpperCase() + label.slice(1) + (g.cat === 'skin' ? ' for ' + SKIN_LABEL[learnSkin].toLowerCase() : '');
            const note = r.fellBack && learnSkin !== 'any' ? 'These suit all skin types.' : g.label + ' · ' + s.t;
            showSearchPage(title, note, r.list.map(c => ({ card: c })), null);
        }

        // ========== ROUTINE BUILDER ==========
        let routineOpen = false;
        function buildRoutine() {
            const rows = [], used = new Set();
            GUIDE[learnTab].steps.forEach(s => {
                const list = stepProducts(s, learnSkin);
                const card = list.find(c => !used.has(c.dataset.id) && !/\b(set|kit)\b/i.test(c.dataset.name));
                if (card) { used.add(card.dataset.id); rows.push({ label: s.t, card }); }
            });
            return rows;
        }
        function renderRoutine() {
            const box = document.getElementById('learnRoutine');
            const name = GUIDE[learnTab].label.toLowerCase().replace(/\b(am|pm)\b/g, function (x) { return x.toUpperCase(); });
            const spark = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/></svg>';
            let html = '<button class="rt-btn' + (routineOpen ? ' on' : '') + '" onclick="routineOpen=!routineOpen;renderRoutine()">' + spark + (routineOpen ? 'Hide my ' : 'Build my ') + name + ' routine</button>';
            if (routineOpen) {
                const rows = buildRoutine();
                if (!rows.length) html += '<div class="rt-panel"><div class="rt-empty">No products found yet.</div></div>';
                else {
                    window._rt = rows;
                    const total = rows.reduce((t, r) => t + parseInt(r.card.dataset.price, 10), 0);
                    html += '<div class="rt-panel">' + rows.map((r, i) =>
                        '<div class="rt-row"><span class="rt-step">' + r.label + '</span>' + rtImg(r.card) + '<div class="rt-info"><div class="rt-name">' + escHtml(r.card.dataset.name.replace(/&amp;/g, '&')) + '</div><div class="rt-sub">' + escHtml(r.card.dataset.brand.replace(/&amp;/g, '&')) + ' · ' + escHtml(r.card.dataset.vol || '') + ' · LKR ' + parseInt(r.card.dataset.price, 10).toLocaleString('en-US') + '</div></div><button class="rt-add" aria-label="Add to cart" onclick="rtAdd(' + i + ', this)">+</button></div>'
                    ).join('') + '<button class="rt-all" onclick="rtAddAll(this)">Add full routine · LKR ' + total.toLocaleString('en-US') + '</button></div>';
                }
            }
            box.innerHTML = html;
        }
        function rtImg(card) {
            const im = card.querySelector('.product-photo'), src = im ? (im.getAttribute('src') || '') : '';
            return src ? '<img class="rt-img" src="' + escHtml(src) + '" alt="' + escHtml(card.dataset.name.replace(/&amp;/g, '&')) + '" width="44" height="44" decoding="async">' : '';
        }
        function rtAdd(i, el) { const c = window._rt[i].card; addToCart(c.querySelector('.add-to-cart-btn'), el); rtMarkAdded(el); }
        function rtAddAll(el) {
            window._rt.forEach((r, i) => addToCart(r.card.querySelector('.add-to-cart-btn'), i === 0 ? el : null));
            rtMarkAdded(el);
            document.querySelectorAll('#learnRoutine .rt-add').forEach(rtMarkAdded);
        }
        // Same "Added" feedback as the product cards
        function rtMarkAdded(b) {
            if (!b || !b.classList) return;
            const all = b.classList.contains('rt-all');
            if (b.dataset.rt0 === undefined) b.dataset.rt0 = b.innerHTML;
            clearTimeout(b._rtT);
            b.classList.add('rt-done');
            b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>' + (all ? '<span>Added</span>' : '');
            if (!all) b.setAttribute('aria-label', 'Added to cart');
            b._rtT = setTimeout(() => {
                b.classList.remove('rt-done');
                b.innerHTML = b.dataset.rt0; delete b.dataset.rt0;
                if (!all) b.setAttribute('aria-label', 'Add to cart');
            }, 1200);
        }

        renderLearn();

        // ========== SEARCH ==========
        // Built straight from the product cards on the page, so every product and brand is searchable.
        const BRAND_ALIASES = { 'rom&nd': 'romand', 'e.l.f. cosmetics': 'elf', 'dr. jart+': 'drjart jart', 'beauty of joseon': 'boj', 'haruharu wonder': 'haruharu' };
        const norm = t => String(t).replace(/&amp;/g, '&').toLowerCase().replace(/moisturis/g, 'moisturiz').replace(/colour/g, 'color').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
        const squash = t => norm(t).replace(/ /g, '');
        const escHtml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        const searchProducts = [];   // one entry per real product
        const searchBrands = new Map(); // one entry per brand

        (function buildSearchIndex() {
            const groups = new Map();
            document.querySelectorAll('.page .product-display-card').forEach(card => {
                const name = card.dataset.name, brand = card.dataset.brand;
                const photo = card.querySelector('.product-photo');
                const key = photo ? 'img:' + photo.getAttribute('src') : squash(brand) + '|' + squash(name);
                let g = groups.get(key);
                if (!g) { g = { name, brand, cards: [] }; groups.set(key, g); }
                if (name.length > g.name.length) g.name = name;
                g.cards.push(card);
            });
            groups.forEach(g => {
                const alias = BRAND_ALIASES[g.brand.replace(/&amp;/g, '&').toLowerCase()] || '';
                const hay = norm(g.name + ' ' + g.brand + ' ' + alias);
                const entry = { name: g.name, brand: g.brand, card: g.cards[0], nameNorm: norm(g.name), nameSq: squash(g.name), hay, haySq: hay.replace(/ /g, '') };
                searchProducts.push(entry);
                const bk = squash(g.brand);
                let b = searchBrands.get(bk);
                if (!b) {
                    b = { key: bk, name: g.brand, alias, hay: norm(g.brand + ' ' + alias), products: [] };
                    b.haySq = b.hay.replace(/ /g, '');
                    searchBrands.set(bk, b);
                }
                b.products.push(entry);
            });
        })();

        function parseQuery(q) {
            const n = norm(q);
            return { n, sq: n.replace(/ /g, ''), tokens: n ? n.split(' ') : [] };
        }
        function textMatches(hay, haySq, q) {
            if (!q.sq) return false;
            if (haySq.includes(q.sq)) return true;
            return q.tokens.every(t => hay.includes(t) || haySq.includes(t));
        }
        function rankProduct(e, q) {
            if (e.nameSq === q.sq) return 0;                   // exact product name
            if (e.nameSq.startsWith(q.sq)) return 1;
            if (e.nameNorm.split(' ').some(w => w.startsWith(q.tokens[0] || ''))) return 2;
            return 3;
        }
        /* typing a product type on its own (sunscreen, toner, lip balm, shampoo ...) goes straight to that category page */
        const TYPE_PAGES = [
            ['products-type-cleansing-oil', 'Cleansing Oil', 'cleansing oil|cleansing oils|oil cleanser|cleansing balm|cleansing balms'],
            ['products-type-cleanser', 'Cleansers', 'cleanser|cleansers|face wash|facial wash|foam cleanser|cleansing foam|facial cleanser'],
            ['products-type-toner', 'Toners', 'toner|toners'],
            ['products-type-serum', 'Serums', 'serum|serums|ampoule|ampoules'],
            ['products-type-moisturizer', 'Moisturisers', 'moisturizer|moisturizers|moisturiser|moisturisers|face cream|moisturizing cream'],
            ['products-type-sunscreen', 'Sunscreens', 'sunscreen|sunscreens|sunblock|sun block|sun cream|sun screen|spf'],
            ['products-type-mask', 'Masks', 'face mask|face masks|sheet mask|sheet masks|masks'],
            ['products-type-pads', 'Toner Pads', 'toner pad|toner pads'],
            ['products-type-eye', 'Eye & Neck Care', 'eye cream|eye creams|eye care|neck cream|eye patch|eye patches'],
            ['products-type-mist', 'Face Mist', 'face mist|facial mist|mist'],
            ['products-type-oil', 'Face Oil', 'face oil|facial oil'],
            ['products-type-exfoliator', 'Exfoliators', 'exfoliator|exfoliators|exfoliant|face scrub'],
            ['products-type-treatment', 'Treatments', 'spot treatment|pimple patch|pimple patches|acne patch'],
            ['products-type-kit', 'Facial Kits', 'facial kit|facial kits'],
            ['products-lip-balm', 'Lip Balm', 'lip balm|lip balms'],
            ['products-lip-tinted', 'Tinted Lip Balm', 'tinted lip balm|tinted balm'],
            ['products-lip-mask', 'Lip Mask', 'lip mask|lip masks'],
            ['products-lip-oil', 'Lip Oil', 'lip oil|lip oils'],
            ['products-lip-serum', 'Lip Serum', 'lip serum|lip serums'],
            ['products-lip-treatment', 'Lip Treatment', 'lip treatment|lip treatments'],
            ['products-lip-scrub', 'Lip Scrub', 'lip scrub|lip scrubs'],
            ['products-lip-set', 'Lip Sets', 'lip set|lip sets'],
            ['products-hair-shampoo', 'Shampoo', 'shampoo|shampoos'],
            ['products-hair-treatment', 'Conditioners & Treatments', 'conditioner|conditioners|hair mask|hair treatment|hair serum|hair oil'],
            ['products-hair-colour', 'Hair Colour', 'hair colour|hair color|hair dye'],
            ['products-hair-styling', 'Styling & Straightening', 'hair styling|styling|straightener|hair straightener'],
            ['products-hair-removal', 'Hair Removal & Shaving', 'hair removal|shaving|razor|razors'],
            ['products-body-baby', 'Baby Care', 'baby care|baby products'],
            ['products-body-intimate', 'Intimate Care', 'intimate care|intimate wash|feminine wash'],
            ['products-body-oral', 'Oral Care', 'oral care|toothpaste|tooth paste'],
            ['products-body-soap', 'Soap', 'soap|soaps'],
            ['products-supp-vitamins', 'Vitamins & Minerals', 'vitamins|vitamin supplements|minerals']
        ].map(t => ({ page: t[0], label: t[1], words: t[2].split('|').map(w => squash(w)) }))
         .filter(t => document.getElementById(t.page));
        function typePage(q) { return TYPE_PAGES.find(t => t.words.includes(q.sq)); }

        /* small spelling mistakes (cosrx snial → snail) are corrected from the words in our own product and brand names */
        const VOCAB = new Set();
        searchProducts.forEach(e => e.hay.split(' ').forEach(w => { if (w.length > 2) VOCAB.add(w); }));
        function near(a, b, max) {   /* edit distance with swapped letters counted as one mistake, stops early */
            if (Math.abs(a.length - b.length) > max) return false;
            let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
            for (let i = 1; i <= a.length; i++) {
                const cur = [i]; let best = i;
                for (let j = 1; j <= b.length; j++) {
                    let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                    if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
                    cur[j] = v; if (v < best) best = v;
                }
                if (best > max) return false;
                pp = prev; prev = cur;
            }
            return prev[b.length] <= max;
        }
        function fixTypos(query) {
            const words = norm(query).split(' ').filter(Boolean); let changed = false;
            const out = words.map(w => {
                if (w.length < 4 || VOCAB.has(w) || [...VOCAB].some(v => v.startsWith(w))) return w;
                const max = w.length >= 7 ? 2 : 1; let pick = '';
                for (const v of VOCAB) if (v[0] === w[0] && near(w, v, max) && (!pick || Math.abs(v.length - w.length) < Math.abs(pick.length - w.length))) pick = v;
                if (pick) { changed = true; return pick; }
                return w;
            });
            return changed ? out.join(' ') : '';
        }
        function runSearch(query) {
            const first = searchOnce(query);
            if (first.products.length || first.brands.length || first.type) return first;
            const fixed = fixTypos(query);
            if (fixed) { const r = searchOnce(fixed); if (r.products.length || r.brands.length || r.type) { r.fixedFrom = query; r.fixedTo = fixed; return r; } }
            return first;
        }
        function searchOnce(query) {
            const q = parseQuery(query);
            const brands = [...searchBrands.values()].filter(b => textMatches(b.hay, b.haySq, q))
                .sort((a, b) => (b.haySq === q.sq) - (a.haySq === q.sq) || a.name.localeCompare(b.name));
            const products = searchProducts.filter(e => textMatches(e.hay, e.haySq, q))
                .sort((a, b) => rankProduct(a, q) - rankProduct(b, q) || a.name.localeCompare(b.name));
            const exactBrand = brands.find(b => b.haySq === q.sq || squash(b.name) === q.sq || (b.alias && squash(b.alias) === q.sq));
            const exactProduct = products.find(e => e.nameSq === q.sq);
            const type = exactBrand ? null : typePage(q);
            return { q, brands, products, exactBrand, exactProduct: type ? null : exactProduct, type };
        }

        const SUGGEST = [['products-skincare-allproducts', /relief sun/], ['products-lipcare-all', /sleeping mask/], ['products-haircare-all', /shampoo/], ['products-bodycare-all', /lotion/], ['products-supp-all', /gluta|collagen/]];
        function suggestHTML(title) {
            const picks = SUGGEST.map(([page, re]) => {
                const cards = [...document.querySelectorAll('#' + page + ' .product-display-card')];
                const c = cards.find(x => re.test((x.dataset.name || '').toLowerCase())) || cards[0];
                return c && searchProducts.find(e => e.nameSq === squash(c.dataset.name) && squash(e.brand) === squash(c.dataset.brand));
            }).filter(Boolean);
            preloadCards(picks.map(e => e.card));
            return '<div class="search-suggest-title">' + title + '</div>' + picks.map(e => `<div class="search-result-item" data-kind="product" data-idx="${searchProducts.indexOf(e)}"><span class="result-name">${escHtml(e.name)}</span><span class="result-brand">${escHtml(e.brand)}</span></div>`).join('');
        }

        function handleSearch(query) {
            const box = document.getElementById('searchResults');
            if (!query.trim()) {   /* nothing typed yet: recommend a few products, one from each category */
                if (document.activeElement !== document.getElementById('searchInput')) { box.classList.remove('show'); box.innerHTML = ''; return; }
                box.innerHTML = suggestHTML('Recommended for you'); box.classList.add('show'); return;
            }
            const r = runSearch(query);
            const rows = [];
            if (r.exactProduct) {
                rows.push({ kind: 'product', e: r.exactProduct });      // exact product first
            }
            if (r.type) rows.push({ kind: 'page', t: r.type });
            r.brands.slice(0, 3).forEach(b => rows.push({ kind: 'brand', b }));
            r.products.forEach(e => { if (e !== r.exactProduct) rows.push({ kind: 'product', e }); });
            const shown = rows.slice(0, 8);
            if (!shown.length) {
                box.innerHTML = '<div class="search-no-results">No results found</div>' + suggestHTML('You may like');
                box.classList.add('show');
                return;
            }
            shown.forEach(row => { if (row.kind !== 'page') preloadCards(row.kind === 'brand' ? row.b.products.slice(0, 4).map(p => p.card) : [row.e.card]); });
            box.innerHTML = (r.fixedTo ? '<div class="search-suggest-title">Showing results for “' + escHtml(r.fixedTo) + '”</div>' : '') + shown.map((row, i) => row.kind === 'page'
                ? `<div class="search-result-item" data-kind="page" data-page="${escHtml(row.t.page)}"><span class="result-name">${escHtml(row.t.label)}</span><span class="result-brand">Product type · see all</span></div>`
                : row.kind === 'brand'
                ? `<div class="search-result-item" data-kind="brand" data-key="${escHtml(row.b.key)}"><span class="result-name">${escHtml(row.b.name)}</span><span class="result-brand">Brand · ${row.b.products.length} ${row.b.products.length === 1 ? 'product' : 'products'}</span></div>`
                : `<div class="search-result-item" data-kind="product" data-idx="${searchProducts.indexOf(row.e)}"><span class="result-name">${escHtml(row.e.name)}</span><span class="result-brand">${escHtml(row.e.brand)}</span></div>`
            ).join('');
            box.classList.add('show');
        }

        // Photos are fetched ahead of the tap, so a searched / guided product opens already drawn (no loading, no pop-in)
        const _preSeen = new Set(), _preImgs = [];
        function preloadCards(cards) {
            cards.forEach(c => c.querySelectorAll('img.product-photo').forEach(im => {
                const u = im.getAttribute('src');
                if (!u || _preSeen.has(u)) return;
                _preSeen.add(u);
                const i = new Image(); i.decoding = 'async'; i.src = u; _preImgs.push(i);
            }));
        }
        function idlePreloadLearn() {
            const run = () => {
                const pg = document.getElementById('learn-page');
                if (!pg || !pg.classList.contains('active')) return;
                const cards = [];
                GUIDE[learnTab].steps.forEach(x => stepProducts(x, learnSkin).slice(0, 6).forEach(c => cards.push(c)));
                preloadCards(cards);
            };
            if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 600 }); else setTimeout(run, 150);
        }
        function themeOfEntry(e) {
            const pg = e.card.closest('.page');
            return pg ? (themeForPage(pg.id) || '') : '';
        }
        function fillSearch(view) {
            const { title, sub, entries, moreBrand } = view;
            shownView = view;
            document.getElementById('searchResultsTitle').textContent = title;
            document.getElementById('searchResultsSub').textContent = sub;
            const list = document.getElementById('searchResultsList');
            /* going back to results that were already on the page: the same cards come back as they were, nothing is built or loaded again */
            keepView(list);
            list.__view = view;
            if (view.nodes) { list.replaceChildren(...view.nodes); list.__n = view.n; list.__hold = view.hold; list.__end = view.end; list.__far = view.far; view.nodes = null; [...list.children].forEach(c => { c.__kept = 0; }); NWCard.window(list); viewTheme(entries); return; }
            list.__n = 0; list.__far = 0;
            preloadCards(entries.slice(0, 8).map(e => e.card));
            list.textContent = '';
            entries.forEach((e, k) => {
                const c = e.card.cloneNode(true);
                c.classList.remove('cd-open', 'pf-hide');
                if (k < 6) { const im = c.querySelector('.product-photo'); if (im) { im.loading = 'eager'; if (entries.length === 1) im.decoding = 'sync'; } }
                c.dataset.theme = themeOfEntry(e) || 'skincare';
                const btn = NWCard.isLean(c) ? null : c.querySelector('.add-to-cart-btn');
                if (btn) btn.classList.remove('added');
                list.appendChild(c);
            });
            list.__hold = null; NWCard.window(list, true); if (view.n > list.__n) { list.__n = view.n; NWCard.window(list); }
            if (moreBrand) {
                const more = document.createElement('button');
                more.className = 'search-more-btn';
                more.textContent = 'See all ' + moreBrand.name + ' products';
                more.onclick = () => openBrandResults(moreBrand.key);
                list.appendChild(more);
            }
            viewTheme(entries);
        }
        function viewTheme(entries) { const themes = [...new Set(entries.map(themeOfEntry))]; setTheme(themes.length === 1 ? themes[0] : ''); }
        /* the cards of the last few result pages are kept aside, so Back shows them at once */
        const kept = [];
        function keepView(list) {
            const v = list.__view; if (!v || !list.children.length) return;
            v.nodes = [...list.children]; v.n = list.__n; v.hold = list.__hold; v.end = list.__end; v.far = list.__far; v.nodes.forEach(c => { c.__kept = 1; const h = c.offsetHeight; if (h > 100 && c.dataset.id) c.__h = h; });
            v.nodes.forEach(c => { if (c.__h) c.style.containIntrinsicSize = 'auto ' + c.__h + 'px'; });   /* so the list has the same length when it comes back */
            const at = kept.indexOf(v); if (at > -1) kept.splice(at, 1);
            kept.push(v); while (kept.length > 5) { const old = kept.shift(); if (old.nodes) old.nodes.forEach(c => { c.__kept = 0; }); old.nodes = null; }
        }
        function showSearchPage(title, sub, entries, moreBrand) {
            const view = { title, sub, entries, moreBrand, y: window.scrollY, top: topCard(),
                key: title + '|' + sub + '|' + entries.length + '|' + entries.slice(0, 3).map(e => e.name || (e.card && e.card.dataset.id)).join() };
            fillSearch(view);
            freshView = view;
            showPage('search-results-page');
            const themes = [...new Set(entries.map(themeOfEntry))];
            setTheme(themes.length === 1 ? themes[0] : '');
            const input = document.getElementById('searchInput');
            if (input) { input.value = ''; input.blur(); }
            const box = document.getElementById('searchResults');
            box.classList.remove('show'); box.innerHTML = '';
        }
        function openProductResult(idx) {
            const e = searchProducts[idx];
            const brand = [...searchBrands.values()].find(b => b.products.includes(e));
            showSearchPage(e.name, e.brand, [e], brand && brand.products.length > 1 ? brand : null);
        }
        function openBrandResults(key) {
            const b = searchBrands.get(key);
            if (!b) return;
            showSearchPage(b.name, '', b.products, null);
        }
        function submitSearch(query) {
            if (!query.trim()) return;
            const r = runSearch(query);
            if (r.exactProduct) return openProductResult(searchProducts.indexOf(r.exactProduct));
            if (r.exactBrand) return openBrandResults(r.exactBrand.key);
            if (r.type) { const input = document.getElementById('searchInput'); if (input) { input.value = ''; input.blur(); } const bx = document.getElementById('searchResults'); bx.classList.remove('show'); bx.innerHTML = ''; return showPage(r.type.page); }
            if (r.brands.length === 1 && r.products.every(e => r.brands[0].products.includes(e))) return openBrandResults(r.brands[0].key);
            if (!r.products.length) {
                showSearchPage('No results', 'We could not find "' + query.trim() + '". Try a product name or brand.', [], null);
                return;
            }
            showSearchPage('Results', r.fixedTo ? 'Showing results for "' + r.fixedTo + '"' : 'For "' + query.trim() + '"', r.products, null);
        }

        (function wireSearch() {
            const input = document.getElementById('searchInput');
            const box = document.getElementById('searchResults');
            input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitSearch(input.value); } });
            box.addEventListener('click', e => {
                const item = e.target.closest('.search-result-item');
                if (!item) return;
                if (item.dataset.kind === 'page') { const input = document.getElementById('searchInput'); if (input) { input.value = ''; input.blur(); } box.classList.remove('show'); box.innerHTML = ''; showPage(item.dataset.page); }
                else if (item.dataset.kind === 'brand') openBrandResults(item.dataset.key);
                else openProductResult(parseInt(item.dataset.idx, 10));
            });
            document.addEventListener('click', e => {
                const c = document.querySelector('.search-container');
                if (c && !c.contains(e.target)) box.classList.remove('show');
            });
        })();

        // ========== SNOWFALL ==========
        // Light version: each flake is a small pre-drawn picture (no path drawing every frame), speed is time based,
        // it sleeps while the tab is hidden or on checkout and it never re-creates the canvas while the phone's address bar slides.
        /* Snow. The drawing runs in a background worker, away from the page's own work, so the flakes keep falling
           smoothly while the page is being scrolled. Older browsers draw it on the page itself. */
        (function () {
            const SNOW_ENABLED = false;   // set to false to turn the snow off
            const canvas = document.getElementById('snowCanvas');
            if (!SNOW_ENABLED || !canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { if (canvas) canvas.remove(); return; }

            function snowfall(canvas, dpr, makeCanvas, paused) {
            const ctx = canvas.getContext('2d');
            let W = 0, H = 0, flakes = [], last = 0;

            // pre-drawn sprites: 5 sizes of dot, 5 sizes of star
            const dots = [], stars = [];
            function sprite(size, draw) {
                const c = makeCanvas(Math.ceil(size * 2 * dpr));
                const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, c.width / 2, c.height / 2);
                draw(g); return { c: c, half: c.width / 2 / dpr };
            }
            for (let i = 0; i < 5; i++) {
                const r = 1.4 + i * 0.6;
                dots.push(sprite(r + 2, g => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = 'rgba(130,160,190,0.45)'; g.stroke(); }));
                const sr = 3.2 + i * 0.8;
                stars.push(sprite(sr * 1.7 + 3, g => {
                    const len = sr * 1.7, br = len * 0.45, bl = len * 0.34;
                    g.lineCap = 'round';
                    const path = () => {
                        g.beginPath();
                        for (let k = 0; k < 6; k++) {
                            const a = (Math.PI / 3) * k, ca = Math.cos(a), sa = Math.sin(a);
                            g.moveTo(0, 0); g.lineTo(ca * len, sa * len);
                            const bx = ca * br, by = sa * br;
                            g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + 0.9) * bl, by + Math.sin(a + 0.9) * bl);
                            g.moveTo(bx, by); g.lineTo(bx + Math.cos(a - 0.9) * bl, by + Math.sin(a - 0.9) * bl);
                        }
                    };
                    path(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(130,160,190,0.5)'; g.stroke();   // soft outline so white shows on light backgrounds
                    path(); g.lineWidth = 1.3; g.strokeStyle = '#fff'; g.stroke();
                }));
            }
            function makeFlake(randomY, forceStar) {
                const star = forceStar !== undefined ? forceStar : Math.random() < 0.38;
                const k = (Math.random() * 5) | 0;
                const r = star ? 3.2 + k * 0.8 : 1.4 + k * 0.6;
                return { star: star, spr: star ? stars[k] : dots[k], x: Math.random() * W, y: randomY ? Math.random() * H : -12, r: r, vy: 0.3 + r * 0.16, sway: Math.random() * Math.PI * 2, swaySpeed: 0.004 + Math.random() * 0.01, amp: 0.25 + Math.random() * 0.6, o: 0.7 + Math.random() * 0.3, rot: Math.random() * Math.PI, rotSpeed: (Math.random() - 0.5) * 0.012 };
            }
            function resize(w, h) {
                W = w; H = h;
                canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
                const count = Math.round(Math.min(60, Math.max(28, W / 9)));
                while (flakes.length < count) flakes.push(makeFlake(true));
                flakes.length = count;
            }
            function tick(now) {
                requestAnimationFrame(tick);
                if (paused()) { last = 0; return; }
                if (last && now - last < 28) return;   // 30 frames a second is plenty for snow and halves the work
                const dt = last ? Math.min((now - last) / 16.667, 3) : 1; last = now;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (let i = 0; i < flakes.length; i++) {
                    const f = flakes[i];
                    f.sway += f.swaySpeed * dt; f.y += f.vy * dt; f.x += Math.sin(f.sway) * f.amp * dt; f.rot += f.rotSpeed * dt;
                    if (f.y > H + 14) { const n = makeFlake(false, f.star); Object.assign(f, n); f.x = Math.random() * W; }
                    if (f.x > W + 14) f.x = -14; else if (f.x < -14) f.x = W + 14;
                    const sp = f.spr, hs = sp.half;
                    ctx.globalAlpha = f.o;
                    if (f.star) {
                        const c = Math.cos(f.rot) * dpr, sn = Math.sin(f.rot) * dpr;
                        ctx.setTransform(c, sn, -sn, c, f.x * dpr, f.y * dpr);
                        ctx.drawImage(sp.c, -hs, -hs, hs * 2, hs * 2);
                    } else {
                        ctx.setTransform(dpr, 0, 0, dpr, f.x * dpr, f.y * dpr);
                        ctx.drawImage(sp.c, -hs, -hs, hs * 2, hs * 2);
                    }
                }
                ctx.globalAlpha = 1;
            }
            requestAnimationFrame(tick);
            return resize;
            }

            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            let W = 0, H = 0, send = null;
            function fit() {
                const w = window.innerWidth, h = window.innerHeight;
                // The phone's address bar slides in / out while scrolling and changes the height a little. Only a new width
                // (turning the phone) or a taller screen rebuilds the canvas; smaller height changes are ignored.
                if (W && w === W && h <= H) return;
                W = w; H = h;
                canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
                send(W, H);
            }
            const checkout = () => document.body.classList.contains('checkout-mode');
            try {
                if (!canvas.transferControlToOffscreen || !window.Worker) throw 0;
                const code = 'var resize, off = false;\n' + snowfall.toString() + '\nonmessage = function (e) { var d = e.data;' +
                    ' if (d.canvas) resize = snowfall(d.canvas, d.dpr, function (s) { return new OffscreenCanvas(s, s); }, function () { return off; });' +
                    ' if (d.w) resize(d.w, d.h); if (d.off !== undefined) off = d.off; };';
                const probe = new OffscreenCanvas(1, 1).getContext('2d');
                if (!probe) throw 0;
                const worker = new Worker(URL.createObjectURL(new Blob(['if (!self.requestAnimationFrame) self.requestAnimationFrame = function (f) { return setTimeout(function () { f(performance.now()); }, 33); };\n' + code], { type: 'text/javascript' })));
                const off = canvas.transferControlToOffscreen();
                worker.postMessage({ canvas: off, dpr: dpr }, [off]);
                send = (w, h) => worker.postMessage({ w: w, h: h });
                new MutationObserver(() => worker.postMessage({ off: checkout() })).observe(document.body, { attributes: true, attributeFilter: ['class'] });
            } catch (e) {
                send = snowfall(canvas, dpr, s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; }, () => document.hidden || checkout());
            }
            let rz = 0;
            window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 250); });
            fit();
        })();

        // Initialize cart badge and cart page
        updateCartBadge();
        renderCart();
    