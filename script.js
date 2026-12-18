document.addEventListener('DOMContentLoaded', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const loader = document.querySelector('.loader');
    const heroVideo = document.querySelector('#hero-gallery video');
    const motionControl = document.getElementById('motion-control');
    const reelControl = document.getElementById('reel-control');
    let motionPaused = Boolean(navigator.connection?.saveData);

    function respectMotionPreference() {
        const paused = reducedMotion.matches || motionPaused;
        motionControl.hidden = reducedMotion.matches;
        motionControl.textContent = paused ? 'Play motion' : 'Pause motion';
        reelControl.textContent = paused ? 'Play' : 'Pause';
        reelControl.setAttribute('aria-label', paused ? 'Play gallery and video' : 'Pause gallery and video');
        heroVideo.autoplay = !paused;
        if (paused) {
            heroVideo.pause();
            loader.classList.add('loaded');
            document.body.classList.add('anim-entered');
        } else {
            heroVideo.play().catch(() => {});
        }
    }

    for (const control of [motionControl, reelControl]) {
        control.addEventListener('click', () => {
            motionPaused = !motionPaused;
            respectMotionPreference();
        });
    }
    respectMotionPreference();
    reducedMotion.addEventListener('change', respectMotionPreference);

    if (!reducedMotion.matches) {
        setTimeout(() => {
            loader.classList.add('loaded');
            document.body.classList.add('anim-entered');
        }, 500);
    }

    document.querySelectorAll('.magnetic-btn[data-strength]').forEach(button => {
        const label = button.querySelector('.btn-text');
        const strength = Number(button.dataset.strength);
        const textStrength = Number(button.dataset.strengthText);
        let moveFrame = 0;
        let pointer;

        button.addEventListener('mousemove', event => {
            if (reducedMotion.matches) return;
            pointer = event;
            if (moveFrame) return;
            moveFrame = window.requestAnimationFrame(() => {
                moveFrame = 0;
                if (reducedMotion.matches) return;
                const rect = button.getBoundingClientRect();
                const x = pointer.clientX - rect.left - rect.width / 2;
                const y = pointer.clientY - rect.top - rect.height / 2;

                button.style.transform = `translate(${x / strength}px, ${y / strength}px)`;
                label.style.transform = `translate(${x / textStrength}px, ${y / textStrength}px)`;
            });
        });

        button.addEventListener('mouseleave', () => {
            window.cancelAnimationFrame(moveFrame);
            moveFrame = 0;
            button.style.transform = '';
            label.style.transform = '';
        });
    });

    const parallaxBg = document.getElementById('parallax-bg');
    const topNav = document.querySelector('.top-nav');
    const scrollIndicator = document.getElementById('scroll-indicator');
    const sectionLinks = new Map(
        [...topNav.querySelectorAll('a[href^="#"]')].map(link => [link.hash.slice(1), link])
    );
    const sections = [...document.querySelectorAll('main section[id]')]
        .filter(section => sectionLinks.has(section.id));
    const canObserveLayout = 'ResizeObserver' in window;
    let activeSection = null;
    let scrollFramePending = false;
    let layoutChanged = true;
    let scrollRange;
    let sectionTops;

    function updateOnScroll() {
        const offset = window.scrollY;
        if (layoutChanged || !canObserveLayout) {
            scrollRange = document.documentElement.scrollHeight - window.innerHeight;
            sectionTops = sections.map(section => section.getBoundingClientRect().top + offset);
            layoutChanged = false;
        }
        const readingLine = topNav.getBoundingClientRect().bottom + 24;
        const atPageEnd = offset > 0 && offset >= scrollRange - 2;
        let currentSection = null;
        let nextSection = null;

        for (const [index, section] of sections.entries()) {
            if (sectionTops[index] > offset + readingLine) {
                nextSection = section;
                break;
            }
            currentSection = section.id;
        }

        if (atPageEnd) currentSection = sections.at(-1)?.id ?? null;

        if (currentSection !== activeSection) {
            sectionLinks.get(activeSection)?.removeAttribute('aria-current');
            sectionLinks.get(currentSection)?.setAttribute('aria-current', 'location');
            activeSection = currentSection;
        }

        const progress = atPageEnd ? 1 : Math.max(0, Math.min(1, offset / Math.max(1, scrollRange)));
        const nextTarget = atPageEnd ? 'top' : nextSection?.id ?? 'footer';
        if (scrollIndicator.hash !== `#${nextTarget}`) {
            const nextLabel = sectionLinks.get(nextTarget)?.textContent.trim() ?? 'footer';
            scrollIndicator.setAttribute('href', `#${nextTarget}`);
            scrollIndicator.setAttribute('aria-label', atPageEnd ? 'Top of page' : `Scroll to ${nextLabel}`);
        }
        scrollIndicator.style.setProperty('--scroll-progress', progress);

        topNav.classList.toggle('scrolled', offset > 50);
        parallaxBg.style.transform = reducedMotion.matches ? '' : `translateY(${offset * 0.4}px)`;
        scrollFramePending = false;
    }

    function scheduleScrollUpdate() {
        if (scrollFramePending) return;
        scrollFramePending = true;
        window.requestAnimationFrame(updateOnScroll);
    }

    function invalidateLayout() {
        layoutChanged = true;
        scheduleScrollUpdate();
    }

    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', invalidateLayout);
    window.addEventListener('pageshow', invalidateLayout);
    reducedMotion.addEventListener('change', scheduleScrollUpdate);
    if (canObserveLayout) {
        const observer = new ResizeObserver(invalidateLayout);
        [document.body, ...sections].forEach(element => observer.observe(element));
    }
    updateOnScroll();

    const artworks = window.portfolioData ?? [];
    const reel = document.getElementById('artwork-reel');

    if (artworks.length > 0) {
        const belt = reel.firstElementChild;
        const [track, repeat] = belt.children;
        const stage = document.querySelector('.portfolio-stage');
        let artworkImage = document.getElementById('portfolio-image');
        const captionContent = document.querySelector('.portfolio-caption-content');
        const artworkTitle = document.getElementById('artwork-title');
        const artworkMeta = document.getElementById('artwork-meta');
        const artworkFormat = document.getElementById('artwork-format');
        const artworkCount = document.getElementById('artwork-count');
        const prototype = document.getElementById('reel-card-template').content.firstElementChild;
        const transitionEasing = getComputedStyle(stage).getPropertyValue('--ease-in-out').trim();
        const preparedArtworks = new Map();
        let selectedIndex = 0;
        let displayedIndex = 0;
        let previewRequest = 0;
        const cards = artworks.map((artwork, index) => {
            const card = prototype.cloneNode(true);
            const button = card.querySelector('button');
            const image = card.querySelector('img');
            const [previewWidth, previewHeight] = artwork.previewSize ?? [1, 1];
            card.style.setProperty('--reel-aspect', previewWidth / previewHeight);
            image.src = `assets/portfolio/previews/${artwork.slug}.webp`;
            button.setAttribute('aria-label', `Show artwork ${index + 1}, ${[artwork.title, artwork.meta, artwork.format].filter(Boolean).join(', ')}`);
            button.addEventListener('click', () => selectFromReel(index));
            return card;
        });
        track.replaceChildren(...cards);
        reel.hidden = false;

        function updateCaption(index) {
            const artwork = artworks[index];
            cards[displayedIndex].firstElementChild.removeAttribute('aria-current');
            displayedIndex = index;
            artworkTitle.textContent = artwork.title;
            artworkMeta.textContent = artwork.meta ?? '';
            artworkMeta.hidden = !artwork.meta;
            artworkFormat.textContent = artwork.format ?? '';
            artworkFormat.hidden = !artwork.format;
            artworkCount.textContent = `${String(index + 1).padStart(2, '0')} / ${artworks.length}`;
            cards[index].firstElementChild.setAttribute('aria-current', 'true');
        }

        function freezeCurrentFrame(element, snapshot = element) {
            const animations = element.getAnimations();
            if (animations.length === 0) return;

            const style = getComputedStyle(element);
            snapshot.style.opacity = style.opacity;
            snapshot.style.transform = style.transform;
            animations.forEach(animation => animation.cancel());
        }

        function animateSwap(layer, incoming, distance, { enter, exit, delay = 0, opacity = 0 }) {
            layer.classList.add('artwork-outgoing');
            layer.setAttribute('aria-hidden', 'true');
            incoming.after(layer);

            const leaving = layer.animate([
                { opacity: 1, transform: 'translateX(0)' },
                { opacity: 0, transform: `translateX(${-distance * 0.7}px)` }
            ], { duration: exit, easing: transitionEasing, fill: 'forwards' });
            incoming.animate([
                { opacity, transform: `translateX(${distance}px)` },
                { opacity: 1, transform: 'translateX(0)' }
            ], { duration: enter, delay, easing: transitionEasing, fill: 'backwards' });
            leaving.addEventListener('finish', () => layer.remove(), { once: true });
        }

        function createArtworkImage(index, priority) {
            const artwork = artworks[index];
            const image = new Image();
            image.alt = artwork.alt;
            image.fetchPriority = priority;
            image.src = `assets/portfolio/${artwork.slug}.webp`;
            return image;
        }

        function prepareAdjacentArtworks() {
            if (artworks.length < 2 || navigator.connection?.saveData) return;
            const neighbors = new Set([
                (displayedIndex + 1) % artworks.length,
                (displayedIndex - 1 + artworks.length) % artworks.length
            ]);
            for (const index of preparedArtworks.keys()) {
                if (!neighbors.has(index)) preparedArtworks.delete(index);
            }
            for (const index of neighbors) {
                if (preparedArtworks.has(index)) continue;
                const image = createArtworkImage(index, 'low');
                preparedArtworks.set(index, image);
                image.decode().catch(() => {
                    if (preparedArtworks.get(index) === image) preparedArtworks.delete(index);
                });
            }
        }

        async function showArtwork(index, direction, stageReady) {
            selectedIndex = (index + artworks.length) % artworks.length;
            const nextIndex = selectedIndex;
            const request = ++previewRequest;
            if (nextIndex === displayedIndex) return;

            const incoming = preparedArtworks.get(nextIndex) ?? createArtworkImage(nextIndex, 'high');
            preparedArtworks.delete(nextIndex);
            incoming.fetchPriority = 'high';
            try {
                await Promise.all([incoming.decode(), stageReady]);
            } catch {
                if (request === previewRequest) selectedIndex = displayedIndex;
                return;
            }
            if (request !== previewRequest) return;

            const outgoing = artworkImage;
            const animate = outgoing.naturalWidth > 0 && typeof outgoing.animate === 'function';
            const oldCaption = animate ? captionContent.cloneNode(true) : null;
            if (animate) {
                freezeCurrentFrame(outgoing);
                freezeCurrentFrame(captionContent, oldCaption);
            }
            incoming.id = outgoing.id;
            outgoing.removeAttribute('id');
            outgoing.replaceWith(incoming);
            artworkImage = incoming;
            updateCaption(nextIndex);

            if (animate) {
                const oldPhoto = document.createElement('div');
                oldPhoto.append(outgoing);
                oldCaption.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
                if (reducedMotion.matches) {
                    animateSwap(oldPhoto, incoming, 0, { enter: 320, exit: 320, opacity: 0.45 });
                    animateSwap(oldCaption, captionContent, 0, { enter: 260, exit: 260 });
                } else {
                    const photoDistance = Math.min(stage.clientWidth * 0.25, 184) * direction;
                    animateSwap(oldPhoto, incoming, photoDistance, { enter: 410, exit: 220, delay: 80, opacity: 0.68 });
                    animateSwap(oldCaption, captionContent, 32 * direction, { enter: 245, exit: 185, delay: 165 });
                }
            }
            prepareAdjacentArtworks();
        }

        function waitForStage() {
            if (reducedMotion.matches || !('IntersectionObserver' in window)) return;

            return new Promise(resolve => {
                const observer = new IntersectionObserver(([entry]) => {
                    if (entry.intersectionRatio >= 0.55) finish();
                }, { threshold: 0.55, rootMargin: `-${topNav.offsetHeight}px 0px 0px 0px` });
                const timer = setTimeout(finish, 650);

                function finish() {
                    clearTimeout(timer);
                    observer.disconnect();
                    resolve();
                }

                observer.observe(stage);
            });
        }

        function selectFromReel(index) {
            const stepsForward = (index - selectedIndex + artworks.length) % artworks.length;
            const stageTop = stage.getBoundingClientRect().top;
            let stageReady;
            if (stageTop < topNav.offsetHeight || stageTop > window.innerHeight * 0.4) {
                stageReady = waitForStage();
                stage.focus({ preventScroll: true });
                stage.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
            }
            showArtwork(index, stepsForward <= artworks.length / 2 ? 1 : -1, stageReady);
        }

        artworkImage.src = `assets/portfolio/${artworks[0].slug}.webp`;
        artworkImage.alt = artworks[0].alt;
        updateCaption(0);

        if ('IntersectionObserver' in window && artworks.length > 1) {
            const observer = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                observer.disconnect();
                prepareAdjacentArtworks();
            }, { rootMargin: '360px 0px' });
            observer.observe(stage);
        }

        if (cards.length > 1) {
            document.querySelector('.portfolio-controls').hidden = false;
            document.getElementById('artwork-previous').addEventListener('click', () => showArtwork(selectedIndex - 1, -1));
            document.getElementById('artwork-next').addEventListener('click', () => showArtwork(selectedIndex + 1, 1));

            reducedMotion.addEventListener('change', () => {
                if (!reducedMotion.matches || typeof artworkImage.getAnimations !== 'function') return;
                artworkImage.getAnimations().forEach(animation => animation.cancel());
                captionContent.getAnimations().forEach(animation => animation.cancel());
                stage.querySelectorAll('.artwork-outgoing').forEach(layer => layer.remove());
                captionContent.parentElement.querySelectorAll('.artwork-outgoing').forEach(layer => layer.remove());
            });

            const duplicates = cards.map((card, index) => {
                const duplicate = card.cloneNode(true);
                const image = duplicate.querySelector('img');
                const tile = document.createElement('span');
                tile.className = 'reel-work';
                tile.append(image);
                duplicate.replaceChildren(tile);
                duplicate.addEventListener('click', () => selectFromReel(index));
                return duplicate;
            });
            repeat.replaceChildren(...duplicates);

            const pixelsPerSecond = 26;
            let reelAnimation;
            let animatedWidth = 0;
            let drag;
            let suppressClick = false;

            function finishDrag() {
                if (drag?.active) {
                    reel.classList.remove('is-dragging');
                    reelAnimation?.play();
                }
                drag = undefined;
            }

            reel.addEventListener('pointerdown', event => {
                if (!event.isPrimary || event.button !== 0) return;
                suppressClick = false;
                if (!reelAnimation && event.pointerType === 'touch') return;
                drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
            });

            window.addEventListener('pointermove', event => {
                if (drag?.id !== event.pointerId) return;
                const deltaX = event.clientX - drag.x;
                const deltaY = event.clientY - drag.y;

                if (!drag.active) {
                    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 6) return;
                    if (Math.abs(deltaY) >= Math.abs(deltaX)) {
                        finishDrag();
                        return;
                    }

                    reel.setPointerCapture(event.pointerId);
                    reelAnimation?.pause();
                    drag.origin = reelAnimation ? Number(reelAnimation.currentTime ?? 0) : reel.scrollLeft;
                    drag.active = true;
                    suppressClick = true;
                    reel.classList.add('is-dragging');
                }

                if (reelAnimation) {
                    const duration = animatedWidth / pixelsPerSecond * 1000;
                    const time = drag.origin - deltaX / pixelsPerSecond * 1000;
                    reelAnimation.currentTime = ((time % duration) + duration) % duration;
                } else {
                    reel.scrollLeft = drag.origin - deltaX;
                }
            });

            function endPointer(event) {
                if (drag?.id === event.pointerId) finishDrag();
            }

            window.addEventListener('pointerup', endPointer);
            window.addEventListener('pointercancel', endPointer);
            window.addEventListener('blur', finishDrag);
            reel.addEventListener('click', event => {
                if (!suppressClick || event.detail === 0) return;
                event.preventDefault();
                event.stopPropagation();
            }, true);

            function syncMotion() {
                const trackWidth = track.getBoundingClientRect().width;
                reelControl.hidden = reducedMotion.matches || trackWidth <= reel.clientWidth || typeof belt.animate !== 'function';
                const shouldMove = !motionPaused && !reelControl.hidden;
                if (shouldMove && reelAnimation && animatedWidth === trackWidth) return;
                finishDrag();
                reel.classList.toggle('is-moving', shouldMove);
                reel.tabIndex = shouldMove ? -1 : 0;
                cards.forEach(card => {
                    card.firstElementChild.tabIndex = shouldMove ? -1 : 0;
                });

                if (!shouldMove) {
                    reelAnimation?.cancel();
                    reelAnimation = undefined;
                    animatedWidth = 0;
                    return;
                }
                const progress = reelAnimation?.effect.getComputedTiming().progress ?? 0;
                reelAnimation?.cancel();

                // The second track aligns with the first at each iteration boundary.
                const duration = trackWidth / pixelsPerSecond * 1000;
                reelAnimation = belt.animate([
                    { transform: 'translateX(0)' },
                    { transform: `translateX(${-trackWidth}px)` }
                ], { duration, iterations: Infinity, easing: 'linear' });
                reelAnimation.currentTime = progress * duration;
                animatedWidth = trackWidth;
            }

            reducedMotion.addEventListener('change', syncMotion);
            motionControl.addEventListener('click', syncMotion);
            reelControl.addEventListener('click', syncMotion);
            if ('ResizeObserver' in window) {
                const observer = new ResizeObserver(syncMotion);
                observer.observe(reel);
            } else {
                window.addEventListener('resize', syncMotion);
            }
            syncMotion();
        }
    }

    // Keep the address local until a valid submission. EmailOctopus handles
    // the actual signup, including its own reCAPTCHA and confirmation email.
    const signup = document.getElementById('signup-start');
    const email = document.getElementById('signup-email');
    const subscribe = signup.querySelector('button');
    const provider = document.getElementById('signup-provider');
    const status = document.getElementById('newsletter-status');
    subscribe.disabled = false;
    let loadingSignup = false;
    let signupTimeout;

    function signupStatus(message) {
        clearTimeout(signupTimeout);
        status.textContent = message;
        status.hidden = !message;
    }

    provider.addEventListener('submit', event => {
        // Never allow a native navigation if the provider script fails.
        event.preventDefault();
        signupStatus('Checking your signup…');
        signupTimeout = setTimeout(() => {
            signupStatus('Complete the spam check or try again if you didn’t receive a confirmation.');
        }, 30000);
    }, true);

    const messages = new MutationObserver(() => {
        if (Array.from(provider.querySelectorAll('.emailoctopus-success-message, .emailoctopus-error-message'))
            .some(message => message.textContent.trim())) signupStatus('');
    });

    signup.addEventListener('submit', event => {
        event.preventDefault();
        if (loadingSignup) return;
        loadingSignup = true;
        subscribe.disabled = true;
        email.readOnly = true;
        signupStatus('Loading spam protection…');

        const embed = document.createElement('script');
        embed.dataset.form = '8a45fb6c-f999-11f1-b9b3-356bf8951f6c';
        embed.src = 'https://eocampaign1.com/form/' + embed.dataset.form + '.js';

        // The provider injects the form and registers the widget asynchronously.
        const ready = new MutationObserver(() => {
            const form = provider.querySelector('form[data-recaptcha-widget-id]');
            const field = form?.querySelector('input[type=email]');
            if (!field) return;
            ready.disconnect();
            signupStatus('');
            field.value = email.value.trim();
            field.setAttribute('aria-label', 'Email address');
            signup.hidden = true;
            provider.hidden = false;
            messages.observe(provider, { childList: true, subtree: true, characterData: true });
            form.requestSubmit();
        });

        function failed() {
            if (signup.hidden) return;
            ready.disconnect();
            signupStatus('Could not load spam protection. Reload this page or email hello@bartisteart.com.');
            email.readOnly = false;
            subscribe.disabled = false;
            loadingSignup = false;
            provider.replaceChildren();
        }
        ready.observe(provider, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-recaptcha-widget-id'] });
        embed.onerror = failed;
        signupTimeout = setTimeout(failed, 18000);
        provider.append(embed);
    });

    const contactForm = document.getElementById('contact-form');
    const sendButton = contactForm.querySelector('button[type="submit"]');
    const sendLabel = sendButton.querySelector('.btn-text');
    const feedback = document.getElementById('contact-help');
    contactForm.addEventListener('input', event => {
        event.target.setCustomValidity('');
        if (!sendButton.disabled) feedback.textContent = '';
    });
    contactForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (sendButton.disabled || contactForm.elements.botcheck.checked) return;

        for (const field of contactForm.querySelectorAll('[required]')) {
            if (!field.value.trim()) {
                field.setCustomValidity('Please fill in this field.');
                field.reportValidity();
                return;
            }
        }

        const fields = new FormData(contactForm);
        sendButton.disabled = true;
        sendLabel.textContent = 'Sending…';
        feedback.textContent = '';
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);
        try {
            const response = await fetch(contactForm.action, {
                method: 'POST',
                body: fields,
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error('Submission failed');
            const changed = Array.from(contactForm.querySelectorAll('[required]'))
                .some(field => field.value !== fields.get(field.name));
            if (!changed) contactForm.reset();
            feedback.textContent = 'Message sent. Thanks for getting in touch!';
        } catch {
            feedback.textContent = 'Delivery unconfirmed. Please try again or email hello@bartisteart.com.';
        } finally {
            clearTimeout(timer);
            sendButton.disabled = false;
            sendLabel.textContent = 'Send message';
        }
    });
});
