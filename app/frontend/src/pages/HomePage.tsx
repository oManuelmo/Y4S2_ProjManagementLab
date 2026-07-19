import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './HomePage.css';
import { DEFAULT_LITTER_IMAGE_DATA_URL } from '../utils/defaultImages';
import { isAuthenticated } from '../auth';

interface Litter {
    id: number;
    name: string;
    species: string;
    breed: string;
    status?: string | null;
    age: string;
    number_of_puppies: number;
    number_adopted?: number;
    description?: string | null;
    breeder_name: string;
    address_city?: string;
    address_district?: string;
    firstImage?: string;
}

interface LitterImage {
    id: number;
    path: string;
    url?: string;
}

const HomePage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
	const [litters, setLitters] = useState<Litter[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (location.state && location.state.successMessage) {
            setSuccessMessage(location.state.successMessage);
            // Optional: clear message after a few seconds
            const timer = setTimeout(() => {
                setSuccessMessage(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [location]);

    useEffect(() => {
        const fetchLitters = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch('/api/litters/');
                if (!response.ok) {
                    throw new Error('Erro ao buscar ninhadas do servidor.');
                }

                const contentType = response.headers.get('content-type') || '';
                if (!contentType.includes('application/json')) {
                    const text = await response.text();
                    throw new Error(`Esperado JSON, recebido resposta diferente do servidor: ${text.slice(0, 200)}`);
                }

                const data = (await response.json()) as Litter[];

                const littersWithImages = await Promise.all(
                    data.map(async (litter) => {
                        try {
                            const imagesResp = await fetch(`/api/litters/${litter.id}/images`);
                            if (imagesResp.ok) {
                                const images = (await imagesResp.json()) as LitterImage[];
                                if (images.length > 0) {
                                    return { ...litter, firstImage: images[0].url || images[0].path };
                                }
                            }
                        } catch (err) {
                            console.warn(`Could not load images for litter ${litter.id}`, err);
                        }
                        return litter;
                    })
                );

                setLitters(littersWithImages);
            } catch (err: any) {
                setError(err.message || 'Erro desconhecido.');
            } finally {
                setLoading(false);
            }
        };

        fetchLitters();
    }, []);

    const handleSearch = () => {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set('q', searchTerm.trim());
        navigate(`/litters${params.toString() ? `?${params.toString()}` : ''}`);
    };

    const featuredLitters = litters
        .filter((l) => (l.status ?? null) === 'AVAILABLE')
        .filter((l) => {
            const q = searchTerm.trim().toLowerCase();
            if (!q) return true;
            return [l.name, l.breed, l.species, l.breeder_name, l.description ?? '']
                .some((value) => value.toLowerCase().includes(q));
        })
        .slice(0, 4);

    return (
        <>
            <Header currentPage="home" />

            {successMessage && (
                <div style={{ backgroundColor: '#d4edda', color: '#155724', padding: '15px', textAlign: 'center', fontWeight: 'bold' }}>
                    {successMessage}
                </div>
            )}

            <main>
                <section className="landing-page landing-page--auth">
                    <div className="landing-page__overlay" />
                    <div className="landing-page__content">
                        <h1>Bem-vindo à WannaPet</h1>
                        <p className="landing-page__subtitle">
                            A plataforma de confiança que conecta criadores de animais certificados a famílias que os acolhem com amor
                        </p>
                    </div>

                    <div className="entry-section">
                        <div className="entry-cards">
                            <a href="#tutors" className="entry-card" aria-label="Ir para a secção de tutores">
                                <div className="card-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-user-icon lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                </div>
                                <h3>Quer adotar um animal?</h3>
                                <div className="card-arrow">
                                    Saber mais
                                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                                </div>
                            </a>
                            <a href="#breeders" className="entry-card" aria-label="Ir para a secção de criadores">
                                <div className="card-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-paw-print-icon lucide-paw-print"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>
                                </div>
                                <h3>É criador de animais?</h3>
                                <div className="card-arrow">
                                    Saber mais
                                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                                </div>
                            </a>
                        </div>
                    </div>
                </section>

                <section className="benefit-section scroll-target" id="tutors" aria-labelledby="tutors-heading">
                    <div className="benefit-block tutor-block">
                        <span className="benefit-tag">Para tutores</span>
                        <h2 id="tutors-heading">Adote com absoluta confiança</h2>
                        <p className="lead">
                            Diga adeus à ansiedade da criação de animais em pobres condições. Cada animal na WannaPet vem de um criador certificado, o que significa que saberá exatamente de onde veio seu novo membro da família, como foi cuidado e que está saudável desde o primeiro dia.
                        </p>
                        <div className="perks-grid">
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-check-icon lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
                                </div>
                                <div className="perk-title">Apenas criadores certificados</div>
                                <div className="perk-desc">
                                    Cada animal vem de um criador que passou por um rigoroso processo de certificação, garantindo padrões de qualidade e bem-estar.
                                </div>
                            </div>
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-gift-icon lucide-gift"><path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/></svg>
                                </div>
                                <div className="perk-title">Kit de Boas-Vindas incluído</div>
                                <div className="perk-desc">
                                    Receba um kit de boas-vindas com comida, brinquedo e seu primeiro check-up veterinário cobertos. Um começo sem stress!
                                </div>
                            </div>
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-search-icon lucide-search"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
                                </div>
                                <div className="perk-title">Procura fácil</div>
                                <div className="perk-desc">
                                    Encontre exatamente o animal que se encaixe no seu lar, estilo de vida e família.
                                </div>
                            </div>
                        </div>
                        <a href="/litters" className="benefit-cta">
                            Procure por ninhadas disponíveis
                            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                        </a>
                    </div>
                </section>

                <section className="benefit-section scroll-target" id="breeders" aria-labelledby="breeders-heading" style={{paddingTop: 0}}>
                    <div className="benefit-block breeder">
                        <span className="benefit-tag">Para Criadores</span>
                        <h2 id="breeders-heading">Crie animais com ajuda</h2>
                        <p className="lead">
                            Criar animais de forma ética merece reconhecimento e apoio financeiro. A WannaPet oferece a visibilidade, credibilidade e recursos para que se possa concentrar no que realmente importa: criar animais saudáveis e bem cuidados.
                        </p>
                        <div className="perks-grid">
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-award-icon lucide-award"><path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/></svg>
                                </div>
                                <div className="perk-title">Certificação de qualidade</div>
                                <div className="perk-desc">
                                    Ganhe um selo que instantaneamente constrói confiança com potenciais tutores sérios.
                                </div>
                            </div>
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-dog-icon lucide-dog"><path d="M11.25 16.25h1.5L12 17z"/><path d="M16 14v.5"/><path d="M4.42 11.247A13.152 13.152 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.702 11.702 0 0 0-.493-3.309"/><path d="M8 14v.5"/><path d="M8.5 8.5c-.384 1.05-1.083 2.028-2.344 2.5-1.931.722-3.576-.297-3.656-1-.113-.994 1.177-6.53 4-7 1.923-.321 3.651.845 3.651 2.235A7.497 7.497 0 0 1 14 5.277c0-1.39 1.844-2.598 3.767-2.277 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5"/></svg>
                                </div>
                                <div className="perk-title">Ajuda nos custos de alimentação e cuidado</div>
                                <div className="perk-desc">
                                    Obtenha apoio para cobrir alimentação e check-ups médicos.
                                </div>
                            </div>
                            <div className="perk">
                                <div className="perk-icon" aria-hidden="true">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-globe-icon lucide-globe"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                                </div>
                                <div className="perk-title">Wider reach</div>
                                <div className="perk-desc">
                                    Aceda a uma rede curada de tutores responsáveis que valorizam os seus padrões.
                                </div>
                            </div>
                        </div>
                        <a href="/apply-breeder" className="benefit-cta">
                            Candidate-se para certificação
                            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                        </a>
                    </div>
                </section>

                {isAuthenticated() && (<>
                    <section className="hero">
                        <div className="hero-content">
                            <h2>WannaPet</h2>
                            <p>Encontre seu novo melhor amigo</p>
                            <div className="search-box">
                                <input 
                                    type="text" 
                                    placeholder="Procure por raça, cor, idade..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                <button onClick={handleSearch}>Procurar</button>
                            </div>
                        </div>
                    </section>

                    <section className="litters">
                        <section className="featured-pets">
                            <h3>Ninhadas Disponíveis</h3>
                            <div className="pet-grid">
                                {loading ? (
                                    <div>Carregando ninhadas...</div>
                                ) : error ? (
                                    <div style={{ color: 'red' }}>{error}</div>
                                ) : featuredLitters.length === 0 ? (
                                    <div>Nenhuma ninhada disponível.</div>
                                ) : (
                                    featuredLitters.map((litter) => (
                                        <div key={litter.id} className="pet-card" onClick={() => navigate(`/litter/${litter.id}`)}>
                                            <div className="pet-image-placeholder">
                                                <img
                                                    src={litter.firstImage || DEFAULT_LITTER_IMAGE_DATA_URL}
                                                    alt={litter.name}
                                                    style={{ width: '100%', height: '200px', objectFit: 'cover' }}
                                                    onError={(e) => {
                                                        if (e.currentTarget.src !== DEFAULT_LITTER_IMAGE_DATA_URL) {
                                                            e.currentTarget.src = DEFAULT_LITTER_IMAGE_DATA_URL;
                                                        }
                                                }}
                                                />
                                            </div>
                                            <h4>{litter.name}</h4>
                                            <p>{litter.breed} • {litter.age}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </section>

                    <section className="explore">
                        <section className="explore-more">
                            <h3>Explore Mais</h3>
                            <div className="explore-grid">
                                <div className="explore-card">
                                    <h4>Ver Ninhadas</h4>
                                    <p>Encontre cachorros disponíveis para adoção</p>
                                    <button onClick={() => navigate('/litters')}>Ver Ninhadas</button>
                                </div>
                                <div className="explore-card">
                                    <h4>Mapa de Localização</h4>
                                    <p>Veja os cães disponíveis na sua região</p>
                                    <button onClick={() => navigate('/map')}>Ver Mapa</button>
                                </div>
                                <div className="explore-card">
                                    <h4>Criadores Certificados</h4>
                                    <p>Encontre criadores de confiança</p>
                                    <button onClick={() => navigate('/criadores')}>Ver Criadores</button>
                                </div>
                            </div>
                        </section>
                    </section>
                </>)}
            </main>
            <Footer />
        </>
    );
};

export default HomePage;
