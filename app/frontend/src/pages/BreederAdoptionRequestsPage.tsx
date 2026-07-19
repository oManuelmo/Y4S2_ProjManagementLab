import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { acceptAdoptionRequest, rejectAdoptionRequest, getBreederAdoptionRequests, isAuthenticated } from '../auth';
import './BreederAdoptionRequestsPage.css';
import { IconCalendar, IconCheck, IconClose, IconError, IconPaw, IconPhone, IconUser } from '../components/Icons';
import ToastContainer, { useToast } from '../components/Toast';

const BreederAdoptionRequestsPage: React.FC = () => {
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
            const data = await getBreederAdoptionRequests();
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

    const handleAccept = async (requestId: number) => {
        const confirmed = await showConfirm('Aceitar Pedido', 'Tem a certeza que deseja aceitar este pedido de adoção?');
        if (!confirmed) return;

        try {
            await acceptAdoptionRequest(requestId);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao aceitar pedido');
        }
    };

    const handleReject = async (requestId: number) => {
        const confirmed = await showConfirm('Rejeitar Pedido', 'Tem a certeza que deseja rejeitar este pedido de adoção?');
        if (!confirmed) return;

        try {
            await rejectAdoptionRequest(requestId);
            showToast('success', 'Pedido Rejeitado', 'O pedido de adoção foi rejeitado com sucesso.');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao rejeitar pedido');
        }
    };

    return (
        <div className="bar-wrapper">
            <Header currentPage="breeder-requests" />
            
            <main className="bar-main">
                <div className="bar-page-header">
                    <h1 className="bar-page-title">Pedidos de Adoção</h1>
                    <p className="bar-page-subtitle">Faça a gestão dos pedidos de adoção recebidos para as suas ninhadas.</p>
                </div>

                {loading && <div className="bar-message">Carregando pedidos...</div>}
                {error && <div className="bar-message bar-error"><IconError size={16} /> {error}</div>}

                {!loading && !error && requests.length === 0 && (
                    <div className="bar-message">
                        Nenhum pedido de adoção pendente de momento.
                    </div>
                )}

                {!loading && requests.length > 0 && (
                    <div className="bar-grid">
                        {requests.map((request) => (
                            <div key={request.id} className="bar-card" onClick={() => navigate(`/litter/${request.litter_id}`)} style={{ cursor: 'pointer' }}>
                                <div className="bar-card-header">
                                    <h3 className="bar-card-title">{request.litter_name}</h3>
                                    <span className="bar-badge">{request.species}</span>
                                </div>
                                <p className="bar-breed">{request.breed}</p>

                                <div className="bar-pet-info">
                                    <span className="bar-pet-name"><IconPaw size={16} /> Filhote: {request.pet_name}</span>
                                </div>

                                <div className="bar-requester-info">
                                    <div className="bar-requester-label">Solicitante</div>
                                    <div className="bar-requester-details">
                                        <p><IconUser size={16} /> {request.requester_name}</p>
                                        <p><IconPhone size={16} /> {request.requester_phone}</p>
                                    </div>
                                </div>

                                <p className="bar-requested-date">
                                    <IconCalendar size={16} /> Pedido a: {request.requested_at ? new Date(request.requested_at).toLocaleDateString('pt-PT') : 'N/A'}
                                </p>

                                <div className="bar-actions" onClick={(e) => e.stopPropagation()}>
                                    <button className="bar-btn bar-btn-primary" onClick={() => handleAccept(request.id)}>
                                        <IconCheck size={16} /> Aceitar Pedido
                                    </button>
                                    <button className="bar-btn bar-btn-danger" onClick={() => handleReject(request.id)}>
                                        <IconClose size={16} /> Rejeitar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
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

export default BreederAdoptionRequestsPage;
