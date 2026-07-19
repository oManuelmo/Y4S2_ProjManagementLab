import React, { useEffect, useState } from 'react';
import { isAuthenticated } from '../auth';
import { IconStar, IconPencil, IconCalendar } from './Icons';
import './BreederReviews.css';

interface Review {
    id: number;
    user_id: number;
    user_name: string;
    breeder_id: number;
    rating: number;
    comment: string | null;
    created_at: string;
}

interface BreederReviewsProps {
    breederId: number;
    onReviewAdded?: () => void;
}

const BreederReviews: React.FC<BreederReviewsProps> = ({ breederId, onReviewAdded }) => {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Form state
    const [rating, setRating] = useState<number>(5);
    const [comment, setComment] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [hoverRating, setHoverRating] = useState(0);

    useEffect(() => {
        fetchReviews();
    }, [breederId]);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const response = await fetch(`/api/breeders/${breederId}/reviews`);
            if (!response.ok) {
                throw new Error('Não foi possível carregar as avaliações');
            }
            const data = await response.json();
            setReviews(data);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!isAuthenticated()) {
            window.location.href = '/auth';
            return;
        }

        try {
            setSubmitting(true);
            setSubmitError(null);
            
            const response = await fetch(`/api/breeders/${breederId}/reviews`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ rating, comment })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Falha ao enviar avaliação');
            }

            setSubmitSuccess(true);
            setComment('');
            setRating(5);
            fetchReviews();
            
            if (onReviewAdded) {
                onReviewAdded();
            }
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Erro ao enviar');
        } finally {
            setSubmitting(false);
        }
    };

    const renderStars = (count: number) => {
        return Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="br-star">
                <IconStar size={16} color={i < count ? '#f59e0b' : '#d1d5db'} filled={i < count} />
            </span>
        ));
    };

    return (
        <div className="breeder-reviews-container">
            <h3 className="br-section-title">
                <IconStar size={20} color="#00a279" /> Avaliações de Adotantes
            </h3>
            
            {loading && <p className="br-loading">A carregar avaliações...</p>}
            {error && <div className="br-message br-message--error">{error}</div>}
            
            {!loading && reviews.length === 0 && (
                <p className="br-no-reviews">Este criador ainda não tem avaliações.</p>
            )}

            {!loading && reviews.length > 0 && (
                <div className="br-reviews-list">
                    {reviews.map(review => (
                        <div key={review.id} className="br-review-card">
                            <div className="br-review-header">
                                <span className="br-review-author">{review.user_name}</span>
                                <span className="br-review-stars">{renderStars(review.rating)}</span>
                            </div>
                            <div className="br-review-date">
                                <IconCalendar size={12} />
                                {new Date(review.created_at).toLocaleDateString('pt-PT', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </div>
                            {review.comment && (
                                <p className="br-review-comment">{review.comment}</p>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {isAuthenticated() && (
                <div className="br-form-container">
                    <h4 className="br-form-title">
                        <IconPencil size={16} /> Deixe a sua avaliação
                    </h4>
                    <p className="br-form-note">Nota: Só pode avaliar se já tiver adotado um pet deste criador.</p>
                    
                    {submitSuccess && (
                        <div className="br-message br-message--success">Avaliação enviada com sucesso!</div>
                    )}
                    
                    {submitError && (
                        <div className="br-message br-message--error">{submitError}</div>
                    )}
                    
                    <form onSubmit={handleSubmit} className="br-form">
                        <div className="br-form-group">
                            <label>Classificação</label>
                            <div className="br-star-picker">
                                {[1, 2, 3, 4, 5].map(val => (
                                    <button
                                        key={val}
                                        type="button"
                                        className={`br-star-btn ${val <= (hoverRating || rating) ? 'active' : ''}`}
                                        onClick={() => !submitting && setRating(val)}
                                        onMouseEnter={() => !submitting && setHoverRating(val)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        disabled={submitting}
                                        aria-label={`${val} estrela${val > 1 ? 's' : ''}`}
                                    >
                                        <IconStar
                                            size={28}
                                            color={val <= (hoverRating || rating) ? '#f59e0b' : '#d1d5db'}
                                            filled={val <= (hoverRating || rating)}
                                        />
                                    </button>
                                ))}
                                <span className="br-star-label">
                                    {(hoverRating || rating) === 5 && 'Excelente'}
                                    {(hoverRating || rating) === 4 && 'Muito Bom'}
                                    {(hoverRating || rating) === 3 && 'Bom'}
                                    {(hoverRating || rating) === 2 && 'Razoável'}
                                    {(hoverRating || rating) === 1 && 'Mau'}
                                </span>
                            </div>
                        </div>
                        
                        <div className="br-form-group">
                            <label htmlFor="comment">Comentário (opcional)</label>
                            <textarea
                                id="comment"
                                rows={3}
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                disabled={submitting}
                                placeholder="Partilhe a sua experiência com este criador..."
                            />
                        </div>
                        
                        <button type="submit" className="br-submit-btn" disabled={submitting}>
                            {submitting ? 'A enviar...' : 'Submeter Avaliação'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default BreederReviews;
