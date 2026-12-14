// Small, self-contained examples. No commands are run and no live metrics are read.
const diagrams = {
  installer: `
    <defs><clipPath id="command-reveal"><rect x="40" y="17" width="74" height="20"/></clipPath></defs>
    <g fill="currentColor" stroke="none">
      <path d="m23 22 5 5-5 5" class="signal" fill="none" stroke-width="1.6"/>
      <text x="40" y="31" textLength="72.6" lengthAdjust="spacingAndGlyphs" clip-path="url(#command-reveal)">rivetin-cli</text>
      <rect class="command-caret signal-fill" x="41" y="20" width="2" height="13"/>
    </g>
    <g class="command-options">
      <rect class="command-choice" x="17" y="43" width="206" height="22" rx="2"/>
      <text x="39" y="58">Install</text>
      <text x="39" y="82">Maintenance</text>
      <path class="command-choice signal" d="m25 51 3 3-3 3"/>
      <path d="M133 54h75M133 78h54" stroke-dasharray="2 3"/>
    </g>`,
  framework: `
    <rect x="26" y="13" width="188" height="78" rx="3"/>
    <path d="M26 29h188M72 29v62M37 42h23m-23 10h15m-15 10h18m-18 10h12"/>
    <path d="M36 21h3m3 0h3m3 0h3" stroke-width="2"/>
    <path d="M85 42h62m-62 10h50m-50 10h59m-59 10h34"/>
    <rect x="171" y="35" width="32" height="13" rx="2" class="menu-trigger"/>
    <path d="M180 41h2m4 0h2m4 0h2" stroke-width="2" stroke="#bbced4"/>
    <g class="menu-panel">
      <rect x="82" y="50" width="121" height="31" rx="3" fill="#18382f" stroke="#469e87"/>
      <path d="m92 62 4 4-4 4m7 0h5" class="signal"/>
      <text x="111" y="69">Host Terminal</text>
    </g>`,
  lcm: `
    <path d="M44 52h152" stroke-dasharray="2 4"/>
    <path d="M44 52h152" class="signal lifecycle-progress" pathLength="100"/>
    <g fill="#14232b">
      <rect x="22" y="31" width="42" height="42" rx="5"/>
      <rect x="99" y="31" width="42" height="42" rx="5"/>
      <rect x="176" y="31" width="42" height="42" rx="5"/>
    </g>
    <g class="signal" stroke-width="1.5">
      <path d="m33 46 10-5 10 5v12l-10 5-10-5zM33 46l10 5 10-5m-10 5v12"/>
      <path class="lifecycle-sync" d="M129 50a9 9 0 0 0-15-5l-3 3m0-6v6h6m-6 6a9 9 0 0 0 15 5l3-3m0 6v-6h-6"/>
      <path class="lifecycle-done" d="m188 52 6 6 12-13" pathLength="100" stroke-width="2"/>
    </g>`,
  runtime: [0,1,2].map(i=>`
    <g class="runtime-pod" transform="translate(0 ${i*29-4})">
      <path d="M33 15l9 4 3 10-7 9H28l-7-9 3-10Z" stroke="#408d80" fill="#173633"/>
      <path d="M33 20l6 3v7l-6 3-6-3v-7ZM27 23l6 3 6-3M33 26v7" class="signal" stroke-width="1.2"/>
      <text x="52" y="30">pod-0${i+1}</text>
      <path d="M93 27h12" stroke-dasharray="2 3"/>
      <path d="M109 27h108" class="service-base"/>
      <path d="M109 27h108" class="service-load service-${i}"/>
    </g>`).join(''),
};

export function componentDiagram(id) {
  return `<svg class="component-diagram" viewBox="0 0 240 104" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">${diagrams[id]}</svg>`;
}
