import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/feed" className="text-xl font-bold gradient-text">
          Nexus
        </Link>

        <Link
          to="/profile"
          className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-sm font-semibold"
          aria-label="Open profile"
        >
          N
        </Link>
      </div>
    </nav>
  );
}
