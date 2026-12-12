const colors = ['#ff8794', '#ffdb69', '#ffffff', '#ffac61', '#b39bed'];

export function Blossom({ color = '#fffdf2' }: { color?: string }) {
  return <g fill={color}>
    {[0,72,144,216,288].map(a => <ellipse key={a} cy="-7" rx="5.8" ry="7.5" transform={`rotate(${a})`} />)}
    <circle r="5.7" fill="#ffad32"/><circle cy="-1" r="4.7" fill="#ffe064"/>
    <circle cx="-1.7" cy="-2.5" r="1.6" fill="white"/>
  </g>;
}

export function Butterfly() {
  return <svg viewBox="-30 -26 60 52" aria-hidden="true">
    <path d="M-6-14Q0-10 0 0Q0-10 7-15" fill="none" stroke="#794557" strokeWidth="2"/>
    {[-1,1].map(i => <g key={i} transform={`scale(${i} 1)`}>
      <path d="M0 4C6-23 30-24 26-9Q25 0 15 3C30 19 6 24 0 8" fill="#ff889a" stroke="#fff8df" strokeWidth="2"/>
      <path d="M4 2Q16-17 20-11Q23-4 4 2M5 6Q15 5 14 11Q10 15 5 6" fill="#ffdd60"/>
      <circle cx="21" cy="-13" r="3" fill="white"/>
    </g>)}
    <ellipse cy="3" rx="3.5" ry="9" fill="#754453"/>
  </svg>;
}

function Cottage() {
  return <g strokeLinejoin="round">
    <path d="M12 50H99V106H12Z" fill="#ffdaa3"/><path d="M12 51H82V106H12Z" fill="#fff2bd"/>
    <path d="M65 16V1H78V36" fill="#b67153"/><path d="M62 5h20" stroke="#ffd6a0" strokeWidth="8"/>
    <path d="M-3 54Q7 9 47 5Q94 0 113 54Q105 64 95 54Q80 64 70 54Q55 64 44 54Q24 64 17 54Q0 62-3 54" fill="#df6951"/>
    <path d="M-3 49Q10 0 47 4Q79 5 92 48Q87 58 71 49Q60 58 46 49Q34 58 20 49Q6 58-3 49" fill="#ff8c62"/>
    <path d="M13 32Q20 18 34 14" fill="none" stroke="#ffbf85" strokeWidth="6" strokeLinecap="round"/>
    <path d="M34 106V82a14 14 0 0128 0v24" fill="#aa6251" stroke="#fff" strokeWidth="4"/>
    <circle cx="55" cy="89" r="2.5" fill="#ffe375"/>
    <circle cx="49" cy="34" r="12" fill="#88ced9" stroke="#fff4c6" strokeWidth="5"/>
    <path d="M49 22v24M37 34h24" stroke="#fff4c6" strokeWidth="3"/>
    <path d="M72 68h19v16H72z" fill="#76cece" stroke="white" strokeWidth="4"/>
  </g>;
}

function Tree() {
  return <g><path d="M-7 0L-3-70H5L9 0" fill="#af7b52"/>
    <path d="M0-27C-57-26-34-93-19-110Q0-140 19-110C45-72 43-23 0-27" fill="#50b48a"/>
    <path d="M-24-50C-48-64-11-146 8-121C33-86 8-46-24-50" fill="#86d779"/>
    <path d="M-19-79l7-18M-6-105l2-3" stroke="#cef189" strokeWidth="7" strokeLinecap="round"/>
    <circle cx="-20" cy="-65" r="6" fill="#ff8058"/><circle cx="11" cy="-83" r="7" fill="#ffce68"/>
  </g>;
}

