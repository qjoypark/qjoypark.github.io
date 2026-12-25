document.addEventListener('DOMContentLoaded', () => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    setupNavigation();
    const ocean = document.querySelector('.ocean');
    setupOcean(ocean, motion);
    if (ocean.querySelector('.specimen')) setupMicroscope(ocean);
    if (ocean.querySelector('.profile-switch')) setupProfileLinks(ocean);
    revealSections(motion);
});

function setupNavigation() {
    const nav = document.querySelector('.main-nav');
    const more = nav.querySelector('.more-nav');
    const toggle = nav.querySelector('.menu-icon');
    const links = [...nav.querySelectorAll('a[href^="#"]:not(.wordmark)')];
    const sections = links.map(link => document.querySelector(link.hash));
    let current = nav.querySelector('[aria-current]');

    function update() {
        const end = document.documentElement.scrollHeight - innerHeight;
        if (sections.length) {
            const limit = nav.offsetHeight + Math.min(innerHeight * .23, 180);
            const index = scrollY >= end - 2 ? sections.length - 1 :
                sections.findLastIndex(section => section.getBoundingClientRect().top <= limit);
            const active = links[Math.max(0, index)];
            if (active !== current) {
                current?.removeAttribute('aria-current');
                active.setAttribute('aria-current', 'location');
                current = active;
            }
        }
        nav.classList.toggle('scrolled', scrollY > 12);
        nav.style.setProperty('--progress', Math.max(0, Math.min(scrollY / end, 1)));
    }
    addEventListener('scroll', update, { passive: true });
    addEventListener('hashchange', update);
    new ResizeObserver(update).observe(document.body);
    update();

    document.addEventListener('click', event => {
        if (!more.contains(event.target) || event.target.closest('a')) more.open = false;
    });
    nav.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        if (more.open) {
            more.open = false;
            more.querySelector('summary').focus();
        } else if (toggle.getAttribute('aria-expanded') === 'true') {
            toggleMenu();
            toggle.focus();
        }
    });
    nav.addEventListener('focusout', event => {
        if (event.relatedTarget && !nav.contains(event.relatedTarget)) {
            more.open = false;
            if (toggle.getAttribute('aria-expanded') === 'true') toggleMenu();
        }
    });
}

function revealSections(motion) {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            if (motion.matches) continue;
            entry.target.animate([
                { opacity: .25, translate: '0 18px' },
                { opacity: 1, translate: '0 0' }
            ], { duration: 560, easing: 'cubic-bezier(.2,.7,.25,1)' });
        }
    });
    document.querySelectorAll('.section-header, .info-card, .team-major, .student-card, .recent-work, .about-grid, .contact-card, .profile-focus > div')
        .forEach(item => observer.observe(item));
}

// Keep the profile order in sync with the Supervision section on the homepage.
function setupProfileLinks(ocean) {
    const controls = ocean.querySelector('.profile-switch');
    const total = studentsData.length;
    const index = studentsData.findIndex(student => new URL('../' + student.page, location.href).pathname === location.pathname);
    if (index < 0 || total < 2) return;
    for (const link of controls.querySelectorAll('[rel]')) {
        const previous = link.rel === 'prev';
        const student = studentsData[(index + (previous ? -1 : 1) + total) % total];
        link.href = '../' + student.page;
        link.title = (previous ? 'Previous profile · ' : 'Next profile · ') + student.name;
        link.setAttribute('aria-label', link.title);
    }
    const number = n => String(n).padStart(2, '0');
    controls.querySelector('span').textContent = 'Profile ' + number(index + 1) + ' / ' + number(total);
    controls.hidden = false;
}

function setupMicroscope(ocean) {
    const figure = ocean.querySelector('.microscope');
    const specimen = figure.querySelector('.specimen');
    const images = [...specimen.querySelectorAll('img')];
    const caption = figure.querySelector('.figure-title');
    let index = 0;

    function setZoomCenter(event) {
        const rect = specimen.getBoundingClientRect();
        const centered = !event || event.target.closest('.zoom-indicator');
        const x = centered ? .5 : (event.clientX - rect.left) / rect.width;
        const y = centered ? .5 : (event.clientY - rect.top) / rect.height;
        specimen.style.setProperty('--zoom-x', x * 100 + '%');
        specimen.style.setProperty('--zoom-y', y * 100 + '%');
    }
    function zoom(enable, event) {
        specimen.setAttribute('aria-pressed', String(enable));
        specimen.title = enable ? 'Reset magnification' : 'Magnify illustration';
        if (enable) setZoomCenter(event.detail ? event : null);
    }
    function change(step) {
        zoom(false);
        images[index].hidden = true;
        index = (index + step + images.length) % images.length;
        specimen.style.setProperty('--entry', step * 18 + '%');
        images[index].hidden = false;
        caption.querySelector('span').textContent = 'Fig. ' + String(index + 1).padStart(2, '0');
        caption.querySelector('i').textContent = images[index].dataset.name;
    }
    figure.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => change(Number(button.dataset.step)));
    });
    figure.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight') change(1);
        if (event.key === 'ArrowLeft') change(-1);
        if (event.key === 'Escape') zoom(false);
    });
    specimen.disabled = false;
    // Allow vertical page scrolling and pinch zoom while supporting horizontal swipes.
    let startX = 0;
    let swiped = false;
    specimen.addEventListener('pointerdown', event => {
        swiped = false;
        startX = event.clientX;
    });
    specimen.addEventListener('pointerup', event => {
        const distance = event.clientX - startX;
        if (event.pointerType === 'touch' && Math.abs(distance) > 45) {
            swiped = true;
            change(distance < 0 ? 1 : -1);
        }
    });
    specimen.addEventListener('click', event => {
        if (!swiped || !event.detail) zoom(specimen.getAttribute('aria-pressed') !== 'true', event);
    });
    specimen.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse' && specimen.getAttribute('aria-pressed') === 'true') {
            setZoomCenter(event);
        }
    });
}

