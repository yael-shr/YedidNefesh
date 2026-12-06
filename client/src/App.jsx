import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* נתיבים עתידיים יתווספו כאן לפי docs/UI_FLOW-v2.md */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;