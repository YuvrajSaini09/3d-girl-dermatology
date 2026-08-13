const heroFrameCount = 164;
const solutionFrameCount = 169;

const heroImages = [];
const solutionImages = [];

const heroSeq = { frame: 0 };
const solutionSeq = { frame: 0 };

let heroCanvas, heroContext;
let solutionCanvas, solutionContext;

const loaderEl = document.querySelector("#loader");
const loaderBar = document.querySelector("#loader-bar");
const loaderText = document.querySelector("#loader-text");

let mobileCompress = 1;
let solutionShiftX = 0;
let heroShiftX = 0;
let heroSourceMobile = window.innerWidth <= 768;

function getHeroImageSrc(frameIndex) {
  return heroSourceMobile
    ? `./hero-mobile/compressed-${frameIndex + 1}.png`
    : `./hero/compressed-${frameIndex + 1}.webp`;
}

function setMobileCompress() {
  const isMobile = window.innerWidth <= 768;
  mobileCompress = isMobile ? 0.94 : 1;
  solutionShiftX = isMobile ? 24 : 0;
  heroShiftX = isMobile ? -40 : 0;
}

function scaleImage(img, ctx, shiftX = 0) {
  if (!img || !img.complete) return;
  const canvas = ctx.canvas;
  const hRatio = canvas.width / img.width;
  const vRatio = canvas.height / img.height;
  const ratio = Math.max(hRatio, vRatio);
  const drawW = img.width * ratio * mobileCompress;
  const drawH = img.height * ratio;
  const centerShift_x = (canvas.width - drawW) / 2 + shiftX;
  const centerShift_y = (canvas.height - drawH) / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    img,
    0,
    0,
    img.width,
    img.height,
    centerShift_x,
    centerShift_y,
    drawW,
    drawH
  );
}

let lastHeroFrame = -1;
let lastSolutionFrame = -1;

function renderHero() {
  const frame = heroSeq.frame;
  if (frame === lastHeroFrame) return;
  lastHeroFrame = frame;
  if (heroContext && heroImages[frame]) {
    scaleImage(heroImages[frame], heroContext, heroShiftX);
  }
}

function renderSolution() {
  const frame = solutionSeq.frame;
  if (frame === lastSolutionFrame) return;
  lastSolutionFrame = frame;
  if (solutionContext && solutionImages[frame]) {
    scaleImage(solutionImages[frame], solutionContext, solutionShiftX);
  }
}

