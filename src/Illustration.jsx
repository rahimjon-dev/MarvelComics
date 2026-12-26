// Three friends greeting each other in the app's three languages.
function Person({ x, bubble, bubbleColor, skin, hair, top, bottom, long = false, dress = false, wave = false, y = 0 }) {
  const width = bubble.length * 9.5 + 22;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`translate(0 ${wave ? -4 : 4})`}>
        <rect x={-width / 2} y="0" width={width} height="32" rx="16" fill={bubbleColor} />
        <path d="M-6 30h13l-9 11z" fill={bubbleColor} />
        <text y="21.500" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800">{bubble}</text>
      </g>
      {long && <path d="M-19 68c0-15 8-22 19-22s19 7 19 22l3 27h-44z" fill={hair} />}
      {/* legs */}
      <path d="M-9 165v69M9 165v69" stroke={dress ? skin : bottom} strokeWidth="13" strokeLinecap="round" />
      <path d="M-9 238h-10M9 238h10" stroke="#22315c" strokeWidth="9" strokeLinecap="round" />
      {/* arms */}
      <path d={wave ? 'M20 106c14 8 22-2 25-24' : 'M20 106c12 14 13 28 9 44'} fill="none" stroke={top} strokeWidth="12" strokeLinecap="round" />
      <path d="M-20 106c-12 14-13 28-9 44" fill="none" stroke={top} strokeWidth="12" strokeLinecap="round" />
      <circle cx={wave ? 45 : 28} cy={wave ? 76 : 155} r="6.500" fill={skin} />
      <circle cx="-28" cy="155" r="6.500" fill={skin} />
      {/* body */}
      <path d="M-6 80h12v18h-12z" fill={skin} />
      {dress ? <path d="M-15 94h30c8 0 10 6 11 14l12 78h-76l12-78c1-8 3-14 11-14z" fill={top} /> : <path d="M-15 94h30c8 0 11 6 11 14v62h-52v-62c0-8 3-14 11-14z" fill={top} />}
      {/* head */}
      <circle cy="68" r="16" fill={skin} />
      <path d={long ? 'M-17 68c-1-15 7-20 17-20s18 5 17 20c-6-2-12-6-15-12-4 7-11 11-19 12z' : 'M-17 66c-2-14 6-20 17-20s19 6 17 18c-7 0-14-2-18-7-3 5-9 8-16 9z'} fill={hair} />
      <circle cx="-5.500" cy="70" r="1.700" fill="#22315c" />
      <circle cx="5.500" cy="70" r="1.700" fill="#22315c" />
      <path d="M-4.500 76c2.500 3 6.500 3 9 0" fill="none" stroke="#22315c" strokeWidth="1.700" strokeLinecap="round" />
    </g>
  );
}

export function Friends() {
  return (
    <svg className="friends" viewBox="0 -8 380 264" aria-hidden="true">
      <ellipse cx="190" cy="243" rx="180" ry="11" fill="#dbe7fd" />
      <Person x={78} y={2} bubble="Hello!" bubbleColor="#2f6fe4" skin="#f6c6a0" hair="#7a3f22" top="#f2553d" long dress />
      <Person x={190} bubble="Salom!" bubbleColor="#12977f" skin="#e9ac80" hair="#2a2340" top="#ffb92e" bottom="#2f4a8f" wave />
      <Person x={302} y={2} bubble="Привет!" bubbleColor="#f2553d" skin="#f9d2b2" hair="#c9762b" top="#4c8bf5" long dress />
    </svg>
  );
}
