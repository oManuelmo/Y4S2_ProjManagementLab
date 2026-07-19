import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { clearAuthData, isAuthenticated, getAuthData } from '../auth';
import { IconLock, IconLogout } from '../components/Icons';
import './ProtectedPage.css';

const ProtectedPage: React.FC = () => {
    const navigate = useNavigate();

    if (!isAuthenticated()) {
        return <Navigate to="/auth" replace />;
    }

    const handleLogout = () => {
        clearAuthData();
        navigate('/auth');
    };

    const authData = getAuthData();

    return (
        <div className="protected-wrapper">
            <Header currentPage="auth" />

            <main className="protected-main">
                <section className="protected-card">
                    <div className="protected-icon"><IconLock size={48} color="#00a279" /></div>
                    <h1 className="protected-title">Área Protegida</h1>
                    <p className="protected-subtitle">Esta página é exclusiva para utilizadores autenticados.</p>

                    <div className="protected-info">
                        <div className="protected-info-item">
                            <div className="protected-label">Nome</div>
                            <div className="protected-value">{authData?.name || 'N/A'}</div>
                        </div>

                        <div className="protected-info-item">
                            <div className="protected-label">Tipo de Conta</div>
                            <div className="protected-value">{authData?.user_kind === 'BREEDER' ? 'Criador' : 'Adotante'}</div>
                        </div>
                    </div>

                    <div className="protected-actions">
                        <button className="protected-btn" onClick={handleLogout}>
                            <IconLogout size={18} /> Sair da Sessão
                        </button>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
};

export default ProtectedPage;