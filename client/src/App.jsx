import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ChannelPage from './pages/ChannelPage';
import HomePage from './pages/HomePage';
import PublishVideoPage from './pages/PublishVideoPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/channel/:id" element={<ChannelPage />} />
        <Route path="/publish" element={<PublishVideoPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;