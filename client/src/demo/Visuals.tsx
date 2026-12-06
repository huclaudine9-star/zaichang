import {
  ArrowUpRight,
  Music2,
  Dog,
  Map,
  Leaf,
  Tent,
  Gift,
  Trophy,
  Gamepad2,
} from "lucide-react";
export function Mark({ small = false }: { small?: boolean }) {
  return (
    <span className={`brandmark ${small ? "small" : ""}`} aria-label="在场">
      <span className="mark-symbol">
        <i />
        <i />
      </span>
      <b>
        在场<span>ZAI CHANG</span>
      </b>
    </span>
  );
}
export function TopicIcon({
  name,
  size = 18,
}: {
  name: string;
  size?: number;
}) {
  const C =
    name === "gift"
      ? Gift
      : name === "sport"
        ? Trophy
        : name === "game"
          ? Gamepad2
          : name === "music"
            ? Music2
            : name === "dog"
              ? Dog
              : name === "map"
                ? Map
                : name === "tent"
                  ? Tent
                  : Leaf;
  return <C size={size} />;
}
export function CarVisual({ skin = "海岸线" }: { skin?: string }) {
  const c =
    skin === "落日信号" ? "#D98A65" : skin === "青草地" ? "#829C66" : "#315ACB";
  return (
    <svg
      viewBox="0 0 520 210"
      role="img"
      aria-label={`二维车卡预览 ${skin}`}
      className="car-visual"
    >
      <defs>
        <clipPath id={"carclip" + skin}>
          <path d="M62 116L89 77Q95 69 114 66L180 63L208 34Q219 26 250 26L329 29Q347 31 367 58L390 87L442 100Q456 104 460 128L457 145L423 149Q417 117 385 117Q355 117 347 150L171 150Q166 117 132 117Q103 117 94 146L63 139Z" />
        </clipPath>
      </defs>
      <ellipse
        cx="259"
        cy="166"
        rx="207"
        ry="15"
        fill="#162741"
        opacity=".12"
      />
      <path
        d="M62 116L89 77Q95 69 114 66L180 63L208 34Q219 26 250 26L329 29Q347 31 367 58L390 87L442 100Q456 104 460 128L457 145L423 149Q417 117 385 117Q355 117 347 150L171 150Q166 117 132 117Q103 117 94 146L63 139Z"
        fill="#FDFCF6"
        stroke="#263746"
        strokeWidth="3"
      />
      <g clipPath={`url(#carclip${skin})`}>
        <path
          d="M66 92Q145 126 217 106T387 102T480 138L480 169L50 165Z"
          fill={c}
        />
        <path
          d="M46 124Q134 153 220 134T407 131"
          fill="none"
          stroke="#F5E6A6"
          strokeWidth="10"
        />
      </g>
      <path
        d="M199 65L219 39Q225 34 249 34L269 35L268 76L196 73Z"
        fill="#344B67"
      />
      <path d="M279 35L327 37Q341 40 356 61L369 80L278 77Z" fill="#344B67" />
      <path
        d="M275 86L274 139M382 86L395 111"
        stroke="#24334C"
        strokeWidth="2"
        opacity=".4"
      />
      <rect x="291" y="88" width="18" height="4" rx="2" fill="#24334C" />
      <g fill="#23323F" stroke="#FFFFFF" strokeWidth="5">
        <circle cx="132" cy="146" r="27" />
        <circle cx="385" cy="146" r="27" />
      </g>
      <g fill="#A7B2BB">
        <circle cx="132" cy="146" r="12" />
        <circle cx="385" cy="146" r="12" />
      </g>
      <rect x="440" y="105" width="17" height="8" rx="3" fill="#F5E6A6" />
    </svg>
  );
}
export function SmallArrow() {
  return <ArrowUpRight size={18} />;
}
