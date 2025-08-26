import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { 
  Mail, 
  Users, 
  Search, 
  Send, 
  CheckCircle, 
  XCircle, 
  ArrowLeft, 
  UserCheck, 
  MessageSquare, 
  Target,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Download,
  Settings,
  Zap,
  Globe,
  BarChart3,
  Star,
  Clock,
  Shield,
  Phone,
  Calendar,
  Info
} from 'lucide-react';
 

const EmailSenderPage = () => {
  // State management
  const [profiles, setProfiles] = useState([]);
  const [selectedProfiles, setSelectedProfiles] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [filterBy, setFilterBy] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [profilesPerPage] = useState(8);
  const [validationErrors, setValidationErrors] = useState({});
  const [activeTab, setActiveTab] = useState('compose');
  const [scheduleEmail, setScheduleEmail] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('');
  const [includeSignature, setIncludeSignature] = useState(true);
  const [personalInfo, setPersonalInfo] = useState({
    fullName: '',
    senderEmail: '',
    senderPassword: '',
    senderDepartment: '',
    senderInstitution: '',
    linkedinProfile: '',
    githubProfile: '',
    facebookProfile: '',
    logoImage: ''
  });
  const [savingPersonalInfo, setSavingPersonalInfo] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    withEmail: 0,
    withPhone: 0,
    scrapedToday: 0,
    emails: { totalSent: 0, sentTodayProfiles: 0 },
    totalTags: 0,
    emailPercentage: 0,
    phonePercentage: 0,
    username: '',
    isAdmin: false,
    viewingAllUsers: false,
  });
  const [statsUpdatedAt, setStatsUpdatedAt] = useState(null);
  
  // New state for credentials management
  const [credentials, setCredentials] = useState({
    senderEmail: '',
    senderPassword: '',
    confirmPassword: ''
  });
  const [updatingCredentials, setUpdatingCredentials] = useState(false);
  const [credentialsError, setCredentialsError] = useState('');
  const [credentialsSuccess, setCredentialsSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const navigate = useNavigate();

  // Token helpers for dynamic name
  const NAME_TOKEN_REGEX = /\{\{\s*name\s*\}\}/i;
  const NAME_TOKEN_REGEX_GLOBAL = /\{\{\s*name\s*\}\}/gi;
  const highlightsRef = React.useRef(null);
  const textareaRef = React.useRef(null);

  const escapeHtml = (text) => {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const getHighlightedBodyHtml = () => {
    const TOKEN_SENTINEL = '___TOKEN_NAME_PLACEHOLDER___';
    const withSentinel = (emailBody || '').replace(NAME_TOKEN_REGEX_GLOBAL, TOKEN_SENTINEL);
    const escaped = escapeHtml(withSentinel);
    return escaped.replaceAll(
      TOKEN_SENTINEL,
      '<span class="token-name">{{name}}</span>'
    );
  };

  // Build HTML signature exactly like backend for accurate preview
  const generateSignaturePreviewHTML = () => {
    const emailData = {
      senderName: personalInfo.fullName || '',
      senderDepartment: personalInfo.senderDepartment || '',
      senderInstitution: personalInfo.senderInstitution || '',
      linkedinProfile: personalInfo.linkedinProfile || '',
      githubProfile: personalInfo.githubProfile || '',
      facebookProfile: personalInfo.facebookProfile || '',
      logoImage: personalInfo.logoImage || ''
    };

    let signatureHTML = `
      <table style="width: auto; border: none;">
        <tr>
          <td style="vertical-align: top; text-align: right; padding-right: 15px;">
            <img src="${emailData.logoImage || 'https://via.placeholder.com/85'}" alt="${emailData.senderInstitution} Logo" style="width: 85px;">
          </td>
          <td style="vertical-align: top; text-align: left;">
            <strong>${emailData.senderName}</strong><br>
            ${emailData.senderDepartment}<br>
            ${emailData.senderInstitution}<br>
    `;

    if (emailData.linkedinProfile || emailData.githubProfile || emailData.facebookProfile) {
      signatureHTML += '<div style="margin-top: 10px;">';
      if (emailData.linkedinProfile) {
        signatureHTML += `
          <a href="${emailData.linkedinProfile}">
            <img src="https://cdn-icons-png.flaticon.com/512/174/174857.png" alt="LinkedIn" style="width: 20px; margin-right: 7px;">
          </a>
        `;
      }
      if (emailData.githubProfile) {
        signatureHTML += `
          <a href="${emailData.githubProfile}">
            <img src="https://cdn-icons-png.flaticon.com/512/25/25231.png" alt="GitHub" style="width: 20px; margin-right: 7px;">
          </a>
        `;
      }
      if (emailData.facebookProfile) {
        signatureHTML += `
          <a href="${emailData.facebookProfile}">
            <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="Facebook" style="width: 20px;">
          </a>
        `;
      }
      signatureHTML += '</div>';
    }

    signatureHTML += `
          </td>
        </tr>
      </table>
    `;

    return signatureHTML;
  };

  // Generate signature preview JSX that matches exactly with Email Preview
  const SignaturePreview = () => {
    return (
      <div className="pt-4">
        <div className="flex items-start gap-2">
          <div className="shrink-0">
            <img
              src={personalInfo.logoImage || 'https://via.placeholder.com/85'}
              alt={personalInfo.senderInstitution ? `${personalInfo.senderInstitution} Logo` : 'Logo'}
              className="w-20 h-20 object-contain rounded"
            />
          </div>
          <div className="text-gray-800">
            <div className="font-semibold">{personalInfo.fullName || 'Your Name'}</div>
            {personalInfo.senderDepartment && (
              <div>{personalInfo.senderDepartment}</div>
            )}
            {personalInfo.senderInstitution && (
              <div>{personalInfo.senderInstitution}</div>
            )}
            {(personalInfo.linkedinProfile || personalInfo.githubProfile || personalInfo.facebookProfile) && (
              <div className="mt-1 flex items-center gap-3">
                {personalInfo.linkedinProfile && (
                  <a href={personalInfo.linkedinProfile} target="_blank" rel="noreferrer">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/174/174857.png"
                      alt="LinkedIn"
                      className="w-5 h-5"
                    />
                  </a>
                )}
                {personalInfo.githubProfile && (
                  <a href={personalInfo.githubProfile} target="_blank" rel="noreferrer">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/25/25231.png"
                      alt="GitHub"
                      className="w-5 h-5"
                    />
                  </a>
                )}
                {personalInfo.facebookProfile && (
                  <a href={personalInfo.facebookProfile} target="_blank" rel="noreferrer">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/733/733547.png"
                      alt="Facebook"
                      className="w-5 h-5"
                    />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Fetch profiles on component mount
  useEffect(() => {
    fetchProfiles();
    fetchPersonalInfo();
  }, []);

  // Fetch overall stats for analytics tab
  const fetchStats = useCallback(async () => {
    try {
      const response = await api.getStats();
      const data = response?.data || {};
      setStats({
        total: data.total || 0,
        withEmail: data.withEmail || 0,
        withPhone: data.withPhone || 0,
        scrapedToday: data.scrapedToday || 0,
        emails: {
          totalSent: data.emails?.totalSent || 0,
          sentTodayProfiles: data.emails?.sentTodayProfiles || 0,
        },
        totalTags: data.totalTags || 0,
        emailPercentage: typeof data.emailPercentage === 'number' ? data.emailPercentage : (data.total > 0 ? Math.round(((data.withEmail || 0) / data.total) * 100) : 0),
        phonePercentage: typeof data.phonePercentage === 'number' ? data.phonePercentage : (data.total > 0 ? Math.round(((data.withPhone || 0) / data.total) * 100) : 0),
        username: data.username || '',
        isAdmin: !!data.isAdmin,
        viewingAllUsers: !!data.viewingAllUsers,
      });
      setStatsUpdatedAt(new Date().toISOString());
    } catch (err) {
      // silent fail for analytics
    }
  }, []);

  // Refresh stats when switching to analytics tab
  useEffect(() => {
    if (activeTab === 'analytics') {
      fetchStats();
    }
  }, [activeTab, fetchStats]);

  // Auto-clear messages after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // Fetch profiles from API
  const fetchProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    try {
      const response = await api.getProfiles();
      const profilesData = response.data || [];
      
      // Validate and filter profiles with email addresses
      const validProfiles = profilesData.filter(profile => 
        profile.email && 
        profile.email.trim() !== '' && 
        isValidEmail(profile.email)
      );
      
      setProfiles(validProfiles);
      
      if (validProfiles.length !== profilesData.length) {
        setMessage({
          type: 'warning',
          text: `${profilesData.length - validProfiles.length} profiles excluded due to missing or invalid email addresses.`
        });
      }
    } catch (error) {
      console.error('Failed to load profiles:', error);
      setMessage({
        type: 'error',
        text: 'Failed to load profiles. Please check your connection and try again.'
      });
    } finally {
      setLoadingProfiles(false);
    }
  }, []);

  // Fetch user's personal email info
  const fetchPersonalInfo = useCallback(async () => {
    try {
      const response = await api.getPersonalEmailInfo();
      if (response && response.data) {
        setPersonalInfo({
          fullName: response.data.fullName || '',
          senderEmail: response.data.senderEmail || '',
          senderPassword: '',
          senderDepartment: response.data.senderDepartment || '',
          senderInstitution: response.data.senderInstitution || '',
          linkedinProfile: response.data.linkedinProfile || '',
          githubProfile: response.data.githubProfile || '',
          facebookProfile: response.data.facebookProfile || '',
          logoImage: response.data.logoImage || ''
        });
        
        // Also populate credentials state
        setCredentials({
          senderEmail: response.data.senderEmail || '',
          senderPassword: '',
          confirmPassword: ''
        });
      }
    } catch (error) {
      // silent fail
    }
  }, []);

  // Save user's personal email info
  const savePersonalInfo = async () => {
    setSavingPersonalInfo(true);
    try {
      const payload = { ...personalInfo };
      if (!payload.senderPassword) {
        delete payload.senderPassword;
      }
      const response = await api.savePersonalEmailInfo(payload);
      if (response && response.data && response.data.message) {
        setMessage({ type: 'success', text: 'Personal email info saved successfully.' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save personal email info.' });
    } finally {
      setSavingPersonalInfo(false);
    }
  };

  // Update sender credentials only
  const updateCredentials = async () => {
    // Clear previous messages
    setCredentialsError('');
    setCredentialsSuccess('');
    
    // Validation
    if (!credentials.senderEmail.trim()) {
      setCredentialsError('Email is required');
      return;
    }
    
    if (!credentials.senderPassword) {
      setCredentialsError('Password is required');
      return;
    }
    
    if (credentials.senderPassword !== credentials.confirmPassword) {
      setCredentialsError('Passwords do not match');
      return;
    }
    
    if (credentials.senderPassword.length < 6) {
      setCredentialsError('Password must be at least 6 characters long');
      return;
    }
    
    setUpdatingCredentials(true);
    
    try {
      const response = await api.updateSenderCredentials({
        senderEmail: credentials.senderEmail.trim(),
        senderPassword: credentials.senderPassword
      });
      
      if (response && response.data && response.data.message) {
        setCredentialsSuccess('Sender credentials updated successfully!');
        
        // Update personalInfo state to reflect the change
        setPersonalInfo(prev => ({
          ...prev,
          senderEmail: credentials.senderEmail.trim()
        }));
        
        // Clear the form
        setCredentials({
          senderEmail: credentials.senderEmail.trim(),
          senderPassword: '',
          confirmPassword: ''
        });
        
        // Clear success message after 3 seconds
        setTimeout(() => setCredentialsSuccess(''), 3000);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to update sender credentials';
      setCredentialsError(errorMessage);
    } finally {
      setUpdatingCredentials(false);
    }
  };

  // Email validation function
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Form validation
  const validateForm = () => {
    const errors = {};
    
    if (!emailSubject.trim()) {
      errors.subject = 'Email subject is required';
    } else if (emailSubject.length > 150) {
      errors.subject = 'Subject must be less than 150 characters';
    }
    
    if (!emailBody.trim()) {
      errors.body = 'Email body is required';
    } else if (emailBody.length < 10) {
      errors.body = 'Email body must be at least 10 characters';
    }
    
    if (selectedProfiles.length === 0) {
      errors.recipients = 'Please select at least one recipient';
    }
    
    if (scheduleEmail && !scheduledTime) {
      errors.schedule = 'Please select a scheduled time';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle profile selection
  const handleSelectProfile = (profile) => {
    setSelectedProfiles(prev => {
      const isSelected = prev.some(p => p._id === profile._id);
      if (isSelected) {
        return prev.filter(p => p._id !== profile._id);
      } else {
        return [...prev, profile];
      }
    });
  };

  // Handle select all profiles
  const handleSelectAll = () => {
    const filtered = getFilteredProfiles();
    if (selectedProfiles.length === filtered.length) {
      setSelectedProfiles([]);
    } else {
      setSelectedProfiles([...filtered]);
    }
  };

  // Get filtered profiles based on search and filter criteria
  const getFilteredProfiles = useCallback(() => {
    return profiles.filter(profile => {
      const name = (profile.name || profile.fullName || '').toLowerCase();
      const email = (profile.email || '').toLowerCase();
      const company = (profile.company || '').toLowerCase();
      const position = (profile.position || profile.title || '').toLowerCase();
      const search = searchTerm.toLowerCase();
      
      const matchesSearch = name.includes(search) || 
                           email.includes(search) || 
                           company.includes(search) ||
                           position.includes(search);
      
      if (filterBy === 'all') return matchesSearch;
      if (filterBy === 'selected') return matchesSearch && selectedProfiles.some(p => p._id === profile._id);
      if (filterBy === 'unselected') return matchesSearch && !selectedProfiles.some(p => p._id === profile._id);
      
      return matchesSearch;
    });
  }, [profiles, searchTerm, filterBy, selectedProfiles]);

  // Get paginated profiles
  const getPaginatedProfiles = () => {
    const filtered = getFilteredProfiles();
    const startIndex = (currentPage - 1) * profilesPerPage;
    const endIndex = startIndex + profilesPerPage;
    return filtered.slice(startIndex, endIndex);
  };

  // Handle email sending
  const handleSendEmails = async () => {
    if (!validateForm()) {
      setMessage({
        type: 'error',
        text: 'Please fix the form errors before sending.'
      });
      return;
    }

    setSending(true);
    setMessage(null);

    try {
      const recipients = selectedProfiles.map(profile => ({
        name: profile.name || profile.fullName || 'Professional',
        email: profile.email
      }));

      const requestPayload = {
        recipients,
        emailSubject: emailSubject.trim(),
        emailBody: emailBody.trim(),
        includeSignature
      };

      // Include schedule when enabled so backend delays sending instead of sending immediately
      if (scheduleEmail && scheduledTime) {
        // Convert to ISO to include timezone offset for accurate scheduling on server
        requestPayload.scheduleAt = new Date(scheduledTime).toISOString();
      }

      const response = await api.sendBulkEmails(requestPayload);

      if (response.data.success) {
        const { results } = response.data;
        setMessage({
          type: 'success',
          text: `Email campaign completed! Sent: ${results.successful?.length || 0}, Scheduled: ${results.scheduled?.length || 0}, Failed: ${results.failed?.length || 0}`,
          results
        });
        resetForm();
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          'Failed to send emails. Please try again.';
      
      setMessage({
        type: 'error',
        text: errorMessage
      });
    } finally {
      setSending(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setSelectedProfiles([]);
    setEmailSubject('');
    setEmailBody('');
    setValidationErrors({});
    setShowPreview(false);
    setScheduleEmail(false);
    setScheduledTime('');
    setIncludeSignature(true);
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  // Calculate pagination data
  const filteredProfiles = getFilteredProfiles();
  const totalPages = Math.ceil(filteredProfiles.length / profilesPerPage);
  const paginatedProfiles = getPaginatedProfiles();

  // Message component
  const MessageComponent = ({ message }) => {
    if (!message) return null;

    const icons = {
      success: <CheckCircle className="w-5 h-5" />,
      error: <XCircle className="w-5 h-5" />,
      warning: <AlertCircle className="w-5 h-5" />
    };

    const colors = {
      success: 'bg-green-50 border-green-200 text-green-800 border-l-green-500',
      error: 'bg-red-50 border-red-200 text-red-800 border-l-red-500',
      warning: 'bg-yellow-50 border-yellow-200 text-yellow-800 border-l-yellow-500'
    };

    return (
      <div className={`p-4 rounded-lg border-l-4 ${colors[message.type]} mb-6 shadow-sm`}>
        <div className="flex items-start space-x-3">
          {icons[message.type]}
          <div className="flex-1">
            <p className="font-semibold">{message.text}</p>
            {message.results && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center space-x-1 text-green-700">
                    <CheckCircle className="w-4 h-4" />
                    <span>Successful: {message.results.successful?.length || 0}</span>
                  </div>
                  {message.results.failed?.length > 0 && (
                    <div className="flex items-center space-x-1 text-red-700">
                      <XCircle className="w-4 h-4" />
                      <span>Failed: {message.results.failed.length}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setMessage(null)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Professional Header */}
      <div className="bg-white shadow-lg border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-6">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center space-x-2 text-gray-600 hover:text-indigo-600 transition-all duration-200 group"
              >
                <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                <span className="font-medium">Back</span>
              </button>
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl">
                  <Mail className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Email Campaign Studio</h1>
                  <p className="text-sm text-gray-600 mt-1">Professional email outreach platform</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              <div className="hidden md:flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2 text-gray-600 bg-gray-50 px-4 py-2 rounded-lg">
                  <Users className="w-4 h-4 text-indigo-500" />
                  <span className="font-semibold">{profiles.length}</span>
                  <span>Total Contacts</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600 bg-indigo-50 px-4 py-2 rounded-lg">
                  <Target className="w-4 h-4 text-indigo-500" />
                  <span className="font-semibold">{selectedProfiles.length}</span>
                  <span>Selected</span>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button onClick={() => setActiveTab('settings')} className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <MessageComponent message={message} />

        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="border-b border-gray-200 bg-white rounded-t-xl">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'compose', label: 'Compose', icon: MessageSquare },
                { id: 'recipients', label: 'Recipients', icon: Users },
                { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                { id: 'credentials', label: 'Credentials', icon: Shield },
                { id: 'settings', label: 'Settings', icon: Settings }
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center space-x-2 py-4 px-2 border-b-2 font-medium text-sm transition-all ${
                    activeTab === id
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Left Panel - Recipients (hidden for analytics/settings) */}
          {(activeTab === 'compose' || activeTab === 'recipients') && (
          <div className="xl:col-span-2">

            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-500 to-blue-600 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-white">Contact Directory</h2>
                    <p className="text-indigo-100 mt-1">Select your email recipients</p>
                  </div>
                  <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>

              <div className="p-6">
                {/* Search and Filters */}
                <div className="space-y-4 mb-6">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search contacts by name, email, company..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <select
                      value={filterBy}
                      onChange={(e) => setFilterBy(e.target.value)}
                      className="px-4 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    >
                      <option value="all">All Contacts</option>
                      <option value="selected">Selected Only</option>
                      <option value="unselected">Unselected Only</option>
                    </select>

                    {filteredProfiles.length > 0 && (
                      <button
                        onClick={handleSelectAll}
                        className="flex items-center space-x-2 px-4 py-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-all font-medium"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>
                          {selectedProfiles.length === filteredProfiles.length ? 'Deselect All' : 'Select All'}
                          ({filteredProfiles.length})
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Profiles List */}
                {loadingProfiles ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
                      <p className="text-gray-600 font-medium">Loading contacts...</p>
                    </div>
                  </div>
                ) : paginatedProfiles.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="bg-gray-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                      <Users className="w-10 h-10 text-gray-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No contacts found</h3>
                    <p className="text-gray-500">
                      {searchTerm ? 'Try adjusting your search criteria.' : 'No contacts available in your directory.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedProfiles.map((profile) => {
                        const isSelected = selectedProfiles.some(p => p._id === profile._id);
                        return (
                          <div
                            key={profile._id}
                            className={`group p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 hover:shadow-md ${
                              isSelected 
                                ? 'border-indigo-300 bg-indigo-50 shadow-sm' 
                                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                            }`}
                            onClick={() => handleSelectProfile(profile)}
                          >
                            <div className="flex items-center space-x-4">
                              <div className={`relative w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300 group-hover:border-gray-400'
                              }`}>
                                {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <h3 className="font-semibold text-gray-900 truncate text-lg">
                                    {profile.name || profile.fullName || 'Unknown Name'}
                                  </h3>
                                  {profile.company && (
                                    <span className="text-xs font-medium text-indigo-600 bg-indigo-100 px-2 py-1 rounded-full">
                                      {profile.company}
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600 truncate flex items-center">
                                  <Mail className="w-3 h-3 mr-1" />
                                  {profile.email}
                                </p>
                                {profile.lastEmailSentAt && (
                                  <p className="text-[11px] text-gray-400 mt-0.5">Last sent: {new Date(profile.lastEmailSentAt).toLocaleString()}</p>
                                )}
                                {profile.position && (
                                  <p className="text-xs text-gray-500 truncate mt-1">
                                    {profile.position}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Enhanced Pagination */}
                    {totalPages > 1 && (
                      <div className="mt-8 flex items-center justify-between border-t border-gray-100 pt-6">
                        <div className="flex items-center text-sm text-gray-500">
                          Showing {((currentPage - 1) * profilesPerPage) + 1} to {Math.min(currentPage * profilesPerPage, filteredProfiles.length)} of {filteredProfiles.length} contacts
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border-2 border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          >
                            Previous
                          </button>
                          <div className="flex space-x-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              const page = i + 1;
                              return (
                                <button
                                  key={page}
                                  onClick={() => handlePageChange(page)}
                                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                                    currentPage === page
                                      ? 'bg-indigo-600 text-white shadow-lg'
                                      : 'text-gray-500 bg-white border border-gray-200 hover:bg-gray-50'
                                  }`}
                                >
                                  {page}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border-2 border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
          )}

          {/* Right Panel - Email Composition */}
          <div className={`${(activeTab === 'compose' || activeTab === 'recipients') ? 'xl:col-span-2' : 'xl:col-span-4'} space-y-6`}>
            

            {/* Email Composition */}
            {activeTab === 'compose' && (
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 to-pink-600 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white">Compose Message</h3>
                    <p className="text-purple-100 mt-1">Create your email content</p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm px-3 py-2 rounded-lg text-white hover:bg-white/30 transition-all"
                    >
                      {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span className="text-sm font-medium">{showPreview ? 'Hide' : 'Preview'}</span>
                    </button>
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Subject */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Email Subject *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Enter a compelling subject line..."
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all text-lg ${
                        validationErrors.subject ? 'border-red-300' : 'border-gray-200'
                      }`}
                      maxLength={150}
                    />
                    <div className="absolute right-3 top-3 text-sm text-gray-400">
                      {emailSubject.length}/150
                    </div>
                  </div>
                  {validationErrors.subject && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <AlertCircle className="w-4 h-4 mr-1" />
                      {validationErrors.subject}
                    </p>
                  )}
                </div>

                {/* Body */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-1">
                    Email Message *
                  </label>
                  <div className="text-xs text-gray-500 mb-2">
                    Tip: Use <code className="px-1 py-0.5 bg-gray-100 rounded-md">{'{{'}name{'}}'}</code> to insert each recipient's name.
                  </div>
                  <div
                    className={`email-editor border-2 rounded-xl focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-purple-500 transition-all ${
                      validationErrors.body ? 'border-red-300' : 'border-gray-200'
                    }`}
                  >
                    <div
                      className="highlights px-4 py-3"
                      ref={highlightsRef}
                      dangerouslySetInnerHTML={{ __html: getHighlightedBodyHtml() }}
                    />
                    <textarea
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      onScroll={(e) => {
                        if (highlightsRef.current) {
                          highlightsRef.current.scrollTop = e.target.scrollTop;
                          highlightsRef.current.scrollLeft = e.target.scrollLeft;
                        }
                      }}
                      placeholder="Write your message here... Use a professional tone and clear call-to-action."
                      rows={12}
                      className="editor-textarea w-full px-4 py-3 resize-y outline-none bg-transparent"
                      ref={textareaRef}
                    />
                  </div>
                  {validationErrors.body && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <AlertCircle className="w-4 h-4 mr-1" />
                      {validationErrors.body}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-2 text-sm text-gray-500">
                    <span>{emailBody.length} characters</span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span>~{Math.ceil(emailBody.split(' ').length / 200)} min read</span>
                    </span>
                  </div>
                </div>

                {/* Recipients Error */}
                {validationErrors.recipients && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-sm text-red-600 flex items-center">
                      <XCircle className="w-4 h-4 mr-2" />
                      {validationErrors.recipients}
                    </p>
                  </div>
                )}

                {/* Email Preview */}
                {showPreview && (emailSubject || emailBody) && (
                  <div className="border-2 border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                      <h4 className="font-semibold text-gray-900 flex items-center">
                        <Eye className="w-4 h-4 mr-2" />
                        Email Preview
                      </h4>
                    </div>
                    <div className="p-6 bg-white">
                      <div className="space-y-4">
                        <div className="pb-4 border-b border-gray-100">
                          <div className="text-sm text-gray-600 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">Subject:</span>
                              <span className="text-xs bg-gray-100 px-2 py-1 rounded-full">Preview</span>
                            </div>
                            <p className="text-lg font-semibold text-gray-900">
                              {(() => {
                                const sampleName = (selectedProfiles[0]?.name || selectedProfiles[0]?.fullName || 'Recipient');
                                if (!emailSubject) return 'No subject';
                                return emailSubject.replace(NAME_TOKEN_REGEX_GLOBAL, sampleName);
                              })()}
                            </p>
                          </div>
                          <div className="mt-3 text-sm text-gray-600">
                            <span className="font-medium">To:</span>
                            <span className="ml-2">{selectedProfiles.length} recipient{selectedProfiles.length !== 1 ? 's' : ''}</span>
                            {scheduleEmail && scheduledTime && (
                              <span className="ml-4 text-indigo-600">
                                📅 Scheduled for {new Date(scheduledTime).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="prose max-w-none">
                          <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                            {(() => {
                              const sampleName = (selectedProfiles[0]?.name || selectedProfiles[0]?.fullName || 'Recipient');
                              const hasToken = NAME_TOKEN_REGEX.test(emailBody || '');
                              if (hasToken) {
                                return (emailBody || '').replace(NAME_TOKEN_REGEX_GLOBAL, sampleName);
                              }
                              // No token: do not auto-add any greeting; respect user's exact content
                              return (emailBody || 'No message content');
                            })()}
                          </div>
                          {/* Signature Preview */}
                          {includeSignature && (
                            <div className="pt-4">
                              <div className="flex items-start gap-2">
                                <div className="shrink-0">
                                  <img
                                    src={personalInfo.logoImage || 'https://via.placeholder.com/85'}
                                    alt={personalInfo.senderInstitution ? `${personalInfo.senderInstitution} Logo` : 'Logo'}
                                    className="w-20 h-20 object-contain rounded"
                                  />
                                </div>
                                <div className="text-gray-800">
                                  <div className="font-semibold">{personalInfo.fullName || 'Your Name'}</div>
                                  {personalInfo.senderDepartment && (
                                    <div>{personalInfo.senderDepartment}</div>
                                  )}
                                  {personalInfo.senderInstitution && (
                                    <div>{personalInfo.senderInstitution}</div>
                                  )}
                                  {(personalInfo.linkedinProfile || personalInfo.githubProfile || personalInfo.facebookProfile) && (
                                    <div className="mt-1 flex items-center gap-3">
                                      {personalInfo.linkedinProfile && (
                                        <a href={personalInfo.linkedinProfile} target="_blank" rel="noreferrer">
                                          <img
                                            src="https://cdn-icons-png.flaticon.com/512/174/174857.png"
                                            alt="LinkedIn"
                                            className="w-5 h-5"
                                          />
                                        </a>
                                      )}
                                      {personalInfo.githubProfile && (
                                        <a href={personalInfo.githubProfile} target="_blank" rel="noreferrer">
                                          <img
                                            src="https://cdn-icons-png.flaticon.com/512/25/25231.png"
                                            alt="GitHub"
                                            className="w-5 h-5"
                                          />
                                        </a>
                                      )}
                                      {personalInfo.facebookProfile && (
                                        <a href={personalInfo.facebookProfile} target="_blank" rel="noreferrer">
                                          <img
                                            src="https://cdn-icons-png.flaticon.com/512/733/733547.png"
                                            alt="Facebook"
                                            className="w-5 h-5"
                                          />
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-4 border-t border-gray-100">

                  {/* Include Signature */}
                  <div className="flex items-center space-x-3">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={includeSignature}
                        onChange={(e) => setIncludeSignature(e.target.checked)}
                        className="text-indigo-600 focus:ring-indigo-500 rounded"
                      />
                      <span className="font-medium text-gray-900">Include signature</span>
                    </label>
                  </div>

                  {/* Schedule Email controls (Gmail-like) */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={scheduleEmail}
                        onChange={(e) => setScheduleEmail(e.target.checked)}
                        className="text-indigo-600 focus:ring-indigo-500 rounded"
                      />
                      <span className="font-medium text-gray-900">Schedule send</span>
                    </label>
                    {scheduleEmail && (
                      <div className="w-64">
                        <input
                          type="datetime-local"
                          value={scheduledTime}
                          min={new Date(Date.now() + 60000).toISOString().slice(0,16)}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className={`w-full px-3 py-2 border-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                            validationErrors.schedule ? 'border-red-300' : 'border-gray-200'
                          }`}
                        />
                      </div>
                    )}
                  </div>

                  {/* Send Button */}
                  <button
                    onClick={handleSendEmails}
                    disabled={sending}
                    className="w-full px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {sending ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-6 h-6" />
                        <span>Send Campaign</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
            )}

            {/* Recipients Tab */}
            {activeTab === 'recipients' && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white">Selected Recipients</h3>
                      <p className="text-blue-100 mt-1">Review your selected contacts</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">
                      {selectedProfiles.length} Recipient{selectedProfiles.length !== 1 ? 's' : ''}
                    </h4>
                    <button
                      onClick={() => setSelectedProfiles([])}
                      className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-4">
                    {selectedProfiles.map((profile) => (
                      <div
                        key={profile._id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center">
                            <UserCheck className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div>
                            <h5 className="font-semibold text-gray-900">{profile.name || profile.fullName || 'Unknown Name'}</h5>
                            <p className="text-sm text-gray-600">{profile.email}</p>
                            {profile.company && <p className="text-xs text-gray-500">{profile.company}</p>}
                          </div>
                        </div>
                        <button
                          onClick={() => handleSelectProfile(profile)}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Analytics Tab */}
            {activeTab === 'analytics' && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-green-500 to-teal-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white">Analytics</h3>
                      <p className="text-green-100 mt-1">Track your email campaign performance</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                      <BarChart3 className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {/* Summary context */}
                  {(stats.username || stats.viewingAllUsers) && (
                    <div className="mb-4 text-sm text-gray-600">
                      <span className="font-medium">User:</span> {stats.username || 'N/A'}
                      {stats.isAdmin && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-700 align-middle">Admin</span>
                      )}
                      {stats.viewingAllUsers && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-indigo-100 text-indigo-700 align-middle">All Users</span>
                      )}
                      {statsUpdatedAt && (
                        <span className="ml-2 text-gray-400">• Updated {new Date(statsUpdatedAt).toLocaleString()}</span>
                      )}
                      <button
                        onClick={fetchStats}
                        className="ml-3 inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
                        title="Refresh analytics"
                      >
                        Refresh
                      </button>
                    </div>
                  )}

                  {/* Metric cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Total Contacts */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Total Contacts</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.total}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>{stats.scrapedToday} scraped today</span>
                        </div>
                      </div>
                    </div>

                    {/* Contacts with Email */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Contacts with Email</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.withEmail}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>{stats.emailPercentage}% coverage</span>
                        </div>
                      </div>
                      <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500"
                          style={{ width: `${Math.min(100, Math.max(0, stats.emailPercentage || 0))}%` }}
                        />
                      </div>
                    </div>

                    {/* Contacts with Phone */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Contacts with Phone</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.withPhone}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>{stats.phonePercentage}% coverage</span>
                        </div>
                      </div>
                      <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-500"
                          style={{ width: `${Math.min(100, Math.max(0, stats.phonePercentage || 0))}%` }}
                        />
                      </div>
                    </div>

                    {/* Emails Sent (All-time) */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Emails Sent (All-time)</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.emails.totalSent}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Total</span>
                        </div>
                      </div>
                    </div>

                    {/* Profiles Emailed Today */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Profiles Emailed Today</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.emails.sentTodayProfiles}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Last 24h</span>
                        </div>
                      </div>
                    </div>

                    {/* Total Tags */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Total Tags</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{stats.totalTags}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Unique tags</span>
                        </div>
                      </div>
                    </div>

                    {/* Contacts without Email */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Contacts without Email</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-amber-600">
                          <span>{Math.max(0, (stats.total || 0) - (stats.withEmail || 0))}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Gap to close</span>
                        </div>
                      </div>
                    </div>

                    {/* Contacts without Phone */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Contacts without Phone</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-amber-600">
                          <span>{Math.max(0, (stats.total || 0) - (stats.withPhone || 0))}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Gap to close</span>
                        </div>
                      </div>
                    </div>

                    {/* Data Quality Index */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Data Quality Index</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-emerald-600">
                          <span>{Math.round((((stats.emailPercentage || 0) + (stats.phonePercentage || 0)) / 2) || 0)}%</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Avg of coverage</span>
                        </div>
                      </div>
                      <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 via-teal-500 to-emerald-500"
                          style={{ width: `${Math.min(100, Math.max(0, Math.round((((stats.emailPercentage || 0) + (stats.phonePercentage || 0)) / 2) || 0)))}%` }}
                        />
                      </div>
                    </div>

                    {/* Avg Emails per Contact (All) */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Avg Emails per Contact (All)</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{(stats.total > 0 ? (stats.emails.totalSent / stats.total) : 0).toFixed(2)}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Total base</span>
                        </div>
                      </div>
                    </div>

                    {/* Avg Emails per Contact (With Email) */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Avg Emails per Contact (With Email)</h4>
                      <div className="flex items-center justify-between">
                        <div className="text-4xl font-bold text-indigo-600">
                          <span>{(stats.withEmail > 0 ? (stats.emails.totalSent / stats.withEmail) : 0).toFixed(2)}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>Email-ready base</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Credentials Tab */}
            {activeTab === 'credentials' && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-500 to-pink-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white">Credentials</h3>
                      <p className="text-purple-100 mt-1">Manage your email sending credentials</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Sender Information</h4>

                  {/* Professional tip */}
                  <div className="mb-6 p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800">
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 mt-0.5" />
                      <div>
                        <p className="font-semibold">Use an App Password for Gmail</p>
                        <p className="text-sm text-indigo-700">If you use Gmail, generate an App Password in your Google Account and paste it below. Regular passwords may be blocked by Google.</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Full Name</label>
                      <input
                        type="text"
                        value={personalInfo.fullName}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, fullName: e.target.value }))}
                        placeholder="e.g. Priya Sharma"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                      <p className="mt-1 text-xs text-gray-500">Shown in your email signature.</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Sender Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                          type="email"
                          value={credentials.senderEmail}
                          onChange={(e) => setCredentials(prev => ({ ...prev, senderEmail: e.target.value }))}
                          placeholder="you@company.com"
                          className="w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                          disabled={updatingCredentials}
                        />
                      </div>
                      <p className="mt-1 text-xs text-gray-500">Use a work email for better deliverability.</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Sender Password</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={credentials.senderPassword}
                          onChange={(e) => setCredentials(prev => ({ ...prev, senderPassword: e.target.value }))}
                          placeholder="Enter password or app password"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg pr-10 bg-white"
                          disabled={updatingCredentials}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          className="absolute inset-y-0 right-2 flex items-center text-gray-500 hover:text-gray-700"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">Minimum 6 characters.</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Confirm Password</label>
                      <div className="relative">
                        <input
                          type={showConfirm ? 'text' : 'password'}
                          value={credentials.confirmPassword}
                          onChange={(e) => setCredentials(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          placeholder="Re-enter password"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg pr-10 bg-white"
                          disabled={updatingCredentials}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm(v => !v)}
                          className="absolute inset-y-0 right-2 flex items-center text-gray-500 hover:text-gray-700"
                          aria-label={showConfirm ? 'Hide password' : 'Show password'}
                        >
                          {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {updatingCredentials && (
                    <div className="text-center py-4">
                      <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mx-auto mb-4" />
                      <p className="text-gray-600 font-medium">Updating credentials...</p>
                    </div>
                  )}
                  {credentialsError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                      <p className="text-sm text-red-600 flex items-center">
                        <XCircle className="w-4 h-4 mr-2" />
                        {credentialsError}
                      </p>
                    </div>
                  )}
                  {credentialsSuccess && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                      <p className="text-sm text-green-600 flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        {credentialsSuccess}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={updateCredentials}
                    disabled={updatingCredentials}
                    className="w-full px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {updatingCredentials ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <Settings className="w-6 h-6" />
                        <span>Update Credentials</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white">Settings</h3>
                      <p className="text-blue-100 mt-1">Configure application settings</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
                      <Settings className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Application Settings</h4>

                  {/* Context callout */}
                  <div className="mb-6 p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 mt-0.5" />
                      <div>
                        <p className="font-semibold">These details power your email signature</p>
                        <p className="text-sm text-blue-700">Update your department, institution, social links, and logo. A live preview is shown below.</p>
                      </div>
                    </div>
                  </div>

                  {/* Current sending account */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="p-4 rounded-xl border-2 border-gray-100 bg-gray-50">
                      <label className="block text-sm font-semibold text-gray-900 mb-1">Sender Email</label>
                      <div className="text-gray-800 text-lg font-medium break-all">{personalInfo.senderEmail || 'Not set'}</div>
                      <p className="mt-1 text-xs text-gray-500">Change this in the Credentials tab.</p>
                    </div>
                    <div className="p-4 rounded-xl border-2 border-gray-100 bg-gray-50">
                      <label className="block text-sm font-semibold text-gray-900 mb-1">Password</label>
                      <div className="text-gray-800 text-lg font-medium">••••••••</div>
                      <p className="mt-1 text-xs text-gray-500">Hidden for security. Manage in the Credentials tab.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Sender Department</label>
                      <input
                        type="text"
                        value={personalInfo.senderDepartment}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, senderDepartment: e.target.value }))}
                        placeholder="e.g. Outreach & Partnerships"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Sender Institution</label>
                      <input
                        type="text"
                        value={personalInfo.senderInstitution}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, senderInstitution: e.target.value }))}
                        placeholder="e.g. ABC University / XYZ Pvt. Ltd."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">LinkedIn Profile</label>
                      <input
                        type="url"
                        value={personalInfo.linkedinProfile}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, linkedinProfile: e.target.value }))}
                        placeholder="https://www.linkedin.com/in/username"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">GitHub Profile</label>
                      <input
                        type="url"
                        value={personalInfo.githubProfile}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, githubProfile: e.target.value }))}
                        placeholder="https://github.com/username"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Facebook Profile</label>
                      <input
                        type="url"
                        value={personalInfo.facebookProfile}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, facebookProfile: e.target.value }))}
                        placeholder="https://facebook.com/username"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">Logo Image URL</label>
                      <input
                        type="url"
                        value={personalInfo.logoImage}
                        onChange={(e) => setPersonalInfo(prev => ({ ...prev, logoImage: e.target.value }))}
                        placeholder="https://example.com/logo.png"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg bg-white"
                      />
                      <p className="mt-1 text-xs text-gray-500">PNG/SVG recommended. Used in your email signature.</p>
                    </div>
                  </div>

                  {/* Signature preview */}
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-2">Signature Preview</h4>
                    <div className="border-2 border-gray-100 rounded-xl bg-white p-4">
                      <div className="max-w-full overflow-auto">
                        <SignaturePreview />
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Matches exactly with the signature shown in Email Preview.</p>
                  </div>

                  <button
                    onClick={savePersonalInfo}
                    disabled={savingPersonalInfo}
                    className="w-full px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {savingPersonalInfo ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Settings className="w-6 h-6" />
                        <span>Save Settings</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailSenderPage;