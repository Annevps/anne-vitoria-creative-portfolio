import anneLogo from "@/assets/anne-vitoria-logo.png.asset.json";

export function BrandLogo({ className = "h-10 w-[4.5rem]" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-xl border border-cyan-glow/25 bg-hero shadow-lg ${className}`}
    >
      <img
        src={anneLogo.url}
        alt="Logo {AV} de Anne Vitória"
        className="h-full w-full object-cover"
      />
    </span>
  );
}
