function initScroll() {
  gsap.registerPlugin(ScrollTrigger);

  const locoScroll = new LocomotiveScroll({
    el: document.querySelector("#main"),
    smooth: true,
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
  ScrollTrigger.refresh();
}
initScroll();

function scaleImage(img, ctx) {
  if (!img || !img.complete) return;
  const canvas = ctx.canvas;
  const hRatio = canvas.width / img.width;
  const vRatio = canvas.height / img.height;
  const ratio = Math.max(hRatio, vRatio);
  const centerShift_x = (canvas.width - img.width * ratio) / 2;
  const centerShift_y = (canvas.height - img.height * ratio) / 2;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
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

// Setup Hero Section Animation
function setupHeroSequence() {
  const canvas = document.querySelector("#hero-canvas");
  const context = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const frameCount = 169;
  const images = [];
  const heroSeq = { frame: 0 };

  for (let i = 0; i < frameCount; i++) {
    const img = new Image();
    const num = String(i + 1).padStart(4, "0");
    img.src = `./hero/frame_${num}.png`;
    images.push(img);
  }

  function renderHero() {
    scaleImage(images[heroSeq.frame], context);
  }

  images[0].onload = renderHero;

  gsap.to(heroSeq, {
    frame: frameCount - 1,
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

  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderHero();
  });
}

// Setup Solution Section Animation
function setupSolutionSequence() {
  const canvas = document.querySelector("#solution-canvas");
  const context = canvas.getContext("2d");

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const frameCount = 169;
  const images = [];
  const solutionSeq = { frame: 0 };

  for (let i = 0; i < frameCount; i++) {
    const img = new Image();
    const num = String(i + 1).padStart(4, "0");
    img.src = `./solution/frame_${num}.png`;
    images.push(img);
  }

  function renderSolution() {
    scaleImage(images[solutionSeq.frame], context);
  }

  images[0].onload = renderSolution;

  gsap.to(solutionSeq, {
    frame: frameCount - 1,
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

  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderSolution();
  });
}

setupHeroSequence();
setupSolutionSequence();
