import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAuthenticated } from '../auth';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { IconScroll, IconError, IconCheck, IconPlus, IconArrowLeft, IconAttach, IconUpload, IconHourglass, IconPencil, IconTrash } from '../components/Icons';
import './OfficialRecognitionsPage.css';
import ToastContainer, { useToast } from '../components/Toast';

interface Recognition {
    id: number;
    breeder_id: number;
    title: string;
    description?: string;
    file_id?: number;
    created_at: string;
}

const OfficialRecognitionsPage: React.FC = () => {
    const navigate = useNavigate();
    const [recognitions, setRecognitions] = useState<Recognition[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [uploadingId, setUploadingId] = useState<number | null>(null);

    const { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse } = useToast();
    
    const [formData, setFormData] = useState({
        title: '',
        description: ''
    });
    
    const [fileUpload, setFileUpload] = useState<{ [key: number]: File | null }>({});

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        loadRecognitions();
    }, [navigate]);

    const loadRecognitions = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/breeders/me/official-recognitions', {
                credentials: 'include'
            });

            if (!response.ok) {
                if (response.status === 403) {
                    throw new Error('Você não é um criador. Por favor, registre-se como criador primeiro.');
                }
                throw new Error('Erro ao carregar reconhecimentos');
            }

            const data = await response.json();
            setRecognitions(data);
            setErrorMessage('');
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Erro ao carregar reconhecimentos');
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, recognitionId: number) => {
        const file = e.target.files?.[0];
        setFileUpload(prev => ({
            ...prev,
            [recognitionId]: file || null
        }));
    };

    const handleFileUpload = async (recognitionId: number) => {
        const file = fileUpload[recognitionId];
        if (!file) {
            setErrorMessage('Por favor, selecione um ficheiro');
            return;
        }

        setUploadingId(recognitionId);
        try {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);

            const response = await fetch(
                `/api/breeders/me/official-recognitions/${recognitionId}/upload-file`,
                {
                    method: 'POST',
                    credentials: 'include',
                    body: formDataUpload
                }
            );

            if (!response.ok) {
                throw new Error('Erro ao enviar ficheiro');
            }

            setSuccessMessage('Ficheiro enviado com sucesso!');
            setFileUpload(prev => ({
                ...prev,
                [recognitionId]: null
            }));
            loadRecognitions();
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Erro ao enviar ficheiro');
        } finally {
            setUploadingId(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            setErrorMessage('O título é obrigatório');
            return;
        }

        try {
            const url = editingId 
                ? `/api/breeders/me/official-recognitions/${editingId}`
                : '/api/breeders/me/official-recognitions';
            
            const method = editingId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    title: formData.title,
                    description: formData.description || null
                })
            });

            if (!response.ok) {
                throw new Error(editingId ? 'Erro ao atualizar reconhecimento' : 'Erro ao criar reconhecimento');
            }

            setSuccessMessage(editingId ? 'Reconhecimento atualizado com sucesso!' : 'Reconhecimento adicionado com sucesso!');
            setFormData({ title: '', description: '' });
            setShowForm(false);
            setEditingId(null);
            loadRecognitions();

            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Erro ao salvar reconhecimento');
        }
    };

    const handleEdit = (recognition: Recognition) => {
        setFormData({
            title: recognition.title,
            description: recognition.description || ''
        });
        setEditingId(recognition.id);
        setShowForm(true);
        setErrorMessage('');
    };

    const handleDelete = async (id: number) => {
        if (!await showConfirm('Eliminar Reconhecimento', 'Tem a certeza que deseja eliminar este reconhecimento?')) {
            return;
        }

        try {
            const response = await fetch(`/api/breeders/me/official-recognitions/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (!response.ok) {
                throw new Error('Erro ao eliminar reconhecimento');
            }

            setSuccessMessage('Reconhecimento eliminado com sucesso!');
            loadRecognitions();
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Erro ao eliminar reconhecimento');
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ title: '', description: '' });
        setErrorMessage('');
    };

    const formatDate = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-PT', { year: 'numeric', month: 'long', day: 'numeric' });
    };

    return (
        <div className="or-wrapper">
            <Header currentPage="breeder-profile" />

            <main className="or-main">
                <button className="or-back-btn" onClick={() => navigate(-1)}>
                    <IconArrowLeft size={16} /> Voltar
                </button>

                <h1 className="or-page-title"><IconScroll size={24} color="#00a279" /> Reconhecimentos Oficiais</h1>
                
                {errorMessage && <div className="or-message or-error"><IconError size={16} /> {errorMessage}</div>}
                {successMessage && <div className="or-message or-success"><IconCheck size={16} /> {successMessage}</div>}

                {!showForm && (
                    <div style={{ marginBottom: '24px' }}>
                        <button className="or-btn or-btn-primary" onClick={() => setShowForm(true)}>
                            <IconPlus size={16} /> Adicionar Reconhecimento
                        </button>
                    </div>
                )}

                {showForm && (
                    <div className="or-form-container">
                        <h2>{editingId ? 'Editar Reconhecimento' : 'Novo Reconhecimento'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="or-form-group">
                                <label htmlFor="title">Título *</label>
                                <input
                                    type="text"
                                    id="title"
                                    name="title"
                                    className="or-input"
                                    placeholder="ex: Certificação FCI"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="or-form-group">
                                <label htmlFor="description">Descrição</label>
                                <textarea
                                    id="description"
                                    name="description"
                                    className="or-textarea"
                                    placeholder="Descreva este reconhecimento..."
                                    value={formData.description}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="or-form-actions">
                                <button type="submit" className="or-btn or-btn-primary">
                                    {editingId ? 'Atualizar' : 'Adicionar'}
                                </button>
                                <button type="button" className="or-btn or-btn-secondary" onClick={handleCancel}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {isLoading ? (
                    <div className="or-message or-loading">A carregar reconhecimentos...</div>
                ) : recognitions.length === 0 ? (
                    <div className="or-message">
                        Ainda não tem reconhecimentos oficiais. Pode adicionar certificações, prémios ou outras distinções que possua.
                    </div>
                ) : (
                    <div className="or-list">
                        {recognitions.map(recognition => (
                            <div key={recognition.id} className="or-card">
                                <div className="or-card-header">
                                    <h3 className="or-card-title"><IconScroll size={18} color="#00a279" /> {recognition.title}</h3>
                                    <div className="or-card-date">{formatDate(recognition.created_at)}</div>
                                </div>
                                
                                {recognition.description && (
                                    <p className="or-card-desc">{recognition.description}</p>
                                )}

                                <div className="or-file-section">
                                    <div className="or-file-input-wrapper">
                                        <input
                                            type="file"
                                            id={`file-${recognition.id}`}
                                            onChange={(e) => handleFileChange(e, recognition.id)}
                                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                                            disabled={uploadingId === recognition.id}
                                            style={{ display: 'none' }}
                                        />
                                        <label htmlFor={`file-${recognition.id}`} className="or-file-label">
                                            <IconAttach size={16} /> {fileUpload[recognition.id]?.name || 'Selecione um ficheiro'}
                                        </label>
                                    </div>
                                    
                                    {fileUpload[recognition.id] && (
                                        <button 
                                            className="or-btn or-btn-primary"
                                            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                                            onClick={() => handleFileUpload(recognition.id)}
                                            disabled={uploadingId === recognition.id}
                                            type="button"
                                        >
                                            {uploadingId === recognition.id ? <><IconHourglass size={14} /> A enviar...</> : <><IconUpload size={14} /> Enviar</>}
                                        </button>
                                    )}
                                    
                                    {recognition.file_id && (
                                        <span className="or-file-indicator"><IconCheck size={14} /> Anexado</span>
                                    )}
                                    
                                    {recognition.file_id && (
                                        <a
                                            className="or-download-link"
                                            href={`/api/breeders/official-recognitions/${recognition.id}/download-file`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Descarregar ficheiro
                                        </a>
                                    )}
                                </div>

                                <div className="or-card-actions">
                                    <button className="or-btn-edit" onClick={() => handleEdit(recognition)}>
                                        <IconPencil size={14} /> Editar
                                    </button>
                                    <button className="or-btn or-btn-danger" onClick={() => handleDelete(recognition.id)}>
                                        <IconTrash size={14} /> Eliminar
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

export default OfficialRecognitionsPage;
