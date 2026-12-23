import { memo } from 'react';

/* A girl with long dark hair and round gold glasses, lounging against the trunk in a pink hoodie,
   blue jeans and white sneakers: one leg stretched out, the other knee up with her arm over it, her
   book face down on her lap, looking up at the lanterns. Drawn in a 480 × 400 box: she faces right,
   her back is at x ≈ 66 and she sits on y = 400.

   Built on a skeleton of a figure 620 units tall, about 7.75 heads (head = 80), leaning back 22°
   and turned slightly toward us, so every limb can be followed from joint to joint:
     hips (150, 364) · near knee (288, 292), ankle (412, 380) · far knee (266, 270), ankle (318, 380)
     near shoulder (90, 214), elbow (106, 324), wrist (197, 299) · far shoulder (136, 202),
     elbow (232, 228), wrist (322, 256)
   Limb widths: upper arm 30, forearm 22, thigh 46, calf 34 (clothes included).

   Same recipe as the branch and blossoms: an opaque flat underlayer, a grainy watercolor
   wash on top, then a thin ink outline with a second, slightly offset pencil line. */

const INK = '#33241b';
const HAIR = '#38261f';
const HAIR_LINE = '#190f0c';
const SHEEN = '#a07c66';
const PINK = '#edb9c3';
const RIB = '#e3aab5';
const FOLD = '#6b3a45'; // creases in the hoodie
const SEAM = '#1f3348'; // seams and creases in the jeans
const GOLD = '#b58a45';

/** One lock of hair: a curve from a to d that swells to about `w` in the middle and is pointed at both ends. */
const lock = (a: number[], b: number[], c: number[], d: number[], w: number) =>
  `M${a} C${b} ${c} ${d} C${c[0] + w} ${c[1] + w * 0.3} ${b[0] + w} ${b[1] + w * 0.3} ${a}Z`;

const SKIN = '#f8dfcb';

/** A finger: base point, direction and bend (degrees), length and width. It bends once at the middle
 *  joint, narrows toward the end and has a rounded tip. The base is left open, to run into the palm. */
function finger(x: number, y: number, dir: number, len: number, w: number, bend = 0) {
  const at = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const [ax, ay] = at(dir);
  const [bx, by] = at(dir + bend);
  const [mx, my] = [x + ax * len * 0.5, y + ay * len * 0.5];
  const [tx, ty] = [mx + bx * len * 0.5, my + by * len * 0.5];
  const n = (v: number) => v.toFixed(2);
  const [h, k] = [w / 2, w * 0.36]; // half widths at the base and near the tip
  const d = `M${n(x - ay * h)} ${n(y + ax * h)} Q${n(mx - ay * h)} ${n(my + ax * h)} ${n(tx - by * k)} ${n(ty + bx * k)} A${n(k)} ${n(k)} 0 0 0 ${n(tx + by * k)} ${n(ty - bx * k)} Q${n(mx + ay * h)} ${n(my - ax * h)} ${n(x + ay * h)} ${n(y - ax * h)}`;
  return { d, nail: { x: tx - bx * k * 0.35, y: ty - by * k * 0.35, rx: w * 0.3, ry: w * 0.2, rot: dir + bend }, joint: { x: mx, y: my, rot: dir + bend / 2, w: h } };
}
// near hand, wrist at the origin and fingers along +x, seen from the back with the thumb on top:
// palm and middle finger are about the same length, and the knuckles and tips both follow an arc
const NEAR_FINGERS = [
  finger(18.5, 7.2, 14, 15.5, 4.6, 8),
  finger(21.5, 3.4, 7, 20.5, 5.2, 7),
  finger(23, -1.4, 0, 22.5, 5.5, 6),
  finger(22, -6.2, -8, 20, 5.4, 7),
];
// far hand, hanging relaxed from the wrist and seen from the thumb side: the index finger is
// straightest and each finger behind it curls a little more
const FAR_FINGERS = [
  finger(22, 5.2, 48, 19, 5.4, 36),
  finger(24, 3.4, 40, 24, 6, 32),
  finger(25, 1, 31, 28, 6.4, 28),
  finger(25.5, -2.2, 20, 28, 6.6, 24),
];
const FAR_HAND_THUMB = finger(11, 4.2, 58, 22, 6.8, -16);
const NEAR_THUMB = finger(8, -7, -44, 18, 6.2, 22);

