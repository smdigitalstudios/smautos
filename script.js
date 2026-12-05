(() => {
    const root = document.documentElement;
    const header = document.getElementById('header');
    const burger = document.getElementById('burger');
    const menu = document.getElementById('menu');
    const hero = document.querySelector('.hero');
    const showcase = document.getElementById('showcase');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    /* ---------- Mobile menu ---------- */
    let menuOpen = false;
    const setMenu = (open) => {
        menuOpen = open;
        burger.classList.toggle('is-active', open);
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.classList.toggle('is-locked', open);
        if (open) header.classList.remove('is-hidden');
    };
    burger.addEventListener('click', () => setMenu(!menuOpen));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

    /* ---------- Active section in the navbar ---------- */
    const navLinks = Array.from(document.querySelectorAll('[data-link]'));
    const navSections = Array.from(document.querySelectorAll('[data-nav]'));
    let currentNav = null;
    const setActive = (id) => {
        if (id === currentNav) return;
        currentNav = id;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.link === id));
    };

    /* ---------- Scroll-linked effects (one rAF loop) ---------- */
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
        ticking = false;
        const y = window.scrollY;
        const vh = window.innerHeight;
        const max = root.scrollHeight - vh;

        header.classList.toggle('is-scrolled', y > 40);

        const dy = y - lastY;
        if (Math.abs(dy) > 5) {
            if (!menuOpen) header.classList.toggle('is-hidden', dy > 0 && y > 320);
            lastY = y;
        }

        // which section is under the reading line
        const line = vh * 0.4;
        let found = null;
        for (const s of navSections) {
            const r = s.getBoundingClientRect();
            if (r.top <= line && r.bottom > line) { found = s.dataset.nav; break; }
        }
        if (max > 0 && y >= max - 4) found = 'contact';
        setActive(found);

        if (reduceMotion) return;

        if (hero) {
            const hp = clamp(y / hero.offsetHeight, 0, 1);
            hero.style.setProperty('--p', hp.toFixed(4));
        }
        if (showcase) {
            const r = showcase.getBoundingClientRect();
            if (r.bottom > -100 && r.top < vh + 100) {
                const sp = clamp((vh - r.top) / (vh + r.height), 0, 1);
                showcase.style.setProperty('--p', sp.toFixed(4));
            }
        }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    /* ---------- Hero entrance (after fonts load, so lines don't jump) ---------- */
    const startHero = () => hero && hero.classList.add('is-in');
    if (document.fonts && document.fonts.ready) {
        Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]).then(startHero);
    } else {
        startHero();
    }

    /* ---------- Scroll reveals ---------- */
    const reveals = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                const el = en.target;
                if (el.dataset.reveal === 'card') {
                    const col = Math.round(el.offsetLeft / el.offsetWidth) % 3;
                    el.style.setProperty('--i', String(col));
                }
                el.classList.add('is-in');
                io.unobserve(el);
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add('is-in'));
    }

    /* ---------- Videos: play only while visible ---------- */
    const heroVideo = document.querySelector('.hero__video');
    if (reduceMotion && heroVideo) heroVideo.pause();

    const lazyVideos = document.querySelectorAll('[data-lazy-video]');
    const soundVideos = Array.from(document.querySelectorAll('[data-sound]'));

    /* ---------- Sound toggles (In Motion) ---------- */
    const setSound = (video, on) => {
        const frame = video.parentElement;
        const btn = frame.querySelector('.sound');
        video.muted = !on;
        if (on) video.volume = 0.85;
        frame.dataset.cursor = on ? 'Mute' : 'Unmute';
        document.dispatchEvent(new CustomEvent('cursorrefresh'));
        if (btn) {
            btn.classList.toggle('is-on', on);
            btn.setAttribute('aria-pressed', String(on));
            btn.querySelector('.sound__text').textContent = on ? 'Mute' : 'Unmute';
            const name = btn.getAttribute('aria-label').replace(/^Turn sound (on|off): /, '');
            btn.setAttribute('aria-label', `Turn sound ${on ? 'off' : 'on'}: ${name}`);
        }
    };

    const toggleSound = (video) => {
        const turnOn = video.muted;
        soundVideos.forEach((v) => { if (v !== video) setSound(v, false); }); // one voice at a time
        if (!turnOn) { setSound(video, false); return; }
        setSound(video, true); // runs inside the click, so the browser allows audio
        video.play().catch(() => setSound(video, false));
    };

    soundVideos.forEach((video) => {
        const frame = video.parentElement;
        const btn = frame.querySelector('.sound');
        frame.addEventListener('click', (e) => { if (!btn.contains(e.target)) toggleSound(video); });
        btn.addEventListener('click', () => toggleSound(video));
    });

    if ('IntersectionObserver' in window) {
        const vio = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                const v = en.target;
                if (en.isIntersecting) {
                    v.play().catch(() => {});
                } else {
                    v.pause();
                    if (v.hasAttribute('data-sound') && !v.muted) setSound(v, false);
                }
            });
        }, { threshold: 0.25 });
        lazyVideos.forEach((v) => {
            if (reduceMotion && v.muted) return; // poster only; unmuting still plays it
            vio.observe(v);
        });

        if (heroVideo && !reduceMotion) {
            new IntersectionObserver((entries) => {
                entries.forEach((en) => { en.isIntersecting ? heroVideo.play().catch(() => {}) : heroVideo.pause(); });
            }, { threshold: 0.05 }).observe(heroVideo);
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) soundVideos.forEach((v) => { v.pause(); if (!v.muted) setSound(v, false); });
    });

    /* ---------- Cursor bubble (labels on cars and videos) ---------- */
    if (finePointer && !reduceMotion) {
        root.classList.add('has-cursor');
        const cur = document.getElementById('cursor');
        const lab = document.getElementById('cursorLabel');
        let tx = -200, ty = -200, cx = -200, cy = -200, s = 0, ts = 0, active = null, seen = false, running = false;

        const frame = () => {
            cx += (tx - cx) * 0.22;
            cy += (ty - cy) * 0.22;
            s += (ts - s) * 0.18;
            cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
            cur.style.opacity = s > 0.03 ? '1' : '0';
            if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2 || Math.abs(ts - s) > 0.004) {
                requestAnimationFrame(frame);
            } else { running = false; }
        };
        const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
        const refresh = () => { if (active && lab.textContent !== active.dataset.cursor) lab.textContent = active.dataset.cursor; };

        document.addEventListener('pointermove', (e) => {
            tx = e.clientX; ty = e.clientY;
            if (!seen) { cx = tx; cy = ty; seen = true; }
            let t = e.target.closest ? e.target.closest('[data-cursor]') : null;
            if (t && e.target.closest('.sound')) t = null; // real button keeps the normal pointer
            if (t !== active) { active = t; ts = t ? 1 : 0; }
            refresh();
            kick();
        }, { passive: true });
        document.addEventListener('cursorrefresh', () => { refresh(); kick(); });
        document.documentElement.addEventListener('mouseleave', () => { active = null; ts = 0; kick(); });
    }

    /* ---------- Footer wordmark: letters react to the cursor ---------- */
    const mark = document.getElementById('mark');
    if (mark && !reduceMotion) {
        const letters = Array.from(mark.querySelectorAll('.ch:not(.ch--gap)'));
        const st = letters.map(() => ({ k: 0, t: 0 }));
        let px = 0, py = 0, inside = false, running = false, wave = false, waveOn = false;

        // Fix each letter's cell to its widest state so weight changes never shift the layout
        const lockWidths = () => {
            letters.forEach((l) => { l.style.width = ''; l.style.setProperty('--k', '1'); });
            const widths = letters.map((l) => l.getBoundingClientRect().width);
            letters.forEach((l, i) => { l.style.width = widths[i] + 'px'; l.style.setProperty('--k', st[i].k.toFixed(3)); });
        };

        const tick = (now) => {
            const radius = Math.max(170, window.innerWidth * 0.2);
            let busy = inside || waveOn;
            letters.forEach((l, i) => {
                const s = st[i];
                if (wave) {
                    s.t = waveOn ? ((Math.sin(now / 650 - i * 0.85) + 1) / 2) * 0.9 : 0;
                } else if (inside) {
                    const r = l.getBoundingClientRect();
                    const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
                    const u = clamp(1 - d / radius, 0, 1);
                    s.t = u * u * (3 - 2 * u); // smoothstep falloff
                } else {
                    s.t = 0;
                }
                s.k += (s.t - s.k) * 0.14;
                if (Math.abs(s.t - s.k) > 0.003) busy = true; else if (s.t === 0) s.k = Math.abs(s.k) < 0.003 ? 0 : s.k;
                l.style.setProperty('--k', s.k.toFixed(3));
            });
            if (busy) requestAnimationFrame(tick); else running = false;
        };
        const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };

        const init = () => lockWidths();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
        window.addEventListener('resize', () => lockWidths());

        if (finePointer) {
            mark.addEventListener('pointerenter', (e) => { inside = true; px = e.clientX; py = e.clientY; kick(); });
            mark.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; inside = true; kick(); });
            mark.addEventListener('pointerleave', () => { inside = false; kick(); });
        } else if ('IntersectionObserver' in window) {
            // touch screens have no hover, so a slow wave rolls through while the wordmark is on screen
            wave = true;
            new IntersectionObserver((entries) => {
                entries.forEach((en) => { waveOn = en.isIntersecting; kick(); });
            }, { threshold: 0.2 }).observe(mark);
        }
    }

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
