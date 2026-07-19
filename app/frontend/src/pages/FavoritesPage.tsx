import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFavorites, removeFavorite, isAuthenticated } from '../auth';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './FavoritesPage.css';
import ToastContainer, { useToast } from '../components/Toast';
import { DEFAULT_LITTER_IMAGE_DATA_URL } from '../utils/defaultImages';

const FavoritesPage: React.FC = () => {
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState<Array<any>>([]);
    const [loading, setLoading] = useState(true);
    // Map of litter_id → first image URL (or null if none / still loading)
    const [litterImages, setLitterImages] = useState<Record<number, string | null>>({});
    const { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse } = useToast();

    const load = async () => {
        setLoading(true);
        try {
            if (!isAuthenticated()) {
                setFavorites([]);
                return;
            }
            const fav = await getFavorites();
            setFavorites(fav || []);
        } catch (err) {
            console.error('Failed to load favorites', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        const handler = () => load();
        window.addEventListener('favorites:changed', handler as EventListener);
        return () => window.removeEventListener('favorites:changed', handler as EventListener);
    }, []);

    // Fetch the first image for every favorite litter whenever the list changes
    useEffect(() => {
        if (favorites.length === 0) return;

        favorites.forEach((f) => {
            const id: number = f.litter_id;
            // Skip if we already have a result (including null = "no image") for this id
            if (Object.prototype.hasOwnProperty.call(litterImages, id)) return;

            fetch(`/api/litters/${id}/images`)
                .then((res) => (res.ok ? res.json() : []))
                .then((data: any[]) => {
                    const firstUrl = data.length > 0
                        ? (data[0].url || data[0].path || null)
                        : null;
                    setLitterImages((prev) => ({ ...prev, [id]: firstUrl }));
                })
                .catch(() => {
                    setLitterImages((prev) => ({ ...prev, [id]: null }));
                });
        });
        // litterImages intentionally omitted — we only want to trigger on favorites list changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [favorites]);

    const handleRemove = async (litterId: number) => {
        const ok = await showConfirm('Remover Favorito', 'Tem a certeza que deseja remover esta ninhada dos favoritos?');
        if (!ok) return;
        try {
            await removeFavorite(litterId);
        } catch (err) {
            console.error('Failed to remove favorite', err);
        }
    };

    return (
        <div className="fp-wrapper">
            <Header currentPage="favorites" />

            <main className="fp-main">
                <div className="fp-page-header">
                    <h1 className="fp-page-title">Favoritos</h1>
                    <p className="fp-page-subtitle">As suas ninhadas guardadas aparecem aqui.</p>
                </div>

                {loading ? (
                    <div className="fp-loading">Carregando favoritos...</div>
                ) : favorites.length === 0 ? (
                    <div className="fp-empty">
                        <p>Ainda não adicionou nenhuma ninhada aos favoritos.</p>
                        <button className="fp-btn-primary" onClick={() => navigate('/litters')}>
                            Procurar Ninhadas
                        </button>
                    </div>
                ) : (
                    <div className="fp-grid">
                        {favorites.map((f) => {
                            const raw = (f.status || 'UNKNOWN').toString().toUpperCase();
                            const statusClass = raw.toLowerCase();
                            const labels: Record<string, string> = {
                                'AVAILABLE': 'Disponível',
                                'ADOPTED': 'Adotado',
                                'PENDING': 'Reservado',
                                'UNKNOWN': 'Desconhecido'
                            };
                            const label = labels[raw] || (f.status ?? 'N/A');

                            // undefined = still fetching; null = fetch done, no image
                            const imgUrl = litterImages[f.litter_id];
                            const imgSrc = imgUrl ?? DEFAULT_LITTER_IMAGE_DATA_URL;

                            return (
                                <div key={f.litter_id} className="fp-card">
                                    <div
                                        className="fp-card-image"
                                        onClick={() => navigate(`/litter/${f.litter_id}`)}
                                    >
                                        <img
                                            src={imgSrc}
                                            alt={f.name ?? 'Ninhada'}
                                            className="fp-card-img"
                                            onError={(e) => {
                                                (e.currentTarget as HTMLImageElement).src = DEFAULT_LITTER_IMAGE_DATA_URL;
                                            }}
                                        />
                                        <span className={`fp-card-badge fp-badge-${statusClass}`}>
                                            {label}
                                        </span>
                                    </div>
                                    <div className="fp-card-content">
                                        <h3
                                            className="fp-card-title"
                                            onClick={() => navigate(`/litter/${f.litter_id}`)}
                                        >
                                            {f.name}
                                        </h3>
                                        <p className="fp-card-meta">{f.species} • {f.breed}</p>
                                        <div className="fp-card-stats">
                                            Cachorros: <strong>{f.number_of_puppies}</strong>
                                        </div>
                                        <div className="fp-card-actions">
                                            <button
                                                className="fp-btn-remove"
                                                onClick={() => handleRemove(f.litter_id)}
                                            >
                                                Remover dos Favoritos
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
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

export default FavoritesPage;