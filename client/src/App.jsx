import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import FeedPage from './pages/FeedPage';
import OnboardingPage from './pages/OnboardingPage';
import ProfilePage from './pages/ProfilePage';
import { isOnboarded } from './utils/storage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to={isOnboarded() ? '/feed' : '/onboarding'} replace />}
        />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
