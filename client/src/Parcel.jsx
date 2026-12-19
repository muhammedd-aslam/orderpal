const stop = (v) => ({ stopColor: `var(${v})` });

export default function Parcel() {
  return (
    <svg className="parcel" viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="gt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={stop('--a1')} stopOpacity=".6" /><stop offset="1" style={stop('--a1')} /></linearGradient>
        <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={stop('--a1')} /><stop offset="1" style={stop('--a2')} /></linearGradient>
        <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={stop('--a2')} /><stop offset="1" style={stop('--a3')} /></linearGradient>
        <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={stop('--gold1')} /><stop offset="1" style={stop('--gold2')} /></linearGradient>
        <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={stop('--gold2')} /><stop offset="1" style={stop('--gold3')} /></linearGradient>
      </defs>
      <polygon points="30,58 100,96 100,180 30,142" fill="url(#gl)" />
      <polygon points="170,58 100,96 100,180 170,142" fill="url(#gr)" />
      <polygon points="100,20 170,58 100,96 30,58" fill="url(#gt)" />
      <polygon points="58,42.8 72,35.2 142,73.2 128,80.8" fill="url(#gg)" />
      <polygon points="128,80.8 142,73.2 142,157.2 128,164.8" fill="url(#gd)" />
      <polygon points="100,20 170,58 165,61 100,25" fill="#fff" opacity=".35" />
      <ellipse cx="88" cy="54" rx="15" ry="8" transform="rotate(-25 88 54)" fill="url(#gg)" stroke="#e3a93d" strokeWidth="1.2" />
      <ellipse cx="112" cy="54" rx="15" ry="8" transform="rotate(25 112 54)" fill="url(#gg)" stroke="#e3a93d" strokeWidth="1.2" />
      <circle cx="100" cy="58" r="6" fill="url(#gd)" />
    </svg>
  );
}