function initScrollAndAnimations() {
  gsap.registerPlugin(ScrollTrigger);

  const isMobile = window.innerWidth <= 768;

  const locoScroll = new LocomotiveScroll({
    el: document.querySelector("#main"),
    smooth: !isMobile,
    smoothMobile: false,
  });
  locoScroll.on("scroll", ScrollTrigger.update);

  ScrollTrigger.scrollerProxy("#main", {
    scrollTop(value) {
      return arguments.length
        ? locoScroll.scrollTo(value, 0, 0)
        : locoScroll.scroll.instance.scroll.y;
    },
    getBoundingClientRect() {
      return {
        top: 0,
        left: 0,
        width: window.innerWidth,
        height: window.innerHeight,
      };
    },
    pinType: document.querySelector("#main").style.transform
      ? "transform"
      : "fixed",
  });

  ScrollTrigger.addEventListener("refresh", () => locoScroll.update());

  // Re-measure Locomotive once card images load so the final sections stay reachable
  const lazyCards = document.querySelectorAll("img.card-img");
  let pendingImages = lazyCards.length;
  const refreshLoco = () => {
    pendingImages -= 1;
    if (pendingImages <= 0) {
      locoScroll.update();
      ScrollTrigger.refresh();
    }
  };
  lazyCards.forEach((img) => {
    img.addEventListener("load", () => {
      equalizeSectionCardHeights();
      refreshLoco();
    }, { once: true });
    img.addEventListener("error", () => {
      equalizeSectionCardHeights();
      refreshLoco();
    }, { once: true });
  });

  // Smooth-scroll for anchor links (header + footer)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href.length <= 1) return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        locoScroll.scrollTo(target);
      }
    });
  });

  // ─── GSAP Card Phase Animation — Robust Card Falling From The Side ───
  // New cards fly in from off-screen (direction-aware based on scroll),
  // starting vertically aligned (90deg) then falling/rotating into place.
  // Handles fast scrolling and direction reversals gracefully.

  function getCardSide(card) {
    if (card.classList.contains("top-left")) return "left";
    if (card.classList.contains("bottom-left")) return "left";
    if (card.classList.contains("top-right")) return "right";
    if (card.classList.contains("bottom-right")) return "right";
    return "left";
  }

  // Animation locks to prevent overlapping animations
  let solutionAnimating = false;
  let heroAnimating = false;

  function animateCardPhase(cardSets, outIndex, inIndex, isHero) {
    // Lock check
    if (isHero && heroAnimating) return;
    if (!isHero && solutionAnimating) return;

    // Determine scroll direction (1 = forward, -1 = backward)
    const direction = inIndex > outIndex ? 1 : -1;

    // Set lock
    if (isHero) heroAnimating = true;
    else solutionAnimating = true;

    // Kill ALL animations on ALL card sets immediately and reset
    cardSets.forEach((set, idx) => {
      const cards = set.querySelectorAll(".corner-card");
      gsap.killTweensOf(cards);
      // Reset all cards to a clean state
      gsap.set(cards, { clearProps: "all" });
      // Show the active set, hide others
      if (idx === inIndex) {
        set.style.visibility = "visible";
        set.style.pointerEvents = "auto";
      } else {
        set.style.visibility = "hidden";
        set.style.pointerEvents = "none";
      }
    });

    const inSet = cardSets[inIndex];
    const inCards = inSet.querySelectorAll(".corner-card");

    // Incoming cards: each falls in from direction-aware side
    inCards.forEach((card) => {
      const cardSide = getCardSide(card); // natural side: left or right
      // When scrolling forward: left cards come from left, right from right
      // When scrolling backward: left cards come from right, right from left
      const effectiveSide = direction === 1 ? cardSide : (cardSide === "left" ? "right" : "left");
      const startX = effectiveSide === "left" ? "-120%" : "120%";
      const startRotation = effectiveSide === "left" ? 90 : -90;

      // Set initial state: off-screen, vertical, invisible
      gsap.set(card, {
        x: startX,
        rotation: startRotation,
        opacity: 0,
        transformOrigin: "50% 50%",
      });

      // Animate: move to position, rotate to horizontal, fade in
      gsap.to(card, {
        x: "0%",
        rotation: 0,
        opacity: 1,
        duration: 0.5,
        ease: "power2.out",
        onComplete: () => {
          if (isHero) heroAnimating = false;
          else solutionAnimating = false;
        },
      });
    });
  }

  // ─── Solution Section Card Switching ───
  const cardSets = document.querySelectorAll("#solution .card-set");
  let currentPhase = 0;

  // Main headings cycled in the top section while scrolling
  const heroHeadings = [
    'Trusted Dermatology Care for <span class="accent">Healthy</span> <span class="accent-amp">&amp;</span> <span class="accent">Confident</span> Skin',
    'Comprehensive Skin Care, From <span class="accent">Diagnosis</span> to Confidence',
    'Schedule Your Dermatology <span class="accent">Consultation</span>',
  ];
  const heroTitleEl = document.querySelector("#solution .hero-title");
  let heroHeadingIndex = 0;
  let heroTitleAnimating = false;

  function updateHeroTitle(progress) {
    if (!heroTitleEl) return;
    const index = Math.min(
      heroHeadings.length - 1,
      Math.floor(progress * heroHeadings.length)
    );
    if (index === heroHeadingIndex || heroTitleAnimating) return;
    heroHeadingIndex = index;
    heroTitleAnimating = true;

    // Blur-reveal text swap, driven by scroll progress
    gsap.timeline()
      .to(heroTitleEl, {
        filter: "blur(14px)",
        opacity: 0,
        y: -24,
        duration: 0.4,
        ease: "power2.in",
        onComplete: () => {
          heroTitleEl.innerHTML = heroHeadings[index];
        },
      })
      .fromTo(
        heroTitleEl,
        { filter: "blur(14px)", opacity: 0, y: 24 },
        {
          filter: "blur(0px)",
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power2.out",
          onComplete: () => {
            gsap.set(heroTitleEl, { clearProps: "filter" });
            heroTitleAnimating = false;
          },
        }
      );
  }

  // Set initial state: only phase 1 visible
  cardSets.forEach((set, i) => {
    if (i === 0) {
      set.style.visibility = "visible";
      set.style.pointerEvents = "auto";
      gsap.set(set.querySelectorAll(".corner-card"), { clearProps: "all" });
    } else {
      set.style.visibility = "hidden";
      set.style.pointerEvents = "none";
    }
  });

  function updateCardPhase(progress) {
    let activeIndex = 0;
    if (progress >= 0.66) activeIndex = 2;
    else if (progress >= 0.33) activeIndex = 1;
    if (activeIndex !== currentPhase) {
      animateCardPhase(cardSets, currentPhase, activeIndex, false);
      currentPhase = activeIndex;
    }
  }

  // Solution Canvas Animation (first section in the DOM)
  gsap.to(solutionSeq, {
    frame: solutionFrameCount - 1,
    snap: "frame",
    ease: "none",
    scrollTrigger: {
      scrub: 0.15,
      trigger: "#solution",
      start: "top top",
      end: "400% top",
      scroller: "#main",
      onUpdate: (self) => {
        renderSolution();
        updateCardPhase(self.progress);
        updateHeroTitle(self.progress);
      },
    },
  });

  ScrollTrigger.create({
    trigger: "#solution",
    pin: true,
    scroller: "#main",
    start: "top top",
    end: "400% top",
  });

  // ─── Hero Section Card Switching ───
  const heroCardSets = document.querySelectorAll("#hero .card-set");
  let heroCurrentPhase = 0;

  // Set initial state: only phase 1 visible
  heroCardSets.forEach((set, i) => {
    if (i === 0) {
      set.style.visibility = "visible";
      set.style.pointerEvents = "auto";
      gsap.set(set.querySelectorAll(".corner-card"), { clearProps: "all" });
    } else {
      set.style.visibility = "hidden";
      set.style.pointerEvents = "none";
    }
  });

  function updateHeroCardPhase(progress) {
    let activeIndex = 0;
    if (progress >= 0.66) activeIndex = 2;
    else if (progress >= 0.33) activeIndex = 1;
    if (activeIndex !== heroCurrentPhase) {
      animateCardPhase(heroCardSets, heroCurrentPhase, activeIndex, true);
      heroCurrentPhase = activeIndex;
    }
  }

  // Problem-relatability headings cycled on the second girl (#hero) while
  // scrolling — the girl on screen has acne, pimples & scars on her face
  const heroAltHeadings = [
    'Struggling With <span class="accent">Acne</span>, Pimples <span class="accent-amp">&amp;</span> <span class="accent">Scars</span>? We Can Help',
    'Yes, That’s Exactly <span class="accent">Acne</span> — We’ve <span class="accent-amp">Treated</span> <span class="accent">Hundreds</span> Like It',
    'Pimples, Marks and <span class="accent">Scars</span> — <span class="accent-amp">You’re Not</span> <span class="accent">Alone</span>',
  ];
  const heroAltTitleEl = document.querySelector("#hero .hero-title");
  let heroAltHeadingIndex = 0;
  let heroAltTitleAnimating = false;

  function updateHeroAltTitle(progress) {
    if (!heroAltTitleEl) return;
    const index = Math.min(
      heroAltHeadings.length - 1,
      Math.floor(progress * heroAltHeadings.length)
    );
    if (index === heroAltHeadingIndex || heroAltTitleAnimating) return;
    heroAltHeadingIndex = index;
    heroAltTitleAnimating = true;

    // Blur-reveal text swap, driven by scroll progress
    gsap.timeline()
      .to(heroAltTitleEl, {
        filter: "blur(14px)",
        opacity: 0,
        y: -24,
        duration: 0.4,
        ease: "power2.in",
        onComplete: () => {
          heroAltTitleEl.innerHTML = heroAltHeadings[index];
        },
      })
      .fromTo(
        heroAltTitleEl,
        { filter: "blur(14px)", opacity: 0, y: 24 },
        {
          filter: "blur(0px)",
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power2.out",
          onComplete: () => {
            gsap.set(heroAltTitleEl, { clearProps: "filter" });
            heroAltTitleAnimating = false;
          },
        }
      );
  }

  gsap.to(heroSeq, {
    frame: heroFrameCount - 1,
    snap: "frame",
    ease: "none",
    scrollTrigger: {
      scrub: 0.15,
      trigger: "#hero",
      start: "top top",
      end: "400% top",
      scroller: "#main",
      onUpdate: (self) => {
        renderHero();
        updateHeroCardPhase(self.progress);
        updateHeroAltTitle(self.progress);
      },
    },
  });

  ScrollTrigger.create({
    trigger: "#hero",
    pin: true,
    scroller: "#main",
    start: "top top",
    end: "400% top",
  });

  ScrollTrigger.refresh();

  equalizeSectionCardHeights();

  window.addEventListener("resize", () => {
    const isMobile = window.innerWidth <= 768;
    if (isMobile !== heroSourceMobile) {
      heroSourceMobile = isMobile;
      heroImages.forEach((img, i) => {
        img.src = getHeroImageSrc(i);
      });
    }
    lastHeroFrame = -1;
    lastSolutionFrame = -1;
    resizeCanvases();
    equalizeSectionCardHeights();
    renderHero();
    renderSolution();
  });
}

