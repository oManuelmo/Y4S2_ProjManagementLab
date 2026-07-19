import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { isAuthenticated } from '../auth';
import './BreederLittersPage.css';

interface Pet {
    id: number;
    name: string;
    species: string;
    breed: string;
    status: string;
    photo: string | null;
}

interface Litter {
    id: number;
    name: string;
    species: string;
    breed: string;
    status: string | null;
    number_of_puppies: number;
    description: string | null;
    birth_date: string | null;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
    AVAILABLE: { label: 'Disponível', cls: 'blp-badge-available' },
    RESERVED:  { label: 'Reservado',  cls: 'blp-badge-reserved'  },
    PENDING:   { label: 'Reservado',  cls: 'blp-badge-reserved'  },
    ADOPTED:   { label: 'Adotado',    cls: 'blp-badge-sold'       },
};

const getBadge = (status: string) =>
    STATUS_MAP[status?.toUpperCase()] ?? { label: status, cls: 'blp-badge-sold' };

const BreederLittersPage: React.FC = () => {
    const navigate = useNavigate();
    const [litters, setLitters] = useState<Litter[]>([]);
    const [petsMap, setPetsMap] = useState<Record<number, Pet[]>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        loadLitters();
    }, [navigate]);

    const loadLitters = async () => {
        setLoading(true);
        setError('');
        try {
            const resp = await fetch('/api/breeders/me/litters', { credentials: 'include' });
            if (!resp.ok) throw new Error('Falha ao carregar ninhadas');
            const data: Litter[] = await resp.json();
            setLitters(data || []);

            // Fetch pets for all litters in parallel
            const petResults = await Promise.all(
                (data || []).map(async (litter) => {
                    try {
                        const r = await fetch(`/api/litters/${litter.id}/pets`, { credentials: 'include' });
                        if (!r.ok) return { id: litter.id, pets: [] };
                        const pets: Pet[] = await r.json();
                        return { id: litter.id, pets };
                    } catch {
                        return { id: litter.id, pets: [] };
                    }
                })
            );

            const map: Record<number, Pet[]> = {};
            petResults.forEach(({ id, pets }) => { map[id] = pets; });
            setPetsMap(map);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar ninhadas');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="blp-wrapper">
            <Header currentPage="breeder-litters" />
            <main className="blp-main">
                {/* Page header */}
                <div className="blp-page-header">
                    <h1 className="blp-page-title">Histórico de Ninhadas</h1>
                    <div className="blp-header-actions">
                        <button
                            className="blp-btn-primary"
                            onClick={() => navigate('/announce-litter')}
                        >
                            Anunciar Ninhada
                        </button>
                    </div>
                </div>

                {loading && <p className="blp-loading">Carregando...</p>}
                {error && <p className="blp-error">{error}</p>}

                {!loading && litters.length === 0 && (
                    <div className="blp-empty">
                        <p>Nenhuma ninhada criada ainda.</p>
                    </div>
                )}

                {!loading && litters.length > 0 && (
                    <div className="blp-litters-list">
                        {litters.map((litter) => {
                            const pets = petsMap[litter.id] ?? [];
                            return (
                                <div key={litter.id} className="blp-litter-card">
                                    {/* Litter header */}
                                    <div className="blp-litter-header">
                                        <div className="blp-litter-meta">
                                            <h3>Ninhada {litter.name}</h3>
                                            <p>
                                                Data:{' '}
                                                {litter.birth_date
                                                    ? new Date(litter.birth_date).toLocaleDateString('pt-PT')
                                                    : '—'}
                                            </p>
                                        </div>
                                        <div className="blp-litter-parents">
                                            <p><span>Raça:</span> {litter.breed}</p>
                                            <p><span>Espécie:</span> {litter.species}</p>
                                        </div>
                                    </div>

                                    {/* Puppies */}
                                    <p className="blp-puppies-heading">
                                        Cachorros ({pets.length || litter.number_of_puppies})
                                    </p>

                                    {pets.length === 0 ? (
                                        <p style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                                            Nenhum cachorro registado.
                                        </p>
                                    ) : (
                                        <div className="blp-puppies-grid">
                                            {pets.map((pet) => {
                                                const badge = getBadge(pet.status);
                                                return (
                                                    <div key={pet.id} className="blp-puppy-card">
                                                        {pet.photo && (
                                                            <img
                                                                src={pet.photo}
                                                                alt={pet.name}
                                                                className="blp-puppy-photo"
                                                            />
                                                        )}
                                                        <div className="blp-puppy-info">
                                                            <p>{pet.name}</p>
                                                            <p className="blp-puppy-gender">{pet.breed}</p>
                                                            <p className="blp-puppy-code">ID: {pet.id}</p>
                                                        </div>
                                                        <span className={`blp-badge ${badge.cls}`}>
                                                            {badge.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Card actions */}
                                    <div className="blp-card-actions">
                                        <button
                                            className="blp-btn-outline"
                                            onClick={() => navigate(`/litter/${litter.id}`)}
                                        >
                                            Ver Página
                                        </button>
                                        <button
                                            className="blp-btn-filled"
                                            onClick={() => navigate(`/breeder/litters/${litter.id}`)}
                                        >
                                            Editar Ninhada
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

export default BreederLittersPage;
