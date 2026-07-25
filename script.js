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

  // Hero Canvas Animation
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
    },
    onUpdate: renderHero,
  });

  ScrollTrigger.create({
    trigger: "#hero",
    pin: true,
    scroller: "#main",
    start: "top top",
    end: "400% top",
  });

  // Solution Canvas Animation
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
    },
    onUpdate: renderSolution,
  });

  ScrollTrigger.create({
    trigger: "#solution",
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
  if (heroCanvas) {
    heroCanvas.width = window.innerWidth;
    heroCanvas.height = window.innerHeight;
  }
  if (solutionCanvas) {
    solutionCanvas.width = window.innerWidth;
    solutionCanvas.height = window.innerHeight;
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
    img.src = `./hero-1/${i + 1}.png`;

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
    const num = String(i + 1).padStart(4, "0");
    img.src = `./solution/frame_${num}.png`;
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
