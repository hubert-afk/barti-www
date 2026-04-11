document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial Page Load Animation
    const loader = document.querySelector('.loader');
    
    // Simulate loading time for pure aesthetics (gives the "$10k" anticipation)
    setTimeout(() => {
        loader.classList.add('loaded');
        
        // Trigger staggered reveals
        setTimeout(() => {
            document.body.classList.add('anim-entered');
        }, 500);
    }, 1200);

    // 2. Magnetic Buttons (High-End Micro-Interactions)
    const magneticButtons = document.querySelectorAll('.magnetic-btn');

    magneticButtons.forEach(btn => {
        const btnText = btn.querySelector('.btn-text');
        const strength = btn.dataset.strength || 20;
        const textStrength = btn.dataset.strengthText || 10;

        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            // Calculate mouse position relative to button center
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;

            // Apply magnetic transform
            btn.style.transform = `translate(${x / strength}px, ${y / strength}px)`;
            if (btnText) {
                btnText.style.transform = `translate(${x / textStrength}px, ${y / textStrength}px)`;
            }
        });

        // Reset positions on mouse leave with a spring-like ease
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = `translate(0px, 0px)`;
            btn.style.transition = `transform 0.5s cubic-bezier(0.19, 1, 0.22, 1)`;
            
            if (btnText) {
                btnText.style.transform = `translate(0px, 0px)`;
                btnText.style.transition = `transform 0.5s cubic-bezier(0.19, 1, 0.22, 1)`;
            }
            
            // Remove transition after it's done to restore strict hover physics
            setTimeout(() => {
                btn.style.transition = ``;
                if (btnText) btnText.style.transition = ``;
            }, 500);
        });
    });

    // 3. Smooth Parallax on Scroll & Nav Visibility
    const parallaxBg = document.getElementById('parallax-bg');
    const topNav = document.querySelector('.top-nav');
    let ticking = false;

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrolled = window.pageYOffset;
                
                // Toggle nav background
                if (topNav) {
                    if (scrolled > 50) {
                        topNav.classList.add('scrolled');
                    } else {
                        topNav.classList.remove('scrolled');
                    }
                }
                
                // Move the background down slightly as user scrolls
                if (parallaxBg) {
                    parallaxBg.style.transform = `translateY(${scrolled * 0.4}px)`;
                }
                ticking = false;
            });
            ticking = true;
        }
    });

    // 4. Premium Gallery Rotation & Navigation
    const galleryMedias = document.querySelectorAll('.gallery-media');
    const galleryDots = document.querySelectorAll('.gallery-dot');
    let currentMediaIndex = 0;
    let rotationInterval;

    function switchMedia(index) {
        if (galleryMedias.length === 0) return;
        
        galleryMedias[currentMediaIndex].classList.remove('active');
        if (galleryDots.length > 0) galleryDots[currentMediaIndex].classList.remove('active');
        
        currentMediaIndex = index;
        
        galleryMedias[currentMediaIndex].classList.add('active');
        if (galleryDots.length > 0) galleryDots[currentMediaIndex].classList.add('active');
    }

    function startRotation() {
        if (galleryMedias.length > 0) {
            rotationInterval = setInterval(() => {
                let nextIndex = (currentMediaIndex + 1) % galleryMedias.length;
                switchMedia(nextIndex);
            }, 6000); // Crossfade every 6 seconds
        }
    }

    if (galleryDots.length > 0) {
        galleryDots.forEach((dot, idx) => {
            dot.addEventListener('click', () => {
                clearInterval(rotationInterval); // Stop auto-rotate on manual click
                switchMedia(idx);
                startRotation(); // Restart with new base time
            });
        });
    }

    startRotation();

    // 5. Scroll Reveal functionality
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                observer.unobserve(entry.target);
            }
        });
    }, {
        root: null,
        threshold: 0.2,
        rootMargin: "0px 0px -50px 0px"
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // 6. Portfolio Data Loading & Slider Logic
    const pTextContainer = document.getElementById('portfolio-text-container');
    const pImagesContainer = document.getElementById('portfolio-images-container');
    const pIndicatorsContainer = document.querySelector('.slider-indicators');

    if (pTextContainer && pImagesContainer && window.portfolioData) {
        window.portfolioData.forEach((item, idx) => {
            // Create text slide
            const textSlide = document.createElement('div');
            textSlide.className = `portfolio-text-slide ${idx === 0 ? 'active' : ''}`;
            textSlide.innerHTML = `
                <h3 class="slide-title">${item.title}</h3>
                <p class="slide-meta">${item.meta}</p>
            `;
            pTextContainer.appendChild(textSlide);

            // Create image slide
            const imgSlide = document.createElement('div');
            imgSlide.className = `portfolio-slide ${idx === 0 ? 'active' : ''}`;
            imgSlide.innerHTML = `<img src="${item.image}" alt="${item.title}" loading="lazy">`;
            pImagesContainer.appendChild(imgSlide);
        });
    }

    const pSlides = document.querySelectorAll('.portfolio-slide');
    const pTextSlides = document.querySelectorAll('.portfolio-text-slide');
    const pPrevBtn = document.querySelector('.prev-btn');
    const pNextBtn = document.querySelector('.next-btn');
    
    if (pSlides.length > 0) {
        let currentSlide = 0;
        let pIndicators = [];

        // Create Indicators
        pSlides.forEach((_, idx) => {
            const ind = document.createElement('span');
            ind.classList.add('p-indicator');
            if (idx === 0) ind.classList.add('active');
            ind.addEventListener('click', () => switchPortfolioSlide(idx));
            if (pIndicatorsContainer) {
                pIndicatorsContainer.appendChild(ind);
            }
            pIndicators.push(ind);
        });

        function switchPortfolioSlide(index) {
            if (index === currentSlide) return;
            
            // Remove active classes
            pSlides[currentSlide].classList.remove('active');
            pIndicators[currentSlide].classList.remove('active');
            if (pTextSlides.length > 0) pTextSlides[currentSlide].classList.remove('active');
            
            // Update index
            currentSlide = index;
            if (currentSlide >= pSlides.length) currentSlide = 0;
            if (currentSlide < 0) currentSlide = pSlides.length - 1;
            
            // Add active classes
            pSlides[currentSlide].classList.add('active');
            pIndicators[currentSlide].classList.add('active');
            if (pTextSlides.length > 0) pTextSlides[currentSlide].classList.add('active');
        }

        if (pPrevBtn) {
            pPrevBtn.addEventListener('click', () => {
                switchPortfolioSlide(currentSlide - 1);
            });
        }

        if (pNextBtn) {
            pNextBtn.addEventListener('click', () => {
                switchPortfolioSlide(currentSlide + 1);
            });
        }
    }
});
