import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { cancelAdoptionRequest, getMyAdoptionRequests, isAuthenticated } from '../auth';
import './AdoptionsPage.css';
import { IconPaw } from '../components/Icons';
import ToastContainer, { useToast } from '../components/Toast';

const statusLabels: Record<string, string> = {
    PENDING: 'Pendente',
    COMPLETED: 'Aceite',
    CANCELLED: 'Cancelado'
};

const AdoptionsPage: React.FC = () => {
    const navigate = useNavigate();
    const [requests, setRequests] = useState<Array<any>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse } = useToast();

    const loadRequests = async () => {
        setLoading(true);
        setError('');
        try {
            if (!isAuthenticated()) {
                navigate('/auth');
                return;
            }
            const data = await getMyAdoptionRequests();
            setRequests(data || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRequests();
        const handler = () => loadRequests();
        window.addEventListener('adoptions:changed', handler as EventListener);
        return () => window.removeEventListener('adoptions:changed', handler as EventListener);
    }, [navigate]);

    const activeRequests = useMemo(() => requests.filter((request) => String(request.status).toUpperCase() === 'PENDING'), [requests]);
    const pastRequests = useMemo(() => requests.filter((request) => String(request.status).toUpperCase() !== 'PENDING'), [requests]);

    const handleCancel = async (requestId: number) => {
        const confirmed = await showConfirm('Cancelar pedido', 'Tem a certeza que deseja cancelar este pedido de adoção?');
        if (!confirmed) return;

        try {
            await cancelAdoptionRequest(requestId);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao cancelar pedido');
        }
    };

    const renderCard = (request: any, isPast: boolean) => {
        const status = String(request.status).toUpperCase();
        const badgeClass = `ap-badge ap-badge-${status.toLowerCase()}`;
        
        return (
            <div key={request.id} className={`ap-card ${isPast ? 'past' : ''}`}>
                <div className="ap-card-header">
                    <h4 className="ap-card-title">{request.litter_name}</h4>
                    <span className={badgeClass}>{statusLabels[status] || status}</span>
                </div>
                
                <div className="ap-card-details">
                    <p><strong>Raça:</strong> {request.breed} ({request.species})</p>
                    <p><strong>Criador:</strong> {request.breeder_name}</p>
                    <p><strong>Data:</strong> {request.requested_at ? new Date(request.requested_at).toLocaleDateString('pt-PT') : 'N/A'}</p>
                    {isPast && request.completion && (
                        <p><strong>Atualizado:</strong> {new Date(request.completion).toLocaleDateString('pt-PT')}</p>
                    )}
                    <div>
                        <span className="ap-puppy-name"><IconPaw size={18} color="#00a279" /> {request.pet_name}</span>
                    </div>
                </div>

                {!isPast && (
                    <div className="ap-card-actions">
                        <button className="ap-btn ap-btn-primary" onClick={() => navigate(`/litter/${request.litter_id}`)}>
                            Ver Ninhada
                        </button>
                        <button className="ap-btn ap-btn-danger" onClick={() => handleCancel(request.id)}>
                            Cancelar
                        </button>
                    </div>
                )}
                {isPast && (
                    <div className="ap-card-actions">
                        <button className="ap-btn ap-btn-primary" onClick={() => navigate(`/litter/${request.litter_id}`)}>
                            Ver Ninhada
                        </button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="ap-wrapper">
            <Header currentPage="adoptions" />
            <main className="ap-main">
                <div className="ap-page-header">
                    <h1 className="ap-page-title">Meus Pedidos de Adoção</h1>
                    <p className="ap-page-subtitle">Acompanhe os pedidos enviados e o respetivo estado.</p>
                </div>

                {loading && <div className="ap-loading">Carregando...</div>}
                {error && <div className="ap-error">{error}</div>}

                {!loading && !error && (
                    <>
                        <section className="ap-section">
                            <h3 className="ap-section-title">Pedidos em Aberto</h3>
                            {activeRequests.length === 0 ? (
                                <div className="ap-empty">Nenhum pedido pendente de momento.</div>
                            ) : (
                                <div className="ap-grid">
                                    {activeRequests.map((req) => renderCard(req, false))}
                                </div>
                            )}
                        </section>

                        <section className="ap-section">
                            <h3 className="ap-section-title">Histórico</h3>
                            {pastRequests.length === 0 ? (
                                <div className="ap-empty">Ainda não existem pedidos concluídos ou cancelados.</div>
                            ) : (
                                <div className="ap-grid">
                                    {pastRequests.map((req) => renderCard(req, true))}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </main>
            <Footer />
            <ToastContainer
                toasts={toasts}
                onRemove={removeToast}
                confirmDialog={confirmDialog}
                onConfirmResponse={handleConfirmResponse}
            />
        </div>
    );
};

export default AdoptionsPage;
