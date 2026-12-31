/** A small cast-brass bell, hung from the eye at the top of the dome. */
export function VictoryBell() {
  return (
    <svg className="victory-bell" viewBox="0 0 128 76" aria-hidden="true">
      <defs>
        <linearGradient id="bell-brass">
          <stop stopColor="#956028" />
          <stop offset=".08" stopColor="#e4a948" />
          <stop offset=".23" stopColor="#ffdc84" />
          <stop offset=".32" stopColor="#fff4ba" />
          <stop offset=".49" stopColor="#edbe5c" />
          <stop offset=".66" stopColor="#c78b38" />
          <stop offset=".83" stopColor="#90511c" />
          <stop offset=".95" stopColor="#e1a74c" />
          <stop offset="1" stopColor="#ffdf91" />
        </linearGradient>
        <radialGradient id="bell-dome" cx=".35" cy=".2" r=".78">
          <stop stopColor="#fffdeb" />
          <stop offset=".27" stopColor="#ffdf87" />
          <stop offset=".67" stopColor="#efb351" stopOpacity=".24" />
          <stop offset="1" stopColor="#713808" stopOpacity=".56" />
        </radialGradient>
        <radialGradient id="bell-clapper" cx=".32" cy=".32" r=".7">
          <stop stopColor="#fff3ac" />
          <stop offset=".38" stopColor="#e6ad4f" />
          <stop offset=".83" stopColor="#8b501f" />
          <stop offset="1" stopColor="#c58939" />
        </radialGradient>
        <linearGradient id="bell-rays" x2="0" y2="1">
          <stop stopColor="#dfa947" />
          <stop offset="1" stopColor="#b0762a" />
        </linearGradient>
        <path id="bell-body" d="M37 56C45 47 43 40 46 28C48 19 54 14 64 14S80 19 82 28C85 40 83 47 91 56Q64 61 37 56Z" />
        <g id="bell-sound" fill="none" stroke="url(#bell-rays)" strokeLinecap="round">
          <path d="M38 18Q31 24 31 35" strokeWidth="2.8" />
          <path d="M31 12Q21 21 21 35" strokeWidth="2.4" opacity=".8" />
        </g>
        <path id="bell-glint" d="M0 -7Q.9 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-.9 -1 0 -7Z" />
      </defs>
      <g className="victory-bell__rays">
        <use href="#bell-sound" />
        <use href="#bell-sound" transform="translate(128 0) scale(-1 1)" />
        <g fill="url(#bell-rays)">
          <use href="#bell-glint" transform="translate(14 47) scale(.8)" />
          <use href="#bell-glint" transform="translate(114 18)" />
          <use href="#bell-glint" transform="translate(92 6) scale(.55)" />
        </g>
      </g>
      <g className="victory-bell__body" stroke="#925721" strokeWidth="1.15">
        <circle cx="64" cy="10" r="5.6" fill="none" strokeWidth="4.3" />
        <circle cx="64" cy="9.5" r="5.6" fill="none" stroke="url(#bell-brass)" strokeWidth="2.8" />
        <ellipse cx="64" cy="59" rx="28" ry="5.2" fill="#6c3e1b" />
        <circle className="victory-bell__clapper" cx="64" cy="62.6" r="7.5" fill="url(#bell-clapper)" />
        <use href="#bell-body" fill="url(#bell-brass)" />
        <use href="#bell-body" fill="url(#bell-dome)" />
        <g fill="none" strokeLinecap="round">
          <path d="M48 30Q51 17 62 16" stroke="#fff4c2" strokeWidth="1.6" />
          <path d="M45 42Q64 45 83 42M44 45Q64 48 84 45" opacity=".58" />
          <path d="M45 43Q64 46 83 43M44 46Q64 49 84 46" stroke="#fff2b0" opacity=".8" />
        </g>
        <path d="M39 53Q64 56.5 89 53C93 53 95 60 90 61Q64 65 38 61C33 60 35 53 39 53Z" fill="url(#bell-brass)" />
        <path d="M38 54.5Q64 58 90 54.5" fill="none" stroke="#fff1b1" strokeWidth="1.7" />
        <path d="M37 59Q64 63 91 59" fill="none" stroke="#723807" opacity=".6" />
      </g>
    </svg>
  );
}
