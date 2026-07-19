import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './LittersPage.css';
import { IconLocation, IconSearch } from '../components/Icons';
import { DEFAULT_LITTER_IMAGE_DATA_URL } from '../utils/defaultImages';

interface Litter {
    id: number;
    name: string;
    species: string;
    breed: string;
    status?: string | null;
    age: string;
    number_of_puppies: number;
    description?: string | null;
    breeder_name: string;
    address_city: string;
    address_district: string;
    firstImage?: string;
    race_color?: string;
gender?: string; // Mocked property to align with Image 1
    size?: string; // Mocked property
    traits?: string[]; // Mocked property array
}

interface LitterImage {
    id: number;
    path: string;
    url?: string;
}

interface Race {
    id: number;
    name: string;
}

const LittersPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const searchParams = new URLSearchParams(location.search);

    const [litters, setLitters] = useState<Litter[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
    const [genderFilter, setGenderFilter] = useState(searchParams.get('gender') || '');
    const [breedFilter, setBreedFilter] = useState(searchParams.get('breed') || '');
    const [colorFilter, setColorFilter] = useState(searchParams.get('color') || 'Todas');
    const ITEMS_PER_PAGE = 12;
    const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
    const [races, setRaces] = useState<Race[]>([]);

    useEffect(() => {
        const fetchLitters = async () => {
            try {
                const response = await fetch('/api/litters/');
                if (!response.ok) {
                    throw new Error('Erro ao buscar ninhadas');
                }
                const data = await response.json() as Litter[];

                const littersWithImages = await Promise.all(data.map(async (litter) => {
                    try {
                        const imagesResp = await fetch(`/api/litters/${litter.id}/images`);
                        if (imagesResp.ok) {
                            const images = await imagesResp.json() as LitterImage[];
                            if (images.length > 0) {
                                return { ...litter, firstImage: images[0].url || images[0].path };
                            }
                        }
                    } catch (err) {
                        console.warn(`Could not load images for litter ${litter.id}`, err);
                    }
                    return litter;
                }));

                // Mapping mock data as seen in the Image 1 example
                const mappedLitters = littersWithImages.map((litter, i) => ({
                    ...litter,
                    gender: i % 2 === 0 ? 'Macho' : 'Fêmea',
                    size: i % 3 === 0 ? 'Pequeno' : (i % 2 === 0 ? 'Médio' : 'Grande'),
                    traits: i % 2 === 0 ? ['Amigável', 'Energético'] : (i % 3 === 0 ? ['Inteligente', 'Tímido'] : ['Dócil', 'Carinhoso']),
                }));

                setLitters(mappedLitters);
                setLoading(false);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Erro desconhecido');
                setLoading(false);
            }
        };

        fetchLitters();
    }, []);

    useEffect(() => {
        const loadRaces = async () => {
            try {
                const response = await fetch('/api/races');
                if (!response.ok) return;
                const data = (await response.json()) as Race[];
                setRaces(Array.isArray(data) ? data : []);
            } catch (err) {
                console.warn('Failed to load races', err);
            }
        };

        loadRaces();
    }, []);

    const allBreeds = races.length > 0
        ? races.map((race) => race.name)
        : Array.from(new Set(litters.map(l => l.breed).filter(Boolean))).sort();

    const filteredLitters = litters.filter(litter => {
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            const haystack = [
                litter.name, litter.breed, litter.breeder_name,
                litter.address_city, litter.address_district, litter.species
            ].filter(Boolean).join(' ').toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        if (genderFilter && litter.gender !== genderFilter) return false;
        if (breedFilter && litter.breed !== breedFilter) return false;
        if (colorFilter && colorFilter !== 'Todas' && litter.race_color !== colorFilter) return false;
        return true;
    });

    useEffect(() => {
        setVisibleCount(ITEMS_PER_PAGE);
    }, [searchQuery, genderFilter, breedFilter, colorFilter]);

    useEffect(() => {
        const handleScroll = () => {
            const scrollTop = window.scrollY;
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;

            if (scrollTop + windowHeight >= documentHeight - 300) {
                setVisibleCount((prev) => Math.min(prev + ITEMS_PER_PAGE, filteredLitters.length));
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [filteredLitters.length]);

    const visibleLitters = filteredLitters.slice(0, visibleCount);

    const colors = [
        { name: 'Todas', hex: '' },
        { name: 'Dourado', hex: '#ffd700' },
        { name: 'Branco', hex: '#ffffff' },
        { name: 'Cinza', hex: '#808080' },
        { name: 'Preto', hex: '#000000' },
        { name: 'Castanho', hex: '#8B4513' },
        { name: 'Preto e Branco', hex: 'linear-gradient(90deg, black 50%, white 50%)' },
        { name: 'Tricolor', hex: '#d2691e' }
    ];

    return (
        <>
            <Header currentPage="pets" />
            <main className="litters-page">
                <div className="litters-container">
                    <h1 className="litters-header">Ninhadas Disponíveis</h1>

                    <section className="litters-filters">
                        <div className="litters-search-bar">
                            <IconSearch size={18} color="#00a279" />
                            <input
                                type="text"
                                placeholder="Pesquisar por nome, raça, criador ou localidade..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button className="litters-search-clear" onClick={() => setSearchQuery('')} aria-label="Limpar pesquisa">
                                    ✕
                                </button>
                            )}
                        </div>
                        
                        <div className="filter-row">
                            <div className="filter-group">
                                <label>Género</label>
                                <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
                                    <option value="">Todos</option>
                                    <option value="Macho">Macho</option>
                                    <option value="Fêmea">Fêmea</option>
                                </select>
                            </div>
                            
                            <div className="filter-group">
                                <label>Raça</label>
                                <select value={breedFilter} onChange={(e) => setBreedFilter(e.target.value)}>
                                    <option value="">Todas</option>
                                    {allBreeds.map(b => (
                                        <option key={b} value={b}>{b}</option>
                                    ))}
                                </select>
                            </div>
                            
                        </div>

                        <div className="filter-group" style={{ marginTop: '1.5rem' }}>
                            <label>Cor</label>
                            <div className="color-filters">
                                {colors.map(color => (
                                    <button 
                                        key={color.name}
                                        className={`color-btn ${colorFilter === color.name ? 'active' : ''}`}
                                        onClick={() => setColorFilter(color.name)}
                                    >
                                        {color.hex && (
                                            <span 
                                                className="color-circle" 
                                                style={{ background: color.hex }}
                                            />
                                        )}
                                        {color.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </section>

                    <h2 className="results-header">Resultados Encontrados: {filteredLitters.length}</h2>

                    {loading ? (
                        <p>Carregando ninhadas...</p>
                    ) : error ? (
                        <p style={{ color: 'red' }}>{error}</p>
                    ) : (
                        <div className="litters-grid">
                            {visibleLitters.map(litter => (
                                <div key={litter.id} className="pet-card" onClick={() => navigate(`/litter/${litter.id}`)}>
                                    <div className="pet-image-placeholder">
                                        <img 
                                            loading="lazy"
                                            src={litter.firstImage || DEFAULT_LITTER_IMAGE_DATA_URL} 
                                            alt={litter.name} 
                                            onError={(e) => {
                                                if (e.currentTarget.src !== DEFAULT_LITTER_IMAGE_DATA_URL) {
                                                    e.currentTarget.src = DEFAULT_LITTER_IMAGE_DATA_URL;
                                                }
                                            }}
                                        />
                                    </div>
                                    <h3>{litter.name}</h3>
                                    <div className="breed">{litter.breed}</div>
                                    <div className="details">
                                        {litter.age} • {litter.gender} • {litter.size}
                                    </div>
                                    <div className="location" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <IconLocation size={14} color="#00a279" /> {litter.address_city}, {litter.address_district}
                                    </div>
                                    <div className="pet-tags">
                                        {litter.traits?.map(t => (
                                            <span key={t} className="pet-tag">{t}</span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {visibleCount < filteredLitters.length && !loading && !error && (
                        <p style={{ marginTop: '1rem', textAlign: 'center', color: '#5d6470' }}>
                            A carregar mais ninhadas...
                        </p>
                    )}
                </div>
            </main>
            <Footer />
        </>
    );
};

export default LittersPage;
