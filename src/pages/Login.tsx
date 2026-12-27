import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, User, Store, Eye, EyeOff, ArrowRight, Crown, UserRound } from "lucide-react";
import { useInventoryStore, type Role } from "@/stores/inventoryStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CREDS: Record<Exclude<Role, null>, { username: string; password: string }> = {
  owner:    { username: "dpwbilal", password: "batainkrwalo" },
  employee: { username: "periperi", password: "kelakhalo" },
};

const Login = () => {
  const navigate = useNavigate();
  const setAppAuthed = useInventoryStore((s) => s.setAppAuthed);
  const setRole = useInventoryStore((s) => s.setRole);
  const setAuthed = useInventoryStore((s) => s.setAuthed);
  const appAuthed = useInventoryStore((s) => s.appAuthed);

  const [activeRole, setActiveRole] = useState<Exclude<Role, null>>("owner");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (appAuthed) navigate("/new-order", { replace: true });
  }, [appAuthed, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const expected = CREDS[activeRole];
      if (username === expected.username && password === expected.password) {
        setRole(activeRole);
        setAppAuthed(true);
        // Owner gets profit/manage gate auto-unlocked for the session
        setAuthed(activeRole === "owner");
        toast.success(`Welcome, ${activeRole === "owner" ? "Owner" : "Employee"}`);
        navigate("/new-order", { replace: true });
      } else {
        toast.error("Invalid username or password");
        setLoading(false);
      }
    }, 200);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[hsl(0_0%_7%)] text-white">
      {/* Subtle animated grey orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-white/5 blur-3xl animate-float-slow" />
        <div className="absolute top-1/3 -right-32 h-[480px] w-[480px] rounded-full bg-white/[0.04] blur-3xl animate-float-slower" />
        <div className="absolute -bottom-40 left-1/4 h-[420px] w-[420px] rounded-full bg-white/[0.05] blur-3xl animate-float-slow" />

        {/* faint grid */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse at center, black 40%, transparent 75%)",
          }}
        />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm rounded-2xl border border-white/10 bg-[hsl(0_0%_10%)]/90 p-7 sm:p-8 shadow-2xl backdrop-blur animate-fade-in"
        >
          {/* Brand */}
          <div className="flex flex-col items-center text-center">
            <div className="h-12 w-12 rounded-xl bg-white/10 grid place-items-center ring-1 ring-white/15 animate-scale-in">
              <Store className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">Al Rashid Auto Spare Parts</h1>
            <p className="mt-1 text-sm text-white/55">Sign in to continue</p>
          </div>

          {/* Role tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
            {(["owner", "employee"] as const).map((r) => {
              const Icon = r === "owner" ? Crown : UserRound;
              const active = activeRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setActiveRole(r);
                    setUsername("");
                    setPassword("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-white text-[hsl(0_0%_7%)] shadow"
                      : "text-white/70 hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {r === "owner" ? "Owner" : "Employee"}
                </button>
              );
            })}
          </div>

          {/* Form */}
          <div className="mt-7 space-y-3">
            <div className="group relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/45 transition-colors group-focus-within:text-white" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                required
                className="w-full rounded-lg border border-white/10 bg-white/5 pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 focus:bg-white/[0.07] transition autofill:bg-white/5"
              />
            </div>

            <div className="group relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/45 transition-colors group-focus-within:text-white" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full rounded-lg border border-white/10 bg-white/5 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 focus:bg-white/[0.07] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-md text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[hsl(0_0%_7%)] hover:bg-white/90 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition shadow-lg"
          >
            <span>{loading ? "Signing in..." : `Login as ${activeRole === "owner" ? "Owner" : "Employee"}`}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </form>
      </div>

      <div className="pointer-events-none absolute bottom-3 right-4 z-10 text-xs text-white/55">
        © Al Rashid Auto Spare Parts. All rights reserved.
      </div>
    </div>
  );
};

export default Login;