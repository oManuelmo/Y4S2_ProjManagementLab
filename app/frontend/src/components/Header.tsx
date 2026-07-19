import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WannaPetLogo from '../WannaPet.png';
import './Header.css';
import { getAuthData, isAuthenticated, clearAuthData } from '../auth';

interface HeaderProps {
    currentPage?: string;
    variant?: 'default' | 'landing';
}

const Header: React.FC<HeaderProps> = ({ currentPage = 'home', variant = 'default' }) => {
    const navigate = useNavigate();
    const navRef = useRef<HTMLDivElement | null>(null);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [clientMenuOpen, setClientMenuOpen] = useState(false);
    const [breederMenuOpen, setBreederMenuOpen] = useState(false);
    const auth = getAuthData();
    const isAuth = isAuthenticated();
    const isBreeder = isAuth && auth?.user_kind === 'breeder';
    const isUser = isAuth && auth?.user_kind === 'user';
    const isAdmin = isAuth && auth?.user_kind === 'admin';
    const canSeeBreederMenu = isBreeder;

    const handleLogout = () => {
        clearAuthData();
        navigate('/auth');
        setUserMenuOpen(false);
    };

    useEffect(() => {
        function onDocClick(ev: MouseEvent) {
            if (!navRef.current) return;
            if (navRef.current.contains(ev.target as Node)) return;
            setUserMenuOpen(false);
            setClientMenuOpen(false);
            setBreederMenuOpen(false);
        }
        
        function onKeyDown(ev: KeyboardEvent) {
            if (ev.key === 'Escape') {
                setUserMenuOpen(false);
                setClientMenuOpen(false);
                setBreederMenuOpen(false);
            }
        }
        
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    return (
        <header>
            <nav className={`navbar ${variant === 'landing' ? 'navbar--landing' : ''}`}>
                <div className="nav-container" ref={navRef}>
                    <a href="/">
                        <img src={WannaPetLogo} alt="WannaPet Logo" className="logo" />
                    </a>
                    <ul className="nav-menu">
                        <li><a href="/" className={currentPage === 'home' ? 'active' : ''}>Início</a></li>

                        <li className="menu-item">
                            <button
                                className={`menu-button nav-menu-trigger ${currentPage === 'pets' || currentPage === 'map' || currentPage === 'creators' ? 'active' : ''}`}
                                onClick={() => {
                                    setClientMenuOpen((state) => !state);
                                    setBreederMenuOpen(false);
                                    setUserMenuOpen(false);
                                }}
                                aria-expanded={clientMenuOpen}
                                aria-haspopup="true"
                                aria-label="Menu Cliente"
                            >
                                Cliente
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`dropdown-arrow ${clientMenuOpen ? 'open' : ''}`} aria-hidden="true">
                                    <path d="m6 9 6 6 6-6" />
                                </svg>
                            </button>
                            {clientMenuOpen && (
                                <div className="menu-dropdown" role="menu">
                                    <ul role="none">
                                        <li role="none">
                                            <button
                                                role="menuitem"
                                                onClick={() => {
                                                    navigate('/litters');
                                                    setClientMenuOpen(false);
                                                }}
                                            >
                                                Ninhadas
                                            </button>
                                        </li>
                                        <li role="none">
                                            <button
                                                role="menuitem"
                                                onClick={() => {
                                                    navigate('/map');
                                                    setClientMenuOpen(false);
                                                }}
                                            >
                                                Mapa
                                            </button>
                                        </li>
                                        <li role="none">
                                            <button
                                                role="menuitem"
                                                onClick={() => {
                                                    navigate('/criadores');
                                                    setClientMenuOpen(false);
                                                }}
                                            >
                                                Criadores
                                            </button>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </li>

                        {canSeeBreederMenu && (
                            <li className="menu-item">
                                <button
                                    className={`menu-button nav-menu-trigger ${currentPage.startsWith('breeder') || currentPage.endsWith('certificados') || currentPage === 'announce-litter' || currentPage === 'apply-breeder' ? 'active' : ''}`}
                                    onClick={() => {
                                        setBreederMenuOpen((state) => !state);
                                        setClientMenuOpen(false);
                                        setUserMenuOpen(false);
                                    }}
                                    aria-expanded={breederMenuOpen}
                                    aria-haspopup="true"
                                    aria-label="Menu Criador"
                                >
                                    Criador
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`dropdown-arrow ${breederMenuOpen ? 'open' : ''}`} aria-hidden="true">
                                        <path d="m6 9 6 6 6-6" />
                                    </svg>
                                </button>
                                {breederMenuOpen && (
                                    <div className="menu-dropdown" role="menu">
                                        <ul role="none">
                                            <li role="none">
                                                <button
                                                    role="menuitem"
                                                    onClick={() => { navigate('/announce-litter'); setBreederMenuOpen(false); }}
                                                >
                                                    Anunciar Ninhada
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button
                                                    role="menuitem"
                                                    onClick={() => { navigate('/breeder/me/litters'); setBreederMenuOpen(false); }}
                                                >
                                                    Minhas Ninhadas
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button
                                                    role="menuitem"
                                                    onClick={() => { navigate('/breeder/me/history'); setBreederMenuOpen(false); }}
                                                >
                                                    Histórico
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button
                                                    role="menuitem"
                                                    onClick={() => { navigate('/breeder/me/adoption-requests'); setBreederMenuOpen(false); }}
                                                >
                                                    Pedidos de Adoção
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button
                                                    role="menuitem"
                                                    onClick={() => { navigate('/breeder/me/certificados'); setBreederMenuOpen(false); }}
                                                >
                                                    Certificados
                                                </button>
                                            </li>
                                        </ul>
                                    </div>
                                )}
                            </li>
                        )}

                        {isAdmin && (
                            <li>
                                <button
                                    type="button"
                                    className={`admin-nav-link ${currentPage.startsWith('admin') ? 'active' : ''}`}
                                    onClick={() => {
                                        navigate('/admin/dashboard');
                                        setClientMenuOpen(false);
                                        setBreederMenuOpen(false);
                                        setUserMenuOpen(false);
                                    }}
                                >
                                    <span className="admin-nav-icon" aria-hidden="true">
                                        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><path d="M5 1a2 2 0 1 1 0 4A2 2 0 0 1 5 1zm0 5c2.21 0 4 .895 4 2v.5H1V8c0-1.105 1.79-2 4-2z"/></svg>
                                    </span>
                                    Admin
                                </button>
                            </li>
                        )}

                        {isAuth ? (
                            <li className="menu-item">
                                <button 
                                    className={`menu-button nav-menu-trigger ${currentPage.startsWith('profile') || currentPage === 'favorites' || currentPage === 'adoptions' || currentPage === 'apply-breeder' ? 'active' : ''}`}
                                    onClick={() => { setUserMenuOpen((s) => !s);
                                        setClientMenuOpen(false);
                                        setBreederMenuOpen(false);
                                     }}
                                    aria-expanded={userMenuOpen}
                                    aria-haspopup="true"
                                    aria-label={`Menu do usuário ${auth?.name ?? 'Perfil'}`}
                                >
                                    {auth?.name ?? 'Perfil'}
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`dropdown-arrow ${userMenuOpen ? 'open' : ''}`} aria-hidden="true">
                                        <path d="m6 9 6 6 6-6" />
                                    </svg>
                                </button>
                                {userMenuOpen && (
                                    <div className="menu-dropdown" role="menu">
                                        <ul role="none">
                                            <li role="none">
                                                <button 
                                                    role="menuitem"
                                                    onClick={() => { 
                                                        const userId = (auth as any)?.id;
                                                        navigate(userId ? `/profile/${userId}` : '/profile');
                                                        setUserMenuOpen(false);
                                                    }}
                                                >
                                                    Perfil
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button 
                                                    role="menuitem"
                                                    onClick={() => { navigate('/favorites'); setUserMenuOpen(false); }}
                                                >
                                                    Favoritos
                                                </button>
                                            </li>
                                            <li role="none">
                                                <button 
                                                    role="menuitem"
                                                    onClick={() => { navigate('/adoptions'); setUserMenuOpen(false); }}
                                                >
                                                    Animais Adotados
                                                </button>
                                            </li>
                                            {!isBreeder && isUser && (
                                                <li role="none">
                                                    <button
                                                        role="menuitem"
                                                        onClick={() => { navigate('/apply-breeder'); setUserMenuOpen(false); }}
                                                    >
                                                        Aplicar para Criador
                                                    </button>
                                                </li>
                                            )}
                                            <li role="none" style={{ borderTop: '1px solid #eee', paddingTop: '8px', marginTop: '8px' }}>
                                                <button 
                                                    role="menuitem"
                                                    onClick={handleLogout}
                                                    style={{ color: '#e74c3c' }}
                                                >
                                                    Sair
                                                </button>
                                            </li>
                                        </ul>
                                    </div>
                                )}
                            </li>
                        ) : (
                            <li><a href="/auth" className={currentPage === 'auth' ? 'active' : ''}>Login</a></li>
                        )}
                    </ul>
                </div>
            </nav>
        </header>
    );
};

export default Header;
