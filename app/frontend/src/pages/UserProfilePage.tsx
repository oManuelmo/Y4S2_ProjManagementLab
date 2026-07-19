import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { isAuthenticated, getAuthData, clearAuthData } from '../auth';
import Header from '../components/Header';
import Footer from '../components/Footer';
import RecognitionsDisplay from '../components/RecognitionsDisplay';
import CouponsView from '../components/CouponsView';
import './UserProfilePage.css';
import { IconError, IconAdmin, IconPaw, IconUser, IconLocation, IconPhone, IconEmail, IconGlobe, IconPencil, IconArrowLeft, IconWarning, IconCake } from '../components/Icons';

interface UserProfile {
    id: number;
    name: string;
    email: string;
    phone_number: string;
    location: string;
    registered_date: string | null;
    user_kind: string;
    photo?: string | null;
}

interface BreederProfile {
    id: number;
    name: string;
    email: string;
    phone_number: string;
    description: string | null;
    website: string | null;
    instagram: string | null;
    facebook: string | null;
    whatsapp: string | null;
    location: string;
    certification_status: string | null;
    certification_score: number | null;
    completed_adoptions: number;
    active_litters: number;
    user_kind: string;
}

interface ApplicationFeedback {
    certification_status: string | null;
    rejection_reason: Record<string, string> | null;
}

