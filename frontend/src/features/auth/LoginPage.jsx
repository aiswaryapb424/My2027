import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { getErrorMessage } from '../../api/client';
import { BotanicalBranch } from '../../components/BotanicalAccent';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registrationMessage = location.state?.message || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      sessionStorage.setItem('elevate27_welcome_pending', '1');
      navigate('/dashboard', { replace: true, state: { showWelcome: true } });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3ECE2] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="lg:w-[44%] bg-[#531B24] text-[#F3ECE2] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <BotanicalBranch className="w-64 h-64 text-[#C6B7A2]/15 absolute -bottom-8 -right-8 pointer-events-none" />
        <BotanicalBranch className="w-44 h-44 text-[#C6B7A2]/10 absolute -top-6 -left-6 rotate-180 pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#6A2931] border border-[#C6B7A2]/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#E7D8C3]" />
          </div>
          <span className="font-display text-3xl font-semibold tracking-wide">
            Elevate&apos;27
          </span>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6B7A2] mb-3">
            Personal Sanctuary
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight text-[#F3ECE2] mb-4">
            Grow a little every day.
          </h1>
          <p className="text-sm sm:text-base text-[#E7D8C3]/85 leading-relaxed">
            A calm, organised workspace for your vision board, daily tasks, personal notes,
            hydration, habits, and monthly finances — all in one private space.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#C6B7A2]/80">
          Your private productivity studio &middot; Elevate&apos;27
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-3xl p-7 sm:p-9 shadow-sm">
          <div className="mb-7">
            <h2 className="font-display text-3xl font-semibold text-[#531B24]">
              Welcome back
            </h2>
            <p className="text-sm text-[#6E585B] mt-1">
              Sign in to continue to your Elevate&apos;27 dashboard.
            </p>
          </div>

          {registrationMessage && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#E7D8C3]/60 border border-[#C6B7A2] text-sm text-[#531B24]">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#6A2931]" />
              <span>{registrationMessage}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#531B24]/10 border border-[#6A2931]/40 text-sm text-[#531B24]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#531B24]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 focus:border-[#6A2931]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 focus:border-[#6A2931]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E585B] hover:text-[#531B24] p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#6E585B]">
            New to Elevate&apos;27?{' '}
            <Link
              to="/register"
              className="font-medium text-[#531B24] underline underline-offset-4 hover:text-[#6A2931]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