function setupOcean(ocean, motion) {
    const playback = ocean.querySelector('.playback');
    const pauseKey = 'water-animation-paused';
    function initialPause() {
        try {
            return motion.matches || sessionStorage.getItem(pauseKey) === 'true';
        } catch {
            return motion.matches;
        }
    }
    let paused = initialPause();
    let inView = true;
    const setRunning = waterParticles(ocean);
    function sync() {
        const visible = inView && !document.hidden;
        ocean.classList.toggle('paused', paused);
        ocean.classList.toggle('resting', !visible);
        const label = paused ? 'Play animation' : 'Pause animation';
        playback.title = label;
        playback.setAttribute('aria-label', label);
        setRunning(!paused && visible);
    }
    playback.addEventListener('click', () => {
        paused = !paused;
        sync();
        try {
            sessionStorage.setItem(pauseKey, String(paused));
        } catch { /* Pause still works when storage is disabled. */ }
    });
    motion.addEventListener('change', () => { paused = initialPause(); sync(); });
    document.addEventListener('visibilitychange', sync);
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
    }).observe(ocean);
    ocean.classList.add('ready');
    sync();
}

// A shallow layer of motes moves faster than the distant water and reacts to the pointer.
function waterParticles(ocean) {
    const canvas = ocean.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const particles = [];
    let width, height, frame, lastTime;
    let x = 0, y = 0, targetX = 0, targetY = 0;

    function resize() {
        width = ocean.clientWidth;
        height = ocean.clientHeight;
        const ratio = Math.min(devicePixelRatio, 1.5);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.scale(ratio, ratio);
        particles.length = 0;
        const count = Math.min(180, Math.round(width * height / 5100));
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * width, y: Math.random() * height,
                phase: Math.random() * 2 * Math.PI,
                depth: Math.random() ** 2,
                color: Math.random() < .12 ? '#f2e5a2' : '#8afbe5'
            });
        }
        paint(0);
    }
    function paint(dt) {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
            p.phase += dt * (.35 + p.depth);
            p.y -= dt * (4 + 12 * p.depth);
            if (p.y < -20) p.y += height + 40;
            const left = p.x + 13 * Math.sin(p.phase) + x * (p.depth * 3 - 1);
            const top = p.y + y * (p.depth * 3 - 1);
            const opacity = (.32 + .21 * Math.cos(p.phase)) * (.3 + .7 * p.x / width);
            const radius = .5 + 1.6 * p.depth;
            ctx.fillStyle = p.color;
            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.arc(left, top, radius, 0, Math.PI * 2);
            ctx.fill();
            if (p.depth > .4) {
                ctx.globalAlpha = opacity * .15;
                ctx.beginPath();
                ctx.arc(left, top, radius * 2.3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    function tick(time) {
        frame = requestAnimationFrame(tick);
        if (time - lastTime < 30) return;
        const dt = Math.min(.06, (time - lastTime) / 1000);
        lastTime = time;
        if (Math.abs(targetX - x) + Math.abs(targetY - y) > .02) {
            x += (targetX - x) * dt * 5;
            y += (targetY - y) * dt * 5;
            ocean.style.setProperty('--drift-x', x.toFixed(2) + 'px');
            ocean.style.setProperty('--drift-y', y.toFixed(2) + 'px');
        }
        paint(dt);
    }
    ocean.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        targetX = (event.clientX / width - .5) * 24;
        targetY = ((event.clientY + scrollY) / height - .5) * 20;
    });
    ocean.addEventListener('pointerleave', () => { targetX = targetY = 0; });
    new ResizeObserver(resize).observe(ocean);
    return running => {
        cancelAnimationFrame(frame);
        if (running) {
            lastTime = performance.now();
            frame = requestAnimationFrame(tick);
        }
    };
}
