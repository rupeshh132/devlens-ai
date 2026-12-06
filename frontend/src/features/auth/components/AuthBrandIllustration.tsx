import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

/**
 * Hand-crafted Figma-style cel-shaded vector cartoon illustration of two PrepLens
 * developers collaborating with an animated code scanner lens and floating status cards.
 */
export function AuthBrandIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative w-full select-none">
      {/* Floating Micro UI Badges (Framing the Vector Duo) */}
      <motion.div
        initial={false}
        animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="mb-2 flex items-center justify-between gap-2 px-1"
      >
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#102548]/90 backdrop-blur-md border border-white/15 px-3 py-2 shadow-lg">
          <div className="w-6 h-6 rounded-lg bg-emerald-400/15 border border-emerald-300/30 flex items-center justify-center text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8DB4C9] leading-none">
              GitHub Audit
            </p>
            <p className="text-xs font-extrabold text-white mt-0.5 leading-none">
              Score 96 / 100
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#102548]/90 backdrop-blur-md border border-white/15 px-3 py-2 shadow-lg">
          <div className="w-6 h-6 rounded-lg bg-brand-coral/20 border border-brand-coral/40 flex items-center justify-center text-brand-coral">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-coral leading-none">
              ATS Verified
            </p>
            <p className="text-xs font-extrabold text-white mt-0.5 leading-none">
              Java · React · AI
            </p>
          </div>
        </div>
      </motion.div>

      {/* Main Cel-Shaded Cartoon Duo Vector Scene */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 440 315"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full max-h-[268px] mx-auto drop-shadow-[0_18px_36px_rgba(8,18,38,0.45)]"
          role="img"
          aria-label="PrepLens animated cartoon developers inspecting code and career insights"
        >
          <defs>
            <radialGradient id="studioGlow" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#4A7B9D" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#1E3A6E" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#16325C" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="coralRimGlow" cx="72%" cy="35%" r="35%">
              <stop offset="0%" stopColor="#F06E5D" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F06E5D" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="codeScreenBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0C1B36" />
              <stop offset="100%" stopColor="#12284F" />
            </linearGradient>
            <linearGradient id="lensGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8DB4C9" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* Soft Studio Backdrops */}
          <circle cx="220" cy="148" r="142" fill="url(#studioGlow)" />
          <circle cx="255" cy="122" r="95" fill="url(#coralRimGlow)" />

          {/* Tiny Decorative Figma Vector Sparks */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { opacity: [0.45, 1, 0.45], scale: [0.95, 1.08, 0.95] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "72px 72px" }}
          >
            <path d="M72 64 L74.5 70 L80 72 L74.5 74 L72 80 L69.5 74 L64 72 L69.5 70 Z" fill="#F06E5D" />
          </motion.g>
          <motion.g
            animate={prefersReducedMotion ? undefined : { opacity: [0.5, 1, 0.5], scale: [1, 1.1, 1] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            style={{ transformOrigin: "372px 84px" }}
          >
            <circle cx="372" cy="84" r="4" fill="#8DB4C9" />
            <circle cx="384" cy="96" r="2.5" fill="#F06E5D" />
          </motion.g>

          {/* Floating Code Workspace Window (Background Center) */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <rect
              x="122"
              y="26"
              width="196"
              height="122"
              rx="16"
              fill="url(#codeScreenBg)"
              stroke="#4A7B9D"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
            {/* Top Bar */}
            <path d="M122 42 C122 33.2 129.2 26 138 26 H302 C310.8 26 318 33.2 318 42 V50 H122 V42 Z" fill="#173361" />
            <circle cx="138" cy="38" r="3.5" fill="#F06E5D" />
            <circle cx="149" cy="38" r="3.5" fill="#FBBF24" />
            <circle cx="160" cy="38" r="3.5" fill="#34D399" />
            <rect x="242" y="34" width="60" height="8" rx="4" fill="#234884" />

            {/* Stylized Code Blocks inside Screen */}
            <rect x="138" y="62" width="46" height="7" rx="3.5" fill="#F06E5D" />
            <rect x="190" y="62" width="64" height="7" rx="3.5" fill="#8DB4C9" fillOpacity="0.85" />
            <rect x="148" y="77" width="84" height="7" rx="3.5" fill="#4A7B9D" />
            <rect x="238" y="77" width="38" height="7" rx="3.5" fill="#34D399" fillOpacity="0.9" />
            <rect x="148" y="92" width="54" height="7" rx="3.5" fill="#E2E8F0" fillOpacity="0.8" />
            <rect x="208" y="92" width="76" height="7" rx="3.5" fill="#8DB4C9" fillOpacity="0.55" />
            <rect x="138" y="107" width="68" height="7" rx="3.5" fill="#F06E5D" fillOpacity="0.85" />
            <rect x="212" y="107" width="48" height="7" rx="3.5" fill="#34D399" fillOpacity="0.75" />
            <rect x="138" y="124" width="112" height="10" rx="5" fill="#1D3E73" />
            <rect x="142" y="127" width="72" height="4" rx="2" fill="#34D399" />

            {/* Animated PrepLens Magnifying Scanner Lens */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { x: [0, 18, -10, 0], y: [0, -6, 4, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <line x1="279" y1="112" x2="301" y2="134" stroke="#F06E5D" strokeWidth="7" strokeLinecap="round" />
              <circle cx="264" cy="97" r="22" fill="url(#lensGlass)" stroke="#FFFFFF" strokeWidth="3.5" />
              <circle cx="264" cy="97" r="18" stroke="#F06E5D" strokeWidth="1.5" strokeOpacity="0.65" />
              <path d="M253 89 C257 83, 265 81, 272 84" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.85" />
            </motion.g>
          </motion.g>

          {/* ─── LEFT MASCOT CHARACTER ("Dev" in Coral Hoodie & Headphones) ───────────────────── */}
          <g>
            {/* Torso / Coral Hoodie */}
            <path
              d="M66 266 C66 218, 90 198, 126 198 C162 198, 186 218, 186 266 Z"
              fill="#F06E5D"
            />
            {/* Cel-shaded hoodie fold */}
            <path
              d="M126 198 C162 198, 186 218, 186 266 H146 C148 232, 138 206, 126 198 Z"
              fill="#D95746"
              fillOpacity="0.55"
            />
            {/* Hoodie Collar & Strings */}
            <ellipse cx="126" cy="202" rx="22" ry="9" fill="#B94435" />
            <line x1="117" y1="208" x2="115" y2="232" stroke="#FDFCF8" strokeWidth="3" strokeLinecap="round" />
            <line x1="135" y1="208" x2="137" y2="232" stroke="#FDFCF8" strokeWidth="3" strokeLinecap="round" />
            {/* Neck */}
            <rect x="116" y="182" width="20" height="22" rx="9" fill="#EBB493" />

            {/* Animated Head + Headphones */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -3, 0], rotate: [0, 1.2, -0.8, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "126px 158px" }}
            >
              {/* Headphone Band */}
              <path
                d="M87 154 C87 115, 165 115, 165 154"
                stroke="#0F2140"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M93 144 C100 119, 152 119, 159 144"
                stroke="#8DB4C9"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />

              {/* Hair Back Shadow */}
              <circle cx="126" cy="146" r="37" fill="#101D36" />

              {/* Head / Face */}
              <rect x="92" y="122" width="68" height="66" rx="33" fill="#FAD2B4" />
              {/* Cel Shadow on Right Side of Face */}
              <path
                d="M138 124 C151 129, 160 141, 160 155 C160 173, 146 187, 128 188 C142 183, 150 170, 150 155 C150 140, 145 130, 138 124 Z"
                fill="#ECC0A0"
              />

              {/* Cute Stylized Front Hair Swoop */}
              <path
                d="M91 144 C94 116, 156 112, 161 144 C150 132, 136 130, 124 134 C112 138, 100 134, 91 144 Z"
                fill="#132342"
              />
              <path d="M108 124 C122 119, 138 120, 146 126" stroke="#3B5B91" strokeWidth="2.5" strokeLinecap="round" />

              {/* Expressive Blinking Eyes */}
              <motion.g
                animate={prefersReducedMotion ? undefined : { scaleY: [1, 1, 0.12, 1] }}
                transition={{ duration: 4, repeat: Infinity, times: [0, 0.92, 0.96, 1], ease: "easeInOut" }}
                style={{ transformOrigin: "126px 156px" }}
              >
                <ellipse cx="114" cy="156" rx="4.2" ry="5" fill="#101D36" />
                <circle cx="115.5" cy="154.2" r="1.5" fill="#FFFFFF" />
                <ellipse cx="139" cy="156" rx="4.2" ry="5" fill="#101D36" />
                <circle cx="140.5" cy="154.2" r="1.5" fill="#FFFFFF" />
              </motion.g>

              {/* Soft Eyebrows */}
              <path d="M108 147 Q114 144 120 147" stroke="#132342" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M133 147 Q139 144 145 147" stroke="#132342" strokeWidth="2.4" strokeLinecap="round" />

              {/* Rosy Cheeks & Friendly Smile */}
              <ellipse cx="105" cy="165" rx="5.5" ry="3" fill="#F06E5D" fillOpacity="0.32" />
              <ellipse cx="147" cy="165" rx="5.5" ry="3" fill="#F06E5D" fillOpacity="0.32" />
              <path d="M118 169 Q126 177 135 169" stroke="#9C4D3B" strokeWidth="2.8" strokeLinecap="round" fill="none" />

              {/* Over-Ear Headphone Cups */}
              <rect x="81" y="143" width="14" height="27" rx="7" fill="#16325C" stroke="#8DB4C9" strokeWidth="2" />
              <rect x="157" y="143" width="14" height="27" rx="7" fill="#16325C" stroke="#8DB4C9" strokeWidth="2" />
            </motion.g>

            {/* Cozy Waving / Typing Hands */}
            <motion.circle
              cx="88"
              cy="255"
              r="11"
              fill="#FAD2B4"
              animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            />
            <circle cx="164" cy="259" r="10.5" fill="#EBB493" />
          </g>

          {/* ─── RIGHT MASCOT CHARACTER ("Lens" with Round Glasses & Navy Sweater) ───────────── */}
          <g>
            {/* Torso / Deep Navy & Steel Blue Sweater */}
            <path
              d="M254 266 C254 218, 278 198, 314 198 C350 198, 374 218, 374 266 Z"
              fill="#274E8A"
            />
            <path
              d="M314 198 C350 198, 374 218, 374 266 H334 C336 232, 326 206, 314 198 Z"
              fill="#193563"
              fillOpacity="0.7"
            />
            {/* Cream/Sky Sweater Neck Trim */}
            <ellipse cx="314" cy="202" rx="22" ry="9" fill="#4A7B9D" />
            <rect x="304" y="182" width="20" height="22" rx="9" fill="#CE8E64" />

            {/* Animated Head + Glasses */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0], rotate: [0, -1.2, 0.8, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              style={{ transformOrigin: "314px 158px" }}
            >
              {/* Stylized Hair Puff & Silhouette */}
              <circle cx="340" cy="144" r="17" fill="#0E1A30" />
              <circle cx="314" cy="144" r="37" fill="#101D36" />

              {/* Head / Face */}
              <rect x="280" y="122" width="68" height="66" rx="33" fill="#E6AD84" />
              <path
                d="M326 124 C339 129, 348 141, 348 155 C348 173, 334 187, 316 188 C330 183, 338 170, 338 155 C338 140, 333 130, 326 124 Z"
                fill="#CF9268"
              />

              {/* Front Parted Hair */}
              <path
                d="M279 144 C282 115, 342 112, 349 142 C336 132, 320 130, 306 135 C295 139, 286 138, 279 144 Z"
                fill="#101D36"
              />
              <path d="M294 125 C308 119, 326 120, 336 127" stroke="#4A7B9D" strokeWidth="2.5" strokeLinecap="round" />

              {/* Blinking Eyes inside Round Glasses */}
              <motion.g
                animate={prefersReducedMotion ? undefined : { scaleY: [1, 1, 0.12, 1] }}
                transition={{ duration: 4.4, repeat: Infinity, times: [0, 0.9, 0.95, 1], ease: "easeInOut" }}
                style={{ transformOrigin: "314px 156px" }}
              >
                <ellipse cx="301" cy="156" rx="4" ry="4.8" fill="#101D36" />
                <circle cx="302.5" cy="154.2" r="1.4" fill="#FFFFFF" />
                <ellipse cx="326" cy="156" rx="4" ry="4.8" fill="#101D36" />
                <circle cx="327.5" cy="154.2" r="1.4" fill="#FFFFFF" />
              </motion.g>

              {/* Stylish Round PrepLens Glasses */}
              <circle cx="301" cy="156" r="11" stroke="#FDFCF8" strokeWidth="2.5" fill="#8DB4C9" fillOpacity="0.16" />
              <circle cx="326" cy="156" r="11" stroke="#FDFCF8" strokeWidth="2.5" fill="#8DB4C9" fillOpacity="0.16" />
              <line x1="312" y1="156" x2="315" y2="156" stroke="#FDFCF8" strokeWidth="2.5" />
              <path d="M295 151 L299 147" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M320 151 L324 147" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />

              {/* Happy Grin & Blush */}
              <ellipse cx="292" cy="166" rx="5" ry="2.8" fill="#F06E5D" fillOpacity="0.3" />
              <ellipse cx="335" cy="166" rx="5" ry="2.8" fill="#F06E5D" fillOpacity="0.3" />
              <path d="M306 170 Q314 177 322 170" stroke="#7E3B2B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </motion.g>

            {/* Pointing & Resting Hands */}
            <motion.circle
              cx="263"
              cy="228"
              r="10.5"
              fill="#E6AD84"
              animate={prefersReducedMotion ? undefined : { x: [0, -3, 0], y: [0, -4, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
            <circle cx="348" cy="259" r="10.5" fill="#CE8E64" />
          </g>

          {/* ─── STUDIO DESK & CUTE PROPS ─────────────────────────────────────────────────────── */}
          {/* Cute Coral Potted Plant (Far Left on Desk) */}
          <g>
            <path d="M52 246 C44 234, 48 224, 58 232 C58 220, 68 220, 66 234 C76 226, 80 236, 70 246 Z" fill="#34D399" />
            <path d="M50 245 H72 L68 266 H54 Z" fill="#F06E5D" />
            <rect x="48" y="243" width="26" height="5" rx="2.5" fill="#FF8474" />
          </g>

          {/* Sleek Laptop in Center-Left */}
          <g>
            <polygon points="102,226 160,226 168,266 94,266" fill="#E2E8F0" />
            <polygon points="105,229 157,229 164,263 98,263" fill="#CBD5E1" />
            {/* Glowing PrepLens Badge on Laptop Back */}
            <circle cx="131" cy="245" r="7" fill="#16325C" />
            <circle cx="130" cy="244" r="3" fill="#F06E5D" />
            <rect x="88" y="262" width="86" height="5" rx="2.5" fill="#94A3B8" />
          </g>

          {/* Cozy Coffee Mug + Rising Steam (Right on Desk) */}
          <g>
            <motion.path
              d="M366 236 C362 230, 370 226, 366 220"
              stroke="#FFFFFF"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0], opacity: [0.3, 0.85, 0.3] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.path
              d="M374 238 C370 232, 378 228, 374 222"
              stroke="#8DB4C9"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
              animate={prefersReducedMotion ? undefined : { y: [0, -6, 0], opacity: [0.25, 0.8, 0.25] }}
              transition={{ duration: 2.9, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            />
            <path d="M380 247 C387 247, 387 259, 380 259" stroke="#FDFCF8" strokeWidth="3" strokeLinecap="round" fill="none" />
            <rect x="357" y="242" width="24" height="24" rx="6" fill="#FDFCF8" />
            <rect x="357" y="249" width="24" height="5" fill="#F06E5D" />
          </g>

          {/* Main Desk Surface Bar */}
          <rect x="26" y="266" width="388" height="16" rx="8" fill="#0B1933" />
          <rect x="32" y="266" width="376" height="3" rx="1.5" fill="#4A7B9D" fillOpacity="0.55" />
          {/* Soft Floor Reflection */}
          <ellipse cx="220" cy="294" rx="166" ry="8" fill="#071124" fillOpacity="0.5" />
        </svg>
      </div>

      {/* Clean Editorial Brand Showcase Strip Under Mascots */}
      <div className="mt-2 rounded-2xl bg-[#102548]/80 border border-white/10 px-4 py-3 backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p className="font-serif text-base sm:text-lg text-white leading-tight">
            Ship Code That Gets <span className="text-brand-coral">Verified.</span>
          </p>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" /> OAuth 2.0
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-white/80">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">Repo Code Audits</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">12 Career Tracks</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">48h Admin Review</span>
        </div>
      </div>
    </div>
  );
}
