export const Vignette = ({ strength = 0.55 }: { strength?: number }) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 48%, rgba(10,12,16,${strength}) 100%)`,
      }}
    />
  );
};
