import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, User } from "lucide-react";
import { useInventoryStore } from "@/stores/inventoryStore";
import { toast } from "sonner";

const STAR_COUNT = 90;

type Star = {
  top: number;
  left: number;
  size: number;
  delay: number;
  duration: number;
};

const generateStars = (): Star[] =>
  Array.from({ length: STAR_COUNT }, () => ({
    top: Math.random() * 75,
    left: Math.random() * 100,
    size: Math.random() * 1.8 + 0.6,
    delay: Math.random() * 4,
    duration: 2 + Math.random() * 3,
  }));

const Login = () => {
  const navigate = useNavigate();
  const setAppAuthed = useInventoryStore((s) => s.setAppAuthed);
  const appAuthed = useInventoryStore((s) => s.appAuthed);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [stars] = useState<Star[]>(() => generateStars());
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (appAuthed) navigate("/dashboard", { replace: true });
  }, [appAuthed, navigate]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x, y });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (username === "dpwbilal" && password === "batainkrwalo") {
      setAppAuthed(true);
      toast.success("Welcome back");
      navigate("/dashboard", { replace: true });
    } else {
      toast.error("Invalid username or password");
    }
  };

  const layer = (depth: number) => ({
    transform: `translate3d(${parallax.x * depth}px, ${parallax.y * depth}px, 0)`,
  });

  return (
    <div
      ref={sceneRef}
      className="relative min-h-screen w-full overflow-hidden text-white"
      style={{
        background:
          "linear-gradient(180deg, hsl(258 60% 10%) 0%, hsl(268 55% 18%) 35%, hsl(295 55% 28%) 65%, hsl(320 55% 35%) 100%)",
      }}
    >
      {/* Stars */}
      <div className="absolute inset-0" style={layer(-8)}>
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
              boxShadow: "0 0 6px rgba(255,255,255,0.7)",
            }}
          />
        ))}
      </div>

      {/* Aurora */}
      <div className="pointer-events-none absolute inset-0" style={layer(-14)}>
        <div
          className="absolute -top-20 right-[-10%] h-[80vh] w-[55vw] opacity-70 blur-3xl animate-aurora"
          style={{
            background:
              "radial-gradient(ellipse at center, hsla(160, 90%, 60%, 0.55) 0%, hsla(180, 90%, 55%, 0.35) 40%, transparent 70%)",
            transform: "rotate(-18deg)",
          }}
        />
        <div
          className="absolute -top-10 right-[5%] h-[70vh] w-[40vw] opacity-60 blur-3xl animate-aurora-slow"
          style={{
            background:
              "radial-gradient(ellipse at center, hsla(140, 90%, 55%, 0.45) 0%, hsla(190, 95%, 60%, 0.3) 45%, transparent 75%)",
            transform: "rotate(-8deg)",
          }}
        />
        <div
          className="absolute top-10 right-[20%] h-[60vh] w-[28vw] opacity-50 blur-2xl animate-aurora"
          style={{
            background:
              "radial-gradient(ellipse at center, hsla(170, 95%, 65%, 0.5) 0%, transparent 70%)",
            transform: "rotate(-25deg)",
            animationDelay: "2s",
          }}
        />
      </div>

      {/* Glow horizon */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[26%] h-[20vh]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 100%, hsla(320, 90%, 65%, 0.35), transparent 65%)",
        }}
      />

      {/* Mountain layer back */}
      <svg
        className="absolute bottom-0 left-0 w-full h-[42vh]"
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        style={layer(4)}
      >
        <path
          d="M0,260 L120,160 L220,220 L340,120 L460,210 L600,140 L740,230 L880,150 L1020,220 L1160,170 L1280,240 L1440,180 L1440,400 L0,400 Z"
          fill="hsl(270 45% 18%)"
          opacity="0.85"
        />
      </svg>

      {/* Mountain layer mid */}
      <svg
        className="absolute bottom-0 left-0 w-full h-[36vh]"
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        style={layer(8)}
      >
        <path
          d="M0,300 L100,220 L200,280 L320,180 L420,260 L560,200 L680,290 L820,210 L960,280 L1100,230 L1240,290 L1360,240 L1440,280 L1440,400 L0,400 Z"
          fill="hsl(265 50% 12%)"
          opacity="0.95"
        />
      </svg>

      {/* Forest silhouette */}
      <svg
        className="absolute bottom-0 left-0 w-full h-[22vh]"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        style={layer(14)}
      >
        <g fill="hsl(260 55% 7%)">
          <path d="M0,200 L0,140 L20,150 L30,110 L40,150 L60,140 L75,100 L90,150 L110,140 L125,90 L140,150 L160,140 L180,150 L200,110 L215,150 L235,140 L255,150 L270,100 L285,150 L305,140 L325,150 L345,120 L360,150 L380,140 L400,150 L420,110 L435,150 L455,140 L475,150 L495,90 L515,150 L535,140 L555,150 L575,120 L595,150 L615,140 L635,150 L655,100 L675,150 L695,140 L715,150 L735,110 L755,150 L775,140 L795,150 L815,120 L835,150 L855,140 L875,150 L895,100 L915,150 L935,140 L955,150 L975,120 L995,150 L1015,140 L1035,150 L1055,110 L1075,150 L1095,140 L1115,150 L1135,90 L1155,150 L1175,140 L1195,150 L1215,120 L1235,150 L1255,140 L1275,150 L1295,110 L1315,150 L1335,140 L1355,150 L1375,120 L1395,150 L1415,140 L1440,150 L1440,200 Z" />
        </g>
      </svg>

      {/* Login card */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-white/30 bg-white/10 p-8 sm:p-10 backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6)] animate-fade-in"
          style={{
            backgroundImage:
              "linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.06))",
          }}
        >
          <h1 className="text-center text-3xl sm:text-4xl font-bold tracking-tight">
            Login to Bills Store
          </h1>

          <div className="mt-8 space-y-4">
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/80" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full rounded-full border border-white/40 bg-white/5 pl-12 pr-4 py-3 text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-white/60 transition"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/80" />
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-full border border-white/40 bg-white/5 pl-12 pr-4 py-3 text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-white/60 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-7 w-full rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 hover:bg-white/90 active:scale-[0.99] transition shadow-lg"
          >
            Login
          </button>
        </form>
      </div>

      {/* Copyright */}
      <div className="pointer-events-none absolute bottom-3 right-4 z-10 text-xs sm:text-sm text-white/80">
        © Bills Store. All rights reserved.
      </div>
    </div>
  );
};

export default Login;