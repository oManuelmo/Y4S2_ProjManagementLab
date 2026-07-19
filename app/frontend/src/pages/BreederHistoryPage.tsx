import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { isAuthenticated } from '../auth';
import './BreederHistoryPage.css';
import { IconCalendar, IconError, IconPaw, IconUser, IconCheck, IconClose, IconArrowRight } from '../components/Icons';

interface AdoptionHistory {
    id: number;
    pet_id: number;
    pet_name: string;
    litter_id: number;
    litter_name: string;
    species: string;
    adopted_by: string;
    status: string;
    completion?: string;
}

const BreederHistoryPage: React.FC = () => {
    const navigate = useNavigate();
    const [adoptions, setAdoptions] = useState<AdoptionHistory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState<'COMPLETED' | 'ALL'>('COMPLETED');

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        loadHistory();
    }, [navigate]);

    const loadHistory = async () => {
        setLoading(true);
        setError('');
        try {
            const resp = await fetch('/api/breeders/me/history', { credentials: 'include' });
            if (!resp.ok) throw new Error('Falha ao carregar histórico');
            const data = await resp.json();
            setAdoptions(data || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar histórico');
        } finally {
            setLoading(false);
        }
    };

    const filteredAdoptions = filter === 'COMPLETED' 
        ? adoptions.filter(a => String(a.status).toUpperCase() === 'COMPLETED')
        : adoptions;

    const completedCount = adoptions.filter(a => String(a.status).toUpperCase() === 'COMPLETED').length;
    
    const formatDate = (dateStr?: string) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('pt-PT', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="bhp-wrapper">
            <Header currentPage="breeder-history" />
            
            <main className="bhp-main">
                <div className="bhp-header-section">
                    <div>
                        <h1 className="bhp-page-title">Histórico de Adoções</h1>
                        <p className="bhp-page-subtitle">Acompanhe todas as adoções concluídas das suas ninhadas.</p>
                    </div>
                    
                    <div className="bhp-stats-container">
                        <div className="bhp-stat-box">
                            <div className="bhp-stat-value">{completedCount}</div>
                            <div className="bhp-stat-label">Concluídas</div>
                        </div>
                        <div className="bhp-stat-box">
                            <div className="bhp-stat-value">{adoptions.length}</div>
                            <div className="bhp-stat-label">Total Pedidos</div>
                        </div>
                    </div>
                </div>

                <div className="bhp-tabs">
                    <button 
                        className={`bhp-tab ${filter === 'COMPLETED' ? 'active' : ''}`}
                        onClick={() => setFilter('COMPLETED')}
                    >
                    <IconCheck size={14} /> Concluídas ({completedCount})
                    </button>
                    <button 
                        className={`bhp-tab ${filter === 'ALL' ? 'active' : ''}`}
                        onClick={() => setFilter('ALL')}
                    >
                        Todas ({adoptions.length})
                    </button>
                </div>

                {loading && <div className="bhp-message">Carregando histórico...</div>}
                {error && <div className="bhp-message bhp-error"><IconError size={16} /> {error}</div>}

                {!loading && !error && filteredAdoptions.length === 0 && (
                    <div className="bhp-message">
                        Ainda não existem adoções registradas nesta categoria.
                    </div>
                )}

                {!loading && filteredAdoptions.length > 0 && (
                    <div className="bhp-grid">
                        {filteredAdoptions.map((adoption) => {
                            const isCompleted = String(adoption.status).toUpperCase() === 'COMPLETED';
                            const statusClass = isCompleted ? 'completed' : 'other';
                            const statusEmoji = isCompleted ? <IconCheck size={12} /> : <IconClose size={12} />;
                            const statusLabel = isCompleted ? 'Concluída' : adoption.status;

                            return (
                                <div key={adoption.id} className={`bhp-card status-${statusClass}`}>
                                    <div className="bhp-card-header">
                                        <div>
                                            <h3 className="bhp-card-title">{adoption.litter_name}</h3>
                                            <p className="bhp-card-species">{adoption.species}</p>
                                        </div>
                                        <span className={`bhp-badge ${statusClass}`}>
                                            {statusEmoji} {statusLabel}
                                        </span>
                                    </div>

                                    <div className="bhp-card-body">
                                        <div className="bhp-detail-item">
                                            <span className="bhp-detail-label"><IconUser size={16} /> Adotado por</span>
                                            <span className="bhp-detail-value">{adoption.adopted_by}</span>
                                        </div>

                                        <div className="bhp-detail-item">
                                            <span className="bhp-detail-label"><IconPaw size={16} /> Filhote</span>
                                            <span className="bhp-detail-value bhp-pet-badge">{adoption.pet_name}</span>
                                        </div>

                                        <div className="bhp-detail-item">
                                            <span className="bhp-detail-label"><IconCalendar size={16} /> Data</span>
                                            <span className="bhp-detail-value">{formatDate(adoption.completion)}</span>
                                        </div>
                                    </div>

                                    <div className="bhp-card-footer">
                                        <button className="bhp-btn-view" onClick={() => navigate(`/litter/${adoption.litter_id}`)}>
                                            Ver Ninhada <IconArrowRight size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
            
            <Footer />
        </div>
    );
};

export default BreederHistoryPage;
