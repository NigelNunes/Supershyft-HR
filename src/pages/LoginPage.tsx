import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginLayout } from '../components/auth/LoginLayout';
import { useAuth } from '../contexts/AuthContext';
import { useCamp } from '../contexts/CampContext';
import { authApi, HR_DEFAULT_PARTNER_ROLE } from '../services/api';
import './LoginPage.css';

export function LoginPage() {
  const { isAuthenticated } = useAuth();
  const { selectedCampNo } = useCamp();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={selectedCampNo ? '/' : '/login/select-camp'} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const normalized = phone.replace(/\D/g, '');
    if (normalized.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await authApi.sendOtp(normalized, HR_DEFAULT_PARTNER_ROLE);
      navigate('/login/verify', {
        state: { phone: normalized, role: HR_DEFAULT_PARTNER_ROLE },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginLayout>
      <form onSubmit={(e) => void handleSubmit(e)} className="login-form">
        <label>
          Mobile number
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            value={phone}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
              setPhone(digits);
              setError('');
            }}
            placeholder="10-digit mobile"
            autoComplete="tel"
            maxLength={10}
            required
          />
        </label>
        {error && <p className="login-form__error" role="alert">{error}</p>}
        <button type="submit" disabled={loading || phone.replace(/\D/g, '').length !== 10}>
          {loading ? 'Sending…' : 'Send OTP'}
        </button>
      </form>
    </LoginLayout>
  );
}
