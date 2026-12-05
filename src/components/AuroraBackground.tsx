"use client";

export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f8fafc] dark:bg-[#07080a] transition-colors duration-300"
    >
      {/* 5 Living Diagonal Sky-Blue Light-Blade Streaks */}
      <div className="absolute inset-0 dark:opacity-100 opacity-55">
        {/* Blade 1: Primary deep sky core -> electric sky -> ice cyan tip */}
        <div
          className="aurora-blade-1 absolute -top-[22%] left-[6%] h-[68vh] w-[78vw] rounded-full blur-[96px] dark:mix-blend-screen"
          style={{
            background:
              "linear-gradient(125deg, rgba(2,132,199,0) 6%, rgba(2,132,199,0.52) 32%, rgba(56,189,248,0.44) 56%, rgba(186,230,253,0.28) 76%, rgba(7,8,10,0) 96%)",
          }}
        />

        {/* Blade 2: Sweeping upper-right cyan ribbon */}
        <div
          className="aurora-blade-2 absolute -top-[14%] right-[-10%] h-[58vh] w-[66vw] rounded-full blur-[104px] dark:mix-blend-screen"
          style={{
            background:
              "linear-gradient(142deg, rgba(7,8,10,0) 8%, rgba(2,132,199,0.46) 36%, rgba(56,189,248,0.38) 62%, rgba(186,230,253,0.24) 80%, rgba(7,8,10,0) 96%)",
          }}
        />

        {/* Blade 3: Center-behind-command-bar luminous sky beam */}
        <div
          className="aurora-blade-3 absolute top-[18%] left-[18%] h-[52vh] w-[64vw] rounded-full blur-[110px] dark:mix-blend-screen"
          style={{
            background:
              "linear-gradient(112deg, rgba(7,8,10,0) 10%, rgba(2,132,199,0.42) 38%, rgba(56,189,248,0.34) 64%, rgba(186,230,253,0.2) 82%, rgba(7,8,10,0) 96%)",
          }}
        />

        {/* Blade 4: Steep left diagonal ice-cyan edge streak */}
        <div
          className="aurora-blade-4 absolute top-[8%] -left-[16%] h-[54vh] w-[52vw] rounded-full blur-[92px] dark:mix-blend-screen"
          style={{
            background:
              "linear-gradient(132deg, rgba(7,8,10,0) 12%, rgba(2,132,199,0.38) 42%, rgba(56,189,248,0.3) 66%, rgba(186,230,253,0.22) 84%, rgba(7,8,10,0) 98%)",
          }}
        />

        {/* Blade 5: Soft lower-mid atmospheric lift */}
        <div
          className="aurora-blade-5 absolute top-[44%] right-[8%] h-[46vh] w-[56vw] rounded-full blur-[116px] dark:mix-blend-screen"
          style={{
            background:
              "linear-gradient(118deg, rgba(7,8,10,0) 12%, rgba(2,132,199,0.3) 44%, rgba(56,189,248,0.24) 68%, rgba(186,230,253,0.16) 85%, rgba(7,8,10,0) 98%)",
          }}
        />
      </div>

      {/* Light-mode gentle sky wash so blades stay crisp and airy */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(ellipse 85% 60% at 50% 10%, rgba(224,242,254,0.65) 0%, rgba(248,250,252,0.88) 70%, rgba(248,250,252,0.98) 100%)",
        }}
      />

      {/* Dark-mode radial vignette to frame the aurora like crafted stage light */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(ellipse 78% 62% at 50% 24%, rgba(7,8,10,0.06) 0%, rgba(7,8,10,0.52) 62%, rgba(7,8,10,0.94) 100%)",
        }}
      />

      {/* Inline SVG feTurbulence Film-Grain Texture Overlay */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.045] dark:opacity-[0.075] mix-blend-overlay"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="metaclean-aurora-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect
          width="100%"
          height="100%"
          filter="url(#metaclean-aurora-grain)"
        />
      </svg>
    </div>
  );
}
