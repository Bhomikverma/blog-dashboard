import { MsalProvider, AuthenticatedTemplate, UnauthenticatedTemplate } from '@azure/msal-react';
import Dashboard from './components/Dashboard';
import LoginScreen from './components/LoginScreen';
import Header from './components/Header';

function App({ instance }) {
  return (
    <MsalProvider instance={instance}>
      <div className="app">
        <AuthenticatedTemplate>
          <Header />
          <Dashboard />
        </AuthenticatedTemplate>
        <UnauthenticatedTemplate>
          <LoginScreen />
        </UnauthenticatedTemplate>
      </div>
    </MsalProvider>
  );
}

export default App;