// long hair: falling behind her back, the part that crosses the hood, and the far side
const HAIR_BACK =
  'M76 130 C68 150 67 176 64 202 C61 226 57 246 56 270 C55 290 57 308 50 328 C60 321 67 311 70 299 C71 312 69 324 65 337 C77 327 85 311 89 292 C97 268 104 230 108 190 L104 150Z';
const HAIR_OVER =
  'M76 130 C68 150 67 176 64 202 C67 212 71 218 77 220 C79 208 84 197 91 188 C97 180 100 172 101 160Z';
const HAIR_FAR = 'M134 138 C147 148 151 168 153 186 C156 204 164 218 161 240 C150 233 142 214 137 196Z';

// the hoodie: body and near sleeve are one piece of cloth, so only their outer edges are inked
const TORSO =
  'M98 199 C86 203 78 215 79 234 C81 264 93 300 107 340 C128 342 154 336 173 322 C169 308 165 294 163 278 C163 260 159 243 152 227 C146 212 137 201 124 193 C116 201 107 202 98 199Z';
const TORSO_LINE = 'M107 340 C128 342 154 336 173 322 C169 308 165 294 163 278 C163 260 159 243 152 227 C148 217 143 209 136 202';
const SLEEVE =
  'M98 199 C84 202 76 214 77 232 C79 262 86 297 95 321 C99 334 108 338 120 335 C144 329 168 320 188.5 312.5 C189 306 187 299 183 293.5 C164 297 144 303 127 309 C119 303 113 278 109 254 C107 236 109 216 104 205 C102 201 100 199 98 199Z';
const SLEEVE_LINE =
  'M94 200 C82 204 76 215 77 232 C79 262 86 297 95 321 C99 334 108 338 120 335 C144 329 168 320 188.5 312.5 C189 306 187 299 183 293.5 C164 297 144 303 127 309 C119 303 113 278 109 254 C108.4 247 108.3 240 108.4 233';
const CUFF = 'M183 293.5 C187 299 189 306 188.5 312.5 L200 308 C201 301 199.5 294 196 289.5Z';
const HEM = 'M106 336 C128 340 153 334 172 319 C176 325 178 332 177 338 C156 352 132 357 112 354 C108 348 106 342 106 336Z';
const HOOD = 'M88 175 C76 179 72 194 82 204 C96 214 115 224 130 230 C138 232 142 226 139 220 C126 212 115 201 109 187 C105 177 97 172 88 175Z';
const HOOD_FAR = 'M120 177 C133 172 147 184 152 201 C153 213 145 224 136 226 C131 225 132 218 132 213 C131 203 127 194 121 188Z';
const FAR_SLEEVE =
  'M124 195 C142 190 164 197 186 204 C204 209 220 212 236 216 C258 221 282 230 304 239.5 C306 245 305 251 301.5 256.5 C280 254 258 249 238 242 C212 238 180 231 146 226Z';
const FAR_CUFF = 'M303.5 239.5 C306 245 305 251 301.5 256.5 L312.5 259.5 C315.5 254 316 248 315 243.5Z';

// slim blue jeans: the near leg stretched out along the ground, the far one bent with the knee up
const LEG =
  'M112 346 C104 360 102 382 114 392 C128 400 152 399 172 390 C196 378 216 360 232 348 C252 336 270 324 286 313 C298 322 308 330 318 337 C346 356 374 374 402 393 C411 388 418 378 421 367 C392 346 358 322 330 299 C318 287 304 274 290 272 C278 271 262 280 248 287 C222 300 198 315 176 328 C156 340 134 348 112 346Z';
const LEG_FAR =
  'M190 330 C206 308 226 280 246 258 C258 246 276 247 284 260 C298 288 318 330 334 368 C326 377 314 383 302 385 C294 360 282 336 270 316 L230 336Z';

// head, drawn upright around its own centre and then tipped back
const FACE =
  'M-20 -18 C-16 -50 30 -56 39 -20 C40 -10 37.5 -4 39 3 C40.6 12 38 22 32.5 30 C27 37.5 21.5 43 16 43 C6 42 -7 33 -13 20Z';
const HAIR_NEAR =
  'M19 -57 C2 -66 -32 -61 -45 -34 C-55 -12 -52 14 -51 40 L-30 57 C-19 49 -12 38 -11 26 C-11 19 -11 13 -10 7 C-8 -12 4 -28 17 -39Z';
