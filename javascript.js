(() => {
  const canvas = document.querySelector('#room-sequence');
  const context = canvas.getContext('2d');
  const frameLabel = document.querySelector('#frame-number');
  const loading = document.querySelector('#loading');
  const frameCount = 77;
  const frames = [];
  const state = { frame: 0 };
  const statementCanvas = document.querySelector('#statement-sequence');
  const statementContext = statementCanvas.getContext('2d');
  const statementFrameCount = 45;
  const statementFrames = [];
  const statementState = { frame: 0 };
  let statementRenderQueued = false;

  function initGallery() {
    const stage = document.querySelector('#project-gallery');
    if (!stage || !window.THREE) return;
    const projects = [
      { image: 'assets/hero/frame_090.jpg', title: 'City living room' },
      { image: 'assets/hero2/frame_045.jpg', title: 'Garden-facing living room' },
      { image: 'assets/hero2/frame_038.jpg', title: 'Living room · furnishing study' }
    ];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      stage.querySelector('.gallery-loading').textContent = 'Your browser could not start the 3D gallery.';
      return;
    }

    const scene = new THREE.Scene();
    scene.background = null;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 8.4);
    const carousel = new THREE.Group();
    scene.add(carousel);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.prepend(renderer.domElement);

    const cards = [];
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');
    let loaded = 0;
    projects.forEach((project, index) => {
      const angle = (Math.PI * 2 * index) / projects.length;
      const card = new THREE.Group();
      card.position.set(Math.sin(angle) * 3.35, 0, Math.cos(angle) * 3.35);
      card.rotation.y = angle;
      carousel.add(card);
      const imageMaterial = new THREE.MeshBasicMaterial({ color: '#bcb8ae' });
      const imagePlane = new THREE.Mesh(new THREE.PlaneGeometry(3.42, 1.82), imageMaterial);
      imagePlane.position.z = 0.008;
      card.add(imagePlane);
      cards.push(card);
      textureLoader.load(project.image, (texture) => {
        texture.encoding = THREE.sRGBEncoding;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        imageMaterial.map = texture;
        imageMaterial.color.set('#ffffff');
        imageMaterial.needsUpdate = true;
        loaded++;
        if (loaded === 1) {
          const message = stage.querySelector('.gallery-loading');
          if (message) message.classList.add('is-hidden');
        }
      });
    });

    let targetRotation = 0;
    let activeIndex = 0;
    let pointerDown = false;
    let previousX = 0;
    const title = document.querySelector('#gallery-title');
    const count = document.querySelector('#gallery-count');
    const updateActive = () => {
      const step = (Math.PI * 2) / projects.length;
      const nextIndex = ((Math.round(-carousel.rotation.y / step) % projects.length) + projects.length) % projects.length;
      if (nextIndex !== activeIndex) {
        activeIndex = nextIndex;
        title.textContent = projects[activeIndex].title;
        count.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
      }
    };
    const rotateTo = (direction) => {
      targetRotation -= direction * ((Math.PI * 2) / projects.length);
    };
    document.querySelector('#gallery-prev').addEventListener('click', () => rotateTo(-1));
    document.querySelector('#gallery-next').addEventListener('click', () => rotateTo(1));
    stage.addEventListener('pointerdown', (event) => {
      pointerDown = true;
      previousX = event.clientX;
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', (event) => {
      if (!pointerDown) return;
      const delta = event.clientX - previousX;
      previousX = event.clientX;
      targetRotation += delta * 0.005;
    });
    const endDrag = () => { pointerDown = false; };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); rotateTo(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); rotateTo(1); }
    });

    function resize() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 560 ? 7.4 : 8.4;
      camera.updateProjectionMatrix();
    }
    resize();
    new ResizeObserver(resize).observe(stage);

    const visibility = new IntersectionObserver(([entry]) => {
      stage.dataset.visible = entry.isIntersecting ? 'true' : 'false';
    }, { threshold: 0.01 });
    visibility.observe(stage);

    function render() {
      requestAnimationFrame(render);
      const difference = targetRotation - carousel.rotation.y;
      carousel.rotation.y += difference * (reducedMotion ? 0.22 : 0.075);
      if (!reducedMotion) carousel.rotation.x = Math.sin(performance.now() * 0.00035) * 0.025;
      updateActive();
      if (stage.dataset.visible === 'true') renderer.render(scene, camera);
    }
    render();
  }

  initGallery();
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
    const header = document.querySelector('.site-header');
    gsap.to('.hero-copy', {
      opacity: 0,
      y: -20,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: () => `+=${header.offsetHeight}`,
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
