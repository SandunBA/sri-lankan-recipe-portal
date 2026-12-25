import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import api from '../services/api.js';
import './AuthProfilePage.css';

function formatApiError(err) {
  const data = err?.response?.data;
  if (!data) return 'Unable to connect to server. Please try again.';
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors[0];
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    return Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
  }
  return 'Request failed. Please check your input.';
}

export default function AuthProfilePage() {
  const { user, setUser, loading, loginUser, logoutUser } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [authTab, setAuthTab] = useState(initialTab);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login state
  const [loginForm, setLoginForm] = useState({ username: '', password: '', remember: true });

  // Register state
  const [regForm, setRegForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });

  // Profile dashboard state (6B)
  const [profileData, setProfileData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [modalTab, setModalTab] = useState('profile');
  const [profileMsg, setProfileMsg] = useState('');
  const [editForm, setEditForm] = useState({ first_name: '', last_name: '', email: '' });
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', confirm_password: '' });

  useEffect(() => {
    const mode = searchParams.get('mode');
    if (mode === 'register' || mode === 'login') {
      setAuthTab(mode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!user) {
      setProfileData(null);
      return;
    }
    api
      .get('/auth/profile/')
      .then((res) => {
        setProfileData(res.data);
        setEditForm({
          first_name: res.data.user.first_name || '',
          last_name: res.data.user.last_name || '',
          email: res.data.user.email || '',
        });
      })
      .catch(() => {});
  }, [user]);

  const switchAuthTab = (tab) => {
    setAuthTab(tab);
    setErrorMsg('');
    setSearchParams({ mode: tab });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login/', {
        username: loginForm.username,
        password: loginForm.password,
      });
      loginUser(res.data.user, res.data.token);
      navigate('/profile');
    } catch (err) {
      setErrorMsg(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (regForm.password !== regForm.confirm_password) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register/', regForm);
      loginUser(res.data.user, res.data.token);
      navigate('/profile');
    } catch (err) {
      setErrorMsg(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setProfileMsg('');
    setSubmitting(true);
    try {
      const res = await api.patch('/auth/profile/', editForm);
      setUser(res.data.user);
      setProfileData((prev) => (prev ? { ...prev, user: res.data.user } : prev));
      setProfileMsg('Profile updated successfully.');
      setEditMode(false);
    } catch (err) {
      setErrorMsg(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setProfileMsg('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/change-password/', pwForm);
      localStorage.setItem('authToken', res.data.token);
      setPwForm({ old_password: '', new_password: '', confirm_password: '' });
      setProfileMsg('Password changed successfully.');
      setEditMode(false);
    } catch (err) {
      setErrorMsg(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="auth-loading">Loading account...</div>;
  }

  // 6A: Logged-Out View (Login / Register Split Card)
  if (!user) {
    return (
      <section className="auth-split-wrapper">
        <div className="auth-split-card">
          <div className="auth-banner">
            <div className="auth-banner-overlay">
              <h1>{t('welcomeTitle')}</h1>
              <p>{t('welcomeSubtitle')}</p>
            </div>
          </div>

          <div className="auth-form-panel">
            <div className="auth-tabs">
              <button
                type="button"
                className={authTab === 'login' ? 'active' : ''}
                onClick={() => switchAuthTab('login')}
              >
                {t('loginTab')}
              </button>
              <button
                type="button"
                className={authTab === 'register' ? 'active' : ''}
                onClick={() => switchAuthTab('register')}
              >
                {t('registerTab')}
              </button>
            </div>

            {errorMsg && <div className="alert-error">{errorMsg}</div>}

            {authTab === 'login' ? (
              <form className="auth-form" onSubmit={handleLoginSubmit}>
                <label>
                  <span>{t('usernameOrEmail')}</span>
                  <input
                    type="text"
                    required
                    placeholder="Enter your username or email"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  />
                </label>

                <label>
                  <span>{t('password')}</span>
                  <input
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  />
                </label>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={loginForm.remember}
                    onChange={(e) => setLoginForm({ ...loginForm, remember: e.target.checked })}
                  />
                  <span>{t('rememberMe')}</span>
                </label>

                <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                  {submitting ? 'Signing in...' : t('signIn')}
                </button>

                <p className="auth-hint">{t('switchRegisterHint')}</p>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handleRegisterSubmit}>
                <label>
                  <span>{t('username')} *</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. kavindi"
                    value={regForm.username}
                    onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                  />
                </label>

                <div className="form-row-2">
                  <label>
                    <span>{t('firstName')}</span>
                    <input
                      type="text"
                      placeholder="Kavindi"
                      value={regForm.first_name}
                      onChange={(e) => setRegForm({ ...regForm, first_name: e.target.value })}
                    />
                  </label>
                  <label>
                    <span>{t('lastName')}</span>
                    <input
                      type="text"
                      placeholder="Perera"
                      value={regForm.last_name}
                      onChange={(e) => setRegForm({ ...regForm, last_name: e.target.value })}
                    />
                  </label>
                </div>

                <label>
                  <span>{t('email')} *</span>
                  <input
                    type="email"
                    required
                    placeholder="kavindi@example.com"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  />
                </label>

                <div className="form-row-2">
                  <label>
                    <span>{t('password')} *</span>
                    <input
                      type="password"
                      required
                      placeholder="Min 8 characters"
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    />
                  </label>
                  <label>
                    <span>{t('confirmPassword')} *</span>
                    <input
                      type="password"
                      required
                      placeholder="Re-enter password"
                      value={regForm.confirm_password}
                      onChange={(e) => setRegForm({ ...regForm, confirm_password: e.target.value })}
                    />
                  </label>
                </div>

                <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                  {submitting ? 'Creating account...' : t('register')}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 6B: Logged-In View (User Profile Dashboard)
  const stats = profileData?.stats || { total_recipes: 0, total_comments: 0, avg_rating: 0.0 };
  const recentRecipes = profileData?.recent_recipes || [];
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username;
  const initials = `${user.first_name?.[0] || user.username?.[0] || 'U'}`.toUpperCase();

  return (
    <section className="profile-dashboard">
      <div className="profile-card">
        <h2 className="panel-title">{t('myProfile')}</h2>
        <div className="profile-avatar-lg">{initials}</div>
        <h3 className="profile-name">{fullName}</h3>
        <p className="profile-handle">@{user.username}</p>
        <p className="profile-email">{user.email}</p>

        {profileMsg && <div className="alert-success">{profileMsg}</div>}

        <div className="profile-btn-row">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setErrorMsg('');
              setProfileMsg('');
              setEditMode((prev) => !prev);
            }}
          >
            ✏️ {t('editProfile')}
          </button>
          <button type="button" className="btn btn-danger-outline" onClick={logoutUser}>
            ↪ {t('signOut')}
          </button>
        </div>

        <div className="profile-stats-list">
          <Link to="/manage" className="stat-row">
            <span>📖 {t('mySharedRecipes')}</span>
            <strong>{stats.total_recipes} &rarr;</strong>
          </Link>
          <div className="stat-row">
            <span>💬 {t('myReviewsComments')}</span>
            <strong>{stats.total_comments}</strong>
          </div>
          <div className="stat-row">
            <span>⭐ {t('avgRatingReceived')}</span>
            <strong>★ {stats.avg_rating}</strong>
          </div>
        </div>
      </div>

      <div className="recent-card">
        {editMode ? (
          <div className="edit-profile-box">
            <div className="auth-tabs">
              <button
                type="button"
                className={modalTab === 'profile' ? 'active' : ''}
                onClick={() => {
                  setModalTab('profile');
                  setErrorMsg('');
                }}
              >
                {t('editProfile')}
              </button>
              <button
                type="button"
                className={modalTab === 'password' ? 'active' : ''}
                onClick={() => {
                  setModalTab('password');
                  setErrorMsg('');
                }}
              >
                {t('changePassword')}
              </button>
            </div>

            {errorMsg && <div className="alert-error">{errorMsg}</div>}

            {modalTab === 'profile' ? (
              <form className="auth-form" onSubmit={handleProfileSave}>
                <div className="form-row-2">
                  <label>
                    <span>{t('firstName')}</span>
                    <input
                      type="text"
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    />
                  </label>
                  <label>
                    <span>{t('lastName')}</span>
                    <input
                      type="text"
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  <span>{t('email')} *</span>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </label>
                <div className="profile-btn-row">
                  <button type="button" className="btn btn-outline" onClick={() => setEditMode(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : t('saveChanges')}
                  </button>
                </div>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handlePasswordChange}>
                <label>
                  <span>Current Password *</span>
                  <input
                    type="password"
                    required
                    value={pwForm.old_password}
                    onChange={(e) => setPwForm({ ...pwForm, old_password: e.target.value })}
                  />
                </label>
                <label>
                  <span>New Password *</span>
                  <input
                    type="password"
                    required
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                  />
                </label>
                <label>
                  <span>Confirm New Password *</span>
                  <input
                    type="password"
                    required
                    value={pwForm.confirm_password}
                    onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                  />
                </label>
                <div className="profile-btn-row">
                  <button type="button" className="btn btn-outline" onClick={() => setEditMode(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Updating...' : t('changePassword')}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <>
            <h2 className="panel-title">{t('recentSharedRecipes')}</h2>
            {recentRecipes.length === 0 ? (
              <div className="empty-box">
                <p>{t('noRecipesYet')}</p>
                <Link to="/recipes/new" className="btn btn-primary">
                  + {t('navAddRecipe')}
                </Link>
              </div>
            ) : (
              <div className="recent-list">
                {recentRecipes.map((item) => (
                  <Link to={`/recipes/${item.id}`} key={item.id} className="recent-item">
                    <div className="recent-thumb">
                      {item.image ? <img src={item.image} alt={item.title} /> : <span>🍛</span>}
                    </div>
                    <div className="recent-info">
                      <h4>{item.title}</h4>
                      <span className="badge">{item.category}</span>
                      <p className="recent-meta">
                        ★ {item.avg_rating} ({item.comment_count} reviews) &bull;{' '}
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <Link to="/manage" className="btn btn-soft btn-block manage-link">
              {t('manageAllRecipes')} &rarr;
            </Link>
          </>
        )}
      </div>
    </section>
  );
}