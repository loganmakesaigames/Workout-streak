/* Original vector character. The two arms share a drawing, mirrored at the shoulders.
   The rig is in a 280 by 264 artboard, with the feet planted at y=248. */
const Flame = (() => {
  const colors = [
    ['Ember', '#ff5b21', '#eb3418', '#ffac25', '#ffcf4a'],
    ['Frost', '#36adff', '#1965d9', '#62e8f4', '#b1f6ff'],
    ['Berry', '#ba71fe', '#833bd0', '#f59cde', '#ffc4ea'],
    ['Mint', '#2ace96', '#009981', '#b6e856', '#ddff91'],
  ];
  function theme(i) {
    const [, base, shade, light, hot] = colors[i];
    return '--base:' + base + ';--shade:' + shade + ';--light:' + light + ';--core:' + hot;
  }
  function crown(s = 0, c = 0) {
    return `M73 118 C68 93 86 87 ${84 - s} ${57 + c} Q${99 - s} 64 102 77
  C101 40 ${143 + s} 39 ${139 + 1.4 * s} ${7 + c}
  C${162 + s} ${15 + c} 174 45 160 64
  Q${189 + c} 55 ${184 + s} ${34 - c}
  C${213 + c} 54 192 82 203 98 Q210 111 209 126
  C222 175 194 210 140 210 C90 210 57 177 73 118Z`;
  }
  const shoe = `<path d="M107 211L110 175" stroke-width="19"/>
  <path d="M97 211l1-20 17 4 1 20Z" fill="#fff2d6"/>
  <path fill="var(--base)" d="M66 234Q67 222 89 217L94 209Q95 205 102 208L120 213C128 217 130 231 128 237L107 244H69Z"/>
  <path d="M73 225Q86 221 96 236L64 238Q63 229 73 225Z" fill="#fff2d6" stroke-width="3.5"/>
  <path d="M107 234L117 225L121 232" fill="none" stroke-width="4"/>
  <path d="M92 216L99 222 M100 213L107 218" stroke-width="4" stroke="#fff4dc"/>
  <path d="M64 234Q88 239 128 234Q133 241 128 246Q100 251 65 246Q59 244 64 234Z" fill="#fff3d9" stroke-width="4.5"/>`;
  const mitt = `<g stroke-width="4.6">
  <path fill="#fff5de" d="M18 120Q6 114 8 102Q6 93 15 91Q17 82 27 85Q32 79 41 84Q55 82 55 98Q60 110 50 116L40 122Z"/>
  <path d="M12 112Q23 116 30 110Q37 118 46 107L46 121H20Z" stroke="none" fill="#e7cba5"/>
  <path d="M15 91Q14 97 18 100M27 85Q24 92 28 96M41 84L40 90" fill="none" stroke-width="3.5"/>
  <path d="M52 116C61 108 57 95 45 95L34 97C25 100 31 110 40 107Q44 108 43 112" fill="#fff5de" stroke-width="4"/>
  <path d="M14 120Q26 115 44 116L47 130Q37 128 18 134Z" fill="#fff4dc"/>
  <path d="M19 126Q29 121 42 122" stroke-width="4" stroke="var(--base)"/>
  </g>`;
  const bell = `<g class="weight" transform="rotate(-10 32 96)">
 <rect x="-4" y="91" width="73" height="12" rx="3" fill="#babdc9"/>
 <rect x="-7" y="79" width="16" height="36" rx="5" fill="#51515a"/>
 <rect x="5" y="72" width="13" height="50" rx="5" fill="#747480"/>
 <rect x="54" y="72" width="14" height="50" rx="5" fill="#747480"/>
 <rect x="66" y="79" width="12" height="36" rx="5" fill="#51515a"/>
 <path d="M11 79v7M61 79v7" stroke="#eee" stroke-width="3"/></g>`;
  function arm(side) {
    return `<g transform="${side ? 'translate(280 0) scale(-1 1)' : 'translate(0 0)'}">
  <g class="upper" data-side="${side}">
   <path class="bicep" fill="var(--base)" d="M90 149Q67 127 51 146L35 144Q17 163 39 174Q57 185 85 172"/>
   <path d="M36 166Q57 180 87 158L85 171Q49 185 36 166Z" fill="var(--shade)" stroke="none"/>
   <g class="lower">
    <path fill="var(--base)" d="M53 154Q42 144 44 123L16 126Q13 154 32 168" />
    <path d="M19 132Q20 156 36 169L46 169Q29 161 26 131Z" fill="var(--shade)" stroke="none"/>
    ${side ? '' : bell}${mitt}
   </g>
   <path d="M54 149Q62 139 71 143" stroke-width="4" fill="none"/>
  </g></g>`;
  }
  const eye = `<ellipse rx="10" ry="16"/><ellipse cx="3" cy="-7" rx="3.6" ry="4.6" fill="#fff6df" stroke="none"/>`;
  const napArm = `<path d="M84 162Q40 146 51 185Q62 213 94 195" fill="var(--base)"/>
   <g transform="translate(42 57) rotate(28 32 125)">${mitt}</g>`;
  function drawing(state = '', skin) {
    return `<svg viewBox="0 0 280 264" class="toon" aria-hidden="true" data-pose="${state}" style="${skin == null ? '' : theme(skin)}" xmlns="http://www.w3.org/2000/svg">
 <g fill="#191212" stroke="#191212" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.4">
  <ellipse class="shadow" cx="140" cy="254" rx="92" ry="8" fill="#070708" stroke="none"/>
  <g class="soles"><g class="left-shoe" transform="translate(0 7)">${shoe}</g><g transform="translate(280 0)scale(-1 1)"><g class="right-shoe" transform="translate(0 7)">${shoe}</g></g></g>
  <g class="head">

   <g class="band-tails">
    <path d="M81 105Q62 81 54 44Q75 55 84 97Z" fill="#fff3d8"/>
    <path d="M80 104Q57 96 42 66Q69 69 81 93Z" fill="#fff3d8"/>
    <path d="M62 58L68 67M55 75L66 82" stroke="var(--base)" stroke-width="4"/>
   </g>
   ${arm(0)}${arm(1)}
   <path class="crown" fill="var(--base)" d="${crown()}"/>
   <g stroke="none">
    <path d="M72 139Q79 179 132 191Q189 201 208 141Q211 206 140 207Q74 206 72 139" fill="var(--shade)"/>
    <path class="lick" d="M89 104Q87 91 92 81L104 91Q111 58 142 40Q133 70 147 74Q159 78 185 60Q174 79 182 98Z" fill="var(--light)"/>
    <path d="M117 99Q116 81 139 66C134 89 159 78 166 94Z" fill="var(--core)"/>
    <path d="M82 134C83 119 93 105 107 101Q113 110 123 115Q165 87 193 106C220 149 200 198 141 199C88 199 76 168 82 134Z" fill="var(--light)"/>
    <path d="M90 155Q95 132 118 129Q133 128 142 139C164 112 190 121 197 146C205 177 177 197 142 197Q88 196 90 155" fill="var(--core)"/>
   </g>
   <path d="M75 106Q121 76 198 89L203 103Q123 100 76 127Z" stroke="none" fill="var(--shade)"/>
   <g class="headband">
    <path fill="#fff6e2" d="M68 101Q118 74 198 82Q207 84 207 105Q131 97 69 123Q63 114 68 101Z"/>
    <path d="M70 111Q124 86 203 93" stroke="var(--base)" stroke-width="6" fill="none" stroke-linecap="butt"/>
   </g>
   <g class="expression">
    <g class="brows" fill="none" stroke-width="6.4">
     <path d="M105 126Q112 122 127 128"/><path d="M157 122Q168 111 179 114"/>
    </g>
    <g class="eyes" stroke-width="1.5">
     <g transform="translate(119 148)rotate(-5)">${eye}</g>
     <g transform="translate(169 143)rotate(-5)">${eye}</g>
    </g>
    <path class="wink-eye" d="M159 146Q167 134 179 141" stroke-width="6" fill="none"/>
    <path class="happy" d="M107 150Q118 132 130 147M158 144Q168 126 180 142" fill="none" stroke-width="7"/>
    <path class="sleepy" d="M107 148Q118 159 129 147M158 143Q169 154 180 141" fill="none" stroke-width="6"/>
    <g fill="#ff7951" stroke="none"><ellipse cx="100" cy="164" rx="9" ry="5" transform="rotate(-12 100 164)"/><ellipse cx="189" cy="156" rx="9" ry="5" transform="rotate(-12 189 156)"/></g>
    <g class="smile">
     <path d="M128 169Q148 172 164 160Q160 182 145 183Q136 183 128 169Z" stroke-width="4"/>
     <path fill="#fff8df" stroke="none" d="M132 171Q146 174 161 164L157 170Q147 176 135 175Z"/>
     <path d="M137 179Q145 173 154 178Q146 186 137 179Z" fill="#ff7965" stroke="none"/>
    </g>
    <path class="soft" d="M134 169Q145 179 156 166" fill="none"/>
   </g>
   <g class="nap">${napArm}<g transform="translate(280 0)scale(-1 1)">${napArm}</g></g>
  </g>
  <g class="snore" fill="none" stroke="#fff0c9" stroke-width="5">
   <path d="M218 78l12 -4 -7 18 13 -5M236 57l16 -5 -9 22 19 -6"/>
  </g>
 </g></svg>`;
  }
  return { colors, theme, drawing, crown };
})();
