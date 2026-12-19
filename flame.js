/* Original sprint character. Each leg is a two-link chain in the runner's
   coordinate system. The shoes rotate independently at the ankles. */
const Flame = (() => {
  const colors = [
    ['Ember', '#ff591b', '#dc2c0c', '#ff9d09', '#ffdf55'],
    ['Frost', '#28a4ff', '#1554cd', '#60e6ff', '#c8faff'],
    ['Berry', '#ae66ff', '#632ac6', '#fa96e9', '#ffd1f4'],
    ['Mint', '#1cd79a', '#008974', '#acf34a', '#ebff91'],
  ];
  function theme(i) {
    const [, base, shade, light, hot] = colors[i];
    return '--base:' + base + ';--shade:' + shade + ';--light:' + light + ';--core:' + hot;
  }
  const ink = '#0d1313',
    rim = '#121919',
    white = '#fbfff6',
    lime = '#ceff34',
    base = 'var(--base)',
    shade = 'var(--shade)',
    light = 'var(--light)',
    core = 'var(--core)';
  function leg(near) {
    const thigh = near ? -10 : 142,
      shin = near ? 103 : 184,
      foot = near ? 2 : 61;
    return `<g class="${near ? 'near' : 'far'}-leg" transform="translate(116 172) rotate(${thigh})">
      <g class="calf" transform="translate(49 0) rotate(${shin - thigh})">
        <path fill="${near ? base : shade}" d="M-5-9Q-17 0-6 10Q8 16 38 7L50 6V-6Q16-11 9-12Z"/>
        <path stroke="none" fill="${near ? light : base}" d="M-4-7Q-1-11 21-7L4-3Z"/>
        <path fill="${near ? white : '#b6c5c2'}" d="M22-10L51-8V8L22 12Z"/>
        <path fill="${ink}" stroke="none" d="M25-9H29V11H25ZM32-9H34V10H32Z"/>
        <g class="shoe" transform="translate(48 0) rotate(${foot - shin})">
          <path fill="${ink}" d="M-16-4L-11-11Q-1-4 7-7L12-12L31 3Q49 3 51 14Q38 26-15 20Q-20 13-16-4Z"/>
          <path fill="${white}" d="M-18 7Q-5 6 5 10Q23 16 48 7L52 13Q39 26-15 21Q-20 18-18 7Z" stroke-width="3"/>
          <path fill="${lime}" stroke="none" d="M-15-2L6 6L-16 3ZM-6 2L24 5L4 9Z"/>
          <path fill="none" d="M11-3L17-6M16 1L22-2" stroke="${white}" stroke-width="2.7"/>
          <path d="M-12 20H-5M1 21H5M31 19L39 18" fill="none" stroke-width="5"/>
        </g>
      </g>
      <path fill="${near ? base : shade}" d="M6-15Q46-18 54-10Q64 2 54 10Q48 14 38 14L7 17Z"/>
      <path fill="${near ? light : base}" stroke="none" d="M25-12L42-12Q51-12 53-7L34-6Z"/>
      <path fill="${ink}" d="M-14-8Q-10-19 7-18L31-20L34 18L1 20Q-21 19-14-8Z"/>
      <path fill="#334341" stroke="none" d="M-9-5L25-15V-10L4-3Z"/>
      ${near ? '<g fill="#ceff34" stroke="none"><path opacity="var(--stripe-1,0)" d="M-9 10L-4 0H1L-4 10Z"/><path opacity="var(--stripe-2,0)" d="M-1 10L4 0H9L4 10Z"/><path opacity="var(--stripe-3,0)" d="M7 10L12 0H17L12 10Z"/></g>' : ''}
      <path d="M24-17L27 16" stroke="${near ? lime : white}" stroke-width="3"/>
    </g>`;
  }
  function drawing(pose = '', skin) {
    return `<svg class="toon" data-pose="${pose}" ${skin == null ? '' : 'style="' + theme(skin) + '"'} viewBox="0 0 296 254" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g class="wind" fill="${lime}">
      <path d="M5 161L82 142L44 155ZM14 178L74 163L66 169Z"/>
      <path d="M24 112L108 101L79 108ZM82 218L118 211L112 216Z" opacity=".7"/>
    </g>
    <g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="4.5" fill="${ink}">
    <g class="stride">
      ${leg(false)}
      <g class="trunk">
        <g class="drive">
          <path d="M149 119Q172 117 196 148L230 120L243 136Q214 177 198 178Q182 178 148 150Z" fill="${shade}"/>
          <path d="M199 151Q213 132 227 129L231 134L198 164Z" stroke="none" fill="${base}"/>
          <path fill="${ink}" d="M215 129L227 117L228 103L242 95L255 97L267 109L265 124L253 134L240 136L233 145Z"/>
          <path d="M226 119L241 134" stroke="${lime}" stroke-width="5"/>
          <path fill="#344441" stroke-width="3" d="M232 103L243 98L254 100L264 111L262 123L253 127L246 119L238 120Z"/>
          <path d="M233 118L233 108Q239 105 246 111L241 116M252 117L261 110M246 110L252 104" stroke-width="3"/>
          <path d="M237 104L244 101L252 103" stroke="${white}" stroke-width="2.5"/>
        </g>
        <path d="M96 168Q103 124 133 106L177 131Q176 155 137 178Z"/>
        <path d="M123 120Q147 143 169 143Q158 159 138 165L114 154Z" fill="#2d3b39" stroke="none"/>
        <path d="M103 161L120 132M111 162L117 152" stroke="${lime}" stroke-width="4.5"/>
        <path d="M133 158L144 147H153L142 158ZM145 158L155 147H159L149 158Z" fill="${white}" stroke="none"/>
      </g>
      ${leg(true)}
      <g class="head">
        <g class="plume">
          <path fill="${base}" d="M125 129C102 117 103 96 70 95Q84 87 98 89C82 76 61 78 42 55C84 70 99 46 131 64C117 42 92 40 85 12C109 32 147 11 179 50Q180 32 162 15C196 23 224 50 222 88Q227 140 170 143Q134 146 125 129Z"/>
          <g stroke="none">
            <path fill="${light}" d="M59 64Q89 73 104 67Q96 73 87 75ZM97 25C125 39 158 24 184 64Q192 43 175 23Q220 44 220 88L203 99L139 78Q131 63 117 55Q130 57 142 64Q130 47 113 41Z"/>
            <path fill="${core}" d="M148 42Q180 58 177 75Q199 66 195 47Q217 68 213 89L158 84L166 75Q171 60 148 42Z"/>
          </g>
        </g>
        <path fill="${base}" stroke="none" d="M112 79L155 73L217 83Q231 145 159 141Q124 138 112 107Z"/>
        <path fill="${shade}" stroke="none" d="M110 88L192 124L210 116Q195 152 142 136L116 119Z"/>
        <path fill="${light}" stroke="none" d="M155 124Q184 128 209 119Q188 143 155 124Z"/>
        <path d="M99 84Q157 59 225 85L225 106Q219 131 186 127L178 122Q142 136 120 114Z" fill="${rim}"/>
        <path d="M104 82Q167 62 225 85L222 92Q184 75 111 91Z" stroke="none" fill="#303e3c"/>
        <path d="M102 83Q169 62 223 86" stroke="${white}" stroke-width="4" fill="none"/>
        <path d="M102 89L124 84L118 91L104 93Z" stroke="none" fill="${lime}"/>
        <g class="eyes" fill="${white}" stroke="none">
          <path d="M134 94L177 107Q148 129 134 94ZM193 108L220 95Q215 125 193 108Z"/>
        </g>
        <g class="ties" stroke-width="4">
          <path d="M109 94Q75 126 34 120Q53 116 60 106Q83 103 104 88Z"/>
          <path d="M110 87C84 86 67 67 23 86L49 88L42 94C64 87 91 103 110 94Z"/>
          <path fill="${lime}" stroke="none" d="M42 84Q65 78 92 89L64 85ZM91 102L58 115L65 109Z"/>
        </g>
      </g>
      <g class="swing" transform="rotate(12 120 130)">
        <path d="M127 121Q117 108 92 116L75 121Q65 124 61 135L47 165L67 174L88 149Q124 150 129 133Z" fill="${base}"/>
        <path d="M73 136Q100 120 126 130Q128 144 87 146L65 170L59 158Z" fill="${shade}" stroke="none"/>
        <path d="M68 141L76 126Q103 114 115 119L100 125L79 130Z" fill="${light}" stroke="none"/>
        <path d="M109 113Q142 115 127 143" fill="none" stroke="${white}" stroke-width="4"/>
        <path d="M46 150L72 163L64 183L46 191L27 182L25 171L33 158Z"/>
        <path d="M46 155L68 166" fill="none" stroke="${lime}" stroke-width="5"/>
        <path d="M29 173L36 161L48 160L61 167L53 170L43 168Z" fill="#374a46" stroke="none"/>
        <path d="M36 166L43 162L49 164" stroke="${white}" stroke-width="3" fill="none"/>
        <path d="M31 179L39 184M42 182L47 186M52 178L58 180" stroke="#637371" stroke-width="2.4"/>
      </g>
    </g></g>
    <g class="embers" fill="${base}">
      <path d="M61 22Q81 25 86 40Q69 39 61 22ZM9 54L33 60L25 63ZM56 43Q66 43 73 51Z"/>
      <path fill="${light}" d="M30 37Q40 33 50 44Z"/>
    </g></svg>`;
  }
  return { drawing, theme, colors };
})();
