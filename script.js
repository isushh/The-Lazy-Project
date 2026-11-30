// --- NAVBAR SCROLL EFFECT ---
const navbar = document.getElementById('navbar');
const updateNavbarState = () => {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 50);
};
window.addEventListener('scroll', updateNavbarState, { passive: true });
updateNavbarState();

// --- MOBILE MENU ---
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

const closeMobileMenu = () => {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove('active');
    const icon = menuToggle.querySelector('i');
    if (icon) {
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
    }
};

if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        const icon = menuToggle.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars', !navLinks.classList.contains('active'));
            icon.classList.toggle('fa-xmark', navLinks.classList.contains('active'));
        }
    });

    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

// --- INTERSECTION OBSERVER FOR SCROLL ANIMATIONS ---
const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
};

const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.fade-up').forEach(element => {
    observer.observe(element);
});

// --- MENU FILTERING ---
const filterBtns = document.querySelectorAll('.filter-btn');
const menuCategories = document.querySelectorAll('.menu-category');
const categoryTimers = new WeakMap();

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');

        menuCategories.forEach(category => {
            const existingTimer = categoryTimers.get(category);
            if (existingTimer) {
                clearTimeout(existingTimer);
            }

            const matches = filter === 'all' || category.getAttribute('data-category') === filter;
            if (matches) {
                category.style.display = 'block';
                const timer = setTimeout(() => {
                    category.style.opacity = '1';
                    category.style.transform = 'translateY(0)';
                }, 20);
                categoryTimers.set(category, timer);
            } else {
                category.style.opacity = '0';
                category.style.transform = 'translateY(10px)';
                const timer = setTimeout(() => {
                    category.style.display = 'none';
                }, 300);
                categoryTimers.set(category, timer);
            }
        });
    });
});

// --- HTML5 CANVAS SCROLL ANIMATION ---
const canvas = document.getElementById('hero-canvas');
const context = canvas ? canvas.getContext('2d') : null;
const homeSection = document.getElementById('home');
const menuSection = document.getElementById('menu');

const frameCount = 240;
const currentFrame = index => `ezgif-frame-${index.toString().padStart(3, '0')}.jpg`;
const images = [];
let currentDisplayedFrame = 1;
let pendingFrame = null;

function drawScaledImage(imageObj) {
    if (!canvas || !context || !imageObj || !imageObj.complete || !imageObj.naturalWidth) {
        return;
    }

    const canvasRatio = canvas.width / canvas.height;
    const imageRatio = imageObj.naturalWidth / imageObj.naturalHeight;

    let drawWidth = canvas.width;
    let drawHeight = canvas.height;
    let offsetX = 0;
    let offsetY = 0;

    if (canvasRatio > imageRatio) {
        drawHeight = canvas.width / imageRatio;
        offsetY = (canvas.height - drawHeight) / 2;
    } else {
        drawWidth = canvas.height * imageRatio;
        offsetX = (canvas.width - drawWidth) / 2;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(imageObj, offsetX, offsetY, drawWidth, drawHeight);
}

function getFrameIndexFromScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    let timelineLimit = 1500;
    if (homeSection && menuSection) {
        timelineLimit = Math.max(1, (homeSection.offsetHeight + menuSection.offsetHeight) - (window.innerHeight / 2));
    }

    const scrollFraction = Math.max(0, Math.min(1, scrollTop / timelineLimit));
    return Math.min(frameCount, Math.max(1, Math.floor(scrollFraction * (frameCount - 1)) + 1));
}

function updateImage(index) {
    currentDisplayedFrame = index;
    const cached = images[index];
    if (cached && cached.complete && cached.naturalWidth) {
        drawScaledImage(cached);
        return;
    }

    const tempImg = cached || new Image();
    if (!cached) {
        images[index] = tempImg;
        tempImg.src = currentFrame(index);
    }
    tempImg.addEventListener('load', () => {
        if (currentDisplayedFrame === index) {
            drawScaledImage(tempImg);
        }
    }, { once: true });
}

function preloadImagesInBatches(concurrency = 6) {
    let nextIndex = 2;

    const loadNext = () => {
        if (nextIndex > frameCount) return;
        const index = nextIndex++;
        if (images[index]) {
            loadNext();
            return;
        }
        const frameImg = new Image();
        images[index] = frameImg;
        frameImg.onload = loadNext;
        frameImg.onerror = loadNext;
        frameImg.src = currentFrame(index);
    };

    for (let i = 0; i < concurrency; i++) {
        loadNext();
    }
}

if (canvas && context) {
    const resizeCanvas = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        updateImage(getFrameIndexFromScroll());
    };

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const firstImg = new Image();
    images[1] = firstImg;
    firstImg.onload = () => {
        if (currentDisplayedFrame === 1) {
            drawScaledImage(firstImg);
        }
    };
    firstImg.src = currentFrame(1);

    window.addEventListener('load', () => preloadImagesInBatches(6), { once: true });

    window.addEventListener('scroll', () => {
        const targetFrame = getFrameIndexFromScroll();
        if (pendingFrame !== null) {
            pendingFrame = targetFrame;
            return;
        }
        pendingFrame = targetFrame;
        requestAnimationFrame(() => {
            const frameToDraw = pendingFrame;
            pendingFrame = null;
            updateImage(frameToDraw);
        });
    }, { passive: true });

    window.addEventListener('resize', resizeCanvas);
}