const UserProfilePage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id?: string }>();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [breederProfile, setBreederProfile] = useState<BreederProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [isOwnProfile, setIsOwnProfile] = useState(false);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [applicationFeedback, setApplicationFeedback] = useState<ApplicationFeedback | null>(null);

    const buildWebsiteLink = (value?: string | null) => {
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

    const buildWhatsAppLink = (value?: string | null) => {
        if (!value) return null;
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
        const digits = trimmed.replace(/[^\d]/g, '');
        if (!digits) return null;
        return `https://wa.me/${digits}`;
    };

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        loadUserProfile();
    }, [id, navigate]);

    const loadUserProfile = async () => {
        setIsLoading(true);
        setErrorMessage('');
        
        try {
            const currentUserData = getAuthData();
            const endpoint = id ? `/api/users/${id}/profile` : '/api/users/profile';
            
            const response = await fetch(endpoint, { credentials: 'include' });
            if (!response.ok) throw new Error('Falha ao carregar perfil');
            
            const data = (await response.json()) as UserProfile;
            setProfile(data);
            setPhotoPreview(data.photo || null);
            
            const currentUserId = currentUserData?.id;
            const isOwn = !id || parseInt(id) === currentUserId;
            setIsOwnProfile(isOwn);
            
            if (data.user_kind === 'breeder') {
                try {
                    const breederEndpoint = isOwn ? '/api/users/me/breeder' : `/api/users/${data.id}/breeder`;
                    const breederResponse = await fetch(breederEndpoint, { credentials: 'include' });
                    if (breederResponse.ok) {
                        const breederData = (await breederResponse.json()) as BreederProfile;
                        setBreederProfile(breederData);
                    }
                } catch (error) {
                    console.error('Failed to load breeder profile:', error);
                }

                // Fetch application feedback if own profile
                if (isOwn) {
                    try {
                        const appResponse = await fetch('/api/breeders/me/application', { credentials: 'include' });
                        if (appResponse.ok) {
                            const appData = await appResponse.json() as ApplicationFeedback;
                            // rejection_reason may come as a JSON string from the JSONB column
                            let parsedReason = appData.rejection_reason;
                            if (typeof parsedReason === 'string') {
                                try { parsedReason = JSON.parse(parsedReason); } catch { /* keep as-is */ }
                            }
                            setApplicationFeedback({ ...appData, rejection_reason: parsedReason as Record<string, string> | null });
                        }
                    } catch (error) {
                        console.error('Failed to load application feedback:', error);
                    }
                }
            }
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao carregar perfil');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        clearAuthData();
        navigate('/auth');
    };

    if (!isAuthenticated()) return null;

    return (
        <div className="up-wrapper">
            <Header currentPage="profile" />
            
            <main className="up-main">
                <h1 className="up-page-title">Perfil de Utilizador</h1>

                {isLoading && (
                    <div className="up-message up-loading">
                        <p>A carregar perfil...</p>
                    </div>
                )}
                
                {!isLoading && errorMessage && (
                    <div className="up-message up-error">
                        <p><IconError size={18} color="#dc3545" /> {errorMessage}</p>
                    </div>
                )}
                
                {!isLoading && profile && (
                    <>
                        <section className="up-card">
                            <div className="up-profile-header">
                                <div className="up-avatar-container">
                                    <div className="up-avatar">
                                        {photoPreview ? (
                                            <img src={photoPreview} alt="Profile" />
                                        ) : (
                                            <IconUser size={48} />
                                        )}
                                    </div>
                                </div>
                                <div className="up-name-area">
                                    <h1>{profile.name}</h1>
                                    <span className="up-role-badge">
                                        {profile.user_kind === 'admin' && <><IconAdmin size={15} color="#d3aa26"/> Admin</>}
                                        {profile.user_kind === 'breeder' && <><IconPaw size={15} color="#00a279"/> Criador</>}
                                        {profile.user_kind === 'user' && <><IconUser size={15} color="#00a279"/> Utilizador</>}
                                    </span>
                                </div>
                            </div>

                            <h2 className="up-card-title">Informações Pessoais</h2>
                            <div className="up-info-grid">
                                <div className="up-info-item">
                                    <label>Email</label>
                                    <p> <IconEmail size={18} color="#00a279"/> {profile.email}</p>
                                </div>
                                <div className="up-info-item">
                                    <label>Telefone</label>
                                    <p> <IconPhone size={18} color="#00a279"/> {profile.phone_number}</p>
                                </div>
                                <div className="up-info-item">
                                    <label>Localização</label>
                                    <p> <IconLocation size={18} color="#00a279"/> {profile.location}</p>
                                </div>
                                {profile.registered_date && (
                                    <div className="up-info-item">
                                        <label>Membro desde</label>
                                        <p> <IconCake size={18} color="#00a279"/> {new Date(profile.registered_date).toLocaleDateString('pt-PT')}</p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="up-actions">
                                {isOwnProfile && (
                                    <>
                                        <button className="up-btn up-btn-primary" onClick={() => navigate('/profile/edit')}>
                                            <IconPencil size={18} /> Editar Perfil
                                        </button>
                                        <button className="up-btn up-btn-secondary" onClick={handleLogout}>
                                            Sair
                                        </button>
                                    </>
                                )}
                                {!isOwnProfile && (
                                    <button className="up-btn up-btn-secondary" onClick={() => navigate(-1)}>
                                        <IconArrowLeft size={16} /> Voltar
                                    </button>
                                )}
                            </div>

                            {isOwnProfile && applicationFeedback && 
                             String(applicationFeedback.certification_status).toUpperCase() === 'NEEDS_IMPROVEMENT' && (
                                <div className="up-application-alert">
                                    <div className="up-alert-header">
                                        <span className="up-alert-icon"><IconWarning size={24} color="#d97706" /></span>
                                        <div>
                                            <h3>Candidatura a Melhorar</h3>
                                            <p>O administrador solicitou melhorias na sua candidatura de criador. Por favor, reveja o feedback e edite a sua candidatura.</p>
                                        </div>
                                    </div>
                                    {applicationFeedback.rejection_reason && Object.keys(applicationFeedback.rejection_reason).length > 0 && (
                                        <div className="up-feedback-list">
                                            <h4>Pontos a melhorar:</h4>
                                            <ul>
                                                {Object.entries(applicationFeedback.rejection_reason).map(([field, comment]) => (
                                                    <li key={field}>
                                                        <strong>{field === 'description' ? 'Descrição' 
                                                            : field === 'website' ? 'Website'
                                                            : field === 'instagram' ? 'Instagram'
                                                            : field === 'facebook' ? 'Facebook'
                                                            : field === 'whatsapp' ? 'WhatsApp'
                                                            : field === 'street' ? 'Rua'
                                                            : field === 'city' ? 'Cidade'
                                                            : field === 'postalCode' ? 'Código Postal'
                                                            : field === 'district' ? 'Distrito'
                                                            : field === 'general' ? 'Geral'
                                                            : field}:</strong> {comment}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    <button className="up-btn up-btn-warning" onClick={() => navigate('/apply-breeder')}>
                                        <IconPencil size={18} /> Editar Candidatura
                                    </button>
                                </div>
                            )}
                        </section>

                        {profile.user_kind === 'breeder' && breederProfile && (
                            <section className="up-card">
                                <h2 className="up-card-title">Perfil de Criador</h2>
                                
                                <div className="up-info-grid">
                                    <div className="up-info-item" style={{ gridColumn: '1 / -1' }}>
                                        <label>Descrição</label>
                                        <p>{breederProfile.description || 'Sem descrição'}</p>
                                    </div>
                                    <div className="up-info-item">
                                        <label>Website</label>
                                        <p>
                                            {breederProfile.website ? (
                                                <a href={buildWebsiteLink(breederProfile.website) ?? undefined} target="_blank" rel="noopener noreferrer">
                                                    <IconGlobe size={18} color="#00a279" /> {breederProfile.website}
                                                </a>
                                            ) : 'Sem website'}
                                        </p>
                                    </div>
                                    <div className="up-info-item">
                                        <label>Instagram</label>
                                        <p>
                                            {breederProfile.instagram ? (
                                                <a href={buildSocialLink(breederProfile.instagram, 'instagram') ?? undefined} target="_blank" rel="noopener noreferrer">
                                                    {breederProfile.instagram}
                                                </a>
                                            ) : 'Sem Instagram'}
                                        </p>
                                    </div>
                                    <div className="up-info-item">
                                        <label>Facebook</label>
                                        <p>
                                            {breederProfile.facebook ? (
                                                <a href={buildSocialLink(breederProfile.facebook, 'facebook') ?? undefined} target="_blank" rel="noopener noreferrer">
                                                    {breederProfile.facebook}
                                                </a>
                                            ) : 'Sem Facebook'}
                                        </p>
                                    </div>
                                    <div className="up-info-item">
                                        <label>WhatsApp</label>
                                        <p>
                                            {breederProfile.whatsapp ? (
                                                <a href={buildWhatsAppLink(breederProfile.whatsapp) ?? undefined} target="_blank" rel="noopener noreferrer">
                                                    {breederProfile.whatsapp}
                                                </a>
                                            ) : 'Sem WhatsApp'}
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="up-stats-grid">
                                    <div className="up-stat-item">
                                        <span className="up-stat-label">Certificação</span>
                                        <span className="up-stat-value">
                                            {breederProfile.certification_status === 'APPROVED' ? (
                                                <span style={{ color: '#059669' }}>Aprovado</span>
                                            ) : breederProfile.certification_status === 'APPLICANT' ? (
                                                <span style={{ color: '#d97706' }}>Pendente</span>
                                            ) : breederProfile.certification_status === 'IN_REVIEW' ? (
                                                <span style={{ color: '#2563eb' }}>Em Revisão</span>
                                            ) : breederProfile.certification_status === 'NEEDS_IMPROVEMENT' ? (
                                                <span style={{ color: '#dc2626' }}>A Melhorar</span>
                                            ) : breederProfile.certification_status === 'REJECTED' ? (
                                                <span style={{ color: '#991b1b' }}>Rejeitado</span>
                                            ) : (
                                                <span>{breederProfile.certification_status || 'N/A'}</span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="up-stat-item">
                                        <span className="up-stat-label">Score</span>
                                        <span className="up-stat-value">{breederProfile.certification_score ?? 'N/A'}</span>
                                    </div>
                                    <div className="up-stat-item">
                                        <span className="up-stat-label">Adoções Concluídas</span>
                                        <span className="up-stat-value">{breederProfile.completed_adoptions}</span>
                                    </div>
                                    <div className="up-stat-item">
                                        <span className="up-stat-label">Ninhadas Ativas</span>
                                        <span className="up-stat-value">{breederProfile.active_litters}</span>
                                    </div>
                                </div>
                                
                                <div style={{ marginTop: '32px' }}>
                                    <h3 style={{ fontSize: '1.1rem', color: '#025e47', marginBottom: '16px' }}>Reconhecimentos Oficiais</h3>
                                    <RecognitionsDisplay breeder_id={breederProfile.id} expandable={true} />
                                </div>
                            </section>
                        )}
                        <section>
                            <h1 className="up-page-title">Os meus cupões</h1>
                            <CouponsView user_id={profile.id} />
                        </section>
                    </>
                )}
            </main>
            
            <Footer />
        </div>
    );
};

export default UserProfilePage;
