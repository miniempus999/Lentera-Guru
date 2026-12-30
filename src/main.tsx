import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {BrandLogoProvider} from './utils/brandLogo.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <BrandLogoProvider>
    <App />
  </BrandLogoProvider>
);
