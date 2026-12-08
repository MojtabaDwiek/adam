(() => {
  const canvas = document.querySelector('#room-sequence');
  const context = canvas.getContext('2d');
  const frameLabel = document.querySelector('#frame-number');
  const loading = document.querySelector('#site-loader');
  const loadingProgress = document.querySelector('.loader-progress');
  const loadingCount = document.querySelector('#loader-count');
  const frameCount = 77;
  const frames = [];
  const state = { frame: 0 };
  const statementCanvas = document.querySelector('#statement-sequence');
  const statementContext = statementCanvas.getContext('2d');
  const statementFrameCount = 45;
  const statementFrames = [];
  const statementState = { frame: 0 };
  let statementRenderQueued = false;

  let ready = 0;
  let renderQueued = false;

  document.querySelector('#year').textContent = new Date().getFullYear();

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = canvas.getBoundingClientRect();
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFrame();
  }

  function drawFrame() {
    renderQueued = false;
    const image = frames[Math.round(state.frame)];
    if (!image || !image.complete || !image.naturalWidth) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.clearRect(0, 0, width, height);
    context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    frameLabel.textContent = String(Math.round(state.frame) + 1).padStart(2, '0');
  }

  function requestDraw() {
    if (!renderQueued) {
      renderQueued = true;
      requestAnimationFrame(drawFrame);
    }
  }

  function drawStatementFrame() {
    statementRenderQueued = false;
    const image = statementFrames[Math.round(statementState.frame)];
    if (!image || !image.complete || !image.naturalWidth) return;
    const width = statementCanvas.clientWidth;
    const height = statementCanvas.clientHeight;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    statementContext.clearRect(0, 0, width, height);
    statementContext.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    document.querySelector('#statement-frame-number').textContent = String(Math.round(statementState.frame) + 1).padStart(2, '0');
  }

  function requestStatementDraw() {
    if (!statementRenderQueued) {
      statementRenderQueued = true;
      requestAnimationFrame(drawStatementFrame);
    }
  }

  function sizeStatementCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = statementCanvas.getBoundingClientRect();
    statementCanvas.width = Math.round(bounds.width * dpr);
    statementCanvas.height = Math.round(bounds.height * dpr);
    statementContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStatementFrame();
  }

  function onFrameLoaded() {
    ready++;
    drawFrame();
    loadingProgress.setAttribute('aria-valuenow', ready);
    loadingProgress.style.setProperty('--load-progress', `${ready / frameCount}`);
    loadingCount.textContent = `${String(ready).padStart(2, '0')} / ${frameCount}`;
    if (ready === frameCount) {
      loading.classList.add('is-hidden');
      setTimeout(() => loading.remove(), 600);
    }
  }

  for (let i = 0; i < frameCount; i++) {
    const image = new Image();
    image.onload = onFrameLoaded;
    image.onerror = onFrameLoaded;
    frames.push(image);
    image.src = `assets/hero/frame_${String(i + 1).padStart(3, '0')}.jpg`;
  }

  for (let i = 0; i < statementFrameCount; i++) {
    const image = new Image();
    image.onload = requestStatementDraw;
    image.onerror = () => {};
    statementFrames.push(image);
    image.src = `assets/hero2/frame_${String(i + 1).padStart(3, '0')}.jpg`;
  }

  sizeCanvas();
  sizeStatementCanvas();
  window.addEventListener('resize', sizeCanvas, { passive: true });
  window.addEventListener('resize', sizeStatementCanvas, { passive: true });

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.ScrollToPlugin) {
      gsap.registerPlugin(ScrollToPlugin);
      document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', (event) => {
          const target = document.querySelector(link.getAttribute('href'));
          if (!target) return;
          event.preventDefault();
          gsap.to(window, {
            duration: 1.15,
            ease: 'power3.inOut',
            scrollTo: { y: target, autoKill: true },
            onComplete: () => history.replaceState(null, '', link.getAttribute('href'))
          });
        });
      });
    }
    gsap.to(state, {
      frame: frameCount - 1,
      ease: 'none',
      snap: { frame: 1 },
      onUpdate: requestDraw,
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.65,
        invalidateOnRefresh: true
      }
    });
    gsap.to(statementState, {
      frame: statementFrameCount - 1,
      ease: 'none',
      snap: { frame: 1 },
      onUpdate: requestStatementDraw,
      scrollTrigger: {
        trigger: '.statement',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.65,
        invalidateOnRefresh: true
      }
    });

    gsap.from('.hero-copy > *', {
      y: 20,
      opacity: 0,
      duration: 1,
      stagger: 0.14,
      ease: 'power2.out',
      delay: 0.25
    });
    gsap.to('.hero-copy, .hero-logo', {
      opacity: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: () => `+=${(document.querySelector('.hero').offsetHeight - window.innerHeight) * 9 / (frameCount - 1)}`,
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    // Let the content settle into view as the reader moves through the page.
    gsap.utils.toArray('.section-label, .intro-content, .services-heading, .service-item, .gallery-block, .statement-inner, .contact-main').forEach((element) => {
      gsap.fromTo(element,
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 86%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });

    gsap.fromTo('.statement-quote',
      { y: 45, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.statement',
          start: 'top 72%',
          toggleActions: 'play none none reverse'
        }
      }
    );
  } else {
    // Keep the sequence usable when the animation CDN is unavailable.
    window.addEventListener('scroll', () => {
      const hero = document.querySelector('.hero');
      const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / (hero.offsetHeight - window.innerHeight)));
      state.frame = Math.round(progress * (frameCount - 1));
      requestDraw();
      const statement = document.querySelector('.statement');
      const statementProgress = Math.min(1, Math.max(0, -statement.getBoundingClientRect().top / (statement.offsetHeight - window.innerHeight)));
      statementState.frame = Math.round(statementProgress * (statementFrameCount - 1));
      requestStatementDraw();
    }, { passive: true });
  }
})();
