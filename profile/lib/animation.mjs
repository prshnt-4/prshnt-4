export function loopSeconds(config) {
  return config.animation.duration;
}

export function motionCss(config) {
  const d = config.animation.duration;
  const build = config.animation.build;
  const hold = config.animation.hold;
  const buildPct = ((build / d) * 100).toFixed(2);
  const holdEnd = (((build + hold) / d) * 100).toFixed(2);
  const fade = (((build + hold + config.animation.clear * 0.45) / d) * 100).toFixed(2);
  return `
    .appear { opacity: 0; animation: appear ${d}s ease-in-out infinite; }
    .drop { opacity: 0; animation: drop ${d}s cubic-bezier(0.2, 0.8, 0.2, 1) infinite; }
    .draw { stroke-dasharray: 1200; stroke-dashoffset: 1200; animation: draw ${d}s ease-in-out infinite; }
    .sweep { opacity: 0; animation: sweep ${d}s ease-in-out infinite; }
    .flip { transform-box: fill-box; transform-origin: center; animation: flip ${d}s ease-in-out infinite; }
    .pulse { animation: pulse ${d}s steps(1, end) infinite; }
    .fillbar { transform-box: fill-box; transform-origin: left center; animation: fillbar ${d}s ease-in-out infinite; }
    @keyframes appear {
      0% { opacity: 0; }
      ${buildPct}% { opacity: 1; }
      ${holdEnd}% { opacity: 1; }
      ${fade}% { opacity: 0; }
      100% { opacity: 0; }
    }
    @keyframes drop {
      0% { opacity: 0; transform: translateY(-18px); }
      ${buildPct}% { opacity: 1; transform: translateY(0); }
      ${holdEnd}% { opacity: 1; transform: translateY(0); }
      ${fade}% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 0; transform: translateY(8px); }
    }
    @keyframes draw {
      0% { stroke-dashoffset: 1200; }
      ${buildPct}% { stroke-dashoffset: 0; }
      ${holdEnd}% { stroke-dashoffset: 0; }
      ${fade}% { stroke-dashoffset: 1200; }
      100% { stroke-dashoffset: 1200; }
    }
    @keyframes sweep {
      0%, ${buildPct}% { opacity: 0; transform: translateX(-48px); }
      ${(Number(buildPct) + 8).toFixed(2)}% { opacity: 0.28; }
      ${(Number(holdEnd) - 8).toFixed(2)}% { opacity: 0; transform: translateX(820px); }
      100% { opacity: 0; }
    }
    @keyframes flip {
      0% { transform: rotateY(90deg) scale(0.86); opacity: 0; }
      ${buildPct}% { transform: rotateY(0deg) scale(1); opacity: 1; }
      ${holdEnd}% { transform: rotateY(0deg) scale(1); opacity: 1; }
      ${fade}% { transform: rotateY(-70deg) scale(0.9); opacity: 0; }
      100% { transform: rotateY(-70deg) scale(0.9); opacity: 0; }
    }
    @keyframes pulse {
      0%, ${holdEnd}% { opacity: 1; }
      ${(Number(holdEnd) + 2).toFixed(2)}%, 100% { opacity: 0; }
    }
    @keyframes fillbar {
      0% { transform: scaleX(0); }
      ${buildPct}% { transform: scaleX(1); }
      ${holdEnd}% { transform: scaleX(1); }
      ${fade}% { transform: scaleX(0); }
      100% { transform: scaleX(0); }
    }
    @keyframes blink {
      0%, 45% { opacity: 1; }
      50%, 95% { opacity: 0; }
      100% { opacity: 1; }
    }
    .cursor { animation: blink 1.2s steps(1, end) infinite; }
    @media (prefers-reduced-motion: reduce) {
      .appear, .drop, .draw, .sweep, .flip, .pulse, .fillbar, .cursor, .morph {
        animation: none !important;
      }
      .appear, .drop, .flip, .pulse, .fillbar { opacity: 1 !important; transform: none !important; }
      .draw { stroke-dashoffset: 0 !important; }
      .sweep { opacity: 0 !important; }
      .cursor { opacity: 1 !important; }
      .morph { fill: var(--to) !important; }
    }
  `;
}

export function delayStyle(index, total, config, span = null) {
  const build = span ?? config.animation.build;
  const d = total <= 1 ? 0 : (index / (total - 1)) * build * 0.92;
  return `animation-delay: ${d.toFixed(3)}s`;
}
