import React, { useCallback, useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LocationMap from '../components/LocationMap';
import './LitterDetailPage.css';
import { isAuthenticated, addFavorite, removeFavorite, getFavorites, getMyAdoptionRequests, createAdoptionRequest, cancelAdoptionRequest } from '../auth';
import { IconHeart, IconCake, IconPaw, IconClipboard, IconUser, IconPhone, IconEmail, IconGlobe, IconCamera, IconFacebook, IconWhatsApp, IconCheck, IconClose } from '../components/Icons';
import ToastContainer, { useToast } from '../components/Toast';

// Network-independent inline SVG placeholder that will never fail to load
export const DEFAULT_LITTER_IMAGE_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="Imagem indisponível">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f4fbf9" />
      <stop offset="100%" stop-color="#e6f6f2" />
    </linearGradient>
  </defs>

  <rect width="800" height="600" fill="url(#bgGrad)"/>
  
  <rect x="40" y="40" width="720" height="520" rx="32" fill="none" stroke="#d1ebe4" stroke-width="2" stroke-dasharray="8 6"/>

  <g fill="#00a279" opacity="0.15">
    <circle cx="335" cy="225" r="24" />
    <circle cx="378" cy="190" r="26" />
    <circle cx="422" cy="190" r="26" />
    <circle cx="465" cy="225" r="24" />
    <path d="M340,265 C328,310 472,310 460,265 C442,242 422,252 400,252 C378,252 358,242 340,265 Z" />
  </g>

  <text x="400" y="375" text-anchor="middle" font-size="26" font-weight="600" fill="#2d3748" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    Nenhuma imagem disponível
  </text>
  <text x="400" y="410" text-anchor="middle" font-size="16" font-weight="400" fill="#718096" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
    As fotos da ninhada serão exibidas em breve
  </text>
</svg>
`)}`;

interface Litter {
    id: number;
    name: string;
    species: string;
    breed: string;
    status: string | null;
    age: string;
    number_of_puppies: number;
    number_adopted?: number;
    description: string | null;
    breeder_name: string;
    breeder_id: number;
    address_street: string;
    address_city: string;
    address_postal_code: string;
    address_district: string;
}

interface LitterPet {
    id: number;
    name: string;
    species: string;
    breed: string;
    status: string;
    photo: string | null;
}

interface Creator {
    id: number;
    name: string;
    verified: boolean;
    location: string;
    phone: string;
    email: string;
    website?: string;
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
    adoptedCount: number;
    rating: number;
}

interface BreederProfileResponse {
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

function toCreator(breeder: BreederProfileResponse): Creator {
    const normalizedRating = breeder.user_rating ? Math.round(breeder.user_rating * 10) / 10 : 0;

    return {
        id: breeder.id,
        name: breeder.name,
        verified: breeder.certification_status === 'APPROVED',
        location: breeder.location,
        phone: breeder.phone_number,
        email: breeder.email,
        website: breeder.website,
        instagram: breeder.instagram,
        facebook: breeder.facebook,
        whatsapp: breeder.whatsapp,
        adoptedCount: breeder.completed_adoptions ?? 0,
        rating: normalizedRating
    };
}

interface GalleryEntry {
    url: string;
    source: 'litter' | 'pet';
    petName?: string;
    isDefault?: boolean;
}

const LitterDetailPage: React.FC = () => {
    const { toasts, showToast, removeToast, confirmDialog, handleConfirmResponse } = useToast();
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const [isFavorite, setIsFavorite] = useState(false);
    const [activeImage, setActiveImage] = useState(0);
    const [creator, setCreator] = useState<Creator | null>(null);
    const [litter, setLitter] = useState<Litter | null>(null);
    const [images, setImages] = useState<string[]>([]);
    const [adoptionRequests, setAdoptionRequests] = useState<any[]>([]);
    const [imageLoadError, setImageLoadError] = useState<Record<number, boolean>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [litterPets, setLitterPets] = useState<LitterPet[]>([]);
    const [petsLoadError, setPetsLoadError] = useState<string | null>(null);
    const [showContactModal, setShowContactModal] = useState(false);
    const contactModalRef = useRef<HTMLDivElement | null>(null);
    const contactCloseButtonRef = useRef<HTMLButtonElement | null>(null);
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const handleCopy = async (text: string, field: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedField(field);
            setTimeout(() => setCopiedField(null), 2000);
        } catch (err) {
            console.error('Falha ao copiar:', err);
        }
    };

    // ── Lightbox state ────────────────────────────────────────────────────────
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const lightboxRef = useRef<HTMLDivElement | null>(null);

    const openLightbox = useCallback((index: number) => {
        setLightboxIndex(index);
        setLightboxOpen(true);
    }, []);

    const closeLightbox = useCallback(() => {
        setLightboxOpen(false);
    }, []);

    // ── Contact modal focus trap ──────────────────────────────────────────────
    const closeContactModal = useCallback(() => {
        setShowContactModal(false);
    }, []);

    useEffect(() => {
        if (!showContactModal) return;

        const previouslyFocusedElement = document.activeElement as HTMLElement | null;
        const focusTimer = window.setTimeout(() => {
            contactCloseButtonRef.current?.focus();
        }, 0);

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeContactModal();
                return;
            }

            if (event.key !== 'Tab') return;

            const modal = contactModalRef.current;
            if (!modal) return;

            const focusableElements = Array.from(
                modal.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            ).filter((element) => !element.hasAttribute('disabled'));

            if (focusableElements.length === 0) {
                event.preventDefault();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];
            const activeElement = document.activeElement as HTMLElement | null;

            if (event.shiftKey) {
                if (!activeElement || !modal.contains(activeElement) || activeElement === firstElement) {
                    event.preventDefault();
                    lastElement.focus();
                }
            } else if (!activeElement || !modal.contains(activeElement) || activeElement === lastElement) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
            previouslyFocusedElement?.focus?.();
        };
    }, [showContactModal, closeContactModal]);

    // ── Lightbox keyboard / focus trap ───────────────────────────────────────
    useEffect(() => {
        if (!lightboxOpen) return;

        const previouslyFocusedElement = document.activeElement as HTMLElement | null;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeLightbox();
            } else if (event.key === 'ArrowRight') {
                setLightboxIndex((prev) => (prev + 1) % galleryEntries.length);
            } else if (event.key === 'ArrowLeft') {
                setLightboxIndex((prev) => (prev - 1 + galleryEntries.length) % galleryEntries.length);
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
            previouslyFocusedElement?.focus?.();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lightboxOpen, closeLightbox]);

    // ── Data fetching ─────────────────────────────────────────────────────────
    useEffect(() => {
        const loadLitter = async () => {
            try {
                const response = await fetch(`/api/litters/${id}`);
                if (!response.ok) throw new Error('Failed to load litter');
                const data = await response.json();
                setLitter(data);

                try {
                    const petsResp = await fetch(`/api/litters/${id}/pets`);
                    if (petsResp.ok) {
                        const petsData = await petsResp.json();
                        setLitterPets(Array.isArray(petsData) ? petsData : []);
                        setPetsLoadError(null);
                    } else {
                        setLitterPets([]);
                        setPetsLoadError('Não foi possível carregar os filhotes desta ninhada.');
                    }
                } catch (err) {
                    setLitterPets([]);
                    setPetsLoadError('Não foi possível carregar os filhotes desta ninhada.');
                }

                try {
                    const imagesResp = await fetch(`/api/litters/${id}/images`);
                    if (imagesResp.ok) {
                        const imagesData = await imagesResp.json();
                        const imagePaths = imagesData.map((img: any) => img.url || img.path).filter(Boolean);
                        setImages(imagePaths.length > 0 ? imagePaths : []);
                        setImageLoadError({});
                    }
                } catch (err) {
                    console.warn('Could not load litter images', err);
                }

                try {
                    if (isAuthenticated()) {
                        const favs = await getFavorites();
                        setIsFavorite(favs.some((f: any) => f.litter_id === data.id));

                        const requests = await getMyAdoptionRequests();
                        const reqs = requests.filter((r: any) => r.litter_id === data.id && String(r.status).toUpperCase() === 'PENDING');
                        setAdoptionRequests(reqs || []);
                    }
                } catch (err) {
                    console.warn('Could not load adoption requests', err);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'An error occurred');
            } finally {
                setLoading(false);
            }
        };

        loadLitter();
    }, [id]);

    useEffect(() => {
        const loadBreeder = async () => {
            if (!litter || !litter.breeder_id) return;
            try {
                const response = await fetch(`/api/breeders/${litter.breeder_id}`);
                if (!response.ok) return;

                const breeder = (await response.json()) as BreederProfileResponse;
                setCreator(toCreator(breeder));
            } catch (error) {
                console.error('Failed to load breeder information: ', error);
            }
        };

        loadBreeder();
    }, [litter]);

    // ── Loading / error states ────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="ld-wrapper">
                <Header currentPage="pet-detail" />
                <main className="ld-main">
                    <div style={{ textAlign: 'center', padding: '40px', color: '#025e47' }}>Loading...</div>
                </main>
                <Footer />
            </div>
        );
    }

    if (error || !litter) {
        return (
            <div className="ld-wrapper">
                <Header currentPage="pet-detail" />
                <main className="ld-main">
                    <div style={{ textAlign: 'center', padding: '40px', color: '#b91c1c' }}>Error: {error || 'Litter not found'}</div>
                </main>
                <Footer />
            </div>
        );
    }

    // ── Derived data ──────────────────────────────────────────────────────────
    const creatorData: Creator = creator ?? {
        id: 0,
        name: 'Criador indisponível',
        verified: false,
        location: 'Localização indisponível',
        phone: '',
        email: '',
        website: '',
        instagram: '',
        facebook: '',
        whatsapp: '',
        adoptedCount: 0,
        rating: 0
    };


    const availablePuppies = (litter.number_adopted ? litter.number_of_puppies - litter.number_adopted : litter.number_of_puppies);
    const availablePets = litterPets.length > 0
        ? litterPets.filter((pet) => String(pet.status).toUpperCase() === 'AVAILABLE').length
        : availablePuppies;

    const isImageSource = (value?: string) => Boolean(value && (value.startsWith('data:') || value.startsWith('/') || value.startsWith('http://') || value.startsWith('https://')));

    const petStatusTranslations: { [key: string]: string } = {
        'AVAILABLE': 'Disponível',
        'ADOPTED': 'Adotado',
    };

    const pendingPetIds = new Set(
        adoptionRequests
            .filter((req) => String(req.status).toUpperCase() === 'PENDING')
            .map((req) => req.pet_id)
            .filter((id) => typeof id === 'number')
    );

    const statusTranslations: { [key: string]: string } = {
        'AVAILABLE': 'Disponível',
        'ADOPTED': 'Adotado',
        'PENDING': 'Pendente',
        'COMPLETED': 'Concluído',
        'CANCELLED': 'Cancelado',
    };

    const statusPt = litter.status ? (statusTranslations[litter.status.toUpperCase()] || litter.status) : null;
    const displayImages = images.length > 0 ? images : [DEFAULT_LITTER_IMAGE_DATA_URL, DEFAULT_LITTER_IMAGE_DATA_URL, DEFAULT_LITTER_IMAGE_DATA_URL, DEFAULT_LITTER_IMAGE_DATA_URL];
    const pluralize = (count: number, singular: string, plural: string) => (count === 1 ? singular : plural);

    // ── Build aggregated gallery with bulletproof fallback ─────────────────────
    const litterEntries: GalleryEntry[] = images.length > 0
        ? images.map((url) => ({ url, source: 'litter' as const }))
        : [{ url: DEFAULT_LITTER_IMAGE_DATA_URL, source: 'litter' as const, isDefault: true }];

    const petPhotoEntries: GalleryEntry[] = litterPets
        .filter((pet) => isImageSource(pet.photo ?? undefined))
        .map((pet) => ({
            url: pet.photo as string,
            source: 'pet' as const,
            petName: pet.name,
        }));

    const galleryEntries: GalleryEntry[] = [...litterEntries, ...petPhotoEntries];
    const activeEntry = galleryEntries[activeImage] ?? galleryEntries[0];

    // ── Actions ───────────────────────────────────────────────────────────────
    const toggleFavorite = () => {
        (async () => {
            if (!isAuthenticated()) {
                window.location.href = '/auth';
                return;
            }

            try {
                if (isFavorite) {
                    await removeFavorite(litter!.id);
                    setIsFavorite(false);
                } else {
                    await addFavorite(litter!.id);
                    setIsFavorite(true);
                }
            } catch (err) {
                showToast('error', 'Erro', err instanceof Error ? err.message : 'Erro ao atualizar favoritos');
            }
        })();
    };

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

    const handleAdopt = (petId: number, petName: string) => {
        (async () => {
            if (!isAuthenticated()) {
                window.location.href = '/auth';
                return;
            }

            try {
                const result = await createAdoptionRequest(petId);
                setAdoptionRequests([...adoptionRequests, { id: result?.id, pet_id: petId, status: 'PENDING' }]);
                showToast('success', 'Pedido Enviado', `O pedido de adoção para ${petName} foi enviado com sucesso!`);
            } catch (err) {
                showToast('error', 'Erro', err instanceof Error ? err.message : 'Erro ao solicitar adoção');
            }
        })();
    };

    const handleCancelAdopt = (petId: number, petName: string) => {
        (async () => {
            try {
                const request = adoptionRequests.find(r => r.pet_id === petId && String(r.status).toUpperCase() === 'PENDING');
                if (!request) return;
                await cancelAdoptionRequest(request.id);
                setAdoptionRequests(adoptionRequests.filter(r => r.id !== request.id));
                showToast('success', 'Pedido Cancelado', `O pedido de adoção para ${petName} foi cancelado.`);
            } catch (err) {
                showToast('error', 'Erro', err instanceof Error ? err.message : 'Erro ao cancelar pedido');
            }
        })();
    };

    const lightboxEntry = galleryEntries[lightboxIndex] ?? galleryEntries[0];

    return (
        <div className="ld-wrapper">
            <Header currentPage="pet-detail" />

            <main className="ld-main">
                <div className="ld-container">

                    <div className="ld-content">
                        {/* Left Column */}
                        <div className="ld-left-col">
                            <div className="ld-gallery">
                                <div
                                    className="ld-main-image ld-main-image--clickable"
                                    onClick={() => !activeEntry.isDefault && openLightbox(activeImage)}
                                    title={activeEntry.isDefault ? undefined : 'Clique para ampliar'}
                                    role={activeEntry.isDefault ? undefined : 'button'}
                                    tabIndex={activeEntry.isDefault ? undefined : 0}
                                    onKeyDown={(e) => {
                                        if (!activeEntry.isDefault && (e.key === 'Enter' || e.key === ' ')) {
                                            e.preventDefault();
                                            openLightbox(activeImage);
                                        }
                                    }}
                                    aria-label={activeEntry.isDefault ? undefined : `Ampliar imagem ${activeImage + 1}`}
                                >
                                    <button
                                        className="ld-favorite-btn"
                                        onClick={(e) => { e.stopPropagation(); toggleFavorite(); }}
                                        title={isFavorite ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
                                    >
                                        <IconHeart size={24} color={isFavorite ? "#dc2626" : "#4b5563"} filled={isFavorite} />
                                    </button>

                                    {activeEntry.source === 'pet' && activeEntry.petName && (
                                        <span className="ld-gallery-pet-badge">{activeEntry.petName}</span>
                                    )}

                                    {isImageSource(activeEntry.url) && !imageLoadError[activeImage] ? (
                                        <img
                                            src={activeEntry.url}
                                            alt={activeEntry.source === 'pet' ? activeEntry.petName ?? 'Filhote' : 'Ninhada'}
                                            onError={() => setImageLoadError((prev) => ({ ...prev, [activeImage]: true }))}
                                        />
                                    ) : (
                                        <img src={DEFAULT_LITTER_IMAGE_DATA_URL} alt="Sem imagem disponível" />
                                    )}

                                    {!activeEntry.isDefault && (
                                        <span className="ld-zoom-hint" aria-hidden="true">⤢</span>
                                    )}
                                </div>

                                {/* Thumbnails */}
                                <div className="ld-thumbnail-grid">
                                    {galleryEntries.map((entry, index) => (
                                        <div
                                            key={index}
                                            className={`ld-thumbnail${activeImage === index ? ' active' : ''}${entry.source === 'pet' ? ' ld-thumbnail--pet' : ''}`}
                                            onClick={() => setActiveImage(index)}
                                            title={entry.source === 'pet' ? entry.petName : undefined}
                                        >
                                            {isImageSource(entry.url) && !imageLoadError[index] ? (
                                                <img
                                                    src={entry.url}
                                                    alt={entry.source === 'pet' ? entry.petName ?? 'Filhote' : `Foto ${index + 1}`}
                                                    onError={() => setImageLoadError((prev) => ({ ...prev, [index]: true }))}
                                                />
                                            ) : (
                                                <img src={DEFAULT_LITTER_IMAGE_DATA_URL} alt="Sem imagem" />
                                            )}
                                            {entry.source === 'pet' && (
                                                <span className="ld-thumbnail-pet-overlay" aria-hidden="true"><IconPaw size={14} color="#fff" /></span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="ld-info-card">
                                <h1 className="ld-title">{litter.name}</h1>
                                <p className="ld-breed">{litter.breed}</p>

                                <div className="ld-quick-facts">
                                    <span className="ld-fact-badge"><IconCake size={18} /> Idade: {litter.age}</span>
                                    <span className="ld-fact-badge"><IconPaw size={18} /> Espécie: {litter.species}</span>
                                    <span className="ld-fact-badge"><IconPaw size={18} /> {litter.number_of_puppies} {pluralize(litter.number_of_puppies, 'total', 'totais')} | {availablePets} {pluralize(availablePets, 'disponível', 'disponíveis')} | {litter.number_adopted || 0} {pluralize(litter.number_adopted || 0, 'adotado', 'adotados')}</span>
                                    {statusPt && <span className="ld-fact-badge"><IconClipboard size={18} /> {statusPt}</span>}
                                </div>

                                {litter.description && (
                                    <div className="ld-description">
                                        <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(litter.description, { USE_PROFILES: { html: true } }) }} />
                                    </div>
                                )}
                            </div>

                            <div className="ld-pets-section">
                                <h2 className="ld-pets-title">Filhotes desta Ninhada</h2>
                                {petsLoadError ? (
                                    <p style={{ color: '#b91c1c' }}>{petsLoadError}</p>
                                ) : litterPets.length === 0 ? (
                                    <p style={{ color: '#6b7280' }}>Esta ninhada ainda não tem filhotes associados.</p>
                                ) : (
                                    <div className="ld-pets-grid">
                                        {litterPets.map((pet) => {
                                            const petStatus = petStatusTranslations[pet.status?.toUpperCase?.() || ''] || pet.status;
                                            const isAvailable = String(pet.status).toUpperCase() === 'AVAILABLE';
                                            const isPending = pendingPetIds.has(pet.id);

                                            const galleryIdx = galleryEntries.findIndex(
                                                (e) => e.source === 'pet' && e.petName === pet.name && e.url === pet.photo
                                            );

                                            return (
                                                <article key={pet.id} className="ld-pet-card">
                                                    <div
                                                        className={`ld-pet-photo${isImageSource(pet.photo ?? undefined) ? ' ld-pet-photo--clickable' : ''}`}
                                                        onClick={() => {
                                                            if (isImageSource(pet.photo ?? undefined)) {
                                                                if (galleryIdx !== -1) {
                                                                    setActiveImage(galleryIdx);
                                                                    openLightbox(galleryIdx);
                                                                } else {
                                                                    openLightbox(Math.max(galleryIdx, 0));
                                                                }
                                                            }
                                                        }}
                                                        title={isImageSource(pet.photo ?? undefined) ? 'Clique para ampliar' : undefined}
                                                        role={isImageSource(pet.photo ?? undefined) ? 'button' : undefined}
                                                        tabIndex={isImageSource(pet.photo ?? undefined) ? 0 : undefined}
                                                        onKeyDown={(e) => {
                                                            if (isImageSource(pet.photo ?? undefined) && (e.key === 'Enter' || e.key === ' ')) {
                                                                e.preventDefault();
                                                                if (galleryIdx !== -1) {
                                                                    setActiveImage(galleryIdx);
                                                                    openLightbox(galleryIdx);
                                                                }
                                                            }
                                                        }}
                                                        aria-label={isImageSource(pet.photo ?? undefined) ? `Ampliar foto de ${pet.name}` : undefined}
                                                    >
                                                        {isImageSource(pet.photo ?? undefined) ? (
                                                            <img src={pet.photo as string} alt={pet.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        ) : (
                                                            <span><IconPaw size={48} color="#9ca3af" /></span>
                                                        )}
                                                    </div>
                                                    <div className="ld-pet-info">
                                                        <h3 className="ld-pet-name">{pet.name}</h3>
                                                        <p className="ld-pet-breed">{pet.breed} • {pet.species}</p>
                                                        <span className="ld-pet-status" style={{ color: isAvailable ? '#059669' : '#b45309' }}>{petStatus}</span>

                                                        {isPending ? (
                                                            <button
                                                                className="ld-btn-adopt ld-btn-cancel"
                                                                onClick={() => handleCancelAdopt(pet.id, pet.name)}
                                                            >
                                                                Cancelar Pedido
                                                            </button>
                                                        ) : (
                                                            <button
                                                                className="ld-btn-adopt"
                                                                disabled={!isAvailable}
                                                                onClick={() => handleAdopt(pet.id, pet.name)}
                                                            >
                                                                {isAvailable ? 'Solicitar adoção' : 'Indisponível'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="ld-right-col">
                            <div className="ld-creator-card">
                                <h2 className="ld-card-heading">Criador</h2>

                                <div className="ld-creator-header">
                                    <div className="ld-creator-avatar"><IconUser size={32} /></div>
                                    <div>
                                        <h3 className="ld-creator-name">{creatorData.name}</h3>
                                        {creatorData.verified && <p className="ld-creator-verified"><IconCheck size={14} /> Verificado</p>}
                                    </div>
                                </div>

                                <div className="ld-creator-stats">
                                    <div className="ld-creator-stat">
                                        <span className="ld-stat-val">{creatorData.adoptedCount}</span>
                                        <span className="ld-stat-lbl">Adotados</span>
                                    </div>
                                    <div className="ld-creator-stat">
                                        <span className="ld-stat-val">{creatorData.rating}</span>
                                        <span className="ld-stat-lbl">Avaliação</span>
                                    </div>
                                </div>

                                <div className="ld-creator-actions">
                                    <button className="ld-btn-profile" onClick={() => navigate(`/breeder/${creatorData.id}`)} disabled={!creatorData.id}>
                                        <IconUser size={18} /> Ver Perfil Completo
                                    </button>
                                    <button className="ld-btn-contact" onClick={() => setShowContactModal(true)}>
                                        <IconPhone size={18} /> Entrar em Contato
                                    </button>
                                </div>
                            </div>

                            <div className="ld-location-card">
                                <h2 className="ld-card-heading">Localização</h2>
                                <p className="ld-location-text">
                                    Área de recolha: <strong>{litter.address_city}, {litter.address_district}</strong>
                                </p>
                                <LocationMap
                                    locality={`${litter.address_city}, ${litter.address_district}`}
                                    petName={litter.name}
                                    breederName={creatorData.name}
                                    approximateArea
                                />
                            </div>
                        </div>

                    </div>
                </div>

                {/* ── Contact modal ──────────────────────────────────────────── */}
                {showContactModal && (
                    <div className="ld-modal-overlay" onClick={closeContactModal}>
                        <div className="ld-modal" ref={contactModalRef} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                            <div className="ld-modal-header">
                                <h3>Contacto do Criador</h3>
                                <button className="ld-modal-close" ref={contactCloseButtonRef} onClick={closeContactModal}><IconClose size={20} /></button>
                            </div>
                            <div className="ld-modal-body">
                                <p className="ld-modal-name">{creatorData.name}</p>

                                {!(hasValue(creatorData.email) || hasValue(creatorData.phone) || hasValue(creatorData.website) || hasValue(creatorData.instagram) || hasValue(creatorData.facebook) || hasValue(creatorData.whatsapp)) ? (
                                    <p style={{ color: '#6b7280' }}>Sem contactos adicionais.</p>
                                ) : (
                                    <div className="ld-modal-list">
                                        {hasValue(creatorData.email) && (
                                            <button 
                                                className="ld-contact-copy-btn"
                                                onClick={() => handleCopy(creatorData.email!, 'email')}
                                            >
                                                <IconEmail size={18} color="#00a279" /> 
                                                {creatorData.email}
                                                {copiedField === 'email' && <span className="copy-success"><IconCheck size={12} /> Copiado!</span>}
                                            </button>
                                        )}
                                        
                                        {hasValue(creatorData.phone) && (
                                            <button 
                                                className="ld-contact-copy-btn"
                                                onClick={() => handleCopy(creatorData.phone!, 'phone')}
                                            >
                                                <IconPhone size={18} color="#00a279" /> 
                                                {creatorData.phone}
                                                {copiedField === 'phone' && <span className="copy-success"><IconCheck size={12} /> Copiado!</span>}
                                            </button>
                                        )}
                                        
                                        {hasValue(creatorData.website) && (
                                            <a href={buildWebsiteLink(creatorData.website) ?? undefined} target="_blank" rel="noreferrer">
                                                <IconGlobe size={18} color="#00a279" /> {creatorData.website}
                                            </a>
                                        )}
                                        
                                        {hasValue(creatorData.instagram) && (
                                            <a href={buildSocialLink(creatorData.instagram, 'instagram') ?? undefined} target="_blank" rel="noreferrer">
                                                <IconCamera size={18} color="#00a279" /> {creatorData.instagram}
                                            </a>
                                        )}
                                        
                                        {hasValue(creatorData.facebook) && (
                                            <a href={buildSocialLink(creatorData.facebook, 'facebook') ?? undefined} target="_blank" rel="noreferrer">
                                                <IconFacebook size={18} color="#00a279" /> {creatorData.facebook}
                                            </a>
                                        )}
                                        
                                        {hasValue(creatorData.whatsapp) && (
                                            <a href={buildWhatsAppLink(creatorData.whatsapp) ?? undefined} target="_blank" rel="noreferrer">
                                                <IconWhatsApp size={18} color="#00a279" /> {creatorData.whatsapp}
                                            </a>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── Lightbox ───────────────────────────────────────────────── */}
                {lightboxOpen && (
                    <div
                        className="ld-lightbox-overlay"
                        onClick={closeLightbox}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Visualizador de imagem"
                        ref={lightboxRef}
                    >
                        {galleryEntries.length > 1 && (
                            <button
                                className="ld-lightbox-nav ld-lightbox-nav--prev"
                                onClick={(e) => { e.stopPropagation(); setLightboxIndex((prev) => (prev - 1 + galleryEntries.length) % galleryEntries.length); }}
                                aria-label="Imagem anterior"
                            >
                                ‹
                            </button>
                        )}

                        <div className="ld-lightbox-content" onClick={(e) => e.stopPropagation()}>
                            {lightboxEntry.source === 'pet' && lightboxEntry.petName && (
                                <p className="ld-lightbox-caption">{lightboxEntry.petName}</p>
                            )}

                            <img
                                src={lightboxEntry.url}
                                alt={lightboxEntry.source === 'pet' ? lightboxEntry.petName ?? 'Filhote' : litter.name}
                                className="ld-lightbox-img"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_LITTER_IMAGE_DATA_URL; }}
                            />

                            <p className="ld-lightbox-counter">{lightboxIndex + 1} / {galleryEntries.length}</p>
                        </div>

                        {galleryEntries.length > 1 && (
                            <button
                                className="ld-lightbox-nav ld-lightbox-nav--next"
                                onClick={(e) => { e.stopPropagation(); setLightboxIndex((prev) => (prev + 1) % galleryEntries.length); }}
                                aria-label="Próxima imagem"
                            >
                                ›
                            </button>
                        )}

                        <button
                            className="ld-lightbox-close"
                            onClick={closeLightbox}
                            aria-label="Fechar visualizador"
                        >
                            <IconClose size={24} />
                        </button>
                    </div>
                )}
            </main>
            <Footer />
            <ToastContainer toasts={toasts} onRemove={removeToast} confirmDialog={confirmDialog} onConfirmResponse={handleConfirmResponse} />
        </div>
    );
};

export default LitterDetailPage;