export function Village() {
  return <div className="village" aria-hidden="true">
    <svg className="sky" viewBox="0 0 400 340" preserveAspectRatio="none">
      <defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#80d9ff"/><stop offset="1" stopColor="#fffee0"/></linearGradient>
      <path id="cloud" d="M0 44Q-4 22 20 26C17-3 62-10 70 16Q96 5 98 32Q121 30 123 44Q61 49 0 44" fill="#fffef4"/></defs>
      <path fill="url(#sky)" d="M0 0h400v340H0z"/>
      <g className="clouds"><use href="#cloud" x="-37" y="78"/><use href="#cloud" x="321" y="105"/><use href="#cloud" transform="translate(41 180) scale(.53)"/><use href="#cloud" transform="translate(272 38) scale(.4)"/></g>
      <path d="M-10 253Q82 165 165 245Q203 268 263 211Q333 154 420 229V340H-10" fill="#93dcca"/>
      <path d="M-10 228Q92 213 171 261Q244 219 296 248Q373 201 420 233V340H-10" fill="#74cfab"/>
      <path d="M0 259Q85 238 200 283Q350 228 400 251V340H0" fill="#bbeb89"/>
    </svg>
    <svg className="meadow" viewBox="0 0 400 430" preserveAspectRatio="none">
      <path d="M0 44Q220-34 400 44V430H0" fill="#ade77c"/>
      <path d="M0 100Q238-1 400 87V430H0" fill="#d8f38a"/>
      <path d="M0 127Q200 48 400 127V430H0" fill="#b8e978"/>
      <path d="M0 175Q200 70 400 175V430H0" fill="#a0db71"/>
    </svg>
    <svg className="village-line" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax meet">
      <g transform="translate(85 122) scale(.6)"><Tree/></g>
      <g transform="translate(10 130)"><Tree/></g>
      <g transform="translate(319 115) scale(.54)"><Tree/></g>
      <g transform="translate(393 122) scale(1.1)"><Tree/></g>
      <g transform="translate(6 52) scale(.8)"><Cottage/></g>
      <g transform="translate(339 54)">
        <path d="M-12 0H12L24 77H-24Z" fill="#fffbdf"/><path d="M-25 4L0-24L25 4" fill="#eb7756"/>
        <path d="M-6 74V55a6 6 0 0112 0v19" fill="#bc775c"/>
        <g className="windmill">{[0,90,180,270].map(a=><path d="M0 0V-52H14V-14H0" transform={`rotate(${a})`} key={a} fill="#fff8ec" stroke="#eab678" strokeWidth="2"/>)}</g>
        <circle r="7" fill="#f79756"/>
      </g>
      {[0,1].map(i => <g key={i} transform={i ? 'translate(400) scale(-1 1)' : ''}>
        <path d="M-8 130H127M-8 147H127" stroke="#ffe7af" strokeWidth="9"/>
        {[0,1,2,3,4,5].map(n => <path key={n} d="M-6 157v-38l6-6 6 6v38" transform={`translate(${n*23} ${n})`} fill="#fffbdf"/>)}
        <path d="M-5 123Q15 102 35 138Q52 114 68 146Q92 132 105 157Q123 153 135 166Q44 178-5 165" fill="#66bd66"/>
        <path d="M-4 146Q19 122 43 156Q62 135 81 164Q111 158 122 180Q24 191-4 172" fill="#8fdc62"/>
        {[0,1,2,3,4,5,6].map(n => <g key={n} transform={`translate(${n*17+5} ${(n%2)*16+131+n*5}) scale(${.53+n%3*.13})`}><Blossom color={colors[(n+i)%5]}/></g>)}
      </g>)}
    </svg>
    <svg className="grass" viewBox="0 0 400 216" preserveAspectRatio="none">
      {Array.from({length:32},(_,i) => <g key={i} transform={`translate(${(i*97)%400} ${(i*37)%206+8})`}>
        {i%3 ? <path d="M0 0l-6-7 7 4 4-9 1 12" fill={i%2?'#83c95c':'#e3f892'}/> : <g transform="scale(.4)"><Blossom color={colors[i%5]}/></g>}
      </g>)}
    </svg>
    <div className="flit"><Butterfly/></div><div className="flit second"><Butterfly/></div>
  </div>;
}
