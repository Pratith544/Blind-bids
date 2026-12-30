import '@fontsource/chango/latin-400.css';
import '@fontsource/chango/latin-ext-400.css';
import '@fontsource/grandstander/latin-500.css';
import '@fontsource/grandstander/latin-700.css';
import '@fontsource/grandstander/latin-900.css';
import '@fontsource/grandstander/latin-ext-700.css';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/style.css';

// The big screen and the table signs are drawn with this lettering, so it has to be ready first.
const lettering = Promise.all([document.fonts.load('40px Chango', 'Bid'), document.fonts.load('40px Chango', '₹')]).catch(() => []);
void Promise.race([lettering, new Promise((done) => setTimeout(done, 1500))]).then(() => createRoot(document.getElementById('root')!).render(<App />));
