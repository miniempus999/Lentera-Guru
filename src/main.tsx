import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppSplashOverlay} from './components/AppSplashOverlay.tsx';
import {BrandLogoProvider} from './utils/brandLogo.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <BrandLogoProvider>
    <App />
    <AppSplashOverlay />
  </BrandLogoProvider>
);
