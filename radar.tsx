import React from 'react'
import { towers, traffic, parks, foodShops } from './world'
import { officers } from './city'

export function Radar({ pos, heading, target, peer, heat, ride, open }) {
  let guards = officers()
  function pin(x, z, fill, r = 2.3) {
    let dx = x - pos.x,
      dz = z - pos.z,
      k = Math.max(1, Math.hypot(dx, dz) / 44)
    return (
      <circle
        cx={dx / k}
        cy={dz / k}
        r={r}
        fill={fill}
        stroke="#06192a"
        strokeWidth=".9"
      />
    )
  }
  return (
    <button aria-label="Open street radar" className="radar" onClick={open}>
      <svg viewBox="-50 -50 100 100">
        <defs>
          <radialGradient id="radbg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#102b40" />
            <stop offset="100%" stopColor="#071625" />
          </radialGradient>
        </defs>
        <circle cx="0" cy="0" r="49" fill="url(#radbg)" />
        <circle cx="0" cy="0" r="34" fill="none" stroke="#61ffe026" strokeWidth=".6" />
        <circle cx="0" cy="0" r="18" fill="none" stroke="#61ffe020" strokeWidth=".6" />
        <line x1="-47" y1="0" x2="47" y2="0" stroke="#61ffe018" strokeWidth=".5" />
        <line x1="0" y1="-47" x2="0" y2="47" stroke="#61ffe018" strokeWidth=".5" />
        <g transform={'rotate(' + (-heading * 180) / Math.PI + ')'}>
          {parks
            .filter((pk) => Math.hypot(pk.x - pos.x, pk.z - pos.z) < 70)
            .map((pk, idx) => (
              <rect
                key={'pk' + idx}
                x={pk.x - pos.x - 11}
                y={pk.z - pos.z - 11}
                width="22"
                height="22"
                rx="3"
                fill="#1d6b44"
                stroke="#4cd98d66"
                strokeWidth=".7"
              />
            ))}
          {towers
            .filter((t) => Math.hypot(t.x - pos.x, t.z - pos.z) < 68)
            .map((t) => (
              <rect
                key={t.i}
                x={t.x - pos.x - 11}
                y={t.z - pos.z - 11}
                width="22"
                height="22"
                rx={t.gas ? '11' : '2.2'}
                fill={t.gas ? '#077e8c' : '#2d4661'}
                stroke={t === target ? '#58ffdc' : '#7ea2bf88'}
                strokeWidth={t === target ? '1.3' : '.65'}
              />
            ))}
          {foodShops
            .filter((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 46)
            .map((s) => (
              <React.Fragment key={'fs' + s.i}>
                {pin(s.x, s.z, '#ff9838', 2.0)}
              </React.Fragment>
            ))}
          {traffic
            .filter(
              (m) =>
                m !== ride &&
                Math.hypot(m.position.x - pos.x, m.position.z - pos.z) < 47,
            )
            .map((m, i) => (
              <React.Fragment key={i}>
                {pin(
                  m.position.x,
                  m.position.z,
                  m.userData.brand === 'Yellow Taxi' || m.userData.brand === 'Rapido'
                    ? '#ffbe2e'
                    : m.userData.canBook
                      ? '#7ce8ff'
                      : '#e2ecf5',
                  1.7,
                )}
              </React.Fragment>
            ))}
          {target && (
            <>
              <path
                d={
                  'M0 0 L ' + (target.x - pos.x) + ' ' + (target.z + 9 - pos.z)
                }
                stroke="#4efcd6"
                strokeDasharray="3 2"
                strokeWidth="1.5"
              />
              {pin(target.x, target.z + 9, '#53ffd0', 3.8)}
            </>
          )}
          {peer && !peer.tower && pin(peer.x, peer.z, '#52e8ff', 3.4)}
          {heat > 0 &&
            guards.map((g, idx) => (
              <React.Fragment key={'pol' + idx}>
                {pin(g.x, g.z, '#ff3630', 3.4)}
              </React.Fragment>
            ))}
          <text x="0" y="-39" fontSize="6.8" fontWeight="700" fill="#63ffdf" textAnchor="middle">
            N
          </text>
          <text x="41" y="2.2" fontSize="5.5" fill="#90b2c8" textAnchor="middle">
            E
          </text>
          <text x="0" y="44" fontSize="5.5" fill="#90b2c8" textAnchor="middle">
            S
          </text>
          <text x="-41" y="2.2" fontSize="5.5" fill="#90b2c8" textAnchor="middle">
            W
          </text>
        </g>
        <path d="M0 -6.5 L4.5 5 0 2.8 -4.5 5Z" fill="#ffffff" stroke="#081f33" strokeWidth=".9" />
      </svg>
    </button>
  )
}