const HAIR_NEAR_LINE = 'M-51 32 C-52 10 -55 -12 -45 -34 C-32 -61 2 -66 19 -57 L17 -39 C4 -28 -8 -12 -10 7 C-12 18 -11 33 -19 48';
const HAIR_TOP_FAR =
  'M17 -57 C32 -60 46 -42 47 -21 C48 -5 46 9 44 22 C43 34 44 42 47 52 C40 46 37 36 38 27 C40.5 13 40 2 38 -9 C35 -22 27 -33 17 -39Z';

/** One painted piece. `edge` is what gets inked, when that is not the whole outline. */
function Shape({ d, fill, wash, line = INK, edge = d }: { d: string; fill: string; wash?: string; line?: string; edge?: string }) {
  return (
    <>
      <path d={d} fill={fill} />
      {wash && <path d={d} fill={wash} filter="url(#girlWash)" />}
      <g fill="none" stroke={line} strokeLinejoin="round" strokeLinecap="round">
        <path d={edge} strokeWidth={1.3} strokeOpacity={0.72} />
        <path d={edge} strokeWidth={0.8} strokeOpacity={0.22} transform="translate(1.3 1)" />
      </g>
    </>
  );
}

/** White sneaker from the side: heel at the origin, toe along +x, sole on y = 0. */
function Sneaker() {
  return (
    <>
      <Shape d="M2 -6 C0 -18 2 -28 6 -34 C13 -37 21 -37 27 -34 C32 -27 42 -21 54 -17 C66 -14 73 -11 74 -5Z" fill="#fbf7ef" />
      <path d="M2 -7 C1 -14 2 -22 4 -28 C10 -20 26 -12 74 -7 L74 -5 L2 -5Z" fill="#a9a6a8" fillOpacity={0.35} />
      <path d="M3 -8 C2 -16 3 -24 5.5 -31 C10 -29 12 -22 12 -8Z" fill={PINK} stroke={INK} strokeWidth={0.8} strokeOpacity={0.45} />
      <path d="M56 -16 C52 -13 51 -10 52 -6 M22 -33 C22 -24 28 -15 40 -9" stroke={INK} strokeWidth={0.9} strokeOpacity={0.4} fill="none" />
      <path d="M27 -29 L34 -20 M32 -25 L39 -16.5 M38 -21.5 L45 -13.5" stroke={INK} strokeWidth={1} strokeOpacity={0.4} fill="none" />
      <Shape d="M0 -7 C22 -5 50 -5 75 -7 C78 -4 77 0 73 1 L5 1 C0 0 -1 -4 0 -7Z" fill="#fffdf8" />
      <path d="M3 -2.5 L74 -2.5" stroke={INK} strokeWidth={0.8} strokeOpacity={0.3} />
    </>
  );
}