function resizeCanvases() {
  setMobileCompress();
  const isMobile = window.innerWidth <= 768;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  [heroCanvas, solutionCanvas].forEach((canvas) => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || window.innerWidth;
    const h = rect.height || window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
    }
  });
}

function preloadHeroImages() {
  heroCanvas = document.querySelector("#hero-canvas");
  heroContext = heroCanvas.getContext("2d");
  solutionCanvas = document.querySelector("#solution-canvas");
  solutionContext = solutionCanvas.getContext("2d");

  resizeCanvases();

  let loadedCount = 0;

  for (let i = 0; i < heroFrameCount; i++) {
    const img = new Image();
    img.decoding = "async";
    img.src = getHeroImageSrc(i);

    img.onload = () => {
      loadedCount++;
      const percent = Math.floor((loadedCount / heroFrameCount) * 100);
      if (loaderBar) loaderBar.style.width = `${percent}%`;
      if (loaderText) loaderText.textContent = `Loading experience ${percent}%`;

      if (loadedCount === heroFrameCount) {
        onHeroLoaded();
      }
    };

    img.onerror = () => {
      loadedCount++;
      if (loadedCount === heroFrameCount) {
        onHeroLoaded();
      }
    };

    heroImages.push(img);
  }
}

function onHeroLoaded() {
  // Force the page to start at the very top on every load/refresh
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  if (loaderEl) {
    loaderEl.classList.add("loaded");
  }

  if (typeof liquidGlass === "function") {
    const headerEl = document.querySelector(".floating-header");
    if (headerEl) {
      liquidGlass(headerEl, { scale: -112, blur: 4, saturate: 1.5 });
    }
  }

  initScrollAndAnimations();
  renderHero();

  // Background preload solution section images silently
  preloadSolutionImages();
}

