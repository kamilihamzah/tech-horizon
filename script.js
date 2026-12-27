// --- THEME TOGGLE (remembers your choice) ---
const pillTrack = document.getElementById('theme-track-container');
const pillIcon = document.getElementById('theme-icon-btn');

try {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        if (pillIcon) pillIcon.innerText = '🌙';
    }
} catch (e) {}

if (pillTrack) {
    pillTrack.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        if (pillIcon) pillIcon.innerText = isDark ? '🌙' : '☀️';
        try {
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        } catch (e) {}
    });
}

// --- READ MORE / SHOW LESS (collapsible posts) ---
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.read-more-btn');
    if (!btn) return;

    const post = btn.closest('.old-post');
    if (!post) return;

    const isOpen = post.classList.toggle('is-expanded');
    btn.textContent = isOpen ? 'Show less' : 'Continue to read';
    btn.setAttribute('aria-expanded', isOpen);

    if (!isOpen) {
        post.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});

// --- SCROLL REVEAL + FOOTER YEAR ---
document.addEventListener('DOMContentLoaded', () => {
    const items = document.querySelectorAll('.animate-on-scroll');

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });

        items.forEach(el => observer.observe(el));
    } else {
        items.forEach(el => el.classList.add('is-visible'));
    }

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
});

// --- SHARE BUTTON ---
document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.share-btn');
    if (!btn) return;

    const article = btn.closest('article');
    const id = article && article.id;
    const url = location.origin + location.pathname + (id ? '#' + id : '');
    const title = btn.dataset.title || document.title;

    if (navigator.share) {
        try {
            await navigator.share({ title: title, text: title, url: url });
        } catch (err) {}
        return;
    }

    try {
        await navigator.clipboard.writeText(url);
        btn.classList.add('copied');
        setTimeout(() => btn.classList.remove('copied'), 1800);
    } catch (err) {
        window.prompt('Copy this link:', url);
    }
});