function Girl() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <filter id="girlWash" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2" seed="11" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 0.4" result="grainA" />
          <feComposite in="SourceGraphic" in2="grainA" operator="in" />
        </filter>
        <filter id="girlSoft" colorInterpolationFilters="sRGB" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        {/* in page units, so the body and sleeve of the hoodie are shaded as one */}
        <linearGradient id="girlPink" gradientUnits="userSpaceOnUse" x1="74" y1="300" x2="176" y2="220">
          <stop offset="0" stopColor="#c48593" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#dba0ac" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f6d3d6" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="girlJeans" x1="0.7" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#92b0ca" />
          <stop offset="0.5" stopColor="#6586a6" />
          <stop offset="1" stopColor="#48658a" />
        </linearGradient>
        <linearGradient id="girlJeansFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#587898" />
          <stop offset="1" stopColor="#3f5a78" />
        </linearGradient>
        <clipPath id="girlLegClip"><path d={LEG} /></clipPath>
        <clipPath id="girlLegFarClip"><path d={LEG_FAR} /></clipPath>
        <clipPath id="girlTorsoClip"><path d={TORSO} /></clipPath>
        <clipPath id="girlSleeveClip"><path d={SLEEVE} /></clipPath>
        <clipPath id="girlFarSleeveClip"><path d={FAR_SLEEVE} /></clipPath>
        <clipPath id="girlHemClip"><path d={HEM} /></clipPath>
        <clipPath id="girlHoodClip"><path d={HOOD} /></clipPath>
        <clipPath id="girlFaceClip"><path d={FACE} /></clipPath>
      </defs>

      {/* hair down her back, between her and the trunk */}
      <Shape d={HAIR_BACK} fill={HAIR} line={HAIR_LINE} />
      {[lock([60, 246], [54, 280], [62, 308], [43, 334], 8), lock([66, 262], [58, 292], [66, 318], [48, 346], 9), lock([78, 262], [74, 296], [84, 322], [68, 350], 9)].map((d) => (
        <path key={d} d={d} fill={HAIR} stroke={HAIR_LINE} strokeWidth={0.8} strokeOpacity={0.5} />
      ))}
      <path d={lock([72, 190], [70, 226], [62, 262], [62, 306], 3) + lock([80, 214], [79, 246], [74, 280], [74, 322], 3)} fill={SHEEN} fillOpacity={0.45} filter="url(#girlWash)" />

      {/* far leg, knee up and foot flat on the ground */}
      <g transform="translate(297 399) scale(0.9)"><Sneaker /></g>
      <Shape d={LEG_FAR} fill="#587694" wash="url(#girlJeansFar)" />
      <g clipPath="url(#girlLegFarClip)" fill="none">
        <path d="M236 246 C262 250 284 256 304 264 L304 278 C280 268 256 262 232 262Z" fill="#223a54" fillOpacity={0.4} filter="url(#girlSoft)" />
        <path d="M268 262 C286 294 304 330 318 372" stroke="#dbe8f0" strokeOpacity={0.24} strokeWidth={7} filter="url(#girlSoft)" />
        <path d="M297 375 C309 373 321 367 329 358 L340 368 L302 392Z" fill="#a9c0d4" stroke={SEAM} strokeWidth={1} strokeOpacity={0.5} />
        <path d="M272 300 C275 292 280 287 287 285 M268 294 C269 286 273 281 279 277" stroke={SEAM} strokeWidth={1} strokeOpacity={0.45} />
      </g>

      {/* far arm, resting over the raised knee with the hand hanging loose */}
      <path d="M310 244 L325 248.5 L319 263.5 L308 258.5Z" fill={SKIN} stroke={INK} strokeWidth={1.3} strokeOpacity={0.72} />
      <g transform="translate(322 256) rotate(28)">
        {FAR_FINGERS.map((q) => (
          <path key={q.d} d={q.d} fill={SKIN} stroke={INK} strokeWidth={1.1} strokeOpacity={0.7} />
        ))}
        {/* back of the hand, running on from the wrist into the index finger */}
        <path d="M-8 -5.8 L-3 -7.7 C5 -8.6 15 -8.6 24 -6.6 C28 -5 29.5 -2 28 1.4 C26 6 20 8.6 13 8.6 C8 8.6 3 8.2 -2 7.4 L-8 5Z" fill={SKIN} />
        <path d="M-1 -8.2 C6 -8.9 16 -8.6 26.6 -5 M1.4 8.2 C4 8.4 6 8.5 8 8.4" stroke={INK} strokeWidth={1.3} strokeOpacity={0.72} fill="none" />
        <path d={FAR_HAND_THUMB.d} fill={SKIN} stroke={INK} strokeWidth={1.1} strokeOpacity={0.7} />
        <path d="M2 1 L10 -3 L17 1.6 L12.5 7.6 L4 7Z" fill={SKIN} />
      </g>
      <Shape d={FAR_CUFF} fill="#dfa6b2" />
      <path d="M305 243.5 L315.5 247 M305 248 L315 251.5 M303.5 252.5 L314 256" stroke={FOLD} strokeWidth={0.7} strokeOpacity={0.45} fill="none" />
      <Shape d={FAR_SLEEVE} fill="#e3aeb9" wash="url(#girlPink)" />
      <g clipPath="url(#girlFarSleeveClip)" fill="none">
        <path d="M140 218 C186 228 232 236 304 252 L300 266 L140 238Z" fill="#9c5a69" fillOpacity={0.24} />
        <path d="M222 213 C228 220 230 229 227 238 M232 215.5 C239 221 242 229 241 237 M218 238 C223 232 229 229 236 227 M292 236 C294 242 293 249 290 254 M164 199 C174 202 181 207 185 213" stroke={FOLD} strokeOpacity={0.38} strokeWidth={1} />
      </g>

      {/* far-side hair, over the far shoulder */}
      <Shape d={HAIR_FAR} fill={HAIR} line={HAIR_LINE} />
      <path d={lock([147, 160], [148, 184], [156, 208], [157, 230], -3)} fill={SHEEN} fillOpacity={0.45} filter="url(#girlWash)" />

      {/* neck, and the far side of the hood standing up behind it */}
      <Shape d={HOOD_FAR} fill="#d99fab" wash="url(#girlPink)" />
      <path d="M128 181 C139 185 145 197 145 212" stroke={FOLD} strokeWidth={1} strokeOpacity={0.45} fill="none" />
      <path d="M97 158 C100 172 99 184 97 194 C106 210 118 218 134 222 C133 209 129 198 123 190 C120 184 121 176 125 166Z" fill="#f3d0b8" />
      <path d="M96 166 C106 182 117 186 124 180 L127 164 L97 154Z" fill="#c98f77" fillOpacity={0.5} />
      <path d="M122.5 176 C121 183 121.5 187 123.5 190 M112 203 C117 205 121 205 125 203" stroke={INK} strokeWidth={1} strokeOpacity={0.45} fill="none" />

      {/* body of the hoodie */}
      <Shape d={TORSO} edge={TORSO_LINE} fill={PINK} wash="url(#girlPink)" />
      <g clipPath="url(#girlTorsoClip)" fill="none">
        <path d="M154 226 C156 262 154 300 146 344 L186 336 L176 226Z" fill="#9c5a69" fillOpacity={0.2} />
        <path d="M108 230 C112 262 120 296 134 318 L108 330Z" fill="#9c5a69" fillOpacity={0.22} filter="url(#girlSoft)" />
        <path d="M131 312 C132 298 135 288 141 280 L163 274" stroke={FOLD} strokeOpacity={0.5} strokeWidth={1.1} />
        <path d="M133.5 312 C134.5 299 137.5 290 143 283 L163 277.5" stroke={FOLD} strokeOpacity={0.3} strokeWidth={0.7} strokeDasharray="2.5 1.8" />
        <path d="M111 244 C119 250 127 252 135 250 M112 256 C118 261 125 263 131 262 M161 262 C157 268 152 271 146 273 M150 330 C152 324 156 319 161 316 M138 335 C139 329 142 324 146 321" stroke={FOLD} strokeOpacity={0.36} strokeWidth={1} />
      </g>

      {/* near leg in slim jeans with a turned-up cuff, stretched out along the ground */}
      <g transform="translate(424 399) rotate(-54) scale(0.94)"><Sneaker /></g>
      <Shape d={LEG} fill="#7596b5" wash="url(#girlJeans)" />
      <g clipPath="url(#girlLegClip)">
        <path d="M98 386 C140 388 180 372 214 346 C240 328 266 314 288 300 C320 326 362 356 406 382 L396 400 L286 324 C244 350 206 392 166 406 L98 406Z" fill="#223a54" fillOpacity={0.36} filter="url(#girlSoft)" />
        <path d="M184 334 C222 312 258 294 288 283 C312 296 356 334 410 370" stroke="#dbe8f0" strokeOpacity={0.42} strokeWidth={7} fill="none" filter="url(#girlSoft)" />
        <g fill="none" stroke={SEAM} strokeWidth={1} strokeOpacity={0.46}>
          <path d="M176 332 C164 350 148 362 128 368 M186 338 C177 354 163 366 146 372" />
          <path d="M285 311 C283 303 285 297 290 292 M279 314 C275 306 276 299 281 292 M293 316 C295 309 300 305 307 303" />
          <path d="M282 279 C289 278 296 280 301 285" strokeOpacity={0.35} />
          <path d="M118 382 C172 378 224 330 286 297 C322 324 364 356 402 380" strokeOpacity={0.28} />
        </g>
        <path d="M391 386 C400 379 407 369 410 358 L426 364 L404 398Z" fill="#b3c8da" stroke={SEAM} strokeWidth={1} strokeOpacity={0.55} />
      </g>

      {/* ribbed hem, sitting on her hips */}
      <Shape d={HEM} fill={RIB} wash="url(#girlPink)" />
      <g clipPath="url(#girlHemClip)">
        {Array.from({ length: 15 }, (_, i) => (
          <path key={i} d={`M${108 + i * 4.6} 316 l${3 + i * 0.35} 44`} stroke={FOLD} strokeWidth={0.75} strokeOpacity={0.32} />
        ))}
      </g>

      {/* her book, set face down on her lap to keep the page */}
      <path d="M212 316 L262 290 L270 300 L222 332Z" fill="#223a54" fillOpacity={0.4} filter="url(#girlSoft)" />
      <g transform="translate(238 297) rotate(-12) scale(0.8) translate(-235 -308)">
      <Shape d="M196 298 L188 326 L206 339Z" fill="#f4e8d0" />
      <Shape d="M196 298 C218 290 242 283 264 279 C269 291 274 304 278 317 C254 323 230 331 206 339 C202 325 199 311 196 298Z" fill="#b5392f" />
      <path d="M204 303 C222 296 242 291 260 287 C264 296 267 304 270 312 C250 317 230 323 211 330 C208 321 206 312 204 303Z" fill="none" stroke="#d9b877" strokeWidth={1.1} strokeOpacity={0.75} />
      <path d="M207.5 341.5 C231 333.5 255 325.5 279 319.5" stroke="#f8efdc" strokeWidth={2.2} fill="none" />
      </g>

      {/* near hand resting on it, then the cuff and sleeve */}
      <path d="M180 297 L196 291 C200 293 202 300 200 305 L184 311Z" fill={SKIN} stroke={INK} strokeWidth={1.3} strokeOpacity={0.72} />
      <g transform="translate(198 298) rotate(-14) scale(1.04)">
        {NEAR_FINGERS.map((q) => (
          <g key={q.d}>
            <path d={q.d} fill={SKIN} stroke={INK} strokeWidth={1.1} strokeOpacity={0.72} />
            <ellipse cx={q.nail.x} cy={q.nail.y} rx={q.nail.rx} ry={q.nail.ry} transform={`rotate(${q.nail.rot} ${q.nail.x} ${q.nail.y})`} fill="#f3bdb4" />
            <path d="M0 -1.1 Q0.7 0 0 1.1" transform={`translate(${q.joint.x} ${q.joint.y}) rotate(${q.joint.rot})`} stroke={INK} strokeWidth={0.8} strokeOpacity={0.4} fill="none" />
          </g>
        ))}
        <path d={NEAR_THUMB.d} fill={SKIN} stroke={INK} strokeWidth={1.1} strokeOpacity={0.72} />
        {/* back of the hand: laid over the finger and thumb roots, outlined only along its two sides */}
        <path d="M-8 3 L-4.5 8.2 C0 8.8 7 9.9 13 10 C17 10.4 20 9.8 21 8 C24 5 25.5 1 25 -3 C25 -7 23 -9.4 20 -9.2 C16 -9.6 13 -9.4 11 -8.6 L6 -9 C5 -8.6 3.6 -7.9 2.4 -7.4 L-4 -5Z" fill={SKIN} />
        <path d="M-4 7.9 C1 8.9 9 10 17 9.8 M22.5 -9.2 C19 -9.6 15.5 -9.6 12.4 -7.6 M5.9 -9.2 C4.8 -8.4 3.4 -7.6 1.6 -6.9" stroke={INK} strokeWidth={1.1} strokeOpacity={0.72} fill="none" />
        <path d="M-4.5 8.2 C2 9 12 9.9 19 8.6 C13 6 3 2.6 -8 3Z" fill="#dda68b" fillOpacity={0.36} />
        <path d="M21 5.6 q1.4 -0.8 1.2 -2.2 M23 0.8 q1.4 -0.8 1.1 -2.2 M22.6 -4.2 q1.2 -0.8 0.9 -2" stroke={INK} strokeWidth={0.8} strokeOpacity={0.35} fill="none" />
      </g>
      <Shape d={CUFF} fill={RIB} />
      <path d="M186 297 L197.5 293 M188 302 L199.5 298 M188.5 307 L200 303" stroke={FOLD} strokeWidth={0.7} strokeOpacity={0.45} fill="none" />
      <Shape d={SLEEVE} edge={SLEEVE_LINE} fill={PINK} wash="url(#girlPink)" />
      <g clipPath="url(#girlSleeveClip)" fill="none">
        <path d="M74 286 C90 322 118 324 190 302 L192 330 L84 346Z" fill="#9c5a69" fillOpacity={0.22} />
        <path d="M127 309 C119 310 112 314 107 319 M123 304 C115 303 107 305 101 310 M93 310 C96 317 101 321 108 323 M174 296.5 C177 302 177.5 309 176 316" stroke={FOLD} strokeOpacity={0.4} strokeWidth={1} />
        <path d="M100 201 C107 210 109.5 221 108.4 233" stroke={FOLD} strokeOpacity={0.4} strokeWidth={1} />
      </g>

      {/* head, tipped back to look up */}
      <g transform="translate(110 150) rotate(-20) scale(0.74)">
        <path d={FACE} fill="#f9e1ce" />
        <g clipPath="url(#girlFaceClip)">
          <path d="M-22 -40 L18 -58 L46 -40 L44 -6 C40 -28 30 -42 19 -48 C6 -36 -2 -18 -4 4 C-5 18 -4 28 2 40 L-24 34Z" fill="#dda68b" fillOpacity={0.4} />
          <ellipse cx={10} cy={21} rx={8} ry={4.4} fill="#e58f8a" fillOpacity={0.5} filter="url(#girlWash)" />
          <ellipse cx={35} cy={19.5} rx={4.5} ry={3.8} fill="#e58f8a" fillOpacity={0.45} filter="url(#girlWash)" />
        </g>
        <path d="M38 -13 C38 -6 38 -1 39 3 C40.6 12 38 22 32.5 30 C27 37.5 21.5 43 16 43 C8 42 -2 36 -8 28" stroke={INK} strokeWidth={1.4} strokeOpacity={0.75} fill="none" />
        <circle cx={9} cy={-17.5} r={1.15} fill="#6b4636" />

        {/* eyes */}
        <path d="M5 7.5 C7.5 1 17 -0.5 21 5.5 C20.5 11.5 17.5 14.2 13 14.2 C9 14.2 6.4 11.5 5 7.5Z" fill="#fffaf2" />
        <ellipse cx={14.4} cy={7} rx={4.8} ry={6.6} fill="#4a2c20" />
        <ellipse cx={14.8} cy={10} rx={3.1} ry={2.9} fill="#9a6340" />
        <ellipse cx={14.8} cy={6.2} rx={2.2} ry={3} fill="#1d110d" />
        <circle cx={16.6} cy={4} r={1.6} fill="#fff" />
        <circle cx={12.6} cy={10.4} r={0.8} fill="#fff" fillOpacity={0.85} />
        <path d="M3 8.5 C6 0 16.5 -2.6 21.8 5.4 C16.5 0.6 8 1.8 3 8.5Z M3.6 7 L0.6 5.2" fill="#1d110d" stroke="#1d110d" strokeWidth={1.1} />
        <path d="M30 5.2 C32 0 36.6 0 38.2 4.4 C38 10.4 36.6 13.4 34 13.4 C31.6 13.4 30.2 9.6 30 5.2Z" fill="#fffaf2" />
        <ellipse cx={34.7} cy={6.7} rx={2.9} ry={6} fill="#4a2c20" />
        <ellipse cx={34.9} cy={6} rx={1.6} ry={2.8} fill="#1d110d" />
        <circle cx={35.8} cy={3.9} r={1.2} fill="#fff" />
        <path d="M29 6 C31 -1.6 36.4 -2.4 39 3.4 C36 0.6 32.4 1 29 6Z" fill="#1d110d" stroke="#1d110d" strokeWidth={0.9} />
        {/* brows, nose, smile */}
        <path d="M4 -8.5 C9 -12 15 -12 20 -9.6 M30 -9.6 C33 -11.6 35.6 -11 37.4 -9" stroke={HAIR} strokeWidth={1.5} strokeOpacity={0.8} fill="none" />
        <path d="M29.5 17.6 C31 19 31 20 29.4 20.6" stroke="#9a5f49" strokeWidth={1.2} fill="none" />
        <path d="M18.5 28 C21.5 31.6 26.6 31.6 30.2 27.6" stroke="#9c4a42" strokeWidth={1.5} fill="none" />
        <path d="M22.4 34 C24 34.8 25.8 34.8 27.2 34" stroke="#d98f86" strokeWidth={1.3} strokeOpacity={0.7} fill="none" />

        {/* round wire glasses */}
        <g fill="none" stroke={GOLD}>
          <circle cx={12.6} cy={8.4} r={12} fill="#fff" fillOpacity={0.12} strokeWidth={1.4} />
          <ellipse cx={35} cy={7.6} rx={7.4} ry={11.4} fill="#fff" fillOpacity={0.12} strokeWidth={1.3} />
          <path d="M24.4 6.6 C25.4 4.4 27 4.4 27.8 6.2 M0.8 6 L-12 3" strokeWidth={1.6} />
          <path d="M5 1.6 C6.6 -0.4 8.6 -1.6 11 -2" stroke="#fff" strokeWidth={1.1} strokeOpacity={0.8} />
        </g>

        {/* long hair parted in the middle */}
        <path d={HAIR_TOP_FAR} fill={HAIR} stroke={HAIR_LINE} strokeWidth={1.3} strokeOpacity={0.7} />
        <path d={HAIR_NEAR} fill={HAIR} />
        <path d={HAIR_NEAR_LINE} fill="none" stroke={HAIR_LINE} strokeWidth={1.4} strokeOpacity={0.7} />
        <path d={lock([16, -41], [4, -30], [-4, -12], [-5, 16], 3) + lock([18, -41], [29, -33], [36, -18], [37, 0], -2.4)} fill={HAIR} />
        <g fill="none" stroke={HAIR_LINE} strokeWidth={1} strokeOpacity={0.55}>
          <path d="M16 -56 C-4 -46 -18 -22 -20 6 C-21 24 -18 38 -19 50" />
          <path d="M12 -58 C-14 -52 -30 -26 -32 4 C-33 22 -30 36 -31 46" />
          <path d="M8 -60 C-22 -56 -40 -30 -42 0 C-43 16 -41 28 -41 40" />
          <path d="M20 -53 C32 -46 41 -30 42 -12" />
          <path d="M18 -48 C2 -38 -12 -18 -14 8 C-15 20 -15 28 -17 38" />
        </g>
        {/* light catching the crown */}
        <path d={lock([-42, -20], [-30, -46], [-10, -50], [4, -48], 4) + lock([-36, -8], [-28, -28], [-16, -38], [-6, -40], 2.5) + lock([28, -47], [36, -40], [40, -30], [42, -20], 2)} fill={SHEEN} fillOpacity={0.6} filter="url(#girlWash)" />
      </g>

      {/* near side of the hood, lying on her shoulder, with its drawstrings */}
      <Shape d={HOOD} fill={PINK} wash="url(#girlPink)" />
      <g clipPath="url(#girlHoodClip)">
        <path d="M72 194 C86 210 108 222 142 230 L136 238 L70 214Z" fill="#9c5a69" fillOpacity={0.28} />
        <path d="M94 178 C99 194 114 210 131 220 M87 182 C92 198 106 211 122 220" stroke={FOLD} strokeWidth={1} strokeOpacity={0.4} fill="none" />
      </g>
      <g fill="none">
        <path d="M128 228 C126 238 129 247 127 258 M136.5 227 C140 237 139 246 142 255" stroke={FOLD} strokeWidth={2.8} strokeOpacity={0.6} />
        <path d="M128 228 C126 238 129 247 127 258 M136.5 227 C140 237 139 246 142 255" stroke="#fdf3ea" strokeWidth={1.6} />
      </g>

      {/* hair falling over the back of the hood */}
      <path d={HAIR_OVER} fill={HAIR} />
      <path d="M71 143 C68 158 66 182 64 202 M77 220 C79 208 84 197 91 188 C97 180 100 172 101 164" stroke={HAIR_LINE} strokeWidth={1.2} strokeOpacity={0.6} fill="none" />
      <path d="M76 160 C74 178 72 192 69 210 M86 166 C83 182 77 198 74 214" stroke={HAIR_LINE} strokeWidth={0.9} strokeOpacity={0.5} fill="none" />
      <path d={lock([80, 158], [79, 178], [74, 198], [71, 218], 2.5)} fill={SHEEN} fillOpacity={0.45} filter="url(#girlWash)" />

      {/* a petal caught in her hair, and a few loose strands */}
      <path d="M0 0 C2 -5 10 -5 13 -1.4 L11 0 L13 1.4 C10 4.6 2 4 0 0Z" transform="translate(72 188) rotate(48) scale(0.8)" fill="#f8d3d9" stroke="#7d4b4f" strokeWidth={0.9} strokeOpacity={0.6} />
      <path d="M68 176 C62 206 58 236 46 262 M66 200 C60 236 58 268 48 300" stroke={HAIR} strokeWidth={0.8} strokeOpacity={0.7} fill="none" />
    </g>
  );
}

export default memo(Girl);
