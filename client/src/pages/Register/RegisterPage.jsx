import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import { BotanicalBranch } from '../../components/BotanicalAccent';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate('/login', {
        replace: true,
        state: { message: 'Account created successfully! Please sign in to open your workspace.' },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create account. Please try again.'));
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
            Begin Intentionally
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight text-[#F3ECE2] mb-4">
            Design your days with calm clarity.
          </h1>
          <p className="text-sm sm:text-base text-[#E7D8C3]/85 leading-relaxed">
            Create your private account to keep your vision, tasks, notes, daily hydration,
            habits, and monthly budget seamlessly connected.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#C6B7A2]/80">
          Your private productivity studio &middot; Elevate&apos;27
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-[#FAF6F0] border border-[#C6B7A2]/60 rounded-3xl p-7 sm:p-9 shadow-sm">
          <div className="mb-6">
            <h2 className="font-display text-3xl font-semibold text-[#531B24]">
              Create your space
            </h2>
            <p className="text-sm text-[#6E585B] mt-1">
              Set up your personal Elevate&apos;27 account in moments.
            </p>
          </div>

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
                htmlFor="reg-name"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Your name"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 focus:border-[#6A2931]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={handleChange('email')}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 focus:border-[#6A2931]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="At least 6 characters"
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

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-medium uppercase tracking-wider text-[#6E585B] mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Re-enter your password"
                className="w-full px-4 py-2.5 rounded-xl bg-[#F3ECE2] border border-[#C6B7A2] text-sm text-[#2D1418] placeholder:text-[#6E585B]/60 focus:border-[#6A2931]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#6E585B]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[#531B24] underline underline-offset-4 hover:text-[#6A2931]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
