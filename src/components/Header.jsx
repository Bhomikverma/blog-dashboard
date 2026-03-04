import { useMsal } from '@azure/msal-react';
import './Header.css';

function Header() {
  const { instance } = useMsal();
  const account = instance.getActiveAccount();

  const handleLogout = () => {
    instance.logoutRedirect({ postLogoutRedirectUri: '/' });
  };

  return (
    <header className="header">
      <div className="header-inner">
        <h1 className="header-title">Blog Dashboard</h1>
        <div className="header-user">
          <div className="header-avatar">
            {(account?.name || 'U')[0].toUpperCase()}
          </div>
          <span className="header-name">{account?.name || account?.username}</span>
          <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
        </div>
      </div>
    </header>
  );
}

export default Header;
