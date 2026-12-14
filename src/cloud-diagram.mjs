// Drawn back to front on a 2:1 isometric grid. All coordinates are in the
// SVG viewBox, so the connectors follow their sockets at any screen width.
const tiles = [
  ['terminal', 0,-2],
  ['key',     -1,-1], ['shield', 1,-1],
  ['servers', -2, 0], ['menu',   0, 0], ['disk', 2,0],
  ['link',    -1, 1], ['checklist',1,1],
  ['moon',     0, 2],
];

function plug(name, x, row, icon) {
  const active = name === 'terminal';
  return `<g class="plug${active ? ' plug-active' : ''}" transform="translate(${x*84} ${row*42})">
    ${active ? `<path d="M-74 31 0-6l74 37L0 68Z" fill="#e4f8ee"/>
      <path d="M-74 31V-42M74 31V-42M0-6V-78" class="infra-projection"/>
      <path d="M-44 32 0 10l44 22L0 54Z" fill="url(#socket-pins)" stroke="#24916b"/>` : ''}
    <g class="plug-body">
      ${active ? '<use href="#contacts" y="66"/>' : ''}
      <use href="#tile-case"/>
      <g transform="matrix(1.75 .875 -1.75 .875 0 -21)" stroke-width="1.3">
        ${icon}
      </g>
    </g>
  </g>`;
}

// A short bright segment moves along a complete circuit, without a JS timer.
function trace(d, phase) {
  return `<path d="${d}"/><path d="${d}" class="infra-packet" style="animation-delay:-${phase}s" pathLength="100"/>`;
}

