import React, { useEffect, useState } from 'react';
import { IconScroll, IconDownload } from './Icons';
import './RecognitionsDisplay.css';

interface Recognition {
    id: number;
    breeder_id: number;
    title: string;
    description?: string;
    file_id?: number;
    created_at: string;
}

interface RecognitionsDisplayProps {
    breeder_id: number;
    expandable?: boolean;
}

const RecognitionsDisplay: React.FC<RecognitionsDisplayProps> = ({ breeder_id, expandable = true }) => {
    const [recognitions, setRecognitions] = useState<Recognition[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        loadRecognitions();
    }, [breeder_id]);

    const loadRecognitions = async () => {
        try {
            setIsLoading(true);
            const response = await fetch(`/api/breeders/${breeder_id}/official-recognitions`);
            
            if (!response.ok) {
                throw new Error('Erro ao carregar reconhecimentos');
            }

            const data = await response.json();
            setRecognitions(data);
            setError('');
        } catch (err) {
            setError('Não foi possível carregar os reconhecimentos');
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <div className="recognitions-loading">A carregar reconhecimentos...</div>;
    }

    if (error || recognitions.length === 0) {
        return null;
    }

    const showList = isExpanded || !expandable;

    return (
        <div className="recognitions-display">
            <div className="recognitions-header-display">
                <h3><IconScroll size={18} color="#00a279" /> Reconhecimentos Oficiais</h3>
                {expandable && (
                    <button 
                        className={`rd-expand-btn ${isExpanded ? 'expanded' : ''}`}
                        onClick={() => setIsExpanded(!isExpanded)}
                        aria-label={isExpanded ? 'Recolher' : 'Expandir'}
                    >
                        <svg
                            className={`rd-chevron ${isExpanded ? 'open' : ''}`}
                            width="14" height="14" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor" strokeWidth="2.5"
                            strokeLinecap="round" strokeLinejoin="round"
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                )}
            </div>

            {showList ? (
                <div className="recognitions-list-display">
                    {recognitions.map(recognition => (
                        <div key={recognition.id} className="rd-item">
                            <div className="rd-item-icon">
                                <IconScroll size={18} color="#00a279" />
                            </div>
                            <div className="rd-item-body">
                                <div className="rd-item-title">{recognition.title}</div>
                                {recognition.description && (
                                    <p className="rd-item-desc">{recognition.description}</p>
                                )}
                                {recognition.file_id && (
                                    <div className="rd-item-file">
                                        <a
                                            href={`/api/breeders/official-recognitions/${recognition.id}/download-file`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <IconDownload size={14} /> Ver ficheiro
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : recognitions.length > 0 ? (
                <div className="recognitions-compact">
                    {recognitions.slice(0, 3).map(recognition => (
                        <div key={recognition.id} className="rd-badge">
                            <IconScroll size={12} color="#00a279" />
                            {recognition.title}
                        </div>
                    ))}
                    {recognitions.length > 3 && (
                        <div
                            className="rd-badge more"
                            onClick={() => setIsExpanded(true)}
                        >
                            +{recognitions.length - 3}
                        </div>
                    )}
                </div>
            ) : null}
        </div>
    );
};

export default RecognitionsDisplay;
