import { useState } from 'react';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { authDemoImg, codexgramMark } from '../data/seed';

interface WelcomeScreenProps {
  onGoogleSignIn: () => Promise<void>;
}

export function WelcomeScreen({ onGoogleSignIn }: WelcomeScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  async function handleGoogleClick() {
    setError(null);
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else if (msg.includes('popup-blocked')) {
        setError('Please allow popups for this site to sign in with Google.');
      } else {
        setError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#FCFDFE] px-4 py-10">
      <div className="grid w-full max-w-[960px] grid-cols-1 items-center gap-10 lg:grid-cols-2">
        {/* Left Brand Showcase */}
        <div className="relative overflow-hidden rounded-[32px] border border-[#EDF0F6] bg-white p-3 shadow-[0_18px_50px_rgba(13,21,41,0.08)]">
          <div className="aspect-[4/4.2] w-full overflow-hidden rounded-[24px] bg-[#F2F4F8]">
            <img
              src={authDemoImg}
              alt="Codexgram community moments"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute right-6 bottom-6 left-6 rounded-2xl border border-white/50 bg-white/88 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#0D1529]">
              <Sparkles size={15} className="text-[#087EFF]" />
              <span>Share moments. Stay close.</span>
            </div>
            <p className="mt-0.5 text-[12px] text-[#65718B]">
              Photo carousels, stories, video clips, and private conversations in one clean space.
            </p>
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-6 flex items-center gap-3">
            <img
              src={codexgramMark}
              alt="Codexgram logo"
              className="h-11 w-11 object-contain"
            />
            <span className="text-[28px] font-bold tracking-[-0.04em] text-[#0D1529]">
              Codexgram
            </span>
          </div>

          <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-[#0D1529]">
            Capture everyday moments with friends
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#65718B]">
            Sign in with Google to share photos, carousels, videos, stories, and direct messages with your community.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-[#FFD0DA] bg-[#FFF1F3] px-4 py-3 text-[13px] font-medium text-[#C4324C]"
            >
              {error}
            </div>
          )}

          <div className="mt-7">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleClick()}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#087EFF] px-6 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(8,126,255,0.25)] transition hover:bg-[#006CE0] disabled:opacity-70"
            >
              {signingIn ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Continue with Google</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
