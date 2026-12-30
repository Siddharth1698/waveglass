// Lucide icons. See THIRD_PARTY.txt.
const iconPaths = {
  'audio-lines':
    '  <path d="M2 10v3" />\n  <path d="M6 6v11" />\n  <path d="M10 3v18" />\n  <path d="M14 8v7" />\n  <path d="M18 5v13" />\n  <path d="M22 10v3" />',
  'book-open':
    '  <path d="M12 5v16" />\n  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />',
  'settings-2':
    '  <path d="M14 17H5" />\n  <path d="M19 7h-9" />\n  <circle cx="17" cy="17" r="3" />\n  <circle cx="7" cy="7" r="3" />',
  mic: '  <path d="M12 19v3" />\n  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />\n  <rect x="9" y="2" width="6" height="13" rx="3" />',
  'folder-open':
    '  <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />',
  'monitor-speaker':
    '  <path d="M5.5 20H8" />\n  <path d="M17 9h.01" />\n  <rect width="10" height="16" x="12" y="4" rx="2" />\n  <path d="M8 6H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4" />\n  <circle cx="17" cy="15" r="1" />',
  'chevron-down': '  <path d="m6 9 6 6 6-6" />',
  activity:
    '  <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />',
  'chart-no-axes-column': '  <path d="M5 21v-6" />\n  <path d="M12 21V3" />\n  <path d="M19 21V9" />',
  orbit:
    '  <path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" />\n  <path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" />\n  <circle cx="12" cy="12" r="3" />\n  <circle cx="19" cy="5" r="2" />\n  <circle cx="5" cy="19" r="2" />',
  snowflake:
    '  <path d="m10 20-1.25-2.5L6 18" />\n  <path d="M10 4 8.75 6.5 6 6" />\n  <path d="m14 20 1.25-2.5L18 18" />\n  <path d="m14 4 1.25 2.5L18 6" />\n  <path d="m17 21-3-6h-4" />\n  <path d="m17 3-3 6 1.5 3" />\n  <path d="M2 12h6.5L10 9" />\n  <path d="m20 10-1.5 2 1.5 2" />\n  <path d="M22 12h-6.5L14 15" />\n  <path d="m4 10 1.5 2L4 14" />\n  <path d="m7 21 3-6-1.5-3" />\n  <path d="m7 3 3 6h4" />',
  maximize:
    '  <path d="M8 3H5a2 2 0 0 0-2 2v3" />\n  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />\n  <path d="M3 16v3a2 2 0 0 0 2 2h3" />\n  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />',
  minimize:
    '  <path d="M8 3v3a2 2 0 0 1-2 2H3" />\n  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />\n  <path d="M3 16h3a2 2 0 0 1 2 2v3" />\n  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />',
  play: '  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
  pause:
    '  <rect x="14" y="3" width="5" height="18" rx="1" />\n  <rect x="5" y="3" width="5" height="18" rx="1" />',
  'volume-2':
    '  <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />\n  <path d="M16 9a5 5 0 0 1 0 6" />\n  <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />',
  'volume-x':
    '  <path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" />\n  <path d="m16.5 14.5 5-5" />\n  <path d="m16.5 9.5 5 5" />',
  info: '  <circle cx="12" cy="12" r="10" />\n  <path d="M12 16v-4" />\n  <path d="M12 8h.01" />',
  timer:
    '  <line x1="10" x2="14" y1="2" y2="2" />\n  <line x1="12" x2="15" y1="14" y2="11" />\n  <circle cx="12" cy="14" r="8" />',
  'move-horizontal': '  <path d="m18 8 4 4-4 4" />\n  <path d="M2 12h20" />\n  <path d="m6 8-4 4 4 4" />',
  waves:
    '  <path d="M2 12q2.5 2 5 0t5 0 5 0 5 0" />\n  <path d="M2 19q2.5 2 5 0t5 0 5 0 5 0" />\n  <path d="M2 5q2.5 2 5 0t5 0 5 0 5 0" />',
  'arrow-up-down':
    '  <path d="m21 16-4 4-4-4" />\n  <path d="M17 20V4" />\n  <path d="m3 8 4-4 4 4" />\n  <path d="M7 4v16" />',
  'repeat-2':
    '  <path d="m2 9 3-3 3 3" />\n  <path d="M13 18H7a2 2 0 0 1-2-2V6" />\n  <path d="m22 15-3 3-3-3" />\n  <path d="M11 6h6a2 2 0 0 1 2 2v10" />',
  x: '  <path d="M18 6 6 18" />\n  <path d="m6 6 12 12" />',
  download:
    '  <path d="M12 15V3" />\n  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />\n  <path d="m7 10 5 5 5-5" />',
  square: '  <rect width="18" height="18" x="3" y="3" rx="2" />',
  check: '  <path d="M20 6 9 17l-5-5" />',
  'audio-waveform':
    '  <path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2" />',
  'sliders-horizontal':
    '  <path d="M10 5H3" />\n  <path d="M12 19H3" />\n  <path d="M14 3v4" />\n  <path d="M16 17v4" />\n  <path d="M21 12h-9" />\n  <path d="M21 19h-5" />\n  <path d="M21 5h-7" />\n  <path d="M8 10v4" />\n  <path d="M8 12H3" />',
  'chart-column':
    '  <path d="M3 3v16a2 2 0 0 0 2 2h16" />\n  <path d="M18 17V9" />\n  <path d="M13 17V5" />\n  <path d="M8 17v-3" />',
  'scan-line':
    '  <path d="M3 7V5a2 2 0 0 1 2-2h2" />\n  <path d="M17 3h2a2 2 0 0 1 2 2v2" />\n  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />\n  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />\n  <path d="M7 12h10" />',
  radio:
    '  <path d="M16.247 7.761a6 6 0 0 1 0 8.478" />\n  <path d="M19.075 4.933a10 10 0 0 1 0 14.134" />\n  <path d="M4.925 19.067a10 10 0 0 1 0-14.134" />\n  <path d="M7.753 16.239a6 6 0 0 1 0-8.478" />\n  <circle cx="12" cy="12" r="2" />',
  'circle-help':
    '  <circle cx="12" cy="12" r="10" />\n  <path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" />\n  <path d="M12 17h.01" />',
  'clock-3': '  <circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6h4" />',
  'rotate-ccw': '  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />',
};

function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + iconPaths[name] + '</svg>';
}

document.querySelectorAll('[data-icon]').forEach((el) => {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
});
