import React, { useState, useEffect } from 'react';
import { api } from './api'; // Import the api module
import { 
  Lock,
  UserPlus,
  AlertTriangle,
  Building2,
  User,
  Shield,
  Activity,
  Users
} from 'lucide-react';

const LoginPage = ({ onLogin }) => {
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Enhanced error handling for authentication
  const handleAuthError = (error) => {
    console.error('Authentication error:', error);
    
    let errorMessage = 'An unexpected error occurred. Please try again.';
    
    if (error.response?.data?.error) {
      errorMessage = error.response.data.error;
    } else if (error.response?.status === 401) {
      errorMessage = 'Invalid username or password';
    } else if (error.response?.status === 403) {
      errorMessage = 'Access forbidden. Please check your credentials.';
    } else if (error.response?.status === 409) {
      errorMessage = 'Username already exists';
    } else if (error.response?.status === 400) {
      errorMessage = 'Invalid input. Please check your details.';
    } else if (error.code === 'NETWORK_ERROR' || !error.response) {
      errorMessage = 'Network error. Please check your connection.';
    }
    
    setAuthError(errorMessage);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    
    if (authMode === 'register' && authForm.password !== authForm.confirmPassword) {
      setAuthError('Passwords do not match');
      return;
    }

    if (!authForm.username.trim() || !authForm.password.trim()) {
      setAuthError('Please fill in all required fields');
      return;
    }

    setAuthLoading(true);
    setAuthError('');

    try {
      let response;
      
      if (authMode === 'login') {
        response = await api.login({
          username: authForm.username.trim(),
          password: authForm.password
        });
      } else {
        response = await api.register({
          username: authForm.username.trim(),
          password: authForm.password
        });
      }

      if (response.data.action === 'logged_in' || response.data.action === 'registered') {
        // Save all relevant data to localStorage
        const userData = {
          token: response.data.token,
          username: response.data.username,
          isAdmin: response.data.isAdmin,
          loginTime: new Date().toISOString(),
          action: response.data.action
        };
        
        // Store individual items in localStorage
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('username', response.data.username);
        localStorage.setItem('isAdmin', response.data.isAdmin.toString());
        localStorage.setItem('loginTime', userData.loginTime);
        localStorage.setItem('action', response.data.action);

        // Call the onLogin callback with user data
        onLogin(userData);
        
        // Reset form
        setAuthForm({
          username: '',
          password: '',
          confirmPassword: ''
        });
      }
    } catch (error) {
      handleAuthError(error);
    } finally {
      setAuthLoading(false);
    }
  };

  const resetForm = () => {
    setAuthError('');
    setAuthForm({ username: '', password: '', confirmPassword: '' });
  };

  const handleInputChange = (field, value) => {
    setAuthForm(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (authError) {
      setAuthError('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Ccircle cx='7' cy='7' r='7'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      />
      
      <div className="relative w-full max-w-md">
        {/* Logo/Brand Section */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl">
            <Building2 size={isMobile ? 32 : 40} className="text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-2 sm:mb-3">
            <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
              LinkedIn Analytics
            </span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base">
            Professional profile management system
          </p>
        </div>

        {/* Auth Form */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl sm:rounded-3xl p-6 sm:p-8 lg:p-10 shadow-2xl border border-white/20">
          <div className="flex items-center justify-center mb-6 sm:mb-8">
            <div className="flex bg-white/10 rounded-xl p-1">
              <button
                onClick={() => {
                  setAuthMode('login');
                  resetForm();
                }}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-300 ${
                  authMode === 'login'
                    ? 'bg-white text-slate-800 shadow-lg'
                    : 'text-white/70 hover:text-white'
                }`}
                disabled={authLoading}
              >
                <div className="flex items-center gap-2">
                  <Lock size={16} />
                  Sign In
                </div>
              </button>
              <button
                onClick={() => {
                  setAuthMode('register');
                  resetForm();
                }}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-300 ${
                  authMode === 'register'
                    ? 'bg-white text-slate-800 shadow-lg'
                    : 'text-white/70 hover:text-white'
                }`}
                disabled={authLoading}
              >
                <div className="flex items-center gap-2">
                  <UserPlus size={16} />
                  Sign Up
                </div>
              </button>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4 sm:space-y-6">
            {authError && (
              <div className="bg-red-500/20 border border-red-500/30 text-red-200 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
                <AlertTriangle size={16} className="flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-white/90 text-sm font-semibold mb-2">
                Username
              </label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/50" />
                <input
                  type="text"
                  value={authForm.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className="w-full pl-12 pr-4 py-3 sm:py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition-all duration-300"
                  placeholder="Enter your username"
                  required
                  disabled={authLoading}
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="block text-white/90 text-sm font-semibold mb-2">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/50" />
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="w-full pl-12 pr-4 py-3 sm:py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition-all duration-300"
                  placeholder="Enter your password"
                  required
                  disabled={authLoading}
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            </div>

            {authMode === 'register' && (
              <div>
                <label className="block text-white/90 text-sm font-semibold mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Shield size={16} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/50" />
                  <input
                    type="password"
                    value={authForm.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="w-full pl-12 pr-4 py-3 sm:py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition-all duration-300"
                    placeholder="Confirm your password"
                    required
                    disabled={authLoading}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading || !authForm.username.trim() || !authForm.password.trim() || (authMode === 'register' && !authForm.confirmPassword.trim())}
              className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 sm:py-4 px-6 rounded-xl transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  {authMode === 'login' ? <Lock size={16} /> : <UserPlus size={16} />}
                  <span>{authMode === 'login' ? 'Sign In' : 'Create Account'}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 sm:mt-8 text-center">
            <p className="text-white/60 text-sm">
              {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  resetForm();
                }}
                className="text-blue-300 hover:text-blue-200 font-semibold transition-colors"
                disabled={authLoading}
              >
                {authMode === 'login' ? 'Sign up here' : 'Sign in here'}
              </button>
            </p>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-8 sm:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="text-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2 sm:mb-3 bg-white/10 rounded-lg flex items-center justify-center">
              <Shield size={isMobile ? 16 : 20} className="text-blue-300" />
            </div>
            <p className="text-white/80 text-xs sm:text-sm font-medium">Secure Access</p>
          </div>
          <div className="text-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2 sm:mb-3 bg-white/10 rounded-lg flex items-center justify-center">
              <Activity size={isMobile ? 16 : 20} className="text-green-300" />
            </div>
            <p className="text-white/80 text-xs sm:text-sm font-medium">Real-time Analytics</p>
          </div>
          <div className="text-center">
            <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2 sm:mb-3 bg-white/10 rounded-lg flex items-center justify-center">
              <Users size={isMobile ? 16 : 20} className="text-purple-300" />
            </div>
            <p className="text-white/80 text-xs sm:text-sm font-medium">Profile Management</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
