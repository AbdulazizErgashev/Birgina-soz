/* ==========================================================================
   Bir gapim bor...  —  Vanilla JavaScript
   --------------------------------------------------------------------------
   1.  Helpers
   2.  Ambient floating hearts (canvas)
   3.  Confetti / heart burst (canvas)
   4.  Scroll reveal
   5.  Typewriter letter
   6.  Hero action
   7.  Answer section
   8.  Ambient music (Web Audio, no autoplay)
   9.  Section navigation
   ========================================================================== */
(function () {
  "use strict";

  /* 1. Helpers
     ======================================================================== */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call(
      (root || document).querySelectorAll(selector),
    );
  };
  var sleep = function (ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  };
  var scrollBehavior = function () {
    return reduceMotion.matches ? "auto" : "smooth";
  };

  /** Draws a filled heart path centred on (x, y). */
  function heartPath(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.32);
    ctx.bezierCurveTo(
      x - size * 0.5,
      y - size * 0.08,
      x - size * 0.62,
      y - size * 0.52,
      x - size * 0.24,
      y - size * 0.55,
    );
    ctx.bezierCurveTo(
      x - size * 0.05,
      y - size * 0.57,
      x,
      y - size * 0.38,
      x,
      y - size * 0.3,
    );
    ctx.bezierCurveTo(
      x,
      y - size * 0.38,
      x + size * 0.05,
      y - size * 0.57,
      x + size * 0.24,
      y - size * 0.55,
    );
    ctx.bezierCurveTo(
      x + size * 0.62,
      y - size * 0.52,
      x + size * 0.5,
      y - size * 0.08,
      x,
      y + size * 0.32,
    );
    ctx.closePath();
  }

  function setupCanvas(canvas) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = window.innerWidth;
    var height = window.innerHeight;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return { ctx: ctx, width: width, height: height };
  }

  /* 2. Ambient floating hearts
     ======================================================================== */
  var Ambient = (function () {
    var canvas = $("#ambient");
    if (!canvas || !canvas.getContext) return { boost: function () {} };

    var ctx = canvas.getContext("2d");
    var width = 0;
    var height = 0;
    var hearts = [];
    var frameId = null;
    var colors = ["#e7587f", "#f6b9c8", "#ffd6e0", "#c8305a"];

    function makeHeart(initial) {
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : height + 20 + Math.random() * 90,
        size: 7 + Math.random() * 17,
        speed: 0.16 + Math.random() * 0.5,
        swayRate: 0.004 + Math.random() * 0.009,
        phase: Math.random() * Math.PI * 2,
        amplitude: 8 + Math.random() * 26,
        alpha: 0.1 + Math.random() * 0.25,
        color: colors[(Math.random() * colors.length) | 0],
      };
    }

    function targetCount() {
      return Math.min(26, Math.max(9, Math.round(width / 70)));
    }

    function resize() {
      var previousWidth = width;
      var setup = setupCanvas(canvas);
      width = setup.width;
      height = setup.height;
      ctx = setup.ctx;

      if (previousWidth && previousWidth !== width) {
        hearts.forEach(function (heart) {
          heart.x = heart.x % width;
        });
      }

      while (hearts.length < targetCount()) hearts.push(makeHeart(true));
      while (hearts.length > targetCount()) hearts.pop();

      if (reduceMotion.matches) paint(false);
    }

    function paint(animate) {
      ctx.clearRect(0, 0, width, height);
      hearts.forEach(function (heart) {
        if (animate) {
          heart.y -= heart.speed;
          heart.phase += heart.swayRate;
          if (heart.y < -50) {
            heart.y = height + 30;
            heart.x = Math.random() * width;
          }
        }
        var x = heart.x + Math.sin(heart.phase) * heart.amplitude;
        var fade = Math.min(1, Math.max(0, heart.y / 150));
        ctx.globalAlpha = heart.alpha * fade;
        ctx.fillStyle = heart.color;
        heartPath(ctx, x, heart.y, heart.size);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    function loop() {
      paint(true);
      frameId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (frameId !== null || reduceMotion.matches) return;
      frameId = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (frameId === null) return;
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }

    resize();
    if (reduceMotion.matches) {
      paint(false);
    } else {
      start();
    }

    window.addEventListener("resize", resize);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });

    return {
      boost: function (count) {
        if (reduceMotion.matches) return;
        var amount = count || 12;
        for (var i = 0; i < amount; i++) {
          var heart = makeHeart(false);
          heart.y = height + 20 + Math.random() * height * 0.4;
          heart.speed = 0.9 + Math.random() * 1.6;
          heart.alpha = 0.28 + Math.random() * 0.35;
          heart.size = 8 + Math.random() * 12;
          hearts.push(heart);
        }
        while (hearts.length > 46) hearts.shift();
        start();
      },
    };
  })();

  /* 3. Confetti / heart burst
     ======================================================================== */
  var Confetti = (function () {
    var canvas = $("#confetti");
    if (!canvas || !canvas.getContext) return { burst: function () {} };

    var ctx = canvas.getContext("2d");
    var width = 0;
    var height = 0;
    var particles = [];
    var frameId = null;
    var lastTime = 0;
    var colors = [
      "#e7587f",
      "#f6b9c8",
      "#f9eee6",
      "#a81038",
      "#ffd6a8",
      "#c8305a",
    ];

    function resize() {
      var setup = setupCanvas(canvas);
      width = setup.width;
      height = setup.height;
      ctx = setup.ctx;
    }

    function spawn(x, y, amount) {
      if (reduceMotion.matches) return;
      for (var i = 0; i < amount; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 2 + Math.random() * 7;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          size: 5 + Math.random() * 8,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.32,
          color: colors[(Math.random() * colors.length) | 0],
          shape: Math.random() < 0.38 ? "heart" : "confetti",
          ttl: 120 + Math.random() * 70,
        });
      }
      if (frameId === null) {
        lastTime = 0;
        frameId = window.requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      var dt = lastTime ? Math.min(2.5, (now - lastTime) / 16.667) : 1;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      var alive = [];

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.vy += 0.14 * dt;
        p.vx *= 0.995;
        p.vy *= 0.995;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        p.ttl -= dt;

        if (p.ttl <= 0 || p.y > height + 60) continue;
        alive.push(p);

        ctx.globalAlpha = Math.min(1, p.ttl / 35);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        if (p.shape === "heart") {
          heartPath(ctx, 0, 0, p.size);
          ctx.fill();
        } else {
          ctx.fillRect(
            -p.size * 0.42,
            -p.size * 0.16,
            p.size * 0.84,
            p.size * 0.32,
          );
        }
        ctx.restore();
      }

      particles = alive;
      ctx.globalAlpha = 1;

      if (particles.length) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        frameId = null;
      }
    }

    resize();
    window.addEventListener("resize", resize);

    return {
      burst: function (x, y, amount) {
        spawn(x, y, amount || 110);
      },
    };
  })();

  /* 4. Scroll reveal
     ======================================================================== */
  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      items.forEach(function (item) {
        item.classList.add("is-in");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -7% 0px" },
    );

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* 5. Typewriter letter
     ======================================================================== */
  function initLetter() {
    var body = $("#letterBody");
    if (!body) return;

    var paragraphs = $$("p", body);
    if (!paragraphs.length) return;

    var texts = paragraphs.map(function (p) {
      return p.textContent.trim();
    });
    var skipButton = $("#letterSkip");
    var started = false;
    var cancelled = false;

    if (reduceMotion.matches) return;

    var observer = null;

    function finishAll(fromIndex) {
      for (var i = fromIndex; i < paragraphs.length; i++) {
        paragraphs[i].textContent = texts[i];
        paragraphs[i].classList.add("is-typed");
      }
      if (skipButton) skipButton.hidden = true;
    }

    async function type() {
      for (var i = 0; i < paragraphs.length; i++) {
        var paragraph = paragraphs[i];
        var text = texts[i];
        var caret = document.createElement("span");
        caret.className = "caret";
        caret.setAttribute("aria-hidden", "true");
        paragraph.appendChild(caret);

        for (var c = 0; c < text.length; c++) {
          if (cancelled) break;
          caret.insertAdjacentText("beforebegin", text.charAt(c));
          await sleep(text.charAt(c) === " " ? 10 : 16);
        }

        if (cancelled) {
          paragraph.textContent = text;
          paragraph.classList.add("is-typed");
          finishAll(i + 1);
          return;
        }

        caret.remove();
        paragraph.classList.add("is-typed");

        if (i < paragraphs.length - 1) await sleep(320);
      }

      if (skipButton) skipButton.hidden = true;
    }

    function start() {
      if (started) return;
      started = true;

      if (observer) observer.disconnect();

      paragraphs.forEach(function (p) {
        p.textContent = "";
      });

      if (skipButton) {
        skipButton.hidden = false;
        skipButton.addEventListener("click", function () {
          cancelled = true;
        });
      }

      type();
    }

    if (!("IntersectionObserver" in window)) {
      start();
      return;
    }

    observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) start();
        });
      },
      { threshold: 0.3 },
    );

    observer.observe(body);

    // Safety net: never leave the letter blank if the observer misbehaves.
    window.setTimeout(function () {
      if (!started) {
        var rect = body.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) start();
      }
    }, 4000);
  }

  /* 6. Hero action
     ======================================================================== */
  function initHero() {
    var button = $("#openBtn");
    var stage = $(".heart-stage");
    var letter = $("#xabar");
    if (!button) return;

    button.addEventListener("click", function () {
      document.body.classList.add("has-started");

      if (stage) {
        stage.classList.add("is-blooming");
        window.setTimeout(function () {
          stage.classList.remove("is-blooming");
        }, 1600);
      }

      Ambient.boost(10);

      window.setTimeout(function () {
        if (letter)
          letter.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      }, 340);
    });
  }

  /* 7. Answer section
     ======================================================================== */
  function initChoices() {
    var actions = $("#answerActions");
    var response = $("#response");
    var yesButton = $("#yesBtn");
    var timeButton = $("#timeBtn");
    if (!actions || !response || !yesButton || !timeButton) return;

    var heartMarkup =
      '<span class="response__icon" aria-hidden="true">' +
      '<svg viewBox="0 0 120 112" focusable="false"><use href="#heartShape" fill="currentColor"></use></svg>' +
      "</span>";

    function celebrate() {
      var rect = yesButton.getBoundingClientRect();
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;

      Confetti.burst(x, y, 130);
      Confetti.burst(window.innerWidth / 2, window.innerHeight * 0.42, 70);
      Ambient.boost(22);
    }

    function render(kind) {
      actions.hidden = true;
      response.hidden = false;

      if (kind === "yes") {
        response.innerHTML =
          heartMarkup +
          '<h3 class="response__title script">Bu javobing men uchun juda qadrli! <span aria-hidden="true">❤️</span></h3>' +
          '<p class="response__text">Umid qilamanki, oldinda bizni ko‘plab go‘zal lahzalar kutmoqda.</p>' +
          '<button class="response__reset" type="button">Javobni o‘zgartirish</button>';
        celebrate();
      } else {
        response.innerHTML =
          heartMarkup +
          '<p class="response__text">Albatta, shoshilma. His-tuyg‘ular uchun vaqt kerak. Muhimi, javobing qanday bo‘lishidan qat’i nazar, samimiyliging men uchun muhim. <span aria-hidden="true">❤️</span></p>' +
          '<button class="response__reset" type="button">Javobni o‘zgartirish</button>';
      }

      response.focus({ preventScroll: true });
      response.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
    }

    yesButton.addEventListener("click", function () {
      render("yes");
    });
    timeButton.addEventListener("click", function () {
      render("time");
    });

    response.addEventListener("click", function (event) {
      var reset = event.target.closest(".response__reset");
      if (!reset) return;

      response.hidden = true;
      response.innerHTML = "";
      actions.hidden = false;
      yesButton.focus();
    });
  }

  /* 8. Ambient music (generated, starts only on user action)
     ======================================================================== */
  function initMusic() {
    var button = $("#audioBtn");
    if (!button) return;

    var label = $(".audio__label", button);
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    var context = null;
    var master = null;
    var playing = false;

    if (!AudioCtx) {
      button.disabled = true;
      button.setAttribute(
        "aria-label",
        "Brauzeringiz fon musiqasini qo‘llab-quvvatlamaydi",
      );
      return;
    }

    function build() {
      try {
        context = new AudioCtx();
      } catch (error) {
        button.disabled = true;
        return false;
      }

      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);

      var filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 780;
      filter.Q.value = 0.5;
      filter.connect(master);

      // Slow filter sweep for a breathing pad.
      var sweep = context.createOscillator();
      sweep.frequency.value = 0.045;
      var sweepDepth = context.createGain();
      sweepDepth.gain.value = 260;
      sweep.connect(sweepDepth);
      sweepDepth.connect(filter.frequency);
      sweep.start();

      var notes = [110, 164.81, 220, 277.18, 329.63];

      notes.forEach(function (frequency, index) {
        var osc = context.createOscillator();
        osc.type = "sine";
        osc.frequency.value = frequency;
        osc.detune.value = index % 2 ? 4 : -5;

        var voice = context.createGain();
        voice.gain.value = index === 0 ? 0.15 : 0.055;

        var tremolo = context.createOscillator();
        tremolo.frequency.value = 0.045 + index * 0.013;
        var tremoloDepth = context.createGain();
        tremoloDepth.gain.value = index === 0 ? 0.03 : 0.018;
        tremolo.connect(tremoloDepth);
        tremoloDepth.connect(voice.gain);
        tremolo.start();

        osc.connect(voice);
        voice.connect(filter);
        osc.start();
      });

      return true;
    }

    async function toggle() {
      if (!context && !build()) return;

      if (context.state === "suspended") {
        try {
          await context.resume();
        } catch (error) {
          /* ignore */
        }
      }

      playing = !playing;

      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(playing ? 0.34 : 0, context.currentTime, 0.6);

      button.classList.toggle("is-playing", playing);
      button.setAttribute("aria-pressed", String(playing));
      button.setAttribute(
        "aria-label",
        playing ? "Fon musiqasini o‘chirish" : "Fon musiqasini yoqish",
      );
      if (label) label.textContent = playing ? "Musiqa yoniq" : "Musiqa";
    }

    button.addEventListener("click", toggle);
  }

  /* 9. Section navigation
     ======================================================================== */
  function initNavigation() {
    var links = $$(".nav-dot");

    function markStarted() {
      document.body.classList.add("has-started");
    }

    window.addEventListener(
      "scroll",
      function () {
        if (window.scrollY > window.innerHeight * 0.35) markStarted();
      },
      { passive: true },
    );

    if (!links.length || !("IntersectionObserver" in window)) return;

    var byId = {};
    links.forEach(function (link) {
      byId[link.getAttribute("href").slice(1)] = link;
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (link) {
            link.classList.remove("is-active");
          });
          var active = byId[entry.target.id];
          if (active) active.classList.add("is-active");
          markStarted();
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );

    $$("main section[id]").forEach(function (section) {
      observer.observe(section);
    });
  }

  /* Boot
     ======================================================================== */
  function init() {
    initReveal();
    initLetter();
    initHero();
    initChoices();
    initMusic();
    initNavigation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
