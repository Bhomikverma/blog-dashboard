import { useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../config/authConfig';
import './LoginScreen.css';

function LoginScreen() {
  const { instance } = useMsal();
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    setError(null);
    console.log('Login button clicked');
    console.log('MSAL config:', {
      clientId: import.meta.env.VITE_AZURE_CLIENT_ID,
      tenantId: import.meta.env.VITE_AZURE_TENANT_ID,
      redirectUri: import.meta.env.VITE_REDIRECT_URI,
    });

    try {
      console.log('Calling loginRedirect...');
      await instance.loginRedirect(loginRequest);
      console.log('loginRedirect resolved (browser should redirect now)');
    } catch (err) {
      console.error('loginRedirect FAILED:', err);
      setError(JSON.stringify({ code: err.errorCode, message: err.errorMessage || err.message }, null, 2));
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
        </div>
        <h1>Blog Dashboard</h1>
        <p>Review and approve blog posts from your OneDrive workbook.</p>
        {error && <pre className="login-error">{error}</pre>}
        <button className="login-btn" onClick={handleLogin}>
          <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
            <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
            <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
            <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
          </svg>
          Sign in with Microsoft
        </button>
      </div>
    </div>
  );
}

export default LoginScreen;
