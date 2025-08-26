import React, { useState, useEffect } from 'react';
import { api } from './api';
import { 
  Users, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Search, 
  Filter,
  BarChart3,
  Download,
  RefreshCw,
  TrendingUp,
  Eye,
  ExternalLink,
  Building2,
  Award,
  Copy,
  Check,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  LogOut,
  UserCheck
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';



const Dashboard = ({ currentUser, onLogout }) => {
  const [profiles, setProfiles] = useState([]);
  const [filteredProfiles, setFilteredProfiles] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    withEmail: 0,
    withPhone: 0,
    scrapedToday: 0,
    username: '',
    isAdmin: false,
    viewingAllUsers: false
  });
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [selectedUser, setSelectedUser] = useState(''); // For admin user filtering
  const [currentPage, setCurrentPage] = useState(1);
  const [profilesPerPage, setProfilesPerPage] = useState(12);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [copiedEmails, setCopiedEmails] = useState(new Set());
  const [isMobile, setIsMobile] = useState(false);
  const [deletingProfiles, setDeletingProfiles] = useState(new Set());

  // Check if current user is admin
  const isAdmin = currentUser?.isAdmin || localStorage.getItem('isAdmin') === 'true';

  // Responsive hook
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 640) {
        setProfilesPerPage(6);
      } else if (window.innerWidth < 1024) {
        setProfilesPerPage(8);
      } else {
        setProfilesPerPage(12);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch users list for admin
  const fetchUsers = async () => {
    if (!isAdmin) return;
    
    try {
      const response = await api.getUsers();
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // Fetch profiles with JWT authentication
  const fetchProfiles = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setError(null);
    try {
      // For admin: use selectedUser for filtering, for regular users: no filter needed
      const filterUsername = isAdmin ? selectedUser : null;
      const response = await api.getProfiles(filterUsername);
      const profilesData = response.data;
      
      setProfiles(profilesData);
      setFilteredProfiles(profilesData);
      
      // Fetch stats separately
      await fetchStats();
    } catch (error) {
      console.error('Error fetching profiles:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setError('Session expired. Please login again.');
        onLogout();
      } else {
        setError('Failed to fetch profiles. Please check your connection.');
      }
      setProfiles([]);
      setFilteredProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats with JWT authentication
  const fetchStats = async () => {
    try {
      const filterUsername = isAdmin ? selectedUser : null;
      const response = await api.getStats(filterUsername);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats({
        total: 0,
        withEmail: 0,
        withPhone: 0,
        scrapedToday: 0,
        username: currentUser?.username || '',
        isAdmin: isAdmin,
        viewingAllUsers: false
      });
    }
  };

  // Delete profile function with JWT authentication
  const deleteProfile = async (profileId) => {
    setDeletingProfiles(prev => new Set([...prev, profileId]));
    const preserveY = window.scrollY;

    try {
      const response = await api.deleteProfile(profileId, 'papa123');

      if (response.data.action === 'deleted') {
        // Remove profile from local state
        setProfiles(prev => prev.filter(p => p._id !== profileId));
        setFilteredProfiles(prev => prev.filter(p => p._id !== profileId));
        requestAnimationFrame(() => window.scrollTo(0, preserveY));
        
        // Update stats
        await fetchStats();
        
        // Close modal if this profile was selected
        if (selectedProfile && selectedProfile._id === profileId) {
          setSelectedProfile(null);
        }
      }
    } catch (error) {
      console.error('Error deleting profile:', error);
      
      if (error.response?.status === 404) {
        // Profile not found, remove from local state anyway
        setProfiles(prev => prev.filter(p => p._id !== profileId));
        setFilteredProfiles(prev => prev.filter(p => p._id !== profileId));
        requestAnimationFrame(() => window.scrollTo(0, preserveY));
        await fetchStats();
        
        if (selectedProfile && selectedProfile._id === profileId) {
          setSelectedProfile(null);
        }
      }
      // Silently handle other errors - no user notification
    } finally {
      setDeletingProfiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(profileId);
        return newSet;
      });
    }
  };

  // Copy email to clipboard
  const copyEmail = async (email, profileId) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmails(prev => new Set([...prev, profileId]));
      
      setTimeout(() => {
        setCopiedEmails(prev => {
          const newSet = new Set(prev);
          newSet.delete(profileId);
          return newSet;
        });
      }, 2000);
    } catch (err) {
      console.error('Failed to copy email: ', err);
      const textArea = document.createElement('textarea');
      textArea.value = email;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedEmails(prev => new Set([...prev, profileId]));
        setTimeout(() => {
          setCopiedEmails(prev => {
            const newSet = new Set(prev);
            newSet.delete(profileId);
            return newSet;
          });
        }, 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy failed: ', fallbackErr);
      }
      document.body.removeChild(textArea);
    }
  };

  // Export to CSV function
  const exportToCSV = () => {
    if (filteredProfiles.length === 0) return;

    const csvContent = [
      // CSV Headers
      ['Name', 'Email', 'Phone', 'Location', 'Bio', 'Connections', 'Followers', 'Profile URL', 'Scraped At'].join(','),
      // CSV Data
      ...filteredProfiles.map(profile => [
        `"${(profile.name || '').replace(/"/g, '""')}"`,
        `"${(profile.email || '').replace(/"/g, '""')}"`,
        `"${(profile.phone || '').replace(/"/g, '""')}"`,
        `"${(profile.location || '').replace(/"/g, '""')}"`,
        `"${(profile.bio || '').replace(/"/g, '""')}"`,
        `"${(profile.connections || '').replace(/"/g, '""')}"`,
        `"${(profile.followers || '').replace(/"/g, '""')}"`,
        `"${(profile.profileUrl || '').replace(/"/g, '""')}"`,
        `"${new Date(profile.scrapedAt).toLocaleString()}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `linkedin_profiles_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Recompute filtered and sorted profiles
  useEffect(() => {
    let filtered = [...profiles];

    if (searchTerm) {
      filtered = filtered.filter(profile =>
        profile.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.bio?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    switch (filterBy) {
      case 'withEmail':
        filtered = filtered.filter(profile => profile.email && profile.email.trim() !== '');
        break;
      case 'withPhone':
        filtered = filtered.filter(profile => profile.phone && profile.phone.trim() !== '');
        break;
      case 'withBoth':
        filtered = filtered.filter(profile => 
          profile.email && profile.email.trim() !== '' &&
          profile.phone && profile.phone.trim() !== ''
        );
        break;
      case 'incomplete':
        filtered = filtered.filter(profile => 
          !profile.email || profile.email.trim() === '' ||
          !profile.phone || profile.phone.trim() === ''
        );
        break;
      default:
        break;
    }

    switch (sortBy) {
      case 'recent':
        filtered.sort((a, b) => new Date(b.scrapedAt) - new Date(a.scrapedAt));
        break;
      case 'name':
        filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        break;
      case 'connections':
        filtered.sort((a, b) => {
          const aConn = parseInt(a.connections?.replace(/[^\d]/g, '') || '0');
          const bConn = parseInt(b.connections?.replace(/[^\d]/g, '') || '0');
          return bConn - aConn;
        });
        break;
      default:
        break;
    }

    setFilteredProfiles(filtered);
  }, [profiles, searchTerm, filterBy, sortBy]);

  // Reset to first page only when search/filter/sort change (not on data mutations like delete)
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterBy, sortBy]);

  // Clamp current page if it exceeds total pages after data changes (e.g., deletions)
  useEffect(() => {
    const newTotalPages = Math.max(1, Math.ceil(filteredProfiles.length / profilesPerPage));
    if (currentPage > newTotalPages) {
      setCurrentPage(newTotalPages);
    }
  }, [filteredProfiles.length, profilesPerPage, currentPage]);

  // Fetch data when component mounts or selectedUser changes
  useEffect(() => {
    if (currentUser) {
      fetchProfiles();
      if (isAdmin) {
        fetchUsers();
      }
    }
  }, [currentUser, selectedUser]);

  // Pagination logic
  const indexOfLastProfile = currentPage * profilesPerPage;
  const indexOfFirstProfile = indexOfLastProfile - profilesPerPage;
  const currentProfiles = filteredProfiles.slice(indexOfFirstProfile, indexOfLastProfile);
  const totalPages = Math.ceil(filteredProfiles.length / profilesPerPage);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateMobile = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  // Enhanced Statistics Card Component
  const StatsCard = ({ icon: Icon, title, value, color, percentage, trend }) => (
    <div className="relative bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 shadow-lg border border-slate-200/50 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl overflow-hidden">
      <div 
        className="absolute top-0 left-0 right-0 h-1" 
        style={{ backgroundColor: color }}
      />
      <div className="flex justify-between items-start mb-4 sm:mb-6">
        <div 
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center text-white"
          style={{ backgroundColor: color }}
        >
          <Icon size={isMobile ? 16 : 20} />
        </div>
        <div className="flex items-center gap-1 text-emerald-600 text-xs sm:text-sm font-semibold">
          <TrendingUp size={isMobile ? 10 : 14} />
          <span>{trend || '+12%'}</span>
        </div>
      </div>
      <div>
        <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-800 mb-1 sm:mb-2">
          {value.toLocaleString()}
        </h3>
        <p className="text-slate-500 font-medium text-sm sm:text-base mb-3 sm:mb-4">{title}</p>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${percentage}%`, backgroundColor: color }}
          />
        </div>
      </div>
    </div>
  );

  // Profile Detail Modal Component
  const ProfileDetailModal = () => (
    selectedProfile && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-4 sm:p-6 text-white">
            <button
              onClick={() => setSelectedProfile(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            >
              <X size={16} />
            </button>
            
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-2xl sm:text-3xl font-bold text-white">
                {selectedProfile.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">{selectedProfile.name || 'Unknown'}</h2>
                <p className="text-white/80 text-sm sm:text-base">{selectedProfile.location || 'Location not specified'}</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {selectedProfile.bio && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">About</h3>
                <p className="text-gray-600 leading-relaxed text-sm sm:text-base">{selectedProfile.bio}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {selectedProfile.email && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Mail size={16} className="text-slate-500" />
                    <span className="font-medium text-gray-700">Email</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-800 text-sm break-all">{selectedProfile.email}</span>
                    <button 
                      className="p-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded transition-all duration-200 active:scale-95 flex-shrink-0"
                      onClick={() => copyEmail(selectedProfile.email, selectedProfile._id)}
                      title="Copy email"
                    >
                      {copiedEmails.has(selectedProfile._id) ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              )}

              {selectedProfile.phone && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Phone size={16} className="text-slate-500" />
                    <span className="font-medium text-gray-700">Phone</span>
                  </div>
                  <span className="text-gray-800">{selectedProfile.phone}</span>
                </div>
              )}

              {selectedProfile.connections && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Users size={16} className="text-slate-500" />
                    <span className="font-medium text-gray-700">Connections</span>
                  </div>
                  <span className="text-gray-800">{selectedProfile.connections}</span>
                </div>
              )}

              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar size={16} className="text-slate-500" />
                  <span className="font-medium text-gray-700">Scraped</span>
                </div>
                <span className="text-gray-800 text-sm">{formatDate(selectedProfile.scrapedAt)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {selectedProfile.profileUrl && (
                <a 
                  href={selectedProfile.profileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
                >
                  <ExternalLink size={16} />
                  View LinkedIn Profile
                </a>
              )}
              <button 
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                onClick={() => deleteProfile(selectedProfile._id)}
                disabled={deletingProfiles.has(selectedProfile._id)}
              >
                {deletingProfiles.has(selectedProfile._id) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete Profile
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  );

  // Compact Profile Card Component
  const ProfileCard = ({ profile }) => {
    const isDeleting = deletingProfiles.has(profile._id);

    return (
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-slate-200/50 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-2xl overflow-hidden flex flex-col h-full">
        <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-3 sm:p-4 flex items-center justify-center flex-shrink-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-lg sm:text-xl font-bold text-white">
            <span>{profile.name?.charAt(0)?.toUpperCase() || 'U'}</span>
          </div>
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-amber-400 flex items-center justify-center text-white">
            <Award size={isMobile ? 8 : 10} />
          </div>
        </div>
        
        <div className="p-3 sm:p-4 flex flex-col flex-1">
          <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-2 text-center line-clamp-1">
            {profile.name || 'No Name'}
          </h3>
          <p className="text-slate-500 text-xs sm:text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-2 overflow-hidden">
            {profile.bio || 'No bio available'}
          </p>
          
          <div className="flex flex-col gap-2 mb-3 sm:mb-4 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin size={10} className="text-gray-400 flex-shrink-0" />
              <span className="line-clamp-1">{profile.location || 'Location not specified'}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Users size={10} className="text-gray-400 flex-shrink-0" />
              <span>{profile.connections || '0'} connections</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-2 sm:p-3 mb-auto flex-shrink-0">
            {profile.email && (
              <div className="flex items-center gap-2 text-xs text-slate-700 mb-2">
                <Mail size={10} className="text-slate-500 flex-shrink-0" />
                <span className="flex-1 break-all text-[10px] sm:text-xs">{profile.email}</span>
                <button 
                  className="min-w-5 h-4 sm:min-w-6 sm:h-5 flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white rounded transition-all duration-200 active:scale-95"
                  onClick={() => copyEmail(profile.email, profile._id)}
                  title="Copy email"
                >
                  {copiedEmails.has(profile._id) ? <Check size={10} /> : <Copy size={10} />}
                </button>
              </div>
            )}
            {profile.phone && (
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Phone size={10} className="text-slate-500 flex-shrink-0" />
                <span className="text-[10px] sm:text-xs">{profile.phone}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center px-3 sm:px-4 py-2 sm:py-3 bg-slate-50 border-t border-slate-200 mt-auto flex-shrink-0">
          <div className="flex items-center gap-1 sm:gap-2 text-xs text-slate-500">
            <Calendar size={8} />
            <span className="text-[10px] sm:text-xs">{isMobile ? formatDateMobile(profile.scrapedAt) : formatDate(profile.scrapedAt)}</span>
          </div>
          <div className="flex gap-1 sm:gap-1.5">
            <button 
              className="w-6 h-6 sm:w-7 sm:h-7 bg-blue-500 hover:bg-blue-600 text-white rounded-md flex items-center justify-center transition-all duration-200"
              onClick={() => setSelectedProfile(profile)}
              title="View details"
            >
              <Eye size={isMobile ? 10 : 12} />
            </button>
            {profile.profileUrl && (
              <a 
                href={profile.profileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-6 h-6 sm:w-7 sm:h-7 bg-emerald-500 hover:bg-emerald-600 text-white rounded-md flex items-center justify-center transition-all duration-200"
                title="Open LinkedIn profile"
              >
                <ExternalLink size={isMobile ? 10 : 12} />
              </a>
            )}
            <button 
              className="w-6 h-6 sm:w-7 sm:h-7 bg-red-500 hover:bg-red-600 text-white rounded-md flex items-center justify-center transition-all duration-200 disabled:opacity-50"
              onClick={() => deleteProfile(profile._id)}
              disabled={isDeleting}
              title="Delete profile"
            >
              {isDeleting ? (
                <div className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Trash2 size={isMobile ? 10 : 12} />
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Smart Pagination Component
  const SmartPagination = () => {
    if (totalPages <= 1) return null;

    const getVisiblePages = () => {
      const maxVisible = isMobile ? 3 : 5;
      const half = Math.floor(maxVisible / 2);
      let start = Math.max(currentPage - half, 1);
      let end = Math.min(start + maxVisible - 1, totalPages);
      
      if (end - start + 1 < maxVisible) {
        start = Math.max(end - maxVisible + 1, 1);
      }
      
      return Array.from({ length: end - start + 1 }, (_, i) => start + i);
    };

    const visiblePages = getVisiblePages();

    return (
      <div className="flex items-center justify-center gap-2 mt-8 sm:mt-12 px-4">
        <button
          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
          disabled={currentPage === 1}
          className="p-2 sm:px-4 sm:py-2.5 border border-slate-200 rounded-lg bg-white text-slate-600 text-sm font-medium cursor-pointer transition-all duration-200 hover:bg-slate-50 hover:border-blue-500 hover:text-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={isMobile ? 16 : 20} />
        </button>
        
        <div className="flex gap-1 sm:gap-2">
          {visiblePages.map(pageNum => (
            <button
              key={pageNum}
              onClick={() => setCurrentPage(pageNum)}
              className={`w-8 h-8 sm:w-10 sm:h-10 border border-slate-200 rounded-lg text-sm font-medium cursor-pointer transition-all duration-200 flex items-center justify-center ${
                currentPage === pageNum
                  ? 'bg-blue-500 border-blue-500 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50 hover:border-blue-500 hover:text-blue-500'
              }`}
            >
              {pageNum}
            </button>
          ))}
        </div>
        
        <button
          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="p-2 sm:px-4 sm:py-2.5 border border-slate-200 rounded-lg bg-white text-slate-600 text-sm font-medium cursor-pointer transition-all duration-200 hover:bg-slate-50 hover:border-blue-500 hover:text-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronRight size={isMobile ? 16 : 20} />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200">
      
      <header className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 text-white py-8 sm:py-12 lg:py-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-emerald-500/10 to-amber-500/10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6 sm:gap-8 text-center lg:text-left">
            <div>
              <div className="flex items-center justify-center lg:justify-start gap-3 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Building2 size={isMobile ? 20 : 24} />
                </div>
                <div className="text-left">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                    LinkedIn Analytics
                  </h1>
                  <p className="text-sm sm:text-base text-blue-300 font-medium">
                    Welcome back, {currentUser?.username}! {isAdmin && <span className="text-amber-300">(Admin)</span>}
                  </p>
                </div>
              </div>
              <p className="text-base sm:text-lg lg:text-xl opacity-85 font-light">
                Your personal dashboard for profile management and insights
              </p>
            </div>
            
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex flex-row gap-6 sm:gap-8">
                <div className="text-center">
                  <span className="block text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-400">
                    {stats.total}
                  </span>
                  <span className="block text-xs sm:text-sm opacity-70 font-medium">
                    {isAdmin && selectedUser ? `${selectedUser}'s Profiles` : 'Your Profiles'}
                  </span>
                </div>
                <div className="text-center">
                  <span className="block text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-400">
                    {Math.round((stats.withEmail / stats.total) * 100) || 0}%
                  </span>
                  <span className="block text-xs sm:text-sm opacity-70 font-medium">
                    Data Quality
                  </span>
                </div>
              </div>
              <button
                onClick={() => navigate('/email')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
              >
                <Mail size={16} />
                <span>Send Emails</span>
              </button>
              
              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold transition-all duration-200 border border-white/20"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="py-6 sm:py-8 lg:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Enhanced Statistics Section */}
          <section className="mb-8 sm:mb-12 lg:mb-16">
            <div className="text-center mb-6 sm:mb-8 lg:mb-12">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-800 mb-2">
                Your Analytics Overview
              </h2>
              <p className="text-sm sm:text-base lg:text-lg text-slate-500">
                Real-time insights into your profile collection
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
              <StatsCard
                icon={Users}
                title="Total Profiles"
                value={stats.total}
                color="#0066CC"
                percentage={100}
                trend="+12%"
              />
              <StatsCard
                icon={Mail}
                title="With Email"
                value={stats.withEmail}
                color="#00A76F"
                percentage={Math.round((stats.withEmail / stats.total) * 100) || 0}
                trend="+8%"
              />
              <StatsCard
                icon={Phone}
                title="With Phone"
                value={stats.withPhone}
                color="#FFAB00"
                percentage={Math.round((stats.withPhone / stats.total) * 100) || 0}
                trend="+3%"
              />
              <StatsCard
                icon={Calendar}
                title="Recent Activity"
                value={stats.scrapedToday}
                color="#FF5630"
                percentage={Math.round((stats.scrapedToday / stats.total) * 100) || 0}
                trend="+15%"
              />
            </div>
          </section>

          {/* Enhanced Controls Section */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-10 shadow-lg border border-slate-200/50 mb-8 sm:mb-12">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 sm:mb-8 pb-4 sm:pb-6 border-b border-slate-200 gap-4">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-800">
                Profile Management
              </h3>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
                <button 
                  onClick={fetchProfiles} 
                  className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none border border-slate-200"
                  disabled={loading}
                >
                  <RefreshCw size={16} />
                  {loading ? 'Loading...' : 'Refresh Data'}
                </button>
                <button 
                  onClick={exportToCSV} 
                  className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  disabled={filteredProfiles.length === 0}
                >
                  <Download size={16} />
                  Export CSV
                </button>
              </div>
            </div>
            
            <div className="space-y-4 sm:space-y-6 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-8 lg:items-end mb-4 sm:mb-6">
              <div className="lg:col-span-2">
                <div className="relative flex items-center">
                  <Search size={16} className="absolute left-3 sm:left-4 text-slate-500 z-10" />
                  <input
                    type="text"
                    placeholder="Search profiles, emails, locations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 sm:pl-12 pr-4 sm:pr-5 py-3 sm:py-4 border-2 border-slate-200 rounded-xl text-sm sm:text-base bg-slate-50 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-2 sm:focus:ring-4 focus:ring-blue-100 transition-all duration-300"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-4 sm:gap-8">
                {/* Admin User Filter */}
                {isAdmin && (
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-700">
                      View user's profiles:
                    </label>
                    <div className="relative flex items-center">
                      <UserCheck size={14} className="absolute left-3 text-slate-500 z-10" />
                      <select
                        value={selectedUser}
                        onChange={(e) => setSelectedUser(e.target.value)}
                        className="pl-9 pr-3 py-2.5 sm:py-3 border-2 border-slate-200 rounded-lg bg-white text-xs sm:text-sm cursor-pointer focus:outline-none focus:border-blue-500 transition-colors w-full sm:min-w-40"
                      >
                        <option value="">All Users</option>
                        {users.map(user => (
                          <option key={user._id} value={user.username}>
                            {user.username}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4 sm:gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-700">
                      Filter by:
                    </label>
                    <div className="relative flex items-center">
                      <Filter size={14} className="absolute left-3 text-slate-500 z-10" />
                      <select
                        value={filterBy}
                        onChange={(e) => setFilterBy(e.target.value)}
                        className="pl-9 pr-3 py-2.5 sm:py-3 border-2 border-slate-200 rounded-lg bg-white text-xs sm:text-sm cursor-pointer focus:outline-none focus:border-blue-500 transition-colors w-full sm:min-w-40"
                      >
                        <option value="all">All Profiles</option>
                        <option value="withEmail">With Email</option>
                        <option value="withPhone">With Phone</option>
                        <option value="withBoth">Complete Data</option>
                        <option value="incomplete">Incomplete Data</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-700">
                      Sort by:
                    </label>
                    <div className="relative flex items-center">
                      <BarChart3 size={14} className="absolute left-3 text-slate-500 z-10" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="pl-9 pr-3 py-2.5 sm:py-3 border-2 border-slate-200 rounded-lg bg-white text-xs sm:text-sm cursor-pointer focus:outline-none focus:border-blue-500 transition-colors w-full sm:min-w-40"
                      >
                        <option value="recent">Most Recent</option>
                        <option value="name">Name (A-Z)</option>
                        <option value="connections">Most Connected</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-slate-500 text-sm">
              <span className="font-semibold">
                Showing {currentProfiles.length} of {filteredProfiles.length} profiles
              </span>
              {searchTerm && (
                <span className="text-blue-500">
                  for "<strong>{searchTerm}</strong>"
                </span>
              )}
              {isAdmin && selectedUser && (
                <span className="text-purple-500">
                  for user "<strong>{selectedUser}</strong>"
                </span>
              )}
            </div>
          </section>

          {/* Enhanced Profiles Grid */}
          <section className="mb-8 sm:mb-12">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-6 sm:mb-8" />
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-700 mb-2">
                  Loading Profiles
                </h3>
                <p className="text-gray-500 text-sm sm:text-base">
                  Please wait while we fetch the data...
                </p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-6 sm:mb-8">
                  <Building2 size={isMobile ? 32 : 48} />
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-700 mb-2">
                  Failed to Load Profiles
                </h3>
                <p className="text-gray-500 mb-6 sm:mb-8 text-sm sm:text-base px-4">{error}</p>
                <button 
                  onClick={fetchProfiles} 
                  className="flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 border border-slate-200"
                >
                  Try Again
                </button>
              </div>
            ) : currentProfiles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {currentProfiles.map((profile) => (
                  <ProfileCard key={profile._id} profile={profile} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-100 flex items-center justify-center text-gray-400 mb-6 sm:mb-8">
                  <Building2 size={isMobile ? 32 : 48} />
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-700 mb-2">
                  No Profiles Found
                </h3>
                <p className="text-gray-500 mb-6 sm:mb-8 text-sm sm:text-base px-4">
                  {searchTerm || filterBy !== 'all' || selectedUser
                    ? 'Try adjusting your search criteria or filters.'
                    : 'Start by adding some LinkedIn profiles to see them here.'
                  }
                </p>
                <button 
                  onClick={() => {
                    setSearchTerm('');
                    setFilterBy('all');
                    setSelectedUser('');
                  }} 
                  className="flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 border border-slate-200"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </section>

          {/* Smart Pagination */}
          <SmartPagination />
        </div>
      </main>

      {/* Profile Detail Modal */}
      <ProfileDetailModal />
    </div>
  );
};

export default Dashboard;