export function cloudDiagram(icons) {
  return `<svg class="cloud-diagram" aria-hidden="true" focusable="false" viewBox="0 0 760 975.7"
    fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <pattern id="socket-pins" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1" fill="#448677" stroke="none"/>
      </pattern>
      <pattern id="side-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 5 5 0" stroke="#a5b5c1" stroke-width=".75"/>
      </pattern>
      <pattern id="rack-vent" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill="#5f7180" stroke="none"/>
      </pattern>
      <g id="tile-case">
        <path d="M-74 0 0-37 74 0v30L0 67l-74-37Z" fill="white"/>
        <path d="M0 37 74 0v30L0 67Z" fill="url(#side-hatch)" stroke="none"/>
        <path d="M-74 0 0 37 74 0M0 37v30"/>
        <path d="M-62 20l11 5.5" stroke-width="3.5" class="plug-led"/>
      </g>
      <g id="contacts" stroke-width="3">
        <path d="M-55-24v13m10-8v13m10-8v13m10-8V4m10-8V9M55-24v13m-10-8v13M35-14v13M25-9V4M15-4V9"/>
      </g>
      <g id="infra-node">
        <path fill="#fff" d="M-254 0 0-127 254 0v48L0 175l-254-127Z"/>
        <path d="M-254 0 0 127 254 0M0 127v48"/>
        <path class="infra-etch" d="M-230 0 0 115 230 0"/>
        <g transform="matrix(1 .5 0 1 -254 0)">
          <rect x="14" y="12" width="28" height="24" rx="3"/>
          <circle cx="28" cy="24" r="5" class="infra-led"/>
          <path d="M56 14v20M63 14v20M70 14v20M77 14v20M84 14v20"/>
          <path d="M105 13h132v22H105Z" fill="url(#rack-vent)" stroke="none"/>
        </g>
        <g transform="matrix(1 -.5 0 1 0 127)">
          <use href="#drive" x="16"/>
          <use href="#drive" x="92"/>
          <use href="#drive" x="168"/>
        </g>
      </g>
      <g id="drive">
        <rect y="10" width="68" height="28" rx="3"/>
        <path d="M10 24h30" stroke-width="3"/>
        <circle cx="56" cy="24" r="2.6" class="infra-led"/>
      </g>
      <g id="register" stroke="#98aab7" stroke-width="1.15"><path d="M-6 0H6M0-6V6"/></g>
      <g id="trace-end" stroke="#8299a9" fill="#f8fafb"><circle r="4"/></g>
      <g id="outer-circuit">
        <path class="infra-projection" d="M-274 651V180l170-85M-274 651l274 137M-310 650l310 155"/>
        <use href="#register" x="-274" y="180"/><use href="#register" x="-274" y="651"/>
        <use href="#register" x="-274" y="416"/>
        <use href="#register" x="-210" y="98"/>
        <g class="infra-trace">
          ${trace('M-351 314l72-36h36l110-55', 1.4)}
          ${trace('M-204 408l-81 41h-42l-33 16', 2.8)}
          ${trace('M-156 711l-127 64h-44', .3)}
          <path d="M-330 343l85-43h42l56-28M-213 458l-98 49v41l-37 19M-182 706l-89 45h-64l-26-13"/>
        </g>
        <use href="#trace-end" x="-351" y="314"/><use href="#trace-end" x="-330" y="343"/>
        <use href="#trace-end" x="-360" y="465"/><use href="#trace-end" x="-348" y="567"/>
        <use href="#trace-end" x="-327" y="775"/><use href="#trace-end" x="-361" y="738"/>
      </g>
    </defs>
    <g transform="translate(380 0) scale(1 1.1)">
      <use href="#outer-circuit"/><use href="#outer-circuit" transform="scale(-1 1)"/>
      <path class="infra-projection" d="M-244 681 0 803l244-122M0 780v72"/>
      <use href="#register" y="838"/>
      <use href="#infra-node" y="647"/>
      <use href="#infra-node" y="584"/>
      <use href="#infra-node" y="521"/>
      <g class="management-plane">
        <path d="M-258 447 0 318l258 129L0 576Z" fill="#f1fbf7" stroke="#779f94" stroke-dasharray="5 6"/>
        <path class="infra-projection" d="M-242 221v226m484-226v226M-158 273v124m316-124v124M-74 310v100m148-100v100"/>
        <g class="infra-trace">
          ${trace('M-242 244v182l42 21h93', .8)}
          ${trace('M242 244v182l-42 21h-85', 1.8)}
          ${trace('M-114 455v68l-38 19', 1.3)}
          ${trace('M114 473v50l38 19', 2.4)}
          ${trace('M0 488v111', .3)}
          <g stroke="#12815c" fill="white" stroke-width="2">
            <circle cx="-152" cy="542" r="5"/><circle cx="152" cy="542" r="5"/><circle cy="599" r="5"/>
          </g>
        </g>
        <g class="control-surface" transform="translate(0 447) matrix(.74 .37 -.94 .47 0 0) translate(-156 -66)" stroke-width="2">
          <rect width="312" height="132" rx="8" fill="white"/>
          <path d="M0 30h312M121 30v102"/>
          <g fill="currentColor" stroke="none">
            <circle cx="15" cy="15" r="2.5"/><circle cx="25" cy="15" r="2.5"/><circle cx="35" cy="15" r="2.5"/>
            <text x="156" y="20" text-anchor="middle">CloudTower</text>
          </g>
          <circle class="infra-led" cx="294" cy="15" r="4"/>
          <g class="cloud-mark" transform="translate(60 82)" stroke-width="2.4">
            <path d="M-31 28a20 20 0 0 1-2-40 26 26 0 0 1 49-10 17 17 0 0 1 22 15 18 18 0 0 1-4 35Z"/>
            <g class="network-cross" transform="translate(0 1)" stroke-width="2.1">
              <path d="M-23-8l4-7 42 23-4 7Z"/>
              <path d="M-23 8l42-23 4 7-42 23Z" fill="white"/>
            </g>
          </g>
          <path class="infra-etch" d="M140 47v36h151M140 65h151"/>
          <path class="control-chart" d="M140 75h14l13-11 14 6 13-16 16 18 13-4 12 3 18-21 13 10 14-11h11" stroke="#158460" stroke-width="2.1" pathLength="100"/>
          <g transform="translate(140 105)">
            <path d="M0 0h62m27 0h62"/>
            <g fill="white"><circle cx="18" r="5"/><circle cx="132" r="5"/></g>
          </g>
        </g>
      </g>
      <g transform="translate(0 223)">
        ${tiles.map(([name,x,row])=>plug(name,x,row,icons[name])).join('')}
      </g>
    </g>
  </svg>`;
}
