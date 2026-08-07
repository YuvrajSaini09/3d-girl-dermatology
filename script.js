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

// Anti-Inspect & Image Protection Controls
function initSecurityProtections() {
  // 1. Disable Right-Click Context Menu
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  // 2. Disable Image / Element Dragging
  document.addEventListener("dragstart", (e) => e.preventDefault());

  // 3. Disable DevTools Shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U, Cmd+Opt+I/J/C/U)
  document.addEventListener("keydown", (e) => {
    if (
      e.keyCode === 123 || // F12
      (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) || // Ctrl+Shift+I, J, C
      (e.ctrlKey && e.keyCode === 85) || // Ctrl+U
      (e.metaKey && e.altKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67 || e.keyCode === 85)) // Mac Cmd+Option+I/J/C/U
    ) {
      e.preventDefault();
      return false;
    }
  });

  // 4. DevTools Detection & Anti-Debug Trap
  setInterval(() => {
    const startTime = performance.now();
    debugger;
    const endTime = performance.now();
    if (endTime - startTime > 100) {
      if (heroContext && heroCanvas) heroContext.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
      if (solutionContext && solutionCanvas) solutionContext.clearRect(0, 0, solutionCanvas.width, solutionCanvas.height);
    }
  }, 500);
}

function scaleImage(img, ctx) {
  if (!img || !img.complete) return;
  const canvas = ctx.canvas;
  const hRatio = canvas.width / img.width;
  const vRatio = canvas.height / img.height;
  const ratio = Math.max(hRatio, vRatio);
  const centerShift_x = (canvas.width - img.width * ratio) / 2;
  const centerShift_y = (canvas.height - img.height * ratio) / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    img,
    0,
    0,
    img.width,
    img.height,
    centerShift_x,
    centerShift_y,
    img.width * ratio,
    img.height * ratio
  );
}

function renderHero() {
  if (heroContext && heroImages[heroSeq.frame]) {
    scaleImage(heroImages[heroSeq.frame], heroContext);
  }
}

function renderSolution() {
  if (solutionContext && solutionImages[solutionSeq.frame]) {
    scaleImage(solutionImages[solutionSeq.frame], solutionContext);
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
    if (card.classList.contains("top-left"))     return "left";
    if (card.classList.contains("bottom-left"))  return "left";
    if (card.classList.contains("top-right"))    return "right";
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

  window.addEventListener("resize", () => {
    resizeCanvases();
    renderHero();
    renderSolution();
  });
}

function resizeCanvases() {
  const dpr = Math.max(window.devicePixelRatio || 1, 1);
  if (heroCanvas) {
    heroCanvas.width = Math.floor(window.innerWidth * dpr);
    heroCanvas.height = Math.floor(window.innerHeight * dpr);
    const ctx = heroCanvas.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }
  }
  if (solutionCanvas) {
    solutionCanvas.width = Math.floor(window.innerWidth * dpr);
    solutionCanvas.height = Math.floor(window.innerHeight * dpr);
    const ctx = solutionCanvas.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
    }
  }
}

function preloadHeroImages() {
  initSecurityProtections();

  heroCanvas = document.querySelector("#hero-canvas");
  heroContext = heroCanvas.getContext("2d");
  solutionCanvas = document.querySelector("#solution-canvas");
  solutionContext = solutionCanvas.getContext("2d");

  resizeCanvases();

  let loadedCount = 0;

  for (let i = 0; i < heroFrameCount; i++) {
    const img = new Image();
    img.src = `./hero/compressed-${i + 1}.webp`;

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
    img.src = `./solution/compressed-${i + 1}.webp`;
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
