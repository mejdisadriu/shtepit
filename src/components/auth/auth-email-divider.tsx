export function AuthEmailDivider() {
  return (
    <div className="relative py-1" aria-hidden>
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-background px-2 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          Or continue with email
        </span>
      </div>
    </div>
  );
}
