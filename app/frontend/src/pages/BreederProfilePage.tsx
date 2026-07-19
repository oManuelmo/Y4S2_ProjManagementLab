import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { isAuthenticated } from '../auth';
import Header from '../components/Header';
import Footer from '../components/Footer';
import RecognitionsDisplay from '../components/RecognitionsDisplay';
import BreederReviews from '../components/BreederReviews';
import { IconPaw, IconPhone, IconEmail, IconLocation, IconGlobe, IconCamera, IconFacebook, IconWhatsApp, IconPencil, IconScroll, IconError, IconArrowLeft, IconStar, IconCheck } from '../components/Icons';
import './BreederProfilePage.css';

interface BreederProfile {
    id: number;
    description?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
    name: string;
    email: string;
    phone_number: string;
    location: string;
    certification_status?: string;
    certification_score?: number;
    completed_adoptions?: number;
    active_litters?: number;
    user_rating?: number;
    review_count?: number;
}

const BreederProfilePage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    const [breeder, setBreeder] = useState<BreederProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isOwnProfile, setIsOwnProfile] = useState(false);

    const hasValue = (value?: string): value is string => Boolean(value && value.trim());

    const buildWebsiteLink = (value?: string) => {
        if (!value) return null;
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
        return `https://${trimmed}`;
    };

    const buildSocialLink = (value: string, kind: 'instagram' | 'facebook') => {
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
        if (trimmed.startsWith('www.')) return `https://${trimmed}`;
        const handle = trimmed.replace(/^@/, '');
        const base = kind === 'instagram' ? 'https://instagram.com/' : 'https://facebook.com/';
        return `${base}${handle}`;
    };

    const buildWhatsAppLink = (value?: string) => {
        if (!value) return null;
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
        const digits = trimmed.replace(/[^\d]/g, '');
        if (!digits) return null;
        return `https://wa.me/${digits}`;
    };

    useEffect(() => {
        const loadBreederProfile = async () => {
            if (!id) {
                setErrorMessage('Breeder id is missing');
                setIsLoading(false);
                return;
            }

            try {
                const response = await fetch(`/api/breeders/${id}/profile`);
                if (!response.ok) throw new Error('Não foi possível carregar o perfil do criador');

                const data = (await response.json()) as BreederProfile;
                setBreeder(data);
                
                if (isAuthenticated()) {
                    try {
                        const userResponse = await fetch('/api/users/profile', { credentials: 'include' });
                        if (userResponse.ok) {
                            const userProfile = await userResponse.json();
                            setIsOwnProfile(userProfile.id === parseInt(id));
                        }
                    } catch (error) {
                        console.error('Failed to verify profile ownership:', error);
                    }
                }
            } catch (error) {
                setErrorMessage(error instanceof Error ? error.message : 'Erro ao carregar perfil');
            } finally {
                setIsLoading(false);
            }
        };

        loadBreederProfile();
    }, [id]);

    return (
        <div className="bp-wrapper">
            <Header currentPage="breeder-profile" />

            <main className="bp-main">
                <button className="bp-back-btn" onClick={() => navigate(-1)}>
                    <IconArrowLeft size={16} /> Voltar
                </button>

                <div className="bp-card">
                    {isLoading && <div className="bp-message bp-loading">A carregar perfil do criador...</div>}
                    
                    {!isLoading && errorMessage && (
                        <div className="bp-message bp-error"><IconError size={16} /> {errorMessage}</div>
                    )}

                    {!isLoading && breeder && (
                        <>
                            <div className="bp-profile-header">
                                <div className="bp-avatar"><IconPaw size={48} color="#00a279" /></div>
                                <div className="bp-name-area">
                                    <h1>{breeder.name}</h1>
                                    <p className="bp-subtitle">Perfil de Criador</p>
                                </div>
                            </div>

                            <div className="bp-grid">
                                <div className="bp-section">
                                    <h2 className="bp-section-title">Contacto</h2>
                                    <div className="bp-info-list">
                                        <div className="bp-info-item"><IconPhone size={18} color="#00a279" /> {breeder.phone_number}</div>
                                        <div className="bp-info-item"><IconEmail size={18} color="#00a279" /> {breeder.email}</div>
                                        <div className="bp-info-item"><IconLocation size={18} color="#00a279" /> {breeder.location}</div>
                                        
                                        {hasValue(breeder.website) && (
                                            <div className="bp-info-item">
                                                <IconGlobe size={18} color="#00a279" /> <a href={buildWebsiteLink(breeder.website) ?? undefined} target="_blank" rel="noreferrer">{breeder.website}</a>
                                            </div>
                                        )}
                                        {hasValue(breeder.instagram) && (
                                            <div className="bp-info-item">
                                                <IconCamera size={18} color="#00a279" /> <a href={buildSocialLink(breeder.instagram, 'instagram') ?? undefined} target="_blank" rel="noreferrer">{breeder.instagram}</a>
                                            </div>
                                        )}
                                        {hasValue(breeder.facebook) && (
                                            <div className="bp-info-item">
                                                <IconFacebook size={18} color="#00a279" /> <a href={buildSocialLink(breeder.facebook, 'facebook') ?? undefined} target="_blank" rel="noreferrer">{breeder.facebook}</a>
                                            </div>
                                        )}
                                        {hasValue(breeder.whatsapp) && (
                                            <div className="bp-info-item">
                                                <IconWhatsApp size={18} color="#00a279" /> <a href={buildWhatsAppLink(breeder.whatsapp) ?? undefined} target="_blank" rel="noreferrer">{breeder.whatsapp}</a>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bp-section">
                                    <h2 className="bp-section-title">Estatísticas</h2>
                                    <div className="bp-stats-grid">
                                        <div className="bp-stat-item">
                                            <span className="bp-stat-label">Certificação</span>
                                            <span className="bp-stat-value">
                                                {breeder.certification_status === 'APPROVED' ? (
                                                    <a href="/certified-badge-info" className="bp-cert-badge"><IconCheck size={14} /> {breeder.certification_status}</a>
                                                ) : breeder.certification_status === 'APPLICANT' ? (
                                                    <span style={{ color: '#d97706' }}>Em Análise...</span>
                                                ) : (
                                                    <span>{breeder.certification_status || 'N/A'}</span>
                                                )}
                                            </span>
                                        </div>
                                        <div className="bp-stat-item">
                                            <span className="bp-stat-label">Score</span>
                                            <span className="bp-stat-value">{breeder.certification_score ?? 'N/A'}</span>
                                        </div>
                                        <div className="bp-stat-item">
                                            <span className="bp-stat-label">Avaliação</span>
                                            <span className="bp-stat-value">
                                                {breeder.user_rating ? <>{breeder.user_rating.toFixed(1)} <IconStar size={14} color="#f59e0b" filled /> ({breeder.review_count})</> : 'N/A'}
                                            </span>
                                        </div>
                                        <div className="bp-stat-item">
                                            <span className="bp-stat-label">Adoções</span>
                                            <span className="bp-stat-value">{breeder.completed_adoptions ?? 0}</span>
                                        </div>
                                        <div className="bp-stat-item">
                                            <span className="bp-stat-label">Ninhadas Ativas</span>
                                            <span className="bp-stat-value">{breeder.active_litters ?? 0}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bp-section">
                                <h2 className="bp-section-title">Sobre o Criador</h2>
                                <p style={{ color: '#4b5563', lineHeight: '1.6' }}>{breeder.description || 'Sem descrição disponível.'}</p>
                            </div>

                            <div className="bp-section">
                                <h2 className="bp-section-title">Reconhecimentos Oficiais</h2>
                                <RecognitionsDisplay breeder_id={breeder.id} expandable={true} />
                            </div>
                            
                            <BreederReviews breederId={breeder.id} />
                            
                            {isOwnProfile && (
                                <div className="bp-actions">
                                    <button className="bp-btn bp-btn-primary" onClick={() => navigate('/profile/edit')}>
                                        <IconPencil size={18} /> Editar Perfil
                                    </button>
                                    <button className="bp-btn bp-btn-secondary" onClick={() => navigate('/profile/recognitions')}>
                                        <IconScroll size={18} /> Gerir Reconhecimentos
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default BreederProfilePage;
