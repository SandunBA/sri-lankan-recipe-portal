import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutUser();
    setMenuOpen(false);
    navigate('/auth');
  };

  const initials = user
    ? `${user.first_name?.[0] || user.username?.[0] || 'U'}`.toUpperCase()
    : '';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="nav-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-icon" aria-hidden="true">🍲</span>
          <span>{t('brand')}</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation"
        >
          ☰
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>
            {t('navHome')}
          </NavLink>
          <NavLink to="/categories" onClick={() => setMenuOpen(false)}>
            {t('navCategories')}
          </NavLink>
          <NavLink to="/recipes/new" onClick={() => setMenuOpen(false)}>
            {t('navAddRecipe')}
          </NavLink>
          <NavLink to="/manage" onClick={() => setMenuOpen(false)}>
            {t('navMyRecipes')}
          </NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>
            {t('navAbout')}
          </NavLink>
        </nav>

        <div className={`nav-actions ${menuOpen ? 'open' : ''}`}>
          <div className="lang-switcher" role="group" aria-label="Language switcher">
            <button
              type="button"
              className={lang === 'en' ? 'active' : ''}
              onClick={() => changeLanguage('en')}
            >
              EN
            </button>
            <span className="lang-sep">|</span>
            <button
              type="button"
              className={lang === 'si' ? 'active' : ''}
              onClick={() => changeLanguage('si')}
            >
              සිං
            </button>
            <span className="lang-sep">|</span>
            <button
              type="button"
              className={lang === 'ta' ? 'active' : ''}
              onClick={() => changeLanguage('ta')}
            >
              த
            </button>
          </div>

          <Link to="/" className="nav-search-btn" title="Search recipes">
            🔍
          </Link>

          {user ? (
            <div className="nav-user-group">
              <Link to="/profile" className="nav-avatar" title={user.username}>
                {initials}
              </Link>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                {t('logout')}
              </button>
            </div>
          ) : (
            <div className="nav-auth-buttons">
              <Link to="/auth?mode=login" className="btn btn-outline btn-sm">
                {t('signIn')}
              </Link>
              <Link to="/auth?mode=register" className="btn btn-primary btn-sm">
                {t('register')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}