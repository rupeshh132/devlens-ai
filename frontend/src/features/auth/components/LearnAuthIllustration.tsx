import { motion, useReducedMotion } from "framer-motion";
import { Flame, Sparkles, Trophy } from "lucide-react";

/**
 * Distinct Hero-Scholar vector illustration for PrepLens Learn (Class 9-12, JEE, NEET):
 * an energetic cartoon scholar atop an open NCERT book stack surrounded by orbiting
 * Physics, Chemistry, Streak, and Trophy elements—visually unique from the Dev panel.
 */
export function LearnAuthIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative w-full select-none">
      {/* Top Floating Achievement Bar */}
      <motion.div
        initial={false}
        animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="mb-1 flex items-center justify-between gap-2 px-1"
      >
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#0F2445]/90 backdrop-blur-md border border-white/15 px-3 py-1.5 shadow-lg">
          <div className="w-6 h-6 rounded-lg bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300">
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 leading-none">
              Topper Awards
            </p>
            <p className="text-xs font-extrabold text-white mt-0.5 leading-none">
              ₹2,100 Monthly Prize
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#0F2445]/90 backdrop-blur-md border border-white/15 px-3 py-1.5 shadow-lg">
          <div className="w-6 h-6 rounded-lg bg-brand-coral/20 border border-brand-coral/40 flex items-center justify-center text-brand-coral">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8DB4C9] leading-none">
              Smart PYQs
            </p>
            <p className="text-xs font-extrabold text-white mt-0.5 leading-none">
              Boards · NEET · JEE
            </p>
          </div>
        </div>
      </motion.div>

      {/* Main Hero Scholar + Orbiting Subject Scene */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 440 292"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full max-h-[268px] mx-auto drop-shadow-[0_18px_36px_rgba(8,18,38,0.45)]"
          role="img"
          aria-label="PrepLens Learn cartoon scholar atop books surrounded by Physics, Chemistry, and Trophy icons"
        >
          <defs>
            <radialGradient id="scholarCenterGlow" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#8DB4C9" stopOpacity="0.32" />
              <stop offset="60%" stopColor="#2A5899" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#16325C" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="scholarWarmGlow" cx="38%" cy="32%" r="36%">
              <stop offset="0%" stopColor="#F06E5D" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F06E5D" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="scholarLensGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#8DB4C9" stopOpacity="0.14" />
            </linearGradient>
          </defs>

          {/* Warm Atmospheric Halo & Dashed Subject Orbit Ring */}
          <circle cx="220" cy="144" r="134" fill="url(#scholarCenterGlow)" />
          <circle cx="195" cy="110" r="88" fill="url(#scholarWarmGlow)" />
          <ellipse
            cx="220"
            cy="142"
            rx="168"
            ry="88"
            stroke="#8DB4C9"
            strokeOpacity="0.24"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />

          {/* ─── ORBIT 1 (Top-Left): Animated Physics Atom ─────────────────────────────────── */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <rect x="26" y="34" width="68" height="68" rx="20" fill="#102548" stroke="#8DB4C9" strokeOpacity="0.35" strokeWidth="1.5" />
            <motion.g
              animate={prefersReducedMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "60px 68px" }}
            >
              <ellipse cx="60" cy="68" rx="21" ry="8.5" stroke="#8DB4C9" strokeWidth="2.2" transform="rotate(30 60 68)" />
              <ellipse cx="60" cy="68" rx="21" ry="8.5" stroke="#34D399" strokeWidth="2.2" transform="rotate(-30 60 68)" />
              <ellipse cx="60" cy="68" rx="21" ry="8.5" stroke="#FDFCF8" strokeOpacity="0.55" strokeWidth="1.8" transform="rotate(90 60 68)" />
            </motion.g>
            <circle cx="60" cy="68" r="5.5" fill="#F06E5D" />
          </motion.g>

          {/* ─── ORBIT 2 (Top-Right): Bubbling Chemistry Flask ───────────────────────────────── */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
            transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          >
            <rect x="346" y="34" width="68" height="68" rx="20" fill="#102548" stroke="#8DB4C9" strokeOpacity="0.35" strokeWidth="1.5" />
            {/* Flask Glass Silhouette */}
            <path
              d="M373 48 H387 V59 L397 79 C398.5 82, 396.3 86, 392.8 86 H367.2 C363.7 86, 361.5 82, 363 79 L373 59 Z"
              fill="#17386B"
              stroke="#FDFCF8"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Mint Potion Liquid */}
            <path
              d="M368.5 72 H391.5 L395.5 80 C396.3 81.8, 395 84, 392.8 84 H367.2 C365 84, 363.7 81.8, 364.5 80 Z"
              fill="#34D399"
            />
            <rect x="371" y="45" width="18" height="4" rx="2" fill="#8DB4C9" />
            <motion.circle
              cx="378"
              cy="64"
              r="2.2"
              fill="#FFFFFF"
              animate={prefersReducedMotion ? undefined : { y: [0, -8, 0], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <circle cx="383" cy="57" r="1.8" fill="#F06E5D" />
          </motion.g>

          {/* ─── ORBIT 3 (Mid-Left): Step-Marking Verified Formula Card ──────────────────────── */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.7 }}
          >
            <rect x="24" y="136" width="90" height="50" rx="14" fill="#102548" stroke="#34D399" strokeOpacity="0.5" strokeWidth="1.5" />
            <circle cx="42" cy="153" r="8" fill="#34D399" fillOpacity="0.2" />
            <path d="M38.5 153 L41 155.5 L45.5 150.5" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="55" y="149" width="46" height="5.5" rx="2.75" fill="#FFFFFF" />
            <rect x="34" y="169" width="68" height="5" rx="2.5" fill="#8DB4C9" fillOpacity="0.7" />
          </motion.g>

          {/* ─── ORBIT 4 (Mid-Right): Golden Topper Trophy Card ─────────────────────────────── */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
          >
            <rect x="332" y="134" width="84" height="56" rx="16" fill="#102548" stroke="#FBBF24" strokeOpacity="0.45" strokeWidth="1.5" />
            {/* Golden Cup */}
            <path d="M362 146 H386 V156 C386 163, 380.6 168, 374 168 C367.4 168, 362 163, 362 156 Z" fill="#FBBF24" />
            <path d="M362 149 C356 149, 355 157, 362 158" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
            <path d="M386 149 C392 149, 393 157, 386 158" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
            <rect x="371" y="168" width="6" height="6" fill="#F59E0B" />
            <rect x="364" y="174" width="20" height="5" rx="2.5" fill="#F06E5D" />
            <circle cx="370" cy="153" r="2" fill="#FFFBEB" />
          </motion.g>

          {/* ─── CENTERPEDESTAL: Stacked NCERT Hardcover Books & Open Pages ──────────────────── */}
          <g>
            {/* Bottom Thick Coral Book */}
            <rect x="106" y="256" width="228" height="16" rx="5" fill="#F06E5D" />
            <rect x="114" y="259" width="212" height="10" rx="3" fill="#FDFCF8" />
            <rect x="106" y="256" width="28" height="16" rx="4" fill="#D85645" />

            {/* Middle Steel-Blue Book */}
            <rect x="120" y="239" width="200" height="17" rx="5" fill="#4A7B9D" />
            <rect x="128" y="242" width="184" height="11" rx="3" fill="#EAF1F6" />
            <rect x="296" y="239" width="24" height="17" rx="4" fill="#35607D" />

            {/* Top Wide Open Curved Study Book */}
            <path
              d="M128 212 C164 202, 198 205, 220 218 C242 205, 276 202, 312 212 L318 238 C278 230, 244 233, 220 242 C196 233, 162 230, 122 238 Z"
              fill="#102548"
              stroke="#8DB4C9"
              strokeOpacity="0.4"
              strokeWidth="1.5"
            />
            <path
              d="M133 206 C167 196, 198 200, 220 213 C242 200, 273 196, 307 206 L311 232 C275 224, 243 227, 220 236 C197 227, 165 224, 129 232 Z"
              fill="#FDFCF8"
            />
            {/* Book Center Binding Line & Ink Lines */}
            <line x1="220" y1="213" x2="220" y2="236" stroke="#CBD5E1" strokeWidth="2" />
            <path d="M148 212 Q176 206 204 214" stroke="#8DB4C9" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M148 220 Q176 215 200 222" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M236 214 Q264 206 292 212" stroke="#F06E5D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M238 222 Q266 215 290 220" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* Ground Shadow */}
            <ellipse cx="220" cy="282" rx="146" ry="7" fill="#071124" fillOpacity="0.45" />
          </g>

          {/* ─── CENTRAL HERO MASCOT ("PrepLens Scholar" in Cream-Navy Varsity Hoodie) ──────── */}
          <g>
            {/* Cozy Coral Backpack Silhouette behind Shoulders */}
            <rect x="172" y="140" width="96" height="58" rx="22" fill="#D95746" />

            {/* Hero Torso: Crisp Cream Sweater with Deep Navy Raglan Sleeves */}
            <path
              d="M162 212 C164 160, 186 142, 220 142 C254 142, 276 160, 278 212 Z"
              fill="#FDFCF8"
            />
            {/* Navy Varsity Left & Right Shoulder Sleeves */}
            <path d="M162 212 C164 166, 179 148, 200 144 L194 212 Z" fill="#16325C" />
            <path d="M278 212 C276 166, 261 148, 240 144 L246 212 Z" fill="#16325C" />
            {/* Coral Backpack Shoulder Straps */}
            <rect x="187" y="144" width="9" height="66" rx="4.5" fill="#F06E5D" />
            <rect x="244" y="144" width="9" height="66" rx="4.5" fill="#F06E5D" />
            {/* Chest Varsity "P" Badge */}
            <circle cx="220" cy="176" r="12" fill="#16325C" />
            <text
              x="220"
              y="181"
              textAnchor="middle"
              fill="#F06E5D"
              fontSize="14"
              fontWeight="900"
              fontFamily="sans-serif"
            >
              P
            </text>

            {/* Neck & Scarf/Collar */}
            <ellipse cx="220" cy="144" rx="22" ry="8" fill="#16325C" />
            <rect x="210" y="124" width="20" height="22" rx="9" fill="#EBB493" />

            {/* Celebratory Raised Arm Holding PrepLens Lens (Left Side) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { rotate: [0, -4, 2, 0] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "174px 168px" }}
            >
              <path d="M174 170 Q148 152 140 120" stroke="#16325C" strokeWidth="18" strokeLinecap="round" fill="none" />
              <circle cx="139" cy="115" r="10.5" fill="#FAD2B4" />
              {/* Hand Held Giant PrepLens Magnifier! */}
              <line x1="139" y1="112" x2="152" y2="92" stroke="#F06E5D" strokeWidth="7" strokeLinecap="round" />
              <circle cx="163" cy="76" r="23" fill="url(#scholarLensGlass)" stroke="#FFFFFF" strokeWidth="3.5" />
              <circle cx="163" cy="76" r="18.5" stroke="#F06E5D" strokeWidth="1.6" strokeOpacity="0.8" />
              <path d="M151 67 C155 61, 163 59, 170 62" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            </motion.g>

            {/* Confident Right Hand Holding Glowing Score/Check Pen */}
            <path d="M266 168 Q286 184 276 206" stroke="#16325C" strokeWidth="18" strokeLinecap="round" fill="none" />
            <circle cx="275" cy="208" r="10.5" fill="#FAD2B4" />

            {/* Hero Head + Stylish Navy PrepLens Glasses */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0], rotate: [0, 1.5, -1, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "220px 100px" }}
            >
              {/* Playful Styled Hair Back + Top Tuft */}
              <circle cx="220" cy="86" r="38" fill="#0E1A30" />
              <path d="M210 49 Q224 38 238 52" stroke="#0E1A30" strokeWidth="9" strokeLinecap="round" fill="none" />

              {/* Head Face Shape */}
              <rect x="184" y="62" width="72" height="68" rx="34" fill="#FAD2B4" />
              <path
                d="M234 64 C247 69, 256 82, 256 97 C256 115, 241 129, 222 130 C236 125, 245 112, 245 97 C245 81, 240 70, 234 64 Z"
                fill="#ECC0A0"
              />

              {/* Front Bangs Swoop */}
              <path
                d="M183 84 C187 55, 249 52, 256 84 C244 71, 229 69, 217 74 C205 78, 192 74, 183 84 Z"
                fill="#11213D"
              />
              <path d="M200 64 C214 58, 232 60, 241 66" stroke="#4A7B9D" strokeWidth="2.5" strokeLinecap="round" />

              {/* Blinking Expressive Eyes */}
              <motion.g
                animate={prefersReducedMotion ? undefined : { scaleY: [1, 1, 0.12, 1] }}
                transition={{ duration: 4.1, repeat: Infinity, times: [0, 0.92, 0.96, 1], ease: "easeInOut" }}
                style={{ transformOrigin: "220px 97px" }}
              >
                <ellipse cx="206" cy="97" rx="4.2" ry="5" fill="#101D36" />
                <circle cx="207.5" cy="95" r="1.5" fill="#FFFFFF" />
                <ellipse cx="233" cy="97" rx="4.2" ry="5" fill="#101D36" />
                <circle cx="234.5" cy="95" r="1.5" fill="#FFFFFF" />
              </motion.g>

              {/* Signature Bold Navy Scholar Glasses */}
              <circle cx="206" cy="97" r="12" stroke="#16325C" strokeWidth="2.8" fill="#FFFFFF" fillOpacity="0.18" />
              <circle cx="233" cy="97" r="12" stroke="#16325C" strokeWidth="2.8" fill="#FFFFFF" fillOpacity="0.18" />
              <line x1="218" y1="97" x2="221" y2="97" stroke="#16325C" strokeWidth="2.8" />
              <path d="M199 91 L204 87" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M226 91 L231 87" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" />

              {/* Rosy Cheeks & Big Upbeat Smile */}
              <ellipse cx="196" cy="108" rx="5.5" ry="3" fill="#F06E5D" fillOpacity="0.34" />
              <ellipse cx="243" cy="108" rx="5.5" ry="3" fill="#F06E5D" fillOpacity="0.34" />
              <path d="M210 112 C214 120, 226 120, 230 112 Z" fill="#FFFFFF" stroke="#8C3D2E" strokeWidth="2.2" strokeLinejoin="round" />
            </motion.g>
          </g>
        </svg>
      </div>

      {/* Bottom Academic Brand Bar */}
      <div className="mt-1.5 rounded-2xl bg-[#0F2445]/85 border border-white/10 px-4 py-2.5 backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p className="font-serif text-base sm:text-lg text-white leading-tight">
            Crack Boards, NEET &amp; <span className="text-brand-coral">JEE Faster.</span>
          </p>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
            <Flame className="w-3.5 h-3.5" /> Daily Streak
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-white/80">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">Smart PYQs Vault</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">Weakness Heatmap</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5">AI Study Plan</span>
        </div>
      </div>
    </div>
  );
}
