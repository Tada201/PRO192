import { useEffect, useMemo, useRef, useState } from 'react';

const COUNTDOWN_SECONDS = 5;
const STAR_COUNT = 620;

function HyperspaceCanvas({ secondsLeft }: { secondsLeft: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetSpeedRef = useRef(3);
  const finalBurstRef = useRef(false);

  useEffect(() => {
    const progress = 1 - secondsLeft / COUNTDOWN_SECONDS;
    finalBurstRef.current = secondsLeft <= 1;
    targetSpeedRef.current = secondsLeft <= 1 ? 170 : 3 + progress * 52;
  }, [secondsLeft]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let centerX = 0;
    let centerY = 0;
    let depth = 0;
    let animationFrame = 0;
    let speed = 3;

    type Star = { x: number; y: number; z: number; previousZ: number };
    let stars: Star[] = [];

    const randomStar = (): Star => ({
      x: (Math.random() - 0.5) * width,
      y: (Math.random() - 0.5) * height,
      z: Math.random() * depth,
      previousZ: 0,
    });

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      depth = Math.max(width, height);
      centerX = width / 2;
      centerY = height / 2;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      stars = Array.from({ length: STAR_COUNT }, () => {
        const star = randomStar();
        star.previousZ = star.z;
        return star;
      });
    };

    const draw = () => {
      const finalBurst = finalBurstRef.current;
      context.fillStyle = finalBurst ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 2, 8, 0.18)';
      context.fillRect(0, 0, width, height);
      speed += (targetSpeedRef.current - speed) * 0.045;

      for (const star of stars) {
        star.previousZ = star.z;
        star.z -= speed;

        if (star.z <= 1) {
          const recycled = randomStar();
          star.x = recycled.x;
          star.y = recycled.y;
          star.z = depth;
          star.previousZ = depth;
          continue;
        }

        const screenX = (star.x / star.z) * depth + centerX;
        const screenY = (star.y / star.z) * depth + centerY;
        const previousX = (star.x / star.previousZ) * depth + centerX;
        const previousY = (star.y / star.previousZ) * depth + centerY;
        const proximity = 1 - star.z / depth;
        const brightness = Math.min(1, proximity * 1.5 + 0.12);
        const size = Math.max(0.45, proximity * (finalBurst ? 6.5 : 3.4));

        const alpha = finalBurst ? Math.min(1, brightness + 0.42) : Math.min(1, brightness + 0.18);
        context.strokeStyle = finalBurst
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(210, ${225 + Math.floor(brightness * 25)}, 255, ${alpha})`;
        context.lineWidth = size + (finalBurst ? 0.9 : 0.35);
        context.beginPath();
        context.moveTo(previousX, previousY);
        context.lineTo(screenX, screenY);
        context.stroke();
      }

      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return <canvas ref={canvasRef} className="warp-canvas" aria-hidden="true" />;
}

function App() {
  const destination = useMemo(
    () => import.meta.env.VITE_REDIRECT_URL?.trim() || 'https://newpro192.netlify.app/',
    [],
  );
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);

  useEffect(() => {
    let deadline = Date.now() + COUNTDOWN_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, deadline - Date.now());
      setSecondsLeft(Math.ceil(remaining / 1000));

      if (remaining === 0) {
        if (destination) {
          window.clearInterval(timer);
          window.location.replace(destination);
        } else {
          deadline = Date.now() + COUNTDOWN_SECONDS * 1000;
        }
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [destination]);

  const progress = (secondsLeft / COUNTDOWN_SECONDS) * 360;

  return (
    <main className="warp-page">
      <HyperspaceCanvas secondsLeft={secondsLeft} />
      <div className="warp-glow" aria-hidden="true" />
      <div className="warp-vignette" aria-hidden="true" />
      <div className={`warp-flash${secondsLeft <= 1 ? ' is-active' : ''}`} aria-hidden="true" />

      <section className={`warp-content${secondsLeft <= 1 ? ' is-final' : ''}`} aria-live="polite">
        <p className="brand">PRO192</p>
        <div
          className="countdown-ring"
          style={{ '--progress': `${progress}deg` } as React.CSSProperties}
          aria-label={`Redirecting in ${secondsLeft} seconds`}
        >
          <div className="countdown-core"><span>{secondsLeft}</span></div>
        </div>
        <h1>Redirecting</h1>
        {destination && <a href={destination}>Skip <span aria-hidden="true">↗</span></a>}
      </section>
    </main>
  );
}

export default App;
