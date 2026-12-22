import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="footer">
      <p>
        {t('footerText')} &copy; {new Date().getFullYear()}
      </p>
    </footer>
  );
}