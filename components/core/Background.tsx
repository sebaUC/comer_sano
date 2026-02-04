"use client";

export function Background() {
  return (
    <div className="fixed inset-0 -z-10 bg-[#040606]">
      {/* Ambient cyan glow — uses a large soft radial gradient instead of blur filter */}
      <div
        className="absolute top-0 right-0 w-[70%] h-[70%] opacity-30"
        style={{
          background: "radial-gradient(circle at 60% 25%, rgba(107,255,240,0.06) 0%, transparent 55%)",
        }}
      />
      {/* Secondary glow — bottom left */}
      <div
        className="absolute bottom-0 left-0 w-[50%] h-[50%] opacity-20"
        style={{
          background: "radial-gradient(circle at 30% 70%, rgba(45,212,191,0.04) 0%, transparent 50%)",
        }}
      />
    </div>
  );
}
