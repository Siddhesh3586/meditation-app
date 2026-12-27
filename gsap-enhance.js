/* CalmBreath — "Dawn Breath" motion layer (uniqueness pass).
   Animation personality: very slow calm fades (1.2s+, sine ease)
   and a gentle breathing scale on the orb core. Nothing bounces,
   slides fast, or staggers snappily; no magnetic buttons, no
   parallax — this page exhales.

   Safe by design:
   - No GSAP (CDN fail / offline)  -> does nothing, site works as before.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     and a safety timer clears any hidden state that never animated.
   - Transform/opacity only.
   - Never touches .orb's transform: script.js drives it every frame
     during a session (paintOrb scale). The idle breathing pulse is
     the CSS halo (.orb-zone::before) plus the GSAP core scale below —
     .orb-core is not animated by script.js.
   - The site's own .reveal system (script.js + CSS) owns section
     entrances; this layer only fades inner pieces, slowly.
   - Idempotent: a second run is a no-op. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__gsapEnhanceDone) return;
  window.__gsapEnhanceDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function run() {
    /* ---------- 1. Hero dawn fade ----------
       Badge, headline, sub and stats surface one by one, slowly.
       (The header itself is a .reveal item; these are its children.) */
    var hero = document.querySelector(".hero");
    if (hero) {
      var bits = hero.querySelectorAll(".badge, h1, .sub, .hero-stats");
      bits = Array.prototype.filter.call(bits, visible);
      if (bits.length) {
        gsap.from(bits, {
          y: 10, autoAlpha: 0, duration: 1.6, stagger: 0.22,
          ease: "sine.out", delay: 0.15,
          clearProps: "transform,opacity,visibility"
        });
      }
    }

    /* ---------- 2. Orb core breathing ----------
       An 8-second in-out cycle matching the CSS halo pulse.
       Scale only, on .orb-core — never on .orb (script.js owns it). */
    var core = document.querySelector(".orb-core");
    if (core) {
      gsap.to(core, {
        scale: 1.08, duration: 4, ease: "sine.inOut",
        yoyo: true, repeat: -1
      });
    }

    /* ---------- 3. Slow scroll fades for inner pieces ----------
       Presets, pattern cards and guide articles drift in over
       1.3s with a wide, unhurried stagger. Once only. */
    if (hasST) {
      var targets = Array.prototype.filter.call(
        document.querySelectorAll(".preset, .pattern, .guide article"),
        visible
      );
      if (targets.length) {
        gsap.set(targets, { y: 12, autoAlpha: 0 });
        window.ScrollTrigger.batch(targets, {
          start: "top 94%",
          once: true,
          onEnter: function (batch) {
            gsap.to(batch, {
              y: 0, autoAlpha: 1, duration: 1.3, stagger: 0.16,
              ease: "sine.out", overwrite: true,
              clearProps: "transform,opacity,visibility"
            });
          }
        });
        /* Safety net: anything still hidden after 6s (layout shift,
           trigger never fired) is force-shown. Content must never
           stay invisible. */
        setTimeout(function () {
          targets.forEach(function (el) {
            if (gsap.getProperty(el, "opacity") === 0) {
              gsap.set(el, { clearProps: "transform,opacity,visibility" });
            }
          });
        }, 6000);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
