export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FEF9EF]"
    >
      <div className="absolute left-1/2 top-16 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-[#FFCB77]/35 blur-[110px]" />
      <div className="absolute -right-24 top-24 h-[34rem] w-[34rem] rounded-full bg-[#FE6D73]/25 blur-[120px]" />
      <div className="absolute -left-24 bottom-12 h-[28rem] w-[28rem] rounded-full bg-[#FE6D73]/20 blur-[110px]" />
      <div className="absolute bottom-24 right-1/4 h-[26rem] w-[26rem] rounded-full bg-[#17C3B2]/15 blur-[120px]" />
      <div className="absolute left-1/4 top-1/2 h-[22rem] w-[22rem] rounded-full bg-[#227C9D]/10 blur-[120px]" />
    </div>
  );
}