function preloadSolutionImages() {
  for (let i = 0; i < solutionFrameCount; i++) {
    const img = new Image();
    img.decoding = "async";
    img.src = `./solution5/compressed-${i + 1}.png`;
    img.onload = () => {
      if (solutionSeq.frame === 0) {
        renderSolution();
      }
    };
    solutionImages.push(img);
  }
}

// Start preloader flow on DOM load
window.addEventListener("DOMContentLoaded", preloadHeroImages);

// ─── Mobile Menu Toggle ───
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");
const hamburgerIcon = '<path d="M4 6h16M4 12h16M4 18h16" />';
const closeIcon = '<path d="M6 6l12 12M18 6L6 18" />';

function setMenuIcon(open) {
  if (!menuToggle) return;
  const svg = menuToggle.querySelector("svg");
  if (svg) svg.innerHTML = open ? closeIcon : hamburgerIcon;
}

function closeMobileMenu() {
  if (!mobileMenu || !mobileMenu.classList.contains("open")) return;
  mobileMenu.classList.remove("open");
  document.body.classList.remove("menu-open");
  setMenuIcon(false);
}

if (menuToggle && mobileMenu) {
  menuToggle.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    document.body.classList.toggle("menu-open", open);
    setMenuIcon(open);
  });

  mobileMenu.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", closeMobileMenu);
  });

  document.addEventListener("click", (e) => {
    if (
      mobileMenu.classList.contains("open") &&
      !mobileMenu.contains(e.target) &&
      !menuToggle.contains(e.target)
    ) {
      closeMobileMenu();
    }
  });
}

// ─── Equal card heights per section (cover crop, no distortion) ───
function equalizeSectionCardHeights() {
  document.querySelectorAll(".feature-grid, .split-2").forEach((grid) => {
    const cards = Array.from(grid.children).filter((el) =>
      el.classList.contains("card-img")
    );
    if (cards.length < 2) return;
    const target = cards[0].getBoundingClientRect().height;
    if (!target) return;
    cards.forEach((card) => {
      card.style.height = `${target}px`;
      card.style.objectFit = "cover";
    });
  });
}

// ─── Scroll Reveal Animation ───
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
      }
    });
  },
  { threshold: 0, rootMargin: "0px 0px -30px 0px" }
);

document.querySelectorAll(".scroll-reveal").forEach((el) => {
  revealObserver.observe(el);
});

// Safety net: force-reveal anything the observer may have missed, so no section
// can ever stay invisible (e.g. with Locomotive's transform-based scrolling).
function revealAll() {
  document.querySelectorAll(".scroll-reveal").forEach((el) => {
    el.classList.add("revealed");
  });
}
setTimeout(revealAll, 8000);
