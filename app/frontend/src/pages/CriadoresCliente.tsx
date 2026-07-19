import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './CriadoresCliente.css';
import { IconLocation } from '../components/Icons';
import { isAuthenticated, getAuthData } from '../auth';

interface BreederRecord {
  id: number;
  description?: string | null;
  website?: string | null;
  name: string;
  email?: string | null;
  phone_number?: string | null;
  photo?: string | null;
  registered_date?: string | null;
  address?: {
    street?: string | null;
    city?: string | null;
    postal_code?: string | null;
    district?: string | null;
  } | null;
  certification_status?: string | null;
  certification_score?: number | null;
  user_rating?: number | null;
  review_count?: number | null;
}

interface DisplayBreeder {
  id: number;
  name: string;
  specialty: string;
  location: string;
  user_rating: number | null;
  review_count: number | null;
  experience: string;
  description: string;
  status: string;
}

export default function CriadoresCliente() {
  const auth = getAuthData();
  const isAuth = isAuthenticated();
  const isBreeder = isAuth && auth?.user_kind === 'breeder';
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [breeders, setBreeders] = useState<DisplayBreeder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const loadBreeders = async () => {
      try {
        setIsLoading(true);
        setErrorMessage('');

        const response = await fetch('/api/admin/breeders', { credentials: 'include' });
        if (!response.ok) {
          throw new Error('Não foi possível carregar os criadores da base de dados.');
        }

        const data = (await response.json()) as BreederRecord[];

        const mapped = data
          .filter((breeder) => breeder.certification_status === 'APPROVED')
          .map((breeder) => {
            const locationParts = [breeder.address?.district, breeder.address?.city].filter(Boolean);
            const location = locationParts.length > 0 ? locationParts.join(', ') : 'Localização indisponível';

            return {
              id: breeder.id,
              name: breeder.name,
              specialty: breeder.description?.trim() || 'Criador certificado',
              location,
              user_rating: breeder.user_rating ?? null,
              review_count: breeder.review_count ?? null,
              experience: breeder.registered_date
                ? `Registado desde ${new Date(breeder.registered_date).getFullYear()}`
                : 'Experiência não disponível',
              description: breeder.description?.trim() || 'Sem descrição disponível.',
              status: breeder.certification_status || 'UNKNOWN',
            };
          });

        setBreeders(mapped);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Erro ao carregar criadores.');
      } finally {
        setIsLoading(false);
      }
    };

    loadBreeders();
  }, []);

  const filteredBreeders = useMemo(() => {
    return breeders
      .filter((breeder) => breeder.name.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => {
        if (sortOrder === 'asc') {
          return a.name.localeCompare(b.name);
        }

        return b.name.localeCompare(a.name);
      });
  }, [breeders, searchQuery, sortOrder]);

  const resultsLabel = useMemo(() => {
    if (isLoading) {
      return 'A carregar criadores...';
    }

    return `${filteredBreeders.length} Criadores Encontrados`;
  }, [filteredBreeders.length, isLoading]);

  return (
    <>
      <Header currentPage="creators" />
      <main className="creators-page">
        <div className="creators-page__container">
          <h1 className="creators-page__title">Criadores Certificados</h1>

          <div className="creators-page__search-panel">
            <div className="creators-page__search-row">
              <div className="creators-page__field creators-page__field--grow">
                <label className="creators-page__label">Pesquisar Criador</label>
                <input
                  type="text"
                  placeholder="Digite o nome do criador..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="creators-page__input"
                />
              </div>

              <div className="creators-page__field creators-page__field--compact">
                <label className="creators-page__label">Ordenar</label>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                  className="creators-page__select"
                >
                  <option value="asc">A → Z</option>
                  <option value="desc">Z → A</option>
                </select>
              </div>
            </div>
          </div>

          <div className="creators-page__count-wrap">
            <h2 className="creators-page__count">{resultsLabel}</h2>
          </div>

          {errorMessage && (
            <div className="creators-page__error" role="alert">
              {errorMessage}
            </div>
          )}

          {!isLoading && !errorMessage && filteredBreeders.length > 0 && (
            <div className="creators-page__grid">
              {filteredBreeders.map((breeder) => (
                <div key={breeder.id} className="creators-page__card">
                  <div className="creators-page__card-top">
                    <div className="creators-page__avatar">{breeder.name.charAt(0)}</div>
                    <div
                      className="creators-page__rating"
                      aria-label={breeder.user_rating ? `${breeder.user_rating.toFixed(1)} estrelas` : 'Sem avaliação'}
                    >
                      {breeder.user_rating ? (
                        <span>
                          <span className="creators-page__rating-value">{breeder.user_rating.toFixed(1)}</span>
                          <span className="creators-page__rating-value">
                            {[...Array(5)].map((_, idx) => (
                              <span
                                key={idx}
                                className={idx < Math.floor(breeder.user_rating!) ? 'creators-page__star creators-page__star--active' : 'creators-page__star'}
                              >
                                ★
                              </span>
                            ))}
                          </span>
                          <span className="creators-page__rating-value">({breeder.review_count})</span>
                        </span>
                      ) : (
                        'Sem avaliação'
                      )}
                    </div>
                  </div>

                  <h3 className="creators-page__name">{breeder.name}</h3>

                  <div className="creators-page__details">
                    <p>
                      <span>Especialidade:</span>
                      {breeder.specialty}
                    </p>
                    <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>Localização:</span>
                      <IconLocation size={14} color="#00a279" /> {breeder.location}
                    </p>
                    <p>
                      <span>Experiência:</span>
                      {breeder.experience}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="creators-page__profile-button"
                    onClick={() => navigate(`/breeder/${breeder.id}`)}
                  >
                    Ver Perfil
                  </button>
                </div>
              ))}
            </div>
          )}

          {!isLoading && !errorMessage && filteredBreeders.length === 0 && (
            <div className="creators-page__empty-state">
              <p>Nenhum criador encontrado com o nome &quot;{searchQuery}&quot;.</p>
            </div>
          )}

          {isLoading && (
            <div className="creators-page__empty-state">
              <p>A carregar criadores da base de dados...</p>
            </div>
          )}

          {!isBreeder && (
              <div className="creators-page__cta">
                  <h3 className="creators-page__cta-title">É um criador certificado?</h3>
                  <p className="creators-page__cta-text">
                      Junte-se à nossa plataforma e conecte-se com famílias à procura do cão ideal.
                  </p>
                  <button
                      type="button"
                      className="creators-page__cta-button"
                      onClick={() => navigate('/apply-breeder')}
                  >
                      Registar como Criador
                  </button>
              </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}