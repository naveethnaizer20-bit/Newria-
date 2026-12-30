
(function () {
    var btn = document.createElement('button');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8V5.5a2 2 0 0 1 2-2H8"></path><path d="M16 3.5h2.5a2 2 0 0 1 2 2V8"></path><path d="M20.5 16v2.5a2 2 0 0 1-2 2H16"></path><path d="M8 20.5H5.5a2 2 0 0 1-2-2V16"></path><path d="M7.5 12h9"></path></svg>';

    /* ---------- tiny helpers ---------- */
    function $(q, r) { return (r || document).querySelector(q); }
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function loadScript(src) {
        return new Promise(function (res, rej) {
            var s = document.createElement('script'); s.src = src; s.async = true;
            if (src === 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js') { s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; s.crossOrigin = 'anonymous'; }
            s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); };
            document.head.appendChild(s);
        });
    }
    var ICON = {
        fresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9 15l2 2 4-4"/></svg>',
        shade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="9" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="12" cy="16" r="4"/></svg>',
        shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V10h3v10"/><path d="M10 20V6h4v14"/><path d="M16 20v-8h3v8"/><path d="M11 4h2"/></svg>',
        dupe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="8" height="13" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/><path d="M9 4h2M17 1.8v2"/></svg>',
        shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.3-2.9 8-7 9.5-4.100-1.500-7-5.200-7-9.500V6l7-3z"/><path d="M8.800 12.200l2.200 2.200 4.200-4.400"/></svg>',
        leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v5.500L5.300 17.200A2.500 2.500 0 0 0 7.500 21h9a2.500 2.500 0 0 0 2.200-3.800L14 8.500V3"/><path d="M7.600 14.500h8.800"/></svg>'
    };

    /* =====================================================================
       AUTHENTICITY CHECK
       A code counts as genuine only when it is found in Newria's records:
         1. the server:           POST /api/verify  {code}  ->  {ok:true, authentic:true|false, product:"..."}
         2. a list on this page:  window.NEWRIA_AUTH_CODES = { "8809123456789": "Product name", ... }
         3. a product card:       <div class="product-display-card" data-barcode="8809123456789" ...>
       ===================================================================== */
    function cleanCode(raw) {
        var t = String(raw || '').trim(), out = t;
        try {
            if (/^https?:\/\//i.test(t)) {
                var u = new URL(t), keys = ['code', 'c', 'id', 'sn', 'serial', 'batch', 'verify', 'v'], hit = '';
                keys.forEach(function (k) { if (!hit && u.searchParams.get(k)) hit = u.searchParams.get(k); });
                out = hit || u.pathname.split('/').filter(Boolean).pop() || t;
            }
        } catch (e) {}
        return out;
    }
    var sq = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    async function verifyCode(raw) {
        var code = cleanCode(raw), key = sq(code);
        if (!key) return { checked: false };
        var down = false;
        try {
            var r = await acctApi('verify', { code: code, raw: String(raw) });
            if (r && r._json && typeof r.authentic === 'boolean') return { checked: true, authentic: r.authentic, product: r.product || '', code: code };
            if (!(r && r.status === 400)) down = true;
        } catch (e) { down = true; }
        var reg = window.NEWRIA_AUTH_CODES || {};
        for (var k in reg) { if (sq(k) === key) return { checked: true, authentic: true, product: String(reg[k] || ''), code: code }; }
        var cards = document.querySelectorAll('.product-display-card[data-barcode],.product-display-card[data-gtin]');
        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            if (sq(c.dataset.barcode) === key || sq(c.dataset.gtin) === key) return { checked: true, authentic: true, product: (c.dataset.brand ? c.dataset.brand + ' ' : '') + (c.dataset.name || ''), code: code };
        }
        if (down) return { checked: false, down: true, code: code };
        return { checked: true, authentic: false, product: '', code: code };
    }

    /* =====================================================================
       INGREDIENT KNOWLEDGE  (G = Good, N = Neutral, B = Bad)
       "name / alias / alias | rating | short reason"
       ===================================================================== */
    var DB = [
        'niacinamide / vitamin b3|G|Evens tone and strengthens the skin barrier',
        'sodium hyaluronate / hyaluronic acid / hydrolyzed hyaluronic acid / sodium hyaluronate crosspolymer|G|Draws in and holds moisture',
        'glycerin / glycerine|G|Proven moisturiser that hydrates well',
        'panthenol / vitamin b5 / dl panthenol / d panthenol|G|Soothes and supports the skin barrier',
        'centella asiatica extract / centella asiatica leaf extract / centella asiatica / madecassoside / asiaticoside / madecassic acid / asiatic acid / centella asiatica leaf water|G|Calms redness and helps skin repair',
        'ceramide np / ceramide ap / ceramide eop / ceramide eos / ceramide ng / ceramide ns / ceramides / ceramide|G|Restores the skin barrier',
        'cholesterol|G|Barrier lipid that keeps skin supple',
        'squalane / squalene|G|Light, skin like moisturiser',
        'allantoin|G|Soothes and softens',
        'beta glucan / sodium carboxymethyl betaglucan / oat beta glucan|G|Soothes and hydrates',
        'tocopherol / tocopheryl acetate / vitamin e|G|Antioxidant that protects skin',
        'ascorbic acid / vitamin c / ascorbyl glucoside / ethyl ascorbic acid / sodium ascorbyl phosphate / magnesium ascorbyl phosphate / 3 o ethyl ascorbic acid|G|Brightening antioxidant',
        'retinol / retinal / retinaldehyde / hydroxypinacolone retinoate|G|Proven anti ageing active (use with care)',
        'bakuchiol|G|Gentle retinol alternative',
        'adenosine|G|Smooths the look of fine lines',
        'salicylic acid / betaine salicylate|G|Clears pores (can dry or sting if overused)',
        'azelaic acid|G|Calms redness and uneven tone',
        'lactic acid / mandelic acid / gluconolactone / lactobionic acid|G|Gentle exfoliating acid',
        'glycolic acid|G|Smooths texture (can irritate if overused)',
        'tranexamic acid|G|Helps fade dark marks',
        'alpha arbutin / arbutin|G|Helps fade dark marks',
        'zinc oxide|G|Mineral sun filter that is gentle on skin',
        'titanium dioxide|G|Mineral sun filter that is gentle on skin',
        'zinc pca / sodium pca|G|Balances oil and hydrates',
        'betaine / trehalose / sodium lactate|G|Hydrating, skin friendly humectant',
        'urea|G|Hydrates and softens rough skin',
        'bisabolol|G|Soothing and calming',
        'ectoin|G|Protects and soothes',
        'aloe barbadensis leaf juice / aloe barbadensis leaf extract / aloe vera / aloe barbadensis extract|G|Soothing and hydrating',
        'camellia sinensis leaf extract / green tea extract / camellia sinensis leaf water / camellia sinensis extract|G|Antioxidant and calming',
        'houttuynia cordata extract|G|Calms blemish prone skin',
        'artemisia princeps leaf extract / artemisia vulgaris extract / mugwort extract / artemisia capillaris extract|G|Calming plant extract',
        'snail secretion filtrate|G|Hydrates and supports skin repair',
        'bifida ferment lysate / galactomyces ferment filtrate / saccharomyces ferment filtrate / lactobacillus ferment|G|Fermented extract that conditions skin',
        'propolis extract|G|Soothing and antibacterial (rarely allergenic)',
        'madecassoside|G|Calms redness and helps skin repair',
        'jojoba seed oil / simmondsia chinensis seed oil / simmondsia chinensis jojoba seed oil|G|Light oil close to skin\'s own sebum',
        'argan oil / argania spinosa kernel oil|G|Nourishing, antioxidant rich oil',
        'shea butter / butyrospermum parkii butter / butyrospermum parkii shea butter|G|Rich, softening moisturiser',
        'oryza sativa bran extract / oryza sativa extract / rice extract / oryza sativa germ extract|G|Brightening and softening',
        'portulaca oleracea extract|G|Calms irritated skin',
        'glycyrrhiza glabra root extract / glycyrrhiza glabra extract / licorice root extract / ammonium glycyrrhizate / dipotassium glycyrrhizate|G|Soothes and brightens',
        'sodium polyglutamate / polyglutamic acid|G|Holds large amounts of moisture',
        'copper tripeptide 1 / palmitoyl tripeptide 1 / acetyl hexapeptide 8 / palmitoyl tetrapeptide 7 / palmitoyl pentapeptide 4 / myristoyl pentapeptide 17|G|Peptide that supports firmer looking skin',
        'collagen / hydrolyzed collagen|N|Surface hydrator; does not rebuild collagen',
        'water / aqua / eau / purified water|N|Base of the formula',
        'butylene glycol|N|Solvent that helps other ingredients absorb',
        'propanediol / 1 3 propanediol|N|Plant derived solvent and hydrator',
        '1 2 hexanediol / hexanediol|N|Solvent with mild preserving help',
        'caprylyl glycol / ethylhexylglycerin / pentylene glycol|N|Conditioner and preservative booster',
        'propylene glycol|N|Common solvent (can sting very sensitive skin)',
        'dipropylene glycol|N|Common solvent',
        'phenoxyethanol|N|Common preservative at safe, low levels',
        'chlorphenesin|N|Common preservative',
        'sodium benzoate / potassium sorbate / sorbic acid / benzoic acid|N|Common preservative',
        'methylparaben / ethylparaben|N|Well studied preservative at low levels',
        'disodium edta / tetrasodium edta / edta / trisodium edta|N|Helps keep the formula stable',
        'citric acid / sodium citrate / sodium hydroxide / potassium hydroxide / lactic acid solution / trisodium citrate|N|Adjusts the pH',
        'carbomer / acrylates crosspolymer / acrylates c10 30 alkyl acrylate crosspolymer / xanthan gum / hydroxyethylcellulose / cellulose gum / sclerotium gum / gellan gum / pullulan / agar|N|Thickener that gives texture',
        'cetearyl alcohol / cetyl alcohol / stearyl alcohol / behenyl alcohol / cetyl palmitate|N|Fatty alcohol that softens (not drying)',
        'dimethicone / cyclopentasiloxane / cyclohexasiloxane / phenyl trimethicone / trimethylsiloxysilicate / dimethiconol / amodimethicone / vinyl dimethicone|N|Silicone that gives a smooth finish',
        'caprylic capric triglyceride / ethylhexyl palmitate / isopropyl myristate / isononyl isononanoate / hydrogenated polyisobutene / polybutene / isododecane / squalane isomer|N|Emollient that softens the feel',
        'polysorbate 20 / polysorbate 60 / polysorbate 80 / sorbitan stearate / sorbitan olivate / glyceryl stearate / glyceryl stearate se / peg 100 stearate / lecithin / hydrogenated lecithin|N|Emulsifier that blends oil and water',
        'peg 40 hydrogenated castor oil / peg 60 hydrogenated castor oil / ppg 26 buteth 26|N|Solubiliser that blends ingredients',
        'mineral oil / paraffinum liquidum / petrolatum / paraffin / microcrystalline wax / ozokerite|N|Occlusive that seals in moisture',
        'lanolin|N|Rich occlusive (can bother wool sensitive skin)',
        'coconut oil / cocos nucifera oil|N|Rich oil that can clog pores for some',
        'sunflower seed oil / helianthus annuus seed oil / olea europaea fruit oil / olive oil / prunus amygdalus dulcis oil / sweet almond oil|N|Everyday nourishing oil',
        'beeswax / cera alba / candelilla wax / euphorbia cerifera wax / carnauba wax / copernicia cerifera wax / rhus verniciflua peel wax / synthetic wax|N|Wax that gives structure and glide',
        'ricinus communis seed oil / castor oil / hydrogenated castor oil|N|Gives gloss and slip',
        'mica / synthetic fluorphlogopite / sericite|N|Adds glow and slip',
        'silica / silica dimethyl silylate / hydrated silica / boron nitride / nylon 12 / polyethylene / polymethyl methacrylate / pmma / kaolin / calcium carbonate / magnesium stearate / zinc stearate / aluminum hydroxide|N|Texture and mattifying powder',
        'talc|N|Common powder base',
        'iron oxides / ci 77491 / ci 77492 / ci 77499 / ci 77891 / ci 77007 / ci 77510 / ci 77742 / ci 77288 / ci 77289|N|Mineral colour',
        'sodium chloride / magnesium sulfate / sodium acetate|N|Stabiliser',
        'cocamidopropyl betaine / sodium cocoyl glycinate / sodium cocoyl isethionate / decyl glucoside / lauryl glucoside / coco glucoside / disodium cocoamphodiacetate / sodium lauroyl sarcosinate|N|Mild cleansing agent',
        'sodium laureth sulfate|N|Foaming cleanser (milder than SLS, can dry sensitive skin)',
        'titanium dioxide nano|N|Sun filter or pigment',
        'avobenzone / butyl methoxydibenzoylmethane / octocrylene / ethylhexyl triazone / bis ethylhexyloxyphenol methoxyphenyl triazine / diethylamino hydroxybenzoyl hexyl benzoate / homosalate / ethylhexyl salicylate / ethylhexyl methoxycinnamate / octinoxate|N|Chemical UV filter',
        'benzyl alcohol|N|Preservative and solvent (can be an allergen for a few)',
        'triethanolamine / tromethamine / arginine / aminomethyl propanol|N|Adjusts the pH',
        'hamamelis virginiana extract / witch hazel / hamamelis virginiana leaf water|N|Toning extract (can feel drying)',
        'cetearyl olivate / sorbitan olivate / cetyl ethylhexanoate|N|Skin softening emollient',
        'tocopheryl / vitamin e acetate|G|Antioxidant that protects skin',
        'fragrance / parfum / aroma / perfume|B|Common cause of irritation and allergy',
        'alcohol denat / denatured alcohol / sd alcohol / sd alcohol 40 / alcohol / ethanol / isopropyl alcohol / ethyl alcohol / methanol|B|Drying and can irritate the barrier',
        'limonene / d limonene / linalool / citronellol / geraniol / citral / eugenol / isoeugenol / cinnamal / cinnamyl alcohol / coumarin / farnesol / benzyl salicylate / benzyl benzoate / benzyl cinnamate / hexyl cinnamal / amyl cinnamal / alpha isomethyl ionone / hydroxycitronellal / hydroxyisohexyl 3 cyclohexene carboxaldehyde / butylphenyl methylpropional|B|Fragrance allergen',
        'menthol / camphor / peppermint oil / mentha piperita oil / menthyl lactate|B|Cooling agent that can irritate',
        'methylisothiazolinone / methylchloroisothiazolinone / benzisothiazolinone|B|Preservative with a high allergy risk',
        'dmdm hydantoin / quaternium 15 / imidazolidinyl urea / diazolidinyl urea / bronopol / 2 bromo 2 nitropropane 1 3 diol / sodium hydroxymethylglycinate|B|Releases small amounts of formaldehyde',
        'sodium lauryl sulfate / sls / ammonium lauryl sulfate|B|Harsh cleanser that strips skin',
        'propylparaben / butylparaben / isobutylparaben / isopropylparaben|B|Paraben with hormone disruption concerns',
        'triclosan / triclocarban|B|Antibacterial with safety concerns',
        'oxybenzone / benzophenone 3 / benzophenone 1 / benzophenone 2 / benzophenone 4|B|UV filter linked to allergy and hormone concerns',
        'bha / butylated hydroxyanisole|B|Preservative with safety concerns',
        'hydroquinone|B|Strong lightener with safety restrictions',
        'toluene / formaldehyde / dibutyl phthalate / diethyl phthalate / dimethyl phthalate|B|Harsh chemical with safety concerns',
        'cyclotetrasiloxane|B|Silicone restricted in some regions',
        'lavandula angustifolia oil / lavender oil / lavandula angustifolia flower oil / citrus aurantium dulcis peel oil / citrus limon peel oil / citrus aurantium bergamia fruit oil / eucalyptus globulus leaf oil / cinnamomum zeylanicum bark oil / eugenia caryophyllus bud oil / cananga odorata flower oil / melaleuca alternifolia leaf oil / rosmarinus officinalis leaf oil / citrus grandis peel oil / citrus paradisi peel oil / citrus reticulata peel oil / mentha viridis leaf oil|B|Essential oil that can irritate or sensitise',
        'ci 42090 / ci 19140 / ci 15985 / ci 16035 / ci 17200 / ci 14700 / ci 45410|N|Synthetic colour'
    ];
    var MAP = {};
    function nk(s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim(); }
    DB.forEach(function (line) {
        var p = line.split('|'), r = p[1], note = p[2];
        p[0].split(' / ').forEach(function (n) { var k = nk(n); if (k && !MAP[k]) MAP[k] = { r: r, note: note }; });
    });
    var RULES = [
        [/\b(parfum|fragrance|perfume)\b/, 'B', 'Common cause of irritation and allergy'],
        [/\b(propyl|butyl|isobutyl|isopropyl)paraben\b/, 'B', 'Paraben with hormone disruption concerns'],
        [/\bparaben\b/, 'N', 'Well studied preservative at low levels'],
        [/\bsodium lauryl sulfate\b|\bammonium lauryl sulfate\b/, 'B', 'Harsh cleanser that strips skin'],
        [/\bisothiazolinone\b/, 'B', 'Preservative with a high allergy risk'],
        [/\b(citrus|lavand|mentha|eucalypt|cinnamom|eugenia|cananga|melaleuca|bergamia|peppermint|ylang)[a-z ]* (peel |leaf |flower |bark |bud |fruit )?oil\b/, 'B', 'Essential oil that can irritate or sensitise'],
        [/\bperfluoro|\bptfe\b/, 'B', 'Persistent synthetic chemical'],
        [/\bceramide\b/, 'G', 'Restores the skin barrier'],
        [/\b(hyaluron|hyaluronate)\b/, 'G', 'Draws in and holds moisture'],
        [/\b(peptide|tripeptide|tetrapeptide|pentapeptide|hexapeptide|oligopeptide|polypeptide|dipeptide)\b/, 'G', 'Peptide that supports firmer looking skin'],
        [/\b(centella|madecass|asiatic|cica)\b/, 'G', 'Calms redness and helps skin repair'],
        [/\b(tocopher|ascorb|panthen|niacin|allantoin|squalane|betaine|trehalose)\b/, 'G', 'Skin friendly active'],
        [/\bferment( filtrate| lysate)?\b/, 'G', 'Fermented extract that conditions skin'],
        [/\b(aloe|green tea|camellia sinensis|houttuynia|mugwort|artemisia|licorice|glycyrrhiz|chamomile|calendula|oat|avena)\b/, 'G', 'Soothing plant ingredient'],
        [/\b(peg|ppg|ceteareth|steareth|laureth|oleth) ?-? ?\d+/, 'N', 'Blends ingredients together'],
        [/\bci ?\d{5}\b/, 'N', 'Colourant'],
        [/\b(cetyl|stearyl|cetearyl|behenyl|myristyl) alcohol\b/, 'N', 'Fatty alcohol that softens (not drying)'],
        [/\b(alcohol denat|denatured alcohol|sd alcohol|isopropyl alcohol|ethanol)\b/, 'B', 'Drying and can irritate the barrier'],
        [/\b(glycol|diol)\b/, 'N', 'Solvent that helps other ingredients absorb'],
        [/\b(triglyceride|palmitate|stearate|myristate|ethylhexanoate|isononanoate|caprylate|laurate|oleate)\b/, 'N', 'Emollient that softens the feel'],
        [/\b(dimethicone|siloxane|silicone|cyclomethicone|trimethicone)\b/, 'N', 'Silicone that gives a smooth finish'],
        [/\b(gum|cellulose|carbomer|acrylate|acrylamide|polyacryl)\b/, 'N', 'Thickener that gives texture'],
        [/\b(extract|ferment|leaf water|flower water|juice)\b/, 'N', 'Plant extract (benefit depends on the amount)'],
        [/\b(oil|butter)\b/, 'N', 'Nourishing oil or butter']
    ];
    function rate(name) {
        var k = nk(name);
        if (!k) return null;
        if (MAP[k]) return MAP[k];
        var k2 = nk(String(name).replace(/\(.*?\)/g, ' ')); /* "Water (Aqua)" */
        if (k2 && MAP[k2]) return MAP[k2];
        var inner = String(name).match(/\(([^)]+)\)/);
        if (inner && MAP[nk(inner[1])]) return MAP[nk(inner[1])];
        for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(k2 || k)) return { r: RULES[i][1], note: RULES[i][2] };
        return { r: 'N', note: 'Not in our ingredient list, so shown as neutral', unknown: true };
    }
    var HIGH = /isothiazolinone|dmdm|quaternium 15|formaldehyde|triclosan|hydroquinone|toluene|phthalate/;
    function cap(s) { return s.replace(/\s+/g, ' ').trim().replace(/(^|[\s(\/-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }

    /* =====================================================================
       KOREAN LABELS  (전성분): Korean ingredient names are translated to their
       English (INCI) names first, then rated exactly like English ones.
       ===================================================================== */
    var HAN = /[\uac00-\ud7a3]/;
    var KO_DB = ["정제수 / 물 / 순수|Water", "글리세린|Glycerin", "부틸렌글라이콜 / 부틸렌글리콜|Butylene Glycol", "프로필렌글라이콜 / 프로필렌글리콜|Propylene Glycol", "다이프로필렌글라이콜 / 디프로필렌글리콜|Dipropylene Glycol", "프로판다이올 / 프로판디올 / 1,3-프로판디올|Propanediol", "1,2-헥산다이올 / 1,2-헥산디올 / 헥산다이올|1,2-Hexanediol", "펜틸렌글라이콜 / 펜틸렌글리콜|Pentylene Glycol", "카프릴릴글라이콜 / 카프릴릴글리콜|Caprylyl Glycol", "에틸헥실글리세린|Ethylhexylglycerin", "변성알코올 / 변성에탄올|Alcohol Denat.", "에탄올 / 알코올 / 에틸알코올|Alcohol", "이소프로필알코올 / 아이소프로필알코올|Isopropyl Alcohol", "나이아신아마이드 / 니아신아마이드|Niacinamide", "판테놀 / 디엘판테놀 / 디판테놀|Panthenol", "소듐하이알루로네이트 / 소듐히알루로네이트 / 히알루론산나트륨|Sodium Hyaluronate", "하이알루로닉애씨드 / 히알루론산|Hyaluronic Acid", "가수분해히알루론산 / 하이드롤라이즈드하이알루로닉애씨드|Hydrolyzed Hyaluronic Acid", "알란토인|Allantoin", "베타인|Betaine", "트레할로스|Trehalose", "아데노신|Adenosine", "토코페롤|Tocopherol", "토코페릴아세테이트|Tocopheryl Acetate", "아스코빅애씨드 / 아스코르빈산|Ascorbic Acid", "에틸아스코빅애씨드|Ethyl Ascorbic Acid", "아스코빌글루코사이드|Ascorbyl Glucoside", "소듐아스코빌포스페이트|Sodium Ascorbyl Phosphate", "마그네슘아스코빌포스페이트|Magnesium Ascorbyl Phosphate", "레티놀|Retinol", "레티날 / 레티날데하이드|Retinal", "하이드록시피나콜론레티노에이트|Hydroxypinacolone Retinoate", "바쿠치올|Bakuchiol", "살리실릭애씨드 / 살리실산|Salicylic Acid", "베타인살리실레이트|Betaine Salicylate", "글라이콜릭애씨드 / 글리콜산|Glycolic Acid", "락틱애씨드 / 젖산|Lactic Acid", "만델릭애씨드|Mandelic Acid", "글루코노락톤|Gluconolactone", "락토바이오닉애씨드|Lactobionic Acid", "아젤라익애씨드|Azelaic Acid", "트라넥사믹애씨드 / 트라넥삼산|Tranexamic Acid", "알파알부틴|Alpha-Arbutin", "알부틴|Arbutin", "시트릭애씨드 / 구연산|Citric Acid", "소듐시트레이트|Sodium Citrate", "소듐하이드록사이드 / 수산화나트륨|Sodium Hydroxide", "포타슘하이드록사이드|Potassium Hydroxide", "트로메타민|Tromethamine", "아르기닌|Arginine", "트리에탄올아민 / 트라이에탄올아민|Triethanolamine", "세라마이드엔피 / 세라마이드np|Ceramide NP", "세라마이드에이피 / 세라마이드ap|Ceramide AP", "세라마이드이오피 / 세라마이드eop|Ceramide EOP", "세라마이드|Ceramide", "콜레스테롤|Cholesterol", "스쿠알란|Squalane", "스쿠알렌|Squalene", "베타글루칸 / 소듐카복시메틸베타글루칸|Beta-Glucan", "폴리글루탐산 / 소듐폴리글루타메이트|Polyglutamic Acid", "우레아|Urea", "비사보롤 / 비사볼올|Bisabolol", "엑토인|Ectoin", "징크옥사이드 / 산화아연|Zinc Oxide", "티타늄디옥사이드 / 이산화티탄|Titanium Dioxide", "징크피씨에이|Zinc PCA", "소듐피씨에이|Sodium PCA", "소듐락테이트|Sodium Lactate", "병풀추출물 / 센텔라아시아티카추출물 / 병풀잎추출물|Centella Asiatica Extract", "병풀잎수|Centella Asiatica Leaf Water", "마데카소사이드|Madecassoside", "아시아티코사이드|Asiaticoside", "마데카식애씨드|Madecassic Acid", "아시아틱애씨드|Asiatic Acid", "녹차추출물 / 녹차잎추출물 / 카멜리아시넨시스잎추출물|Green Tea Extract", "알로에베라잎추출물 / 알로에베라추출물 / 알로에추출물|Aloe Barbadensis Leaf Extract", "알로에베라잎즙 / 알로에베라잎물|Aloe Barbadensis Leaf Juice", "어성초추출물|Houttuynia Cordata Extract", "쑥추출물 / 쑥잎추출물|Artemisia Princeps Leaf Extract", "쌀추출물|Rice Extract", "쌀겨추출물|Oryza Sativa Bran Extract", "쌀발효여과물|Rice Ferment Filtrate", "마치현추출물 / 쇠비름추출물|Portulaca Oleracea Extract", "감초추출물 / 감초뿌리추출물|Licorice Root Extract", "프로폴리스추출물|Propolis Extract", "인삼추출물 / 인삼뿌리추출물|Panax Ginseng Root Extract", "달팽이분비물여과물 / 달팽이점액여과물|Snail Secretion Filtrate", "비피다발효용해물|Bifida Ferment Lysate", "갈락토미세스발효여과물|Galactomyces Ferment Filtrate", "사카로마이세스발효여과물 / 사카로미세스발효여과물|Saccharomyces Ferment Filtrate", "락토바실러스발효물|Lactobacillus Ferment", "호호바씨오일 / 호호바오일|Jojoba Seed Oil", "아르간커넬오일 / 아르간오일|Argan Oil", "시어버터|Shea Butter", "해바라기씨오일|Sunflower Seed Oil", "올리브열매오일 / 올리브오일|Olive Oil", "코코넛오일 / 코코스뉴시페라오일|Coconut Oil", "스위트아몬드오일|Sweet Almond Oil", "티트리잎오일 / 티트리오일|Tea Tree Leaf Oil", "라벤더오일 / 라벤더꽃오일|Lavender Oil", "페퍼민트오일|Peppermint Oil", "유칼립투스잎오일|Eucalyptus Globulus Leaf Oil", "레몬껍질오일|Citrus Limon Peel Oil", "페녹시에탄올|Phenoxyethanol", "클로르페네신 / 클로페네신|Chlorphenesin", "소듐벤조에이트|Sodium Benzoate", "포타슘소르베이트|Potassium Sorbate", "소르빅애씨드|Sorbic Acid", "벤조익애씨드|Benzoic Acid", "메틸파라벤|Methylparaben", "에틸파라벤|Ethylparaben", "프로필파라벤|Propylparaben", "부틸파라벤|Butylparaben", "벤질알코올|Benzyl Alcohol", "메틸이소치아졸리논 / 메칠이소치아졸리논|Methylisothiazolinone", "메틸클로로이소치아졸리논|Methylchloroisothiazolinone", "디엠디엠하이단토인|DMDM Hydantoin", "카보머|Carbomer", "잔탄검|Xanthan Gum", "하이드록시에틸셀룰로오스|Hydroxyethylcellulose", "셀룰로오스검|Cellulose Gum", "젤란검|Gellan Gum", "풀루란|Pullulan", "아크릴레이트/c10-30알킬아크릴레이트크로스폴리머 / 아크릴레이트c10-30알킬아크릴레이트크로스폴리머|Acrylates/C10-30 Alkyl Acrylate Crosspolymer", "아크릴레이트크로스폴리머|Acrylates Crosspolymer", "다이소듐이디티에이 / 디소듐이디티에이 / 이디티에이이나트륨|Disodium EDTA", "세테아릴알코올 / 세틸스테아릴알코올|Cetearyl Alcohol", "세틸알코올|Cetyl Alcohol", "스테아릴알코올|Stearyl Alcohol", "베헤닐알코올|Behenyl Alcohol", "글리세릴스테아레이트|Glyceryl Stearate", "폴리소르베이트20|Polysorbate 20", "폴리소르베이트60|Polysorbate 60", "폴리소르베이트80|Polysorbate 80", "소르비탄스테아레이트|Sorbitan Stearate", "소르비탄올리베이트|Sorbitan Olivate", "세테아릴올리베이트|Cetearyl Olivate", "레시틴|Lecithin", "수소첨가레시틴 / 하이드로제네이티드레시틴|Hydrogenated Lecithin", "피이지60하이드로제네이티드캐스터오일 / 피이지-60수소첨가피마자유|PEG-60 Hydrogenated Castor Oil", "피이지40하이드로제네이티드캐스터오일 / 피이지-40수소첨가피마자유|PEG-40 Hydrogenated Castor Oil", "카프릴릭/카프릭트리글리세라이드 / 카프릴릭카프릭트리글리세라이드 / 카프릴릭/카프릭트라이글리세라이드|Caprylic/Capric Triglyceride", "에틸헥실팔미테이트|Ethylhexyl Palmitate", "이소프로필미리스테이트|Isopropyl Myristate", "다이메티콘 / 디메티콘|Dimethicone", "사이클로펜타실록세인 / 사이클로펜타실록산|Cyclopentasiloxane", "사이클로헥사실록세인|Cyclohexasiloxane", "페닐트라이메티콘 / 페닐트리메티콘|Phenyl Trimethicone", "미네랄오일 / 광물유|Mineral Oil", "페트롤라툼 / 바셀린|Petrolatum", "라놀린|Lanolin", "소듐클로라이드 / 염화나트륨 / 정제소금|Sodium Chloride", "마그네슘설페이트|Magnesium Sulfate", "글리세릴카프릴레이트|Glyceryl Caprylate", "코카미도프로필베타인|Cocamidopropyl Betaine", "소듐코코일글리시네이트|Sodium Cocoyl Glycinate", "소듐코코일이세티오네이트|Sodium Cocoyl Isethionate", "소듐라우릴설페이트|Sodium Lauryl Sulfate", "소듐라우레스설페이트|Sodium Laureth Sulfate", "데실글루코사이드|Decyl Glucoside", "라우릴글루코사이드|Lauryl Glucoside", "코코글루코사이드|Coco Glucoside", "에틸헥실메톡시신나메이트|Ethylhexyl Methoxycinnamate", "옥토크릴렌|Octocrylene", "부틸메톡시디벤조일메탄|Butyl Methoxydibenzoylmethane", "에틸헥실트리아존|Ethylhexyl Triazone", "비스에틸헥실옥시페놀메톡시페닐트리아진|Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine", "디에틸아미노하이드록시벤조일헥실벤조에이트|Diethylamino Hydroxybenzoyl Hexyl Benzoate", "호모살레이트|Homosalate", "에틸헥실살리실레이트|Ethylhexyl Salicylate", "옥시벤존|Oxybenzone", "향료 / 향 / 인공향료 / 천연향료|Fragrance", "리모넨|Limonene", "리날룰|Linalool", "시트로넬올|Citronellol", "제라니올|Geraniol", "시트랄|Citral", "유제놀 / 오이게놀|Eugenol", "쿠마린|Coumarin", "벤질살리실레이트|Benzyl Salicylate", "헥실신남알|Hexyl Cinnamal", "부틸페닐메틸프로피오날|Butylphenyl Methylpropional", "하이드록시시트로넬알|Hydroxycitronellal", "멘톨|Menthol", "캄퍼 / 장뇌|Camphor", "마이카|Mica", "탈크 / 활석|Talc", "실리카|Silica", "카올린|Kaolin", "적색산화철 / 산화철|Iron Oxides", "펩타이드 / 펩타이드복합체|Peptide Complex", "구리트리펩타이드1 / 코퍼트리펩타이드1|Copper Tripeptide-1", "팔미토일트리펩타이드1|Palmitoyl Tripeptide-1", "아세틸헥사펩타이드8|Acetyl Hexapeptide-8", "팔미토일펜타펩타이드4|Palmitoyl Pentapeptide-4", "콜라겐|Collagen", "가수분해콜라겐 / 하이드롤라이즈드콜라겐|Hydrolyzed Collagen", "소듐디엔에이 / 피디알엔|Sodium DNA"];
    var KO_PLANTS = ["병풀|Centella Asiatica", "녹차|Green Tea", "쑥|Mugwort", "어성초|Houttuynia Cordata", "알로에|Aloe", "쌀|Rice", "인삼|Ginseng", "홍삼|Red Ginseng", "감초|Licorice", "카모마일|Chamomile", "캐모마일|Chamomile", "라벤더|Lavender", "장미|Rose", "티트리|Tea Tree", "프로폴리스|Propolis", "해바라기|Sunflower", "호호바|Jojoba", "시어|Shea", "쇠비름|Portulaca Oleracea", "마치현|Portulaca Oleracea", "자작나무|Birch", "대두|Soybean", "콩|Soybean", "복숭아|Peach", "청매실|Green Plum", "매실|Plum", "녹두|Mung Bean", "귀리|Oat", "오트|Oat", "레몬|Lemon", "라임|Lime", "유자|Yuzu", "감귤|Mandarin", "포도|Grape", "딸기|Strawberry", "블루베리|Blueberry", "석류|Pomegranate", "연꽃|Lotus", "연잎|Lotus Leaf", "동백|Camellia", "동백꽃|Camellia", "목련|Magnolia", "작약|Peony", "모란|Peony", "국화|Chrysanthemum", "해조|Seaweed", "다시마|Kelp", "미역|Seaweed", "검은콩|Black Soybean", "흑미|Black Rice", "현미|Brown Rice", "율무|Job's Tears", "어성|Houttuynia", "수세미|Luffa", "마늘|Garlic", "생강|Ginger", "당근|Carrot", "토마토|Tomato", "오이|Cucumber", "사과|Apple", "배|Pear", "꿀|Honey", "달팽이|Snail"];
    var KOMAP = {}, KOKEYS = [], KOPL = {};
    function kn(s) {
        return String(s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[\s\u00b7.,'\u2019"`*\u2020()\[\]\-\/:;]/g, '')
            .replace(/다이/g, '디').replace(/아이소/g, '이소').replace(/글라이/g, '글리').replace(/하이드/g, '히드').replace(/하이알/g, '히알').replace(/싸이/g, '사이')
            .replace(/에스터/g, '에스테르').replace(/세이트/g, '세이트').replace(/트라이/g, '트리').replace(/메칠/g, '메틸').replace(/히드록시/g, '히드록시');
    }
    KO_DB.forEach(function (line) {
        var p = line.split('|'), en = p[1];
        p[0].split(' / ').forEach(function (n) { var k = kn(n); if (k && !KOMAP[k]) { KOMAP[k] = en; KOKEYS.push(k); } });
    });
    KO_PLANTS.forEach(function (line) { var p = line.split('|'); var k = kn(p[0]); if (k) KOPL[k] = p[1]; });
    function lev(a, b, max) {
        if (Math.abs(a.length - b.length) > max) return max + 1;
        var prev = [], i, j;
        for (j = 0; j <= b.length; j++) prev[j] = j;
        for (i = 1; i <= a.length; i++) {
            var cur = [i], best = i;
            for (j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
            if (best > max) return max + 1;
            prev = cur;
        }
        return prev[b.length];
    }
    /* returns the English name for a Korean ingredient or '' when we do not know it */
    function translateKo(part) {
        var k = kn(part); if (!k) return '';
        if (KOMAP[k]) return KOMAP[k];
        var m = k.match(/^(.+?)(잎|뿌리|꽃|열매|씨|줄기|껍질|종자|과실)?(추출물|추출액|엑스)$/);
        if (m && KOPL[m[1]]) { var part2 = { '잎': ' Leaf', '뿌리': ' Root', '꽃': ' Flower', '열매': ' Fruit', '씨': ' Seed', '줄기': ' Stem', '껍질': ' Peel', '종자': ' Seed', '과실': ' Fruit' }[m[2]] || ''; return KOPL[m[1]] + part2 + ' Extract'; }
        m = k.match(/^(.+?)(씨|종자|열매|잎|꽃)?(오일|유)$/);
        if (m && KOPL[m[1]]) return KOPL[m[1]] + ({ '씨': ' Seed', '종자': ' Seed', '열매': ' Fruit', '잎': ' Leaf', '꽃': ' Flower' }[m[2]] || '') + ' Oil';
        m = k.match(/^(.+?)(잎|꽃)?(수|워터)$/);
        if (m && KOPL[m[1]]) return KOPL[m[1]] + ({ '잎': ' Leaf', '꽃': ' Flower' }[m[2]] || '') + ' Water';
        m = k.match(/^(.+?)(발효여과물|발효물|발효용해물)$/);
        if (m && KOPL[m[1]]) return KOPL[m[1]] + ' Ferment';
        if (k.length >= 4) {
            var max = k.length >= 9 ? 2 : 1, best = '', bd = max + 1;
            for (var i = 0; i < KOKEYS.length; i++) { var d = lev(k, KOKEYS[i], max); if (d < bd) { bd = d; best = KOKEYS[i]; if (d === 0) break; } }
            if (best) return KOMAP[best];
        }
        return '';
    }
    function rateAny(n) {
        if (HAN.test(n)) { var en = translateKo(n); return en ? rate(en) : { r: 'N', note: 'We could not translate this Korean name yet, so it is shown as neutral', unknown: true }; }
        return rate(n);
    }

    function splitIngredients(text) {
        var t = String(text || '').replace(/\r/g, '\n').replace(/([\uac00-\ud7a3])[ \t]+(?=[\uac00-\ud7a3])/g, '$1');   /* the reader puts gaps between Korean letters */
        var m = t.match(/(?:ingredients?|inci|composition|ingr[eé]dients|全成分|전성분|성분)\s*[:：\-]?\s*([\s\S]+)/i);
        if (m) t = m[1];
        t = t.replace(/\s*\n\s*/g, ' ').replace(/\bmay contain\b[\s\S]*$/i, '').replace(/\bcaution\b[\s\S]*$/i, '').replace(/\bdirections?\b[\s\S]*$/i, '').replace(/\bhow to use\b[\s\S]*$/i, '').replace(/(사용방법|사용법|주의사항|사용 ?시 ?주의)[\s\S]*$/, '');
        t = t.replace(/(\d),(?=\d)/g, '$1\u0001');   /* keep "1,2-Hexanediol" in one piece */
        var parts = [], depth = 0, cur = '';
        for (var i = 0; i < t.length; i++) {
            var ch = t[i];
            if (ch === '(') depth++; if (ch === ')') depth = Math.max(0, depth - 1);
            if ((ch === ',' || ch === ';' || ch === '•' || ch === '·' || ch === '、' || ch === '，') && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
        }
        parts.push(cur);
        var seen = {}, out = [];
        parts.forEach(function (p) {
            p = p.replace(/\u0001/g, ',').replace(/\*+/g, '').replace(/[.\s]+$/g, '').replace(/^[\s.\-–:]+/, '').replace(/\s+/g, ' ').trim();
            if (p.length > 70 || !/[a-z\uac00-\ud7a3]/i.test(p)) return;
            if (p.length < 2 && !(HAN.test(p) && translateKo(p))) return;
            if (HAN.test(p) && !translateKo(p) && kn(p).length < 3) return;   /* stray characters from the photo */
            var k = nk(p) || kn(p); if (!k || seen[k]) return; seen[k] = 1; out.push(p);
        });
        return out;
    }
    function analyse(list) {
        var rows = list.map(function (n) {
            var ko = HAN.test(n), en = ko ? translateKo(n) : n, r = ko ? rateAny(n) : rate(n), nm = en || n;
            return { name: cap(nm), ko: ko && en ? n : '', r: r.r, note: r.note, unknown: !!r.unknown, hi: HIGH.test(nk(nm)) };
        });
        var g = 0, n = 0, b = 0, hi = 0;
        rows.forEach(function (x) { if (x.r === 'G') g++; else if (x.r === 'B') b++; else n++; if (x.hi) hi++; });
        var score = rows.length ? (g + n * 0.7) / rows.length * 10 - hi * 1.0 : 0;
        score = Math.max(1, Math.min(10, Math.round(score * 10) / 10));
        return { rows: rows, g: g, n: n, b: b, score: score };
    }

    /* ---------- product lookup (by name) ---------- */
    var STOP = { the: 1, and: 1, for: 1, with: 1, of: 1, a: 1, in: 1, ml: 1, g: 1, gel: 0 };
    function toks(s) { return nk(s).split(' ').filter(function (w) { return w.length > 1 && !STOP[w]; }); }
    function findProduct(text, strict) {
        if (typeof searchProducts === 'undefined' || !searchProducts.length) return null;
        var hay = ' ' + nk(text) + ' ', hset = {}, qt = toks(text); qt.forEach(function (w) { hset[w] = 1; });
        var best = null, bs = 0;
        searchProducts.forEach(function (e) {
            var nm = nk(e.name), score = 0;
            if (nm.length > 3 && hay.indexOf(' ' + nm + ' ') > -1) score = 100 + nm.length;
            else if (!strict) {
                var t = toks(e.name + ' ' + e.brand); if (!t.length) return;
                var pset = {}; t.forEach(function (w) { pset[w] = 1; });
                var hit = t.filter(function (w) { return hset[w]; }).length, nt = toks(e.name).filter(function (w) { return hset[w]; }).length;
                score = hit >= 2 && nt >= 1 ? (hit / t.length) * 60 + nt * 3 : 0;
                /* a short typed name: every word typed is part of the product's name or brand */
                if (qt.length >= 2 && qt.length <= 6 && nt >= 1 && qt.every(function (w) { return pset[w]; })) score = Math.max(score, 30 + qt.length * 6 + (hit / t.length) * 10);
            }
            if (score > bs) { bs = score; best = e; }
        });
        return bs >= 30 ? best : null;
    }
    function productIngredients(e) {
        var p = e.card && NWCard.text(e.card, 'ing');
        if (!p) return [];
        return splitIngredients(p.replace(/^\s*key ingredients:?/i, ''));
    }

    /* =====================================================================
       THE DIALOG
       ===================================================================== */
    var overlay, box, stream, loop, detector, zxP, ocrP, ocrCb, camGen = 0, busy = false, lastFocus;
    function stopCam() { camGen++; clearInterval(loop); loop = null; if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
    function shut() { stopCam(); if (ocrP) { ocrP.then(function (w) { return w.terminate(); }).catch(function () {}); ocrP = null; } if (overlay) { overlay.remove(); overlay = null; } document.removeEventListener('keydown', onKey); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    function onKey(e) { if (e.key === 'Escape') shut(); }
    function b(text, fn, cls) { var x = el('button', cls || '', text); x.type = 'button'; x.onclick = fn; return x; }
    function head(title, sub) { var f = document.createDocumentFragment(); f.append(el('h3', '', title)); if (sub) f.append(el('p', 'nws-sub', sub)); return f; }
    function show() { box.replaceChildren.apply(box, arguments); box.scrollTop = 0; }
    function open() {
        if (overlay) return;
        lastFocus = document.activeElement;
        overlay = el('div'); overlay.id = 'nwScan';
        overlay.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Product scanner"></div>';
        box = overlay.firstChild;
        overlay.addEventListener('click', function (e) { if (e.target === overlay) shut(); });
        document.body.appendChild(overlay); document.addEventListener('keydown', onKey);
        menu();
        ensureZX().catch(function () {});   /* load the barcode reader now so the first scan is instant */
    }
    btn.onclick = open;
    var sbox = document.querySelector('.search-container');
    if (sbox) {
        var sb = document.createElement('button'); sb.type = 'button'; sb.className = 'scan-in';
        sb.setAttribute('aria-label', 'Scan a product'); sb.setAttribute('aria-haspopup', 'dialog'); sb.title = 'Scan a product';
        sb.innerHTML = btn.innerHTML; sb.onclick = open; sbox.appendChild(sb);
    }

    function menu() {
        stopCam();
        function opt(icon, title, sub, fn, cls) {
            var o = el('button', 'nws-opt ' + cls); o.type = 'button'; o.onclick = fn;
            var i = el('span', 'nws-ico'); i.innerHTML = icon;
            var t = el('span', 'nws-t'); t.append(el('b', '', title), el('small', '', sub));
            o.append(i, t); return o;
        }
        show(head('Product scanner', 'What would you like to check?'),
            opt(ICON.shield, 'Product Authenticity Check', 'Identify whether a product is authentic or counterfeit', packScreen, 'auth'),
            opt(ICON.leaf, 'Check the product ingredients', 'Scan the product name or ingredient list', ingScreen, 'ing'),
            opt(ICON.shelf, 'Shelf scan', 'Photo of your products: check your routine', function () { shut(); window.__nwFromScan = 1; if (window.NewriaIdeas) NewriaIdeas.shelf(); }, 'shelf'),
            opt(ICON.dupe, 'Find a similar product', 'Love a product? See the closest match we sell', function () { shut(); window.__nwFromScan = 1; if (window.NewriaIdeas) NewriaIdeas.dupe(); }, 'dupe'),
            opt(ICON.fresh, 'Check the expiry date', 'Scan the date or batch code on the product', function () { shut(); window.__nwFromScan = 1; if (window.NewriaIdeas2) NewriaIdeas2.fresh(); }, 'fresh'),
            opt(ICON.shade, 'Shade matcher', 'Find your lip tint shade', function () { shut(); window.__nwFromScan = 1; if (window.NewriaIdeas2) NewriaIdeas2.shade(); }, 'shade'),
            b('Cancel', shut, 'nws-alt'));
    }

    /* ---------- authenticity ---------- */
    function ensureZX() {
        if (zxP) return zxP;
        zxP = (async function () {
            if (!window.ZXing) await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
            var hints = new Map();
            hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
            hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.QR_CODE, ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E, ZXing.BarcodeFormat.CODE_128, ZXing.BarcodeFormat.CODE_39, ZXing.BarcodeFormat.DATA_MATRIX]);
            var r = new ZXing.MultiFormatReader(); r.setHints(hints);
            try { var w = document.createElement('canvas'); w.width = 320; w.height = 240; r.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(w)))); } catch (e) {}   /* warm-up so the first real frame is fast */
            return r;
        })();
        zxP.catch(function () { zxP = null; });
        return zxP;
    }
    async function decodeCanvas(c) {
        if (window.BarcodeDetector) {
            try {
                if (!detector) {
                    var want = ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'data_matrix'], sup = BarcodeDetector.getSupportedFormats ? await BarcodeDetector.getSupportedFormats() : want;
                    detector = new BarcodeDetector({ formats: want.filter(function (f) { return sup.indexOf(f) > -1; }) });
                }
                var f = await detector.detect(c); if (f && f.length) return f[0].rawValue;
            } catch (e) {}
        }
        try {
            var r = await ensureZX();
            var res = r.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c))));
            return res.getText();
        } catch (e) { return ''; }
    }
    async function decodeImage(src) {
        var sizes = [1600, 1000, 2400, 700], t = await decodeCanvas(await imgToCanvas(src, sizes[0]));
        for (var i = 1; !t && i < sizes.length; i++) { try { t = await decodeCanvas(await imgToCanvas(src, sizes[i])); } catch (e) {} }
        return t;
    }
    function imgToCanvas(src, max) {
        return new Promise(function (res, rej) {
            var im = new Image();
            im.onload = function () {
                var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
                c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c);
            };
            im.onerror = function () { rej(new Error('bad image')); }; im.src = src;
        });
    }
    function pickFile(onPick, capture) {
        var i = document.createElement('input'); i.type = 'file'; i.accept = capture ? 'image/*' : 'image/jpeg,image/png,image/webp,image/heic,image/heif'; if (capture) i.capture = 'environment';   /* gallery: photos only */
        i.onchange = function () { if (i.files[0]) onPick(URL.createObjectURL(i.files[0])); }; i.click();
    }
    async function startCamera(v) {
        var gen = camGen, s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (gen !== camGen) { s.getTracks().forEach(function (t) { t.stop(); }); throw new Error('cancelled'); }   /* screen was closed while the camera was starting */
        stream = s;
        try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
        v.srcObject = stream; v.muted = true; v.playsInline = true; await v.play().catch(function () {});
    }

    function authScreen() {
        stopCam();
        var err = el('p', 'nws-err'), frame = el('div', 'nws-frame'), v = el('video'), hint = el('p', 'nws-hint', 'Point the camera at the Newria QR code or barcode on the pack');
        frame.append(v, el('i', 'c1'), el('i', 'c2'), el('i', 'c3'), el('i', 'c4'), el('span', 'nws-line'));
        var row = el('div', 'nws-row'), retry = b('Allow camera', authScreen, 'nws-dark');
        retry.hidden = true;
        row.append(retry, b('Upload photo', function () {
            pickFile(async function (src) {
                err.textContent = 'Reading the code…';
                try { var t = await decodeImage(src); if (t) go(t); else err.textContent = 'We could not find a QR code or barcode in that photo. Try a closer, sharper photo.'; }
                catch (e) { err.textContent = 'That file is not a readable photo.'; }
            });
        }, 'nws-alt'));
        var pk = el('div', 'nws-pack');
        pk.append(el('b', '', 'No code or want a closer look?'), el('small', '', 'Newria AI checks the packaging for signs of a fake.'), b('Check the packaging', packScreen, 'nws-dark'));
        show(head('Check the product authenticity', 'QR code and barcode verification is available only for products purchased from Newria.'), frame, hint, err, row, pk, b('Back', menu, 'nws-alt'));
        var done = false;
        async function go(raw) {
            if (done || !String(raw || '').trim()) return; done = true; stopCam();
            show(head('Checking…'), el('p', 'nws-sub', 'Looking this code up in Newria records.'));
            var r = await verifyCode(raw); authResult(r, raw);
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { frame.hidden = true; hint.textContent = 'Camera is not available in this browser. Upload a photo of the QR code or barcode instead.'; return; }
        var gen = camGen;
        startCamera(v).then(function () {
            if (gen !== camGen) return;
            var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
            loop = setInterval(async function () {
                if (busy || done || !v.videoWidth) return; busy = true;
                try {
                    var k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
                    x.drawImage(v, 0, 0, c.width, c.height); var t = await decodeCanvas(c); if (t) go(t);
                } finally { busy = false; }
            }, 200);
        }).catch(function () { if (gen !== camGen) return; frame.hidden = true; retry.hidden = false; hint.textContent = 'Please allow camera access to scan the QR code or barcode. If it was blocked, switch it on in your browser settings, then tap Allow camera.'; });
    }
    /* ---------- packaging check with Newria AI ---------- */
    var PACK_STEPS = [['Front', 'Show the front of the product'], ['Back', 'Show the back label (ingredients and batch code)']];
    function packScreen() {
        stopCam();
        function tile(icon, label, fn, cls) { var t = el('button', 'nws-tile ' + cls); t.type = 'button'; t.onclick = fn; var i = el('span', 'nws-ti'); i.textContent = icon; t.append(i, label); return t; }
        var tiles = el('div', 'nws-tiles');
        tiles.append(tile('📷', 'Scan the product', function () { packCamera([], 0); }, 'cam'), tile('🖼️', 'Upload from gallery', packGallery, 'gal'));
        show(head('Product Authenticity Check', 'Identify whether a product is authentic or counterfeit. Show Newria AI the front and back and she looks for signs of a fake.'), tiles,
            el('p', 'nws-hint', 'Tip: use good light and hold the product close so the small print is sharp.'), b('Back', menu, 'nws-alt'));
    }
    function packShot(c) { var k = Math.min(1, 1280 / Math.max(c.width, c.height)); if (k < 1) { var d = document.createElement('canvas'); d.width = Math.round(c.width * k); d.height = Math.round(c.height * k); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); c = d; } return c.toDataURL('image/jpeg', 0.82); }
    function packThumbs(shots) { var r = el('div', 'nws-thumbs'); shots.forEach(function (s) { var f = el('figure'), im = el('img'); im.src = s.src; im.alt = s.label; f.append(im, el('figcaption', '', s.label)); r.append(f); }); return r; }
    async function packCamera(shots, step) {
        stopCam();
        if (step >= PACK_STEPS.length) return packCheck(shots);
        var st = PACK_STEPS[step], v = el('video'), frame = el('div', 'nws-frame wide'), err = el('p', 'nws-err');
        frame.append(v, el('i', 'c1'), el('i', 'c2'), el('i', 'c3'), el('i', 'c4'));
        var cap = b('Capture ' + st[0].toLowerCase(), function () {
            if (!v.videoWidth) return;
            var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
            packCamera(shots.concat({ label: st[0], src: packShot(c) }), step + 1);
        }, 'nws-dark');
        var parts = [head('Step ' + (step + 1) + ' of ' + PACK_STEPS.length + ': ' + st[0], st[1]), frame, err, cap];
        if (shots.length) parts.push(packThumbs(shots));
        parts.push(b('Upload from gallery instead', packGallery, 'nws-alt'), b('Back', packScreen, 'nws-alt'));
        show.apply(null, parts);
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { stepPhoto(); return; }
        try { await startCamera(v); }
        catch (e) { if (overlay) { frame.hidden = true; cap.hidden = true; err.textContent = 'Camera access was not allowed. You can take the photos with your camera app instead.'; stepPhoto(); } }
        /* no live camera: open the phone camera for this one photo */
        function stepPhoto() {
            frame.hidden = true; cap.hidden = true;
            var t = b('Take the ' + st[0].toLowerCase() + ' photo', function () {
                pickFile(async function (u) { try { var c = await imgToCanvas(u, 1280); packCamera(shots.concat({ label: st[0], src: c.toDataURL('image/jpeg', 0.82) }), step + 1); } catch (e2) { err.textContent = 'That photo could not be opened. Please try again.'; } }, true);
            }, 'nws-dark');
            cap.after(t);
        }
    }
    /* two fixed slots, one photo each, so only a front and a back can ever be sent */
    function packGallery() {
        stopCam();
        var shots = [null, null], tiles = el('div', 'nws-tiles'), err = el('p', 'nws-err');
        var go = b('Check this product', function () { if (shots[0] && shots[1]) packCheck(shots.slice()); }, 'nws-dark');
        go.disabled = true; go.style.opacity = '0.45';
        PACK_STEPS.forEach(function (st, n) {
            var name = st[0] + ' of product', t = el('button', 'nws-tile ' + (n ? 'gal' : 'cam')); t.type = 'button';
            function empty() { var ic = el('span', 'nws-ti'); ic.textContent = '\uFF0B'; t.textContent = ''; t.append(ic, name); }
            empty();
            t.onclick = function () {
                var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
                i.onchange = async function () {
                    if (!i.files || !i.files[0]) return;
                    if (i.files.length > 1) { err.textContent = 'Please select one photograph for each side.'; err.classList.add('show'); return; }
                    var u = URL.createObjectURL(i.files[0]);
                    try {
                        var c = await imgToCanvas(u, 1280);
                        shots[n] = { label: st[0], src: c.toDataURL('image/jpeg', 0.82) };
                        var im = el('img'); im.src = shots[n].src; im.alt = name; im.style.cssText = 'width:100%;height:110px;object-fit:cover;border-radius:14px';
                        t.textContent = ''; t.append(im, st[0] + ' \u00B7 Change');
                        err.textContent = ''; err.classList.remove('show');
                    } catch (e) { err.textContent = 'This photograph could not be opened. Please select another.'; err.classList.add('show'); }
                    finally { URL.revokeObjectURL(u); }
                    go.disabled = !(shots[0] && shots[1]); go.style.opacity = go.disabled ? '0.45' : '';
                };
                i.click();
            };
            tiles.append(t);
        });
        show(head('Upload Product Photographs', 'A maximum of two images may be uploaded: one of the front and one of the back of the product.'), tiles, err, go, b('Back', packScreen, 'nws-alt'));
    }
    function packFail(m) { show(head('Check the packaging'), el('p', 'nws-err show', m), b('Try again', packScreen, 'nws-dark'), b('Close', shut, 'nws-alt')); }
    async function packCheck(shots, fromGallery) {
        stopCam();
        if (!shots.length) return packScreen();
        var bar = el('div', 'nws-prog busy'); bar.append(el('i'));
        show(head('Checking the packaging'), el('p', 'nws-sub', 'Newria AI is looking closely at the print, logo, batch code and details…'), bar, packThumbs(shots));
        var r = null, code = 0;
        try {
            var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 50000);
            var res = await fetch((window.NEWRIA_API || '') + '/api/newria-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal: ctl.signal,
                body: JSON.stringify({ mode: 'authenticity', images: shots.map(function (s) { return s.src; }), labels: fromGallery ? [] : shots.map(function (s) { return s.label; }) }) });
            clearTimeout(t); code = res.status; if (res.ok) r = await res.json();
        } catch (e) { r = null; }
        if (!overlay) return;
        if (!r || !r.verdict) return packFail(code === 501 || code === 404 ? 'The authenticity check is not switched on yet.' : 'Newria AI is busy right now. Please try again in a moment.');
        packResult(r, shots);
    }
    function packResult(r, shots) {
        var pr = r.product || {}, known = pr.name && pr.confidence !== 'none' && pr.confidence !== 'low';
        var full = known ? ((pr.brand && pr.name.toLowerCase().indexOf(pr.brand.toLowerCase()) !== 0 ? pr.brand + ' ' : '') + pr.name) : '';
        var V = {
            no_warning_signs: ['good', '✓', 'No warning signs found'],
            some_concerns: ['warn', '!', 'A few things to check'],
            likely_fake: ['bad', '!', 'Warning signs found'],
            unclear: ['warn', '?', 'We could not check clearly']
        }[r.verdict] || ['warn', '?', 'We could not check clearly'];
        var card = el('div', 'nws-res ' + V[0]); card.append(el('span', 'nws-mark', V[1]), el('h4', '', V[2]));
        if (r.summary) card.append(el('p', '', r.summary));
        var ul = el('ul', 'nws-checks');
        (r.checks || []).forEach(function (c) {
            var li = el('li', c.status), ic = el('span', 'ci', c.status === 'ok' ? '✓' : c.status === 'warn' ? '!' : '?'), tx = el('div');
            tx.append(el('b', '', c.label), el('small', '', c.detail)); li.append(ic, tx); ul.append(li);
        });
        var f = [head(full || 'Packaging check')];
        if (full) f.push(el('p', 'nws-type', 'Packaging check'));
        f.push(card);
        if ((r.checks || []).length) f.push(ul);
        if (r.advice) f.push(el('p', 'nws-note', r.advice));
        f.push(packThumbs(shots),
            el('p', 'nws-note', 'This check looks for signs of a fake in your photos. It cannot prove a product is genuine: only the brand or a seller who buys from the brand\u2019s authorised suppliers, can confirm that. If you have doubts, contact the brand with photos and the batch code.'),
            b('Check another product', packScreen, 'nws-dark'), b('Close', shut, 'nws-alt'));
        show.apply(null, f);
    }
    function authResult(r, raw) {
        var ok = r.checked && r.authentic, card = el('div', 'nws-res ' + (ok ? 'good' : 'bad')), mark = el('span', 'nws-mark', ok ? '✓' : '!');
        var t = el('h4', '', ok ? 'Authentic Newria product' : r.down ? 'We could not check right now' : r.checked ? 'We could not verify this product' : 'No code found');
        var p = el('p', '', ok ? (r.product ? r.product + ' matches our records.' : 'This code matches our records.') :
            r.down ? 'The check did not go through. Please check your connection and scan again in a moment.' :
            r.checked ? 'This code is not in Newria\'s records. That does not always mean it is fake. Please contact us if you have doubts.' : 'Please scan the QR code or barcode again.');
        card.append(mark, t, p);
        if (r.code) card.append(el('small', '', 'Code: ' + r.code));
        var acts = [card, b('Scan another product', authScreen, 'nws-dark')];
        var adm = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;
        if (adm && !ok && r.checked && !r.down) {
            var pn = el('input'); pn.type = 'text'; pn.placeholder = 'Product name'; pn.className = 'nws-in'; pn.onkeydown = function (e) { e.stopPropagation(); };
            var rg = b('Admin: save this code as genuine', async function () {
                if (pn.value.trim().length < 3) { pn.focus(); return; }
                var x = await acctApi('verify', { code: r.code, register: true, product: pn.value.trim() });
                if (x.ok) authResult({ checked: true, authentic: true, product: pn.value.trim(), code: r.code }, raw); else rg.textContent = x.error || 'Could not save';
            }, 'nws-alt');
            acts.push(pn, rg);
        }
        if (!ok && r.checked && !r.down) acts.push(b('Contact us', function () { shut(); if (typeof openContact === 'function') openContact(); }, 'nws-alt'));
        acts.push(b('Close', shut, 'nws-alt'));
        show.apply(null, [head('Authenticity check')].concat(acts));
    }

    /* ---------- ingredients ---------- */
    function ingScreen() {
        stopCam();
        function tile(icon, label, fn, cls) { var t = el('button', 'nws-tile ' + cls); t.type = 'button'; t.onclick = fn; var i = el('span', 'nws-ti'); i.textContent = icon; t.append(i, label); return t; }
        var tiles = el('div', 'nws-tiles');
        tiles.append(tile('📷', 'Camera', function () { warmOCR().catch(function () {}); ingCamera(); }, 'cam'), tile('🖼️', 'Upload from gallery', function () { warmOCR().catch(function () {}); pickFile(readLabel); }, 'gal'));
        var ta = el('textarea'); ta.rows = 3; ta.maxLength = 3000; ta.placeholder = 'Type any skincare, lipcare, haircare or body care product name or paste the ingredient list (any language)';
        ta.setAttribute('aria-label', 'Product name or ingredients'); ta.onkeydown = function (e) { e.stopPropagation(); };
        var err = el('p', 'nws-err');
        show(head('Check the product ingredients', 'Scan the product name or the ingredient list on the label.'), tiles, ta, err,
            b('Check ingredients', function () { if (ta.value.trim().length < 3) { err.textContent = 'Please type a product name or ingredients.'; return; } typed(ta.value); }, 'nws-dark'),
            b('Back', menu, 'nws-alt'));
    }
    function warmOCR() {
        if (ocrP) return ocrP;
        ocrP = (async function () {
            if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
            return await Tesseract.createWorker(['eng', 'kor'], 1, { logger: function (m) { if (ocrCb) ocrCb(m); } });
        })();
        ocrP.catch(function () { ocrP = null; });
        return ocrP;
    }
    async function ingCamera() {
        if (matchMedia('(pointer:coarse)').matches || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return pickFile(readLabel, true);
        var v = el('video'), frame = el('div', 'nws-frame wide'), err = el('p', 'nws-err');
        frame.append(v);
        show(head('Check the product ingredients', 'Hold the label steady so the text is sharp, then capture.'), frame, err,
            b('Capture', function () {
                if (!v.videoWidth) return; var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
                stopCam(); readLabel(c.toDataURL('image/jpeg', 0.92));
            }, 'nws-dark'), b('Back', ingScreen, 'nws-alt'));
        try { await startCamera(v); } catch (e) { err.textContent = 'Camera access was not allowed. Allow it in your browser or upload from gallery.'; }
    }
    async function readLabel(src) {
        /* Newria AI reads the label first (any language, finds the product); the reader on the phone is the back-up */
        var ai = null;
        try {
            var bar0 = el('div', 'nws-prog busy'), fill0 = el('i'); bar0.append(fill0);
            show(head('Reading the label'), el('p', 'nws-sub', 'Newria AI is reading the ingredients and finding the product…'), bar0);
            var c0 = await imgToCanvas(src, 1600);
            ai = await scanAI({ image: c0.toDataURL('image/jpeg', 0.85) });
        } catch (e) { ai = null; }
        if (ai && overlay && aiShow(ai)) return;
        if (!overlay) return;
        var bar = el('div', 'nws-prog'), fill = el('i'); bar.append(fill);
        var msg = el('p', 'nws-sub', 'Reading the label…');
        show(head('Reading the label'), msg, bar);
        try {
            var c = await imgToCanvas(src, 2000), x = c.getContext('2d');
            try { var d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (var i = 0; i < a.length; i += 4) { var g = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; g = Math.max(0, Math.min(255, (g - 128) * 1.35 + 128)); a[i] = a[i + 1] = a[i + 2] = g; } x.putImageData(d, 0, 0); } catch (e) {}
            var lg = function (m) { if (m.status === 'recognizing text') fill.style.width = Math.round(m.progress * 100) + '%'; else msg.textContent = 'Preparing the reader…'; }, out;
            try { var w = await warmOCR(); ocrCb = lg; out = await w.recognize(c); }
            catch (e1) { ocrP = null; if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'); out = await Tesseract.recognize(c, 'eng+kor', { logger: lg }); }
            finally { ocrCb = null; }
            var text = (out && out.data && out.data.text) || '';
            if (text.replace(/\s/g, '').length < 6) return ingFail('We could not read any text. Try a brighter, closer photo of the label.');
            resolve(text, src);
        } catch (e) { ingFail('We could not read that photo. Please check your connection and try again or type the ingredients instead.'); }
    }
    /* ---------- Newria AI ingredient expert (server: /api/newria-ai, mode "ingredients") ---------- */
    var scanOff = false;
    async function scanAI(data) {
        if (scanOff) return null;
        var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000), r;
        try {
            r = await fetch((window.NEWRIA_API || '') + '/api/newria-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal: ctl.signal,
                body: JSON.stringify(Object.assign({ mode: 'ingredients' }, data)) });
        } catch (e) { clearTimeout(t); return null; }
        clearTimeout(t);
        if ([404, 405, 501].indexOf(r.status) > -1) { scanOff = true; return null; }
        if (!r.ok) return null;
        try { var j = await r.json(); return j && Array.isArray(j.ingredients) ? j : null; } catch (e) { scanOff = true; return null; }
    }
    async function typed(text) {
        var bar = el('div', 'nws-prog busy'), fill = el('i'); bar.append(fill);
        show(head('Checking the ingredients'), el('p', 'nws-sub', 'Newria AI is looking up the product and its ingredients…'), bar);
        var ai = await scanAI({ text: text });
        if (!overlay) return;
        if (ai && aiShow(ai)) return;
        resolve(text, null);
    }
    /* turns the AI answer into the usual result screen; returns false when there is nothing to show */
    function aiShow(d) {
        var p = d.product || {}, known = p.name && p.confidence !== 'none', sure = known && (p.confidence === 'high' || p.confidence === 'medium');
        var full = known ? ((p.brand && p.name.toLowerCase().indexOf(p.brand.toLowerCase()) !== 0 ? p.brand + ' ' : '') + p.name) : '';
        if (!d.ingredients.length) {
            if (d.message || full) { ingFail((full ? full + ': ' : '') + (d.message || 'We could not find the ingredients for this product. Try scanning the ingredient list on the pack.')); return true; }
            return false;
        }
        var rows = d.ingredients.map(function (x) {
            var en = x.name, own = rate(en), useOwn = own && !own.unknown;
            return { name: cap(en), ko: x.original && nk(x.original) !== nk(en) ? x.original : '', r: useOwn ? own.r : x.rating, note: useOwn ? own.note : (x.note || 'Cosmetic ingredient'), unknown: false, hi: HIGH.test(nk(en)) };
        });
        var g = 0, n = 0, bb = 0, hi = 0;
        rows.forEach(function (x) { if (x.r === 'G') g++; else if (x.r === 'B') bb++; else n++; if (x.hi) hi++; });
        var score = (g + n * 0.7) / rows.length * 10 - hi * 1.0;
        score = Math.max(1, Math.min(10, Math.round(score * 10) / 10));
        var notes = [];
        if (known && !sure) notes.push('Best guess for the product: ' + full + '. Check the name on the pack.');
        if (d.source === 'knowledge') notes.push('Ingredient list from Newria AI’s product knowledge. Brands sometimes change formulas, so check the pack for the current list.');
        if (d.language && !/^english$/i.test(d.language) && d.source !== 'knowledge') notes.push('Translated from ' + d.language + ' into English.');
        var shop = null;
        if (full) { var e = findProduct(full, true) || findProduct(full); if (e && typeof searchProducts !== 'undefined') shop = searchProducts.indexOf(e); }
        ingResult({ rows: rows, g: g, n: n, b: bb, score: score }, null, notes.join(' '), {
            title: sure ? full : 'Ingredient check',
            type: sure ? (p.type || '') : '',
            about: d.summary,
            shop: shop != null && shop > -1 ? shop : null
        });
        return true;
    }
    function ingFail(m) { show(head('Check the product ingredients'), el('p', 'nws-err show', m), b('Try again', ingScreen, 'nws-dark'), b('Close', shut, 'nws-alt')); }

    /* decides whether the text is an ingredient list or a product name, then shows the result */
    function resolve(text, src) {
        var list = splitIngredients(text), hasHeader = /ingredients?|inci|전성분|성분/i.test(text), recognised = list.filter(function (n) { return !rateAny(n).unknown; }).length;
        var prod = null, note = '';
        if (!(hasHeader && list.length >= 3) && !(list.length >= 5 && recognised >= 3)) {
            prod = findProduct(text);
            if (prod) { list = productIngredients(prod); note = 'Based on the key ingredients listed for this product. Scan the full ingredient list on the pack for a complete rating.'; }
        } else if (list.length >= 3) {
            var p2 = findProduct(text, true); if (p2) prod = p2;
        }
        if (list.length < (prod ? 1 : 2) || (recognised < 1 && !prod && list.length < 5)) {
            return ingFail(prod ? 'We found the product but it has no ingredient details yet.' : 'We could not find that product or any ingredients. Try scanning the ingredient list on the back of the pack.');
        }
        ingResult(analyse(list), prod, note);
    }
    function ingResult(a, prod, note, extra) {
        var label = a.score >= 8 ? 'Excellent' : a.score >= 6.5 ? 'Good' : a.score >= 5 ? 'Fair' : 'Poor', tone = a.score >= 6.5 ? 'g' : a.score >= 5 ? 'n' : 'b';
        var top = el('div', 'nws-score ' + tone), big = el('div', 'nws-big'), s = el('b', '', String(a.score)); big.append(s, el('span', '', '/10'));
        var meter = el('div', 'nws-meter'), mi = el('i'); mi.style.width = a.score * 10 + '%'; meter.append(mi);
        top.append(el('small', '', 'Overall rating'), big, meter, el('strong', '', label));
        var chips = el('div', 'nws-chips');
        [['Good', a.g, 'g'], ['Neutral', a.n, 'n'], ['Bad', a.b, 'b']].forEach(function (c) { var x = el('span', 'chip ' + c[2]); x.append(el('b', '', String(c[1])), ' ' + c[0]); chips.append(x); });
        var ul = el('ul', 'nws-list');
        a.rows.forEach(function (r) {
            var li = el('li'), w = el('div', 'nws-w'), nm = el('span', 'nm', r.name), word = r.r === 'G' ? 'Good' : r.r === 'B' ? 'Bad' : 'Neutral', tag = el('b', 'tag ' + word.toLowerCase(), word);
            w.append(nm, tag); li.append(w, el('small', '', (r.ko ? r.ko + '  ·  ' : '') + r.note)); ul.append(li);
        });
        var f = [head(extra && extra.title ? extra.title : prod ? (prod.brand ? prod.brand + ' ' : '') + prod.name : 'Ingredient check')];
        if (extra && extra.type) f.push(el('p', 'nws-type', extra.type));
        f.push(top, chips);
        if (note) f.push(el('p', 'nws-note', note));
        f.push(ul);
        var ab = extra && extra.about;
        if (ab && (ab.concerns || ab.skin_types || (ab.benefits && ab.benefits.length))) {
            var box2 = el('div', 'nws-about');
            box2.append(el('h4', '', 'What this product is for'));
            if (ab.concerns) { var p1 = el('p'); p1.append(el('b', '', 'Concerns: '), ab.concerns); box2.append(p1); }
            if (ab.skin_types) { var p2 = el('p'); p2.append(el('b', '', 'Skin types: '), ab.skin_types); box2.append(p2); }
            if (ab.benefits && ab.benefits.length) { var p3 = el('p'); p3.append(el('b', '', 'Benefits:')); var bl = el('ul'); ab.benefits.forEach(function (x) { bl.append(el('li', '', x)); }); box2.append(p3, bl); }
            f.push(box2);
        }
        if (extra && extra.shop != null) f.push(b('View this product in our shop', function () { var i = extra.shop; shut(); if (typeof openProductResult === 'function') openProductResult(i); }, 'nws-dark'));
        f.push(el('p', 'nws-note', 'This is general guidance, not medical advice. If you have sensitive skin or allergies, patch test first or ask your dermatologist.'),
            b('Check another product', ingScreen, 'nws-dark'), b('Close', shut, 'nws-alt'));
        show.apply(null, f);
    }

    /* small hook so the page (or tests) can open the dialog */
    window.NewriaScanner = { open: open, verify: verifyCode, analyse: analyse, split: splitIngredients, resolve: resolve };
})();
