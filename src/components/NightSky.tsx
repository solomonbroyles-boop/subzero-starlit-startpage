import { useEffect, useRef } from "react";
import { useAppearance } from "@/components/AppearanceProvider";

type Star = { x: number; y: number; r: number; phase: number; speed: number };
type Flake = { x: number; y: number; r: number; vy: number; drift: number; phase: number };
type Streak = { x: number; y: number; len: number; speed: number; life: number };

/** Full-screen animated night sky: twinkling stars, drifting snow and shooting stars. */
export function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { theme } = useAppearance();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let starColor = "";
    let glowColor = "";
    const readColors = () => {
      const styles = getComputedStyle(document.documentElement);
      starColor = styles.getPropertyValue("--star").trim();
      glowColor = styles.getPropertyValue("--glow").trim();
    };
    readColors();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let flakes: Flake[] = [];
    let streaks: Streak[] = [];
    let frame = 0;
    let nextStreak = 60;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = w * h;
      stars = Array.from({ length: Math.round(area / 5500) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.005,
      }));
      flakes = Array.from({ length: Math.round(area / 22000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2.2 + 1,
        vy: Math.random() * 0.5 + 0.2,
        drift: Math.random() * 0.4 + 0.1,
        phase: Math.random() * Math.PI * 2,
      }));
      if (still) draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = starColor;
      for (const s of stars) {
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(s.phase + frame * s.speed));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const f of flakes) {
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = glowColor;
      ctx.fillStyle = glowColor;
      ctx.lineCap = "round";
      for (const s of streaks) {
        const fade = Math.min(1, s.life / 30);
        // Tail trails up and to the right of the bright head.
        const tx = s.x + s.len;
        const ty = s.y - s.len * 0.42;
        const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, glowColor);
        grad.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.75 * fade;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    const tick = () => {
      frame += 1;
      for (const f of flakes) {
        f.y += f.vy;
        f.x += Math.sin(f.phase + frame * 0.01) * f.drift;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
      }
      for (const s of streaks) {
        s.x -= s.speed;
        s.y += s.speed * 0.42;
        s.life -= 1;
      }
      streaks = streaks.filter((s) => s.life > 0 && s.x > -s.len);
      nextStreak -= 1;
      if (nextStreak <= 0) {
        streaks.push({
          x: Math.random() * w * 0.9 + w * 0.2,
          y: Math.random() * h * 0.4,
          len: Math.random() * 140 + 110,
          speed: Math.random() * 3 + 3,
          life: 160,
        });
        nextStreak = 70 + Math.random() * 160;
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    const observer = new MutationObserver(() => { readColors(); if (still) draw(); });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    resize();
    window.addEventListener("resize", resize);
    if (!still) raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [theme]);

  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-0 h-full w-full" />;
}
