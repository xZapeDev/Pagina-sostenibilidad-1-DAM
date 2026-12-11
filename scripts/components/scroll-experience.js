import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { motionPreference as reducedMotion } from "./motion-preference.js";

export function initScrollExperience(planetController) {
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  let context = null;
  let ticker = null;
  let destroyed = false;
  let progressTrigger = null;
  let pinTrigger = null;
  let heroTrigger = null;
  const onLenisScroll = () => ScrollTrigger.update();
  const onNavigationScroll = (event) => {
    const target = event.detail?.target;
    if (!(target instanceof Element) || document.documentElement.dataset.viewMode === "presentation") return;
    const duration = Number.isFinite(event.detail?.duration) ? event.detail.duration : 0.85;
    if (lenis && !reducedMotion.matches) {
      lenis.scrollTo(target, { offset: -20, duration });
    } else {
      target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    }
  };
  const onEarthExplorerChange = (event) => {
    if (!lenis) return;
    if (event.detail?.active) lenis.stop();
    else lenis.start();
  };
  const onViewModeChange = (event) => {
    const presentation = Boolean(event.detail?.presentation);
    if (progressTrigger) {
      if (presentation) progressTrigger.disable();
      else progressTrigger.enable();
    }
    if (pinTrigger) {
      if (presentation) pinTrigger.disable(true);
      else pinTrigger.enable();
    }
    if (heroTrigger) {
      if (presentation) heroTrigger.disable();
      else heroTrigger.enable();
    }
    if (!presentation) ScrollTrigger.refresh();
  };
  document.addEventListener("eco-scroll-to", onNavigationScroll);
  document.addEventListener("eco-earth-explorer-change", onEarthExplorerChange);
  document.addEventListener("eco-view-mode-change", onViewModeChange);

  const stop = () => {
    if (context) {
      context.revert();
      context = null;
    }
    progressTrigger = null;
    pinTrigger = null;
    heroTrigger = null;
    if (ticker) {
      gsap.ticker.remove(ticker);
      ticker = null;
    }
    if (lenis) {
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenis = null;
    }
    planetController.setScrollDriver(false);
  };

  const start = () => {
    if (destroyed || reducedMotion.matches || lenis) return;
    lenis = new Lenis({
      anchors: true,
      autoRaf: false,
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
    lenis.on("scroll", onLenisScroll);
    if (document.documentElement.classList.contains("earth-explorer-open")) lenis.stop();
    ticker = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    context = gsap.context(() => {
      const hero = document.querySelector("#inicio");
      const heroArt = document.querySelector(".hero-art");
      const heroCopy = document.querySelector(".hero__copy");
      const journey = document.querySelector("#viaje");
      const layout = document.querySelector(".planet-journey__layout");
      const visual = document.querySelector(".planet-journey__visual");
      const chapters = document.querySelector(".planet-journey__chapters");

      if (hero && heroArt && heroCopy) {
        const heroTimeline = gsap.timeline({
          scrollTrigger: {
            id: "hero-planet-bridge",
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });
        heroTimeline
          .to(heroArt, { yPercent: -9, scale: 0.9, rotation: -3, ease: "none" }, 0)
          .to(heroCopy, { yPercent: -4, opacity: 0.52, ease: "none" }, 0);
        heroTrigger = heroTimeline.scrollTrigger;
        if (document.documentElement.dataset.viewMode === "presentation") heroTrigger.disable();
      }

      if (journey) {
        progressTrigger = ScrollTrigger.create({
          id: "planet-journey-progress",
          trigger: journey,
          start: "top center",
          end: "bottom bottom",
          scrub: 0.55,
          onUpdate: (trigger) => planetController.setProgress(trigger.progress),
        });
        if (document.documentElement.dataset.viewMode === "presentation") {
          progressTrigger.disable();
          planetController.setScrollDriver(false);
        } else {
          planetController.setProgress(progressTrigger.progress);
          planetController.setScrollDriver(true);
        }
      }

      const media = gsap.matchMedia();
      media.add("(min-width: 861px)", () => {
        if (layout && visual && chapters) {
          document.documentElement.classList.add("gsap-scroll-ready");
          pinTrigger = ScrollTrigger.create({
            id: "planet-journey-pin",
            trigger: layout,
            end: "bottom bottom",
            endTrigger: chapters,
            pin: visual,
            pinSpacing: false,
            start: "top top+=16",
            anticipatePin: 1,
            invalidateOnRefresh: true,
          });
        }

        gsap.utils.toArray(".planet-journey__chapters .depth-card").forEach((card) => {
          gsap.fromTo(card, {
            "--card-depth": "-42px",
            "--card-rise": "18px",
            opacity: 0.82,
          }, {
            "--card-depth": "0px",
            "--card-rise": "0px",
            opacity: 1,
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: card,
              start: "top 92%",
              end: "top 58%",
              scrub: 0.55,
            },
          });
        });

        return () => document.documentElement.classList.remove("gsap-scroll-ready");
      });
    });
    ScrollTrigger.refresh();
  };

  const onMotionChange = () => {
    if (reducedMotion.matches) stop();
    else start();
  };
  reducedMotion.addEventListener("change", onMotionChange);
  start();

  return () => {
    destroyed = true;
    reducedMotion.removeEventListener("change", onMotionChange);
    document.removeEventListener("eco-scroll-to", onNavigationScroll);
    document.removeEventListener("eco-earth-explorer-change", onEarthExplorerChange);
    document.removeEventListener("eco-view-mode-change", onViewModeChange);
    stop();
  };
}
