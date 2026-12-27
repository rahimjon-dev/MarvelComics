import '@fontsource-variable/nunito';
import '@fontsource/lobster/latin-400.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App.jsx';
import { AppProvider } from './app-context.jsx';
import { startServiceWorker } from './install.jsx';

startServiceWorker();

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AppProvider>
      <App />
    </AppProvider>
  </BrowserRouter>,
);
