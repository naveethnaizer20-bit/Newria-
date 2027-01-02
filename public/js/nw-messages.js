/* Send us a message: in Contact us, customers write to the Newria team and read the team's replies.
   A new reply shows as a red count on Contact us in the top bar and on "Send us a message".
   Guests are recognised by a private key kept in this browser (logged in customers by their account). See messages.js on the server. */
(function () {
    'use strict';
    var KEY = 'nw_msg_key', SUBJECTS = ['Order question', 'Product question', 'Delivery', 'Returns and refunds', 'Payment', 'Gift vouchers', 'Something else'];
    var box = document.querySelector('#contactSheet .contact-box'), sheet = document.getElementById('contactSheet');
    if (!box || !sheet) return;
    var thread = null, unread = 0, view = null, item = null, polling = 0;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function key() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
    function me() { try { return typeof currentUser !== 'undefined' ? currentUser : null; } catch (e) { return null; } }
    async function api(body) {
        var k = key(); if (k) body.key = k;
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/messages', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            var d = await r.json().catch(function () { return {}; }); d.ok = r.ok && !d.error; return d;
        } catch (e) { return { ok: false, error: 'Please check your connection and try again.' }; }
    }
    function when(t) { var d = new Date(t); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }

    /* the red count on Contact us (top bar) and on Send us a message */
    function dots() {
        [document.querySelector('header .contact-btn'), item].forEach(function (b) {
            if (!b) return;
            var n = b.querySelector('.nwm-dot');
            if (!unread) { if (n) n.remove(); return; }
            if (!n) { n = el('span', 'nwm-dot'); n.setAttribute('aria-hidden', 'true'); b.append(n); }
            n.textContent = unread > 9 ? '9+' : String(unread);
        });
        var hb = document.querySelector('header .contact-btn');
        if (hb) hb.setAttribute('aria-label', unread ? 'Contact us, ' + unread + (unread === 1 ? ' new reply' : ' new replies') : 'Contact us');
    }
    async function check() {
        if (!key() && !me()) return;
        var r = await api({ action: 'mine' });
        if (!r.ok) return;
        thread = r.thread; unread = r.unread || 0; dots();
        if (view && !view.hidden) draw();
    }
    function poll() {
        clearTimeout(polling);
        polling = setTimeout(function () { if (!document.hidden) check(); poll(); }, view && !view.hidden ? 20000 : 90000);
    }

    /* the item in Contact us */
    item = el('button', 'contact-item nwm-item'); item.type = 'button';
    item.append(el('small', '', 'Message the Newria team'), el('b', '', 'Send us a message'));
    item.onclick = function () { openView(); };
    box.insertBefore(item, box.querySelector('h3') ? box.querySelector('h3').nextSibling : box.firstChild);

    /* the message view, inside the Contact us box */
    var list, form, f = {}, note, sendB;
    /* each box has a small label on top, like the other Contact us items */
    function field(name, label, ph, type) {
        var w = el('label', 'nwm-field'), i = el(type === 'textarea' ? 'textarea' : 'input', 'nwm-in');
        if (type !== 'textarea') i.type = type || 'text';
        i.placeholder = ph; w.append(el('small', '', label), i);
        f[name] = i; return w;
    }
    function build() {
        view = el('div', 'nwm-view'); view.hidden = true;
        var top = el('div', 'nwm-top'), back = el('button', 'nwm-back', '‹ Contact us'); back.type = 'button';
        back.onclick = closeView;
        top.append(back);
        list = el('div', 'nwm-list');
        form = el('form', 'nwm-form'); form.noValidate = true;
        var n = field('name', 'Name', '', 'text'); f.name.maxLength = 60; f.name.autocomplete = 'name';
        var m = field('email', 'Email', '', 'email'); f.email.maxLength = 120; f.email.autocomplete = 'email'; f.email.required = true;
        var p = field('phone', 'Phone number', '', 'tel'); f.phone.maxLength = 20; f.phone.autocomplete = 'tel';
        f.phone.inputMode = 'tel'; f.phone.addEventListener('input', function () { if (typeof formatAcctPhone === 'function') formatAcctPhone(f.phone); });   /* spaced and limited to the right number of digits */
        /* what it is about: soft pills to tap */
        var sw = el('div', 'nwm-field nwm-about'); sw.append(el('small', '', 'What is it about?'));
        var chips = el('div', 'nwm-chips'); chips.setAttribute('role', 'radiogroup'); chips.setAttribute('aria-label', 'What is it about?');
        f.subject = { value: '', set: function (v) { this.value = v; [].forEach.call(chips.children, function (c) { var on = c.dataset.v === v; c.classList.toggle('on', on); c.setAttribute('aria-checked', on ? 'true' : 'false'); }); } };
        SUBJECTS.forEach(function (x) {
            var c = el('button', 'nwm-chip', x); c.type = 'button'; c.dataset.v = x; c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', 'false');
            c.onclick = function () { f.subject.set(f.subject.value === x ? '' : x); };
            chips.append(c);
        });
        sw.append(chips);
        var t = field('text', 'Your message', 'Write your message here', 'textarea'); f.text.rows = 5; f.text.maxLength = 2000; f.text.required = true;
        sendB = el('button', 'nwm-send'); sendB.type = 'submit';
        sendB.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5 21 3z"/></svg><span>Send message</span>';
        note = el('p', 'nwm-note');
        var shutB = el('button', 'nwm-send', 'Close'), acts = el('div', 'nwm-acts'); shutB.type = 'button'; shutB.onclick = function () { closeContact(); };
        acts.append(shutB, sendB);
        form.append(n, m, p, sw, t, acts, note);
        form.onsubmit = submit;
        view.append(top, el('h4', 'nwm-title', 'Send us a message'), el('p', 'nwm-sub', 'The Newria team replies here in Contact us. You will see a notification on Contact us when we reply.'), list, form);
        box.insertBefore(view, box.querySelector('.contact-close'));
    }
    function draw() {
        list.textContent = '';
        if (!thread || !thread.msgs.length) { list.hidden = true; return; }
        list.hidden = false;
        thread.msgs.forEach(function (m) {
            var w = el('div', 'nwm-msg ' + (m.from === 'a' ? 'team' : 'cust'));
            w.append(el('small', '', (m.from === 'a' ? 'Newria team' : 'You') + ' · ' + when(m.at)), el('p', '', m.text));
            list.append(w);
        });
        list.scrollTop = list.scrollHeight;
    }
    function prefill() {
        var u = me(), last = thread || {};
        if (!f.name.value) f.name.value = (u && (u.name || [u.firstName, u.lastName].filter(Boolean).join(' '))) || last.name || '';
        if (!f.email.value) f.email.value = (u && u.email) || '';
        if (!f.phone.value && u && u.phone) f.phone.value = typeof fmtAcctPhone === 'function' ? fmtAcctPhone(u.phone) : u.phone;
    }
    async function openView(subject) {
        if (!view) build();
        if (sheet.hidden && window.openContact) openContact();
        box.classList.add('nwm-on'); view.hidden = false;
        if (subject && SUBJECTS.indexOf(subject) > -1) f.subject.set(subject);
        draw(); prefill(); poll();
        await check(); prefill();
        if (unread) { unread = 0; dots(); api({ action: 'seen' }); }
        box.scrollTop = 0;
    }
    function closeView() { if (!view) return; view.hidden = true; box.classList.remove('nwm-on'); note.textContent = ''; poll(); }
    async function submit(e) {
        e.preventDefault(); if (sendB.disabled) return;
        var email = f.email.value.trim(), text = f.text.value.trim();
        note.className = 'nwm-note';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { note.textContent = 'Please enter a valid email address.'; f.email.focus(); return; }
        if (f.phone.value.trim() && typeof acctPhoneOk === 'function' && !acctPhoneOk(f.phone.value)) { note.textContent = 'Please enter a valid phone number, for example 077 123 4567.'; f.phone.focus(); return; }
        if (text.length < 2) { note.textContent = 'Please write your message.'; f.text.focus(); return; }
        sendB.disabled = true; note.textContent = 'Sending…';
        var r = await api({ action: 'send', name: f.name.value.trim(), email: email, phone: f.phone.value.trim(), subject: f.subject.value || 'Something else', text: text });
        sendB.disabled = false;
        if (!r.ok) { note.textContent = r.error || 'Your message could not be sent. Please try again.'; return; }
        if (r.key) try { localStorage.setItem(KEY, r.key); } catch (x) { /* private browsing: the reply still shows while this page is open */ }
        thread = r.thread; f.text.value = ''; draw();
        note.className = 'nwm-note ok'; note.textContent = 'Thank you, your message was sent. The Newria team will reply here in Contact us.';
        poll();
    }
    /* closing Contact us goes back to its first screen */
    new MutationObserver(function () { if (sheet.hidden) closeView(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });

    window.NewriaMessages = { open: openView, check: check };
    check(); poll(); setTimeout(check, 4000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
