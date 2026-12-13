import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ChannelPage from './pages/ChannelPage';
import HomePage from './pages/HomePage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/channel/:id" element={<ChannelPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;