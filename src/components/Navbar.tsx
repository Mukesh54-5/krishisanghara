import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronDown,
  Globe,
  Languages,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ChatbotIcon } from './ChatbotIcon';
import { NotificationBell } from './NotificationBell';

import {
  changePortalLanguage,
  ensureLanguageLoaded,
  getNormalizedLang,
  preloadAllLocaleBundles,
  tEnum,
} from '../translations/i18n';
import { useDynamicTranslation } from '../context/DynamicTranslationContext';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../translations/languages';

interface DropdownItem {
  label: string;
  to: string;
}

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { prefetchLanguageBundle } = useDynamicTranslation();
  const currentLang = getNormalizedLang(i18n.language);
  const currentLangMeta = getLanguageMeta(currentLang);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const changeLang = (code: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    void changePortalLanguage(code);
  };

  const warmLang = (code: string) => {
    void ensureLanguageLoaded(code);
    void prefetchLanguageBundle(getNormalizedLang(code));
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const farmingItems: DropdownItem[] = [
    { label: t('nav.crops'), to: '/agriculture/crop' },
    { label: t('nav.soilInfo'), to: '/agriculture/soil' },
    { label: t('nav.farmAnimals'), to: '/agriculture/animal' },
    { label: t('nav.organicFarming'), to: '/agriculture/organic' },
    { label: t('nav.inorganicFarming'), to: '/agriculture/inorganic' },
  ];

  const techItems: DropdownItem[] = [
    { label: t('nav.modernFarming'), to: '/technologies' },
    { label: t('nav.irrigationTech'), to: '/technologies/irrigation' },
    { label: tEnum(t, 'agriCategories', 'Protected Cultivation'), to: '/technologies/protected' },
    { label: t('nav.agriMachinery'), to: '/technologies/machinery' },
    { label: tEnum(t, 'agriCategories', 'Precision & Digital Agriculture'), to: '/technologies/precision' },
    { label: t('nav.foreignAgTech'), to: '/technologies/foreign' },
  ];

  const renderSingleColumnLangMenu = (alignClass = 'end-0') => (
    <div
      className={`absolute ${alignClass} top-full mt-1 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] max-h-[65vh] overflow-y-auto bg-white text-[#303030] border border-[#E5E7EB] rounded-xl shadow-xl z-50 p-1.5 flex flex-col gap-0.5`}
      role="menu"
      aria-label={t('nav.selectLanguage')}
    >
      <div className="px-3 py-2 border-b border-[#E5E7EB] mb-1 flex items-center gap-2 text-xs font-bold text-[#17613A]">
        <Languages className="w-3.5 h-3.5 text-[#F47721] shrink-0" aria-hidden="true" />
        <span className="truncate">{t('nav.selectLanguage')}</span>
      </div>

      {SUPPORTED_LANGUAGES.map((lang) => {
        const active = currentLang === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            onMouseEnter={() => warmLang(lang.code)}
            onFocus={() => warmLang(lang.code)}
            onClick={() => changeLang(lang.code)}
            className={`w-full text-start px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between gap-3 min-h-[42px] shrink-0 ${
              active
                ? 'bg-[#E8F3EC] text-[#17613A] font-semibold border border-[#17613A]/25'
                : 'hover:bg-[#F5F8F5] text-[#303030] border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Globe
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-[#17613A]' : 'text-[#303030]/45'
                }`}
                aria-hidden="true"
              />
              <span className="flex flex-col min-w-0 leading-tight">
                <span className="truncate font-semibold">{lang.nativeName}</span>
                <span
                  className={`text-[11px] truncate ${
                    active ? 'text-[#17613A]/80 font-medium' : 'text-[#303030]/65 font-normal'
                  }`}
                >
                  {lang.englishName}
                </span>
              </span>
            </span>
            {active && (
              <Check className="w-4 h-4 shrink-0 text-[#17613A]" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );

  const renderDesktopDropdown = (
    keyName: string,
    label: string,
    items: DropdownItem[],
    activePrefix?: string
  ) => {
    const isOpen = openDropdown === keyName;
    const isActive = activePrefix ? location.pathname.startsWith(activePrefix) : false;

    return (
      <div
        className="relative"
        onMouseEnter={() => setOpenDropdown(keyName)}
        onMouseLeave={() => setOpenDropdown(null)}
      >
          <button
            type="button"
            onClick={() => setOpenDropdown(isOpen ? null : keyName)}
            className={`flex items-center gap-0.5 xl:gap-1 px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              isActive ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
            }`}
            aria-expanded={isOpen}
          >
          <span>{label}</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>

        {isOpen && (
          <div className="absolute start-0 top-full w-max bg-white text-[#303030] border border-[#E5E7EB] shadow-lg z-50 py-1">
            {items.map((item) => (
              <Link
                key={item.to + item.label}
                to={item.to}
                onClick={() => setOpenDropdown(null)}
                className="block px-4 py-2 text-sm whitespace-nowrap hover:bg-[#F5F8F5] hover:text-[#17613A] font-medium transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderMobileAccordion = (keyName: string, label: string, items: DropdownItem[]) => {
    const expanded = mobileExpanded === keyName;
    return (
      <div className="border-b border-white/10">
        <button
          type="button"
          onClick={() => setMobileExpanded(expanded ? null : keyName)}
          className="w-full flex items-center justify-between px-4 py-3 text-start text-sm font-medium text-white hover:bg-[#207747]"
        >
          <span>{label}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {expanded && (
          <div className="bg-[#114B2C] py-1">
            {items.map((item) => (
              <Link
                key={item.to + item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-7 py-2.5 text-sm text-white/90 hover:text-[#F47721]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <nav
      ref={navRef}
      className="sticky top-0 z-50 w-full bg-[#17613A] text-white shadow-sm border-b border-[#114B2C]"
      aria-label={t('nav.mainAria')}
    >
      <div className="w-full px-3 sm:px-6 lg:px-3 xl:px-5 2xl:px-8">
        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-1.5 xl:gap-2">
          <div className="flex-1 min-w-0 flex flex-wrap items-center justify-start gap-x-0.5 gap-y-0.5 lg:gap-x-1 xl:gap-x-1.5 2xl:gap-x-4">
            <Link
              to="/"
              className="px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium text-white hover:text-[#F47721] whitespace-nowrap shrink-0 transition-colors"
            >
              {t('nav.home')}
            </Link>

            <Link
              to="/about"
              className={`px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                location.pathname.startsWith('/about') ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
              }`}
            >
              {t('nav.aboutUs')}
            </Link>
            <Link
              to="/schemes"
              className={`px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                location.pathname.startsWith('/schemes') ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
              }`}
            >
              {t('nav.schemes')}
            </Link>
            {renderDesktopDropdown('farming', t('nav.farmingInfo'), farmingItems, '/agriculture')}
            {renderDesktopDropdown('tech', t('nav.technologies'), techItems, '/technologies')}

            <Link
              to="/agri-map"
              className={`inline-flex items-center gap-1 px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                location.pathname === '/agri-map' ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('nav.agriMap')}</span>
            </Link>

            {/* Single-Column Vertical Language Selector Dropdown (All 20 Supported Indian Languages) */}
            <div className="relative">
              <button
                type="button"
                onMouseEnter={() => preloadAllLocaleBundles()}
                onClick={() => {
                  preloadAllLocaleBundles();
                  setOpenDropdown(openDropdown === 'lang' ? null : 'lang');
                }}
                className={`flex items-center gap-1 xl:gap-1.5 px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  openDropdown === 'lang' ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
                }`}
                aria-expanded={openDropdown === 'lang'}
                aria-haspopup="menu"
                aria-label={t('nav.selectLanguage')}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{currentLangMeta.nativeName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    openDropdown === 'lang' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'lang' && renderSingleColumnLangMenu('end-0')}
            </div>

            <Link
              to="/contact"
              className={`px-1.5 xl:px-2 2xl:px-2.5 py-2.5 xl:py-3 text-xs xl:text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                location.pathname === '/contact' ? 'text-[#F47721]' : 'text-white hover:text-[#F47721]'
              }`}
            >
              {t('nav.contact')}
            </Link>

            {/* Scheme Notifications Bell at exact marked position right after Contact */}
            <NotificationBell />
          </div>

          {/* AI Assistant Icon & Auth / User Actions at end of navbar */}
          <div className="shrink-0 flex items-center gap-1 xl:gap-2">
            <Link
              to="/chatbot"
              aria-label={t('nav.aiAssistant')}
              title={t('nav.aiAssistant')}
              className={`inline-flex items-center justify-center p-1.5 xl:p-2 rounded-full shrink-0 transition-colors ${
                location.pathname === '/chatbot'
                  ? 'bg-[#F47721] text-white'
                  : 'hover:bg-[#207747] text-white'
              }`}
            >
              <ChatbotIcon className="w-5 h-5 xl:w-6 xl:h-6 shrink-0" />
            </Link>

            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs xl:text-[13px] 2xl:text-sm font-medium bg-[#207747] hover:bg-[#F47721] text-white rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('nav.dashboard')}</span>
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1 px-2 xl:px-2.5 py-1.5 text-xs xl:text-[13px] 2xl:text-sm font-medium bg-[#F47721] hover:bg-[#d96312] text-white rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('nav.admin')}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-1.5 xl:px-2 py-1.5 text-xs xl:text-[13px] 2xl:text-sm font-medium text-white/90 hover:text-[#F47721] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('nav.logout')}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-2 xl:px-2.5 py-1.5 text-xs xl:text-[13px] 2xl:text-sm font-medium text-white hover:text-[#F47721] transition-colors whitespace-nowrap shrink-0"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="px-2.5 xl:px-3 py-1.5 text-xs xl:text-[13px] 2xl:text-sm font-semibold bg-[#F47721] hover:bg-[#d96312] text-white rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Header Bar */}
        <div className="flex lg:hidden items-center justify-between gap-2 py-2.5">
          <button
            type="button"
            onClick={() => {
              setOpenDropdown(null);
              setMobileOpen(!mobileOpen);
            }}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium text-white hover:bg-[#207747] rounded min-h-[40px] shrink-0"
            aria-label={t('nav.toggleMenu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span>{t('nav.menu')}</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            {/* Notification Bell accessible in Mobile & Tablet Header */}
            <NotificationBell compact onNavigate={() => setMobileOpen(false)} />

            {/* Single-Column Vertical Language Switcher on Mobile & Tablet */}
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => {
                  preloadAllLocaleBundles();
                  setOpenDropdown(openDropdown === 'mobileLang' ? null : 'mobileLang');
                }}
                aria-label={t('nav.selectLanguage')}
                aria-expanded={openDropdown === 'mobileLang'}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1 bg-[#207747] hover:bg-[#1a633b] text-white text-xs font-medium px-2 sm:px-2.5 py-1.5 rounded border border-white/20 min-h-[36px] max-w-[122px] sm:max-w-[165px]"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{currentLangMeta.nativeName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    openDropdown === 'mobileLang' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'mobileLang' && renderSingleColumnLangMenu('end-0')}
            </div>

            {user ? (
              <Link
                to="/dashboard"
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-[#F47721] text-white rounded min-h-[36px] flex items-center whitespace-nowrap shrink-0"
              >
                {t('nav.dashboard')}
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-[#F47721] text-white rounded min-h-[36px] flex items-center whitespace-nowrap shrink-0"
              >
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#17613A] border-t border-white/15 max-h-[80vh] overflow-y-auto">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-4 py-3 text-sm font-medium text-white border-b border-white/10 hover:bg-[#207747]"
          >
            {t('nav.home')}
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block px-4 py-3 text-sm font-medium text-white border-b border-white/10 hover:bg-[#207747]"
          >
            {t('nav.aboutUs')}
          </Link>
          <Link
            to="/schemes"
            onClick={() => setMobileOpen(false)}
            className="block px-4 py-3 text-sm font-medium text-white border-b border-white/10 hover:bg-[#207747]"
          >
            {t('nav.schemes')}
          </Link>
          {renderMobileAccordion('farming', t('nav.farmingInfo'), farmingItems)}
          {renderMobileAccordion('tech', t('nav.technologies'), techItems)}
          <Link
            to="/agri-map"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-white border-b border-white/10 hover:bg-[#207747]"
          >
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('nav.agriMapFull')}</span>
          </Link>
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-white hover:text-[#F47721]"
            >
              {t('nav.contact')}
            </Link>
            <Link
              to="/chatbot"
              onClick={() => setMobileOpen(false)}
              aria-label={t('nav.aiAssistant')}
              title={t('nav.aiAssistant')}
              className="p-1.5 rounded-full hover:bg-[#207747] transition-colors"
            >
              <ChatbotIcon className="w-6 h-6 shrink-0" />
            </Link>
          </div>
          {user ? (
            <div className="p-4 flex flex-col gap-2">
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 bg-[#207747] text-white text-sm font-medium rounded"
              >
                {t('nav.dashboard')}
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2.5 bg-[#F47721] text-white text-sm font-medium rounded"
                >
                  {t('nav.admin')}
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-center py-2.5 border border-white/30 text-white text-sm font-medium rounded"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="p-4 grid grid-cols-2 gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="text-center py-2.5 border border-white/40 text-white text-sm font-medium rounded"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="text-center py-2.5 bg-[#F47721] text-white text-sm font-semibold rounded"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

