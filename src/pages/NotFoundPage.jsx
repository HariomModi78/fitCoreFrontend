import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, Home } from 'lucide-react';
import Button from '../components/ui/Button';

export const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center mb-4">
        <Dumbbell className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-extrabold text-[#171717] tracking-tight mb-2">404</h1>
      <h2 className="text-lg font-bold text-gray-700 mb-1">Page Not Found</h2>
      <p className="text-xs text-gray-500 max-w-sm mb-6">
        The page you are looking for might have been moved, removed, or is temporarily unavailable.
      </p>
      <Button
        variant="primary"
        leftIcon={<Home className="w-4 h-4" />}
        onClick={() => navigate('/dashboard')}
      >
        Return to Dashboard
      </Button>
    </div>
  );
};

export default NotFoundPage;
