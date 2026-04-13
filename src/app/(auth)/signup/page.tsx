"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Camera,
  ShoppingBag,
  Loader2,
  ArrowRight,
  X,
  Plus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

type Flow = "buyer" | "photographer";

const SPECIES_SUGGESTIONS = [
  "Bengal Tiger",
  "Irrawaddy Dolphin",
  "Spotted Deer",
  "Gangetic Dolphin",
  "King Cobra",
  "Olive Ridley Turtle",
  "Indian Python",
  "Asian Elephant",
  "Kingfisher",
  "Oriental Darter",
  "Purple Heron",
  "Black-headed Ibis",
  "Saltwater Crocodile",
  "Water Monitor",
  "Fishing Cat",
];

export default function SignupPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const router = useRouter();

  const [flow, setFlow] = useState<Flow>("buyer");

  // Common fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Photographer-only fields
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [location, setLocation] = useState("");
  const [gearList, setGearList] = useState("");
  const [speciesTags, setSpeciesTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !speciesTags.includes(trimmed)) {
      setSpeciesTags((t) => [...t, trimmed]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) =>
    setSpeciesTags((t) => t.filter((x) => x !== tag));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    const payload =
      flow === "buyer"
        ? { flow: "buyer" as const, full_name: fullName, email, password }
        : {
            flow: "photographer" as const,
            full_name: fullName,
            email,
            password,
            bio,
            portfolio_url: portfolioUrl,
            location,
            gear_list: gearList,
            species_tags: speciesTags,
          };

    const { error } = await signUp(payload);

    setLoading(false);

    if (error) {
      setError(error);
    } else {
      setSuccess(true);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    await signInWithGoogle();
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto">
        <Link href="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
            <span className="text-black font-black text-base">P</span>
          </div>
          <span className="text-white font-bold text-2xl tracking-tight">
            Pixels<span className="text-amber-400">Bee</span>
          </span>
        </Link>
        <div className="bg-[#111] border border-white/8 rounded-2xl p-10 text-center">
          <div className="w-16 h-16 bg-green-500/15 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
          </div>
          <h2 className="text-xl font-black text-white mb-2">
            {flow === "buyer" ? "You're in!" : "Application submitted!"}
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-6">
            {flow === "buyer"
              ? "Check your email to confirm your account, then sign in to start buying."
              : "Your photographer application is pending review. We'll email you once approved — usually within 24 hours."}
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-6 py-3 rounded-xl text-sm transition-colors"
          >
            Go to Login <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Logo */}
      <Link href="/" className="flex items-center justify-center gap-2 mb-8">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
          <span className="text-black font-black text-base">P</span>
        </div>
        <span className="text-white font-bold text-2xl tracking-tight">
          Pixels<span className="text-amber-400">Bee</span>
        </span>
      </Link>

      <div className="bg-[#111] border border-white/8 rounded-2xl p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-black text-white">Join PixelsBee</h1>
          <p className="text-gray-500 text-sm mt-1">
            Bangladesh&apos;s premier wildlife photography marketplace
          </p>
        </div>

        {/* Flow selector */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setFlow("buyer")}
            className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all duration-200 ${
              flow === "buyer"
                ? "bg-amber-400/10 border-amber-400/50 text-white"
                : "bg-white/3 border-white/8 text-gray-400 hover:border-white/15 hover:text-gray-300"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                flow === "buyer" ? "bg-amber-400/20" : "bg-white/5"
              }`}
            >
              <ShoppingBag
                className={`w-4 h-4 ${flow === "buyer" ? "text-amber-400" : "text-gray-500"}`}
              />
            </div>
            <div>
              <p className="font-semibold text-sm">Buyer</p>
              <p className="text-xs text-gray-500 mt-0.5">Browse & buy photos</p>
            </div>
            {flow === "buyer" && (
              <div className="absolute top-3 right-3">
                <div className="w-2 h-2 bg-amber-400 rounded-full" />
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFlow("photographer")}
            className={`relative flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all duration-200 ${
              flow === "photographer"
                ? "bg-amber-400/10 border-amber-400/50 text-white"
                : "bg-white/3 border-white/8 text-gray-400 hover:border-white/15 hover:text-gray-300"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                flow === "photographer" ? "bg-amber-400/20" : "bg-white/5"
              }`}
            >
              <Camera
                className={`w-4 h-4 ${flow === "photographer" ? "text-amber-400" : "text-gray-500"}`}
              />
            </div>
            <div>
              <p className="font-semibold text-sm">Photographer</p>
              <p className="text-xs text-gray-500 mt-0.5">Sell your wildlife shots</p>
            </div>
            {flow === "photographer" && (
              <div className="absolute top-3 right-3">
                <div className="w-2 h-2 bg-amber-400 rounded-full" />
              </div>
            )}
          </button>
        </div>

        {flow === "photographer" && (
          <div className="flex items-start gap-2 bg-amber-400/8 border border-amber-400/20 rounded-xl px-4 py-3 mb-5">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-amber-300/80 text-xs leading-relaxed">
              Photographer accounts require admin approval (usually within 24 hrs). You can browse immediately but uploads are unlocked after approval.
            </p>
          </div>
        )}

        {/* Google */}
        <button
          onClick={handleGoogle}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-xl py-3 text-sm font-medium transition-all mb-5 disabled:opacity-50"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-4 h-4">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          )}
          Continue with Google
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-white/8" />
          <span className="text-gray-600 text-xs">or with email</span>
          <div className="flex-1 h-px bg-white/8" />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-5">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Common fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Full name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Rafiq Islam"
                className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="8+ characters"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 pr-10 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Confirm password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
                className={`w-full bg-white/5 border rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors ${
                  confirmPassword && confirmPassword !== password
                    ? "border-red-500/50"
                    : "border-white/10 focus:border-amber-400/60"
                }`}
              />
            </div>
          </div>

          {/* Photographer-only fields */}
          {flow === "photographer" && (
            <div className="space-y-4 pt-2 border-t border-white/5">
              <p className="text-xs text-gray-500 pt-1 uppercase tracking-widest font-medium">
                Photographer details
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Bio <span className="text-gray-600">(tell buyers about your work)</span>
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  required
                  rows={3}
                  placeholder="I'm a wildlife photographer based in Khulna, specializing in big cats of the Sundarbans…"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://yourportfolio.com"
                    className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Khulna, Bangladesh"
                    className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Camera / Gear
                </label>
                <input
                  type="text"
                  value={gearList}
                  onChange={(e) => setGearList(e.target.value)}
                  placeholder="Canon EOS R5, 500mm f/4L, DJI Mini 3…"
                  className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Species specialisation{" "}
                  <span className="text-gray-600">(add tags)</span>
                </label>
                {/* Tag chips */}
                {speciesTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {speciesTags.map((tag) => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/25 text-amber-300 text-xs px-2.5 py-1 rounded-full"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:text-white transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder="Type species and press Enter…"
                    className="flex-1 bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(tagInput)}
                    className="bg-white/5 border border-white/10 hover:border-white/20 rounded-xl px-3 text-gray-400 hover:text-white transition-all"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {/* Suggestions */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {SPECIES_SUGGESTIONS.filter(
                    (s) => !speciesTags.includes(s)
                  ).slice(0, 8).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addTag(s)}
                      className="text-gray-500 hover:text-gray-200 border border-white/8 hover:border-white/20 bg-white/3 rounded-full px-2.5 py-0.5 text-xs transition-all"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:bg-amber-400/50 text-black font-bold rounded-xl py-3 text-sm transition-colors disabled:cursor-not-allowed mt-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {flow === "buyer" ? "Create account" : "Submit application"}{" "}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <p className="text-center text-gray-600 text-sm mt-5">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-amber-400 hover:text-amber-300 font-medium transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
