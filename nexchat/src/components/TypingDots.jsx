const TypingDots = () => (
  <div className="flex items-center gap-1 px-3.5 py-2.5 bg-base-800 rounded-2xl rounded-bl-md w-fit">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="w-1.5 h-1.5 rounded-full bg-mist-400 animate-blink"
        style={{ animationDelay: `${i * 0.15}s` }}
      />
    ))}
  </div>
);

export default TypingDots;
