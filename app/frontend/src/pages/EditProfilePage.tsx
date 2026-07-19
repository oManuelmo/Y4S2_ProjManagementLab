import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAuthenticated } from '../auth';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './UserProfilePage.css';
import { IconAdmin, IconPaw, IconUser, IconCamera, IconError, IconSuccess, IconCheck } from '../components/Icons';
import ToastContainer, { useToast } from '../components/Toast';

interface UserProfile {
    id: number;
    name: string;
    email: string;
    phone_number: string;
    location: string;
    registered_date: string | null;
    user_kind: string;
    photo?: string | null;
}

interface BreederProfile {
    id: number;
    description?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
}

const EditProfilePage: React.FC = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [breederProfile, setBreederProfile] = useState<BreederProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    
    // Recognitions state
    const [recognitions, setRecognitions] = useState<any[]>([]);
    const [newRecognition, setNewRecognition] = useState({ title: '', description: '' });
    const [recognitionFile, setRecognitionFile] = useState<{ [key: number]: File | null }>({});
    const [uploadingRecognitionId, setUploadingRecognitionId] = useState<number | null>(null);
    const [showRecognitionForm, setShowRecognitionForm] = useState(false);

    const { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse } = useToast();
    
    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        phone_number: '',
        description: '',
        website: '',
        instagram: '',
        facebook: '',
        whatsapp: ''
    });

    const hasChanges = !!profile && (
        editForm.name !== profile.name ||
        editForm.email !== profile.email ||
        editForm.phone_number !== profile.phone_number ||
        (profile.user_kind === 'breeder' && breederProfile && (
            editForm.description !== (breederProfile.description || '') ||
            editForm.website !== (breederProfile.website || '') ||
            editForm.instagram !== (breederProfile.instagram || '') ||
            editForm.facebook !== (breederProfile.facebook || '') ||
            editForm.whatsapp !== (breederProfile.whatsapp || '')
        ))
    );

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        loadProfile();
    }, [navigate]);

    const loadProfile = async () => {
        setIsLoading(true);
        setErrorMessage('');
        
        try {
            const response = await fetch('/api/users/profile', { credentials: 'include' });
            if (!response.ok) throw new Error('Falha ao carregar perfil');
            
            const data = (await response.json()) as UserProfile;
            setProfile(data);
            setPhotoPreview(data.photo || null);
            setEditForm(prev => ({
                ...prev,
                name: data.name,
                email: data.email,
                phone_number: data.phone_number
            }));
            
            if (data.user_kind === 'breeder') {
                try {
                    const breederResponse = await fetch('/api/users/me/breeder', { credentials: 'include' });
                    if (breederResponse.ok) {
                        const breederData = (await breederResponse.json());
                        setBreederProfile(breederData);
                        setEditForm(prev => ({
                            ...prev,
                            description: breederData.description || '',
                            website: breederData.website || '',
                            instagram: breederData.instagram || '',
                            facebook: breederData.facebook || '',
                            whatsapp: breederData.whatsapp || ''
                        }));

                        try {
                            const recognitionsResponse = await fetch('/api/breeders/me/official-recognitions', { credentials: 'include' });
                            if (recognitionsResponse.ok) {
                                const recognitionsData = await recognitionsResponse.json();
                                setRecognitions(recognitionsData);
                            }
                        } catch (error) {
                            console.error('Failed to load recognitions:', error);
                        }
                    }
                } catch (error) {
                    console.error('Failed to load breeder profile:', error);
                }
            }
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao carregar perfil');
        } finally {
            setIsLoading(false);
        }
    };

    const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setEditForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveProfile = async () => {
        setErrorMessage('');
        setSuccessMessage('');
        
        const userPayload: Record<string, unknown> = {};
        const breederPayload: Record<string, unknown> = {};
        
        if (profile) {
            if (editForm.name !== profile.name) userPayload.name = editForm.name;
            if (editForm.email !== profile.email) userPayload.email = editForm.email;
            if (editForm.phone_number !== profile.phone_number) userPayload.phone_number = editForm.phone_number;
        }

        if (profile?.user_kind === 'breeder' && breederProfile) {
            if (editForm.description !== (breederProfile.description || '')) breederPayload.description = editForm.description;
            if (editForm.website !== (breederProfile.website || '')) breederPayload.website = editForm.website;
            if (editForm.instagram !== (breederProfile.instagram || '')) breederPayload.instagram = editForm.instagram;
            if (editForm.facebook !== (breederProfile.facebook || '')) breederPayload.facebook = editForm.facebook;
            if (editForm.whatsapp !== (breederProfile.whatsapp || '')) breederPayload.whatsapp = editForm.whatsapp;
        }

        const hasUserChanges = Object.keys(userPayload).length > 0;
        const hasBreederChanges = Object.keys(breederPayload).length > 0;
        const hasPhoto = !!photoFile;

        if (!hasUserChanges && !hasBreederChanges && !hasPhoto) {
            setSuccessMessage('Nenhuma alteração para guardar');
            setTimeout(() => setSuccessMessage(''), 2500);
            return;
        }

        try {
            if (hasUserChanges) {
                const response = await fetch('/api/users/profile', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(userPayload)
                });
                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.detail || 'Falha ao atualizar perfil');
                }
            }

            if (hasBreederChanges) {
                const response = await fetch('/api/breeders/profile', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify(breederPayload)
                });
                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.detail || 'Falha ao atualizar perfil de criador');
                }
            }

            if (hasPhoto) {
                const formData = new FormData();
                formData.append('file', photoFile as File);
                const resp = await fetch('/api/users/profile/photo', {
                    method: 'POST',
                    credentials: 'include',
                    body: formData
                });
                if (!resp.ok) {
                    const error = await resp.json();
                    throw new Error(error.detail || 'Falha ao enviar foto');
                }
            }

            setSuccessMessage('Perfil atualizado com sucesso!');
            await loadProfile();
            setPhotoFile(null);
            setTimeout(() => { navigate('/profile'); }, 2000);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao atualizar perfil');
        }
    };

    const handleCancel = () => { navigate('/profile'); };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setPhotoFile(file);
            const reader = new FileReader();
            reader.onload = (event) => { setPhotoPreview(event.target?.result as string); };
            reader.readAsDataURL(file);
        }
    };

    const handleAddRecognition = async () => {
        if (!newRecognition.title.trim()) {
            setErrorMessage('Por favor, preencha o título do reconhecimento');
            return;
        }
        try {
            setUploading(true);
            const response = await fetch('/api/breeders/me/official-recognitions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ title: newRecognition.title, description: newRecognition.description })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Falha ao criar reconhecimento');
            }

            const createdRecognition = await response.json();
            setRecognitions([...recognitions, createdRecognition]);
            setNewRecognition({ title: '', description: '' });
            setShowRecognitionForm(false);
            setSuccessMessage('Reconhecimento adicionado com sucesso!');
            setTimeout(() => setSuccessMessage(''), 2500);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao adicionar reconhecimento');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteRecognition = async (recognitionId: number) => {
        if (!await showConfirm('Eliminar Reconhecimento', 'Tem a certeza que deseja eliminar este reconhecimento?')) return;
        try {
            const response = await fetch(`/api/breeders/me/official-recognitions/${recognitionId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Falha ao eliminar reconhecimento');
            }
            setRecognitions(recognitions.filter(r => r.id !== recognitionId));
            setSuccessMessage('Reconhecimento eliminado com sucesso!');
            setTimeout(() => setSuccessMessage(''), 2500);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao eliminar reconhecimento');
        }
    };

    const handleRecognitionFileChange = (e: React.ChangeEvent<HTMLInputElement>, recognitionId: number) => {
        const file = e.target.files?.[0];
        if (file) {
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'image/gif'];
            if (!allowedTypes.includes(file.type)) {
                setErrorMessage('Tipo de ficheiro não permitido. Utilize PDF, DOC, DOCX, JPG, PNG ou GIF.');
                return;
            }
            setRecognitionFile(prev => ({ ...prev, [recognitionId]: file }));
        }
    };

    const handleUploadRecognitionFile = async (recognitionId: number) => {
        const file = recognitionFile[recognitionId];
        if (!file) {
            setErrorMessage('Por favor, selecione um ficheiro');
            return;
        }
        try {
            setUploadingRecognitionId(recognitionId);
            const formData = new FormData();
            formData.append('file', file);
            const response = await fetch(`/api/breeders/me/official-recognitions/${recognitionId}/upload-file`, {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Falha ao enviar ficheiro');
            }

            const recognitionsResponse = await fetch('/api/breeders/me/official-recognitions', { credentials: 'include' });
            if (recognitionsResponse.ok) {
                const updatedRecognitions = await recognitionsResponse.json();
                setRecognitions(updatedRecognitions);
            }

            setRecognitionFile(prev => {
                const updated = { ...prev };
                delete updated[recognitionId];
                return updated;
            });
            setSuccessMessage('Ficheiro enviado com sucesso!');
            setTimeout(() => setSuccessMessage(''), 2500);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Falha ao enviar ficheiro');
        } finally {
            setUploadingRecognitionId(null);
        }
    };

    if (!isAuthenticated()) return null;

    return (
        <div className="up-wrapper">
            <Header currentPage="edit-profile" />
            
            <main className="up-main">
                <h1 className="up-page-title">Editar Perfil</h1>

                {isLoading && (
                    <div className="up-message up-loading">
                        <p>A carregar perfil...</p>
                    </div>
                )}
                
                {!isLoading && errorMessage && (
                    <div className="up-message up-error">
                        <p><IconError size={18} color="#dc3545" /> {errorMessage}</p>
                    </div>
                )}
                
                {!isLoading && successMessage && (
                    <div className="up-message up-success">
                        <p><IconSuccess size={18} color="#28a745" /> {successMessage}</p>
                    </div>
                )}
                
                {!isLoading && profile && (
                    <>
                        <section className="up-card">
                            <div className="up-profile-header">
                                <div className="up-avatar-container">
                                    <div className="up-avatar">
                                        {photoPreview ? (
                                            <img src={photoPreview} alt="Profile" />
                                        ) : (
                                            <IconUser size={60} color="#000000" />
                                        )}
                                    </div>
                                    <label className="up-photo-upload-label" title="Alterar Foto">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handlePhotoChange}
                                            className="up-photo-input"
                                        />
                                        <IconCamera size={20} color="#ffffff" />
                                    </label>
                                </div>
                                <div className="up-name-area">
                                    <h2 style={{margin: '0 0 8px 0', fontSize: '1.4rem'}}> {profile.name} </h2>
                                    <span className="up-role-badge">
                                        {profile.user_kind === 'admin' && <><IconAdmin size={15} color="#d3aa26"/> Administrador</>}
                                        {profile.user_kind === 'breeder' && <><IconPaw size={15} color="#00a279"/> Criador</>}
                                        {profile.user_kind === 'user' && <><IconUser size={15} color="#00a279"/> Utilizador</>}
                                    </span>
                                </div>
                            </div>

                            <h2 className="up-card-title">Informações Pessoais</h2>
                            <div className="up-form-group">
                                <label htmlFor="name">Nome Completo</label>
                                <input id="name" type="text" name="name" className="up-input" value={editForm.name} onChange={handleEditChange} placeholder="Seu nome" />
                            </div>
                            
                            <div className="up-form-group">
                                <label htmlFor="email">Endereço de Email</label>
                                <input id="email" type="email" name="email" className="up-input" value={editForm.email} onChange={handleEditChange} placeholder="seu.email@exemplo.com" />
                            </div>
                            
                            <div className="up-form-group">
                                <label htmlFor="phone_number">Número de Telefone</label>
                                <input id="phone_number" type="tel" name="phone_number" className="up-input" value={editForm.phone_number} onChange={handleEditChange} placeholder="+351 123456789" />
                            </div>
                        </section>

                        {profile.user_kind === 'breeder' && (
                            <section className="up-card">
                                <h2 className="up-card-title">Informações de Criador</h2>
                                
                                <div className="up-form-group">
                                    <label htmlFor="description">Descrição do Criador</label>
                                    <textarea id="description" name="description" className="up-textarea" value={editForm.description} onChange={handleEditChange} placeholder="Descreva sua experiência e foco..." rows={4} />
                                </div>
                                
                                <div className="up-form-group">
                                    <label htmlFor="website">Website</label>
                                    <input id="website" type="url" name="website" className="up-input" value={editForm.website} onChange={handleEditChange} placeholder="https://seu-website.com" />
                                </div>

                                <div className="up-form-group">
                                    <label htmlFor="instagram">Instagram</label>
                                    <input id="instagram" type="text" name="instagram" className="up-input" value={editForm.instagram} onChange={handleEditChange} placeholder="@seuinstagram" />
                                </div>

                                <div className="up-form-group">
                                    <label htmlFor="facebook">Facebook</label>
                                    <input id="facebook" type="text" name="facebook" className="up-input" value={editForm.facebook} onChange={handleEditChange} placeholder="https://facebook.com/seu" />
                                </div>

                                <div className="up-form-group">
                                    <label htmlFor="whatsapp">WhatsApp</label>
                                    <input id="whatsapp" type="text" name="whatsapp" className="up-input" value={editForm.whatsapp} onChange={handleEditChange} placeholder="+351 9xx xxx xxx" />
                                </div>

                                {/* Recognitions */}
                                <div style={{ marginTop: '40px' }}>
                                    <h3 style={{ fontSize: '1.1rem', color: '#025e47', marginBottom: '16px' }}>Reconhecimentos Oficiais:</h3>
                                    
                                    {recognitions.length > 0 && (
                                        <div className="up-recognitions-list">
                                            {recognitions.map(recognition => (
                                                <div key={recognition.id} className="up-recognition-card">
                                                    <div className="up-recognition-header">
                                                        <h4>{recognition.title}</h4>
                                                        <button type="button" className="up-btn up-btn-danger" style={{padding: '4px 10px', fontSize: '0.8rem'}} onClick={() => handleDeleteRecognition(recognition.id)}>
                                                            Eliminar
                                                        </button>
                                                    </div>
                                                    {recognition.description && <p className="up-recognition-desc">{recognition.description}</p>}
                                                    
                                                    <div className="up-file-upload">
                                                        {recognition.file_id ? (
                                                            <span className="up-file-attached" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><IconCheck size={14} color="#059669" /> Ficheiro anexado</span>
                                                        ) : (
                                                            <>
                                                                <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif" onChange={(e) => handleRecognitionFileChange(e, recognition.id)} style={{fontSize: '0.9rem'}} />
                                                                {recognitionFile[recognition.id] && (
                                                                    <button type="button" className="up-btn up-btn-primary" style={{padding: '6px 12px', fontSize: '0.85rem'}} onClick={() => handleUploadRecognitionFile(recognition.id)} disabled={uploadingRecognitionId === recognition.id}>
                                                                        {uploadingRecognitionId === recognition.id ? 'Enviando...' : 'Enviar'}
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    
                                    <div style={{ marginTop: '20px' }}>
                                        <button type="button" className="up-btn up-btn-secondary" onClick={() => setShowRecognitionForm(!showRecognitionForm)}>
                                            {showRecognitionForm ? 'Cancelar Adição' : 'Adicionar Reconhecimento'}
                                        </button>
                                        
                                        {showRecognitionForm && (
                                            <div style={{ marginTop: '16px', padding: '16px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                                                <div className="up-form-group">
                                                    <label htmlFor="recognition-title">Título do Reconhecimento</label>
                                                    <input id="recognition-title" type="text" className="up-input" value={newRecognition.title} onChange={(e) => setNewRecognition(prev => ({ ...prev, title: e.target.value }))} placeholder="Ex: ISO 9001 Certification" />
                                                </div>
                                                <div className="up-form-group">
                                                    <label htmlFor="recognition-description">Descrição</label>
                                                    <textarea id="recognition-description" className="up-textarea" style={{minHeight: '80px'}} value={newRecognition.description} onChange={(e) => setNewRecognition(prev => ({ ...prev, description: e.target.value }))} placeholder="Descreva o reconhecimento..." />
                                                </div>
                                                <button type="button" className="up-btn up-btn-primary" onClick={handleAddRecognition} disabled={uploading}>
                                                    {uploading ? 'Adicionando...' : <><IconSuccess size={18} color="#ffffff" /> 'Confirmar Adição'</>}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>
                        )}
                        
                        <div className="up-actions">
                            <button className="up-btn up-btn-primary" onClick={handleSaveProfile} disabled={uploading || (!hasChanges && !photoFile)}>
                                <IconSuccess size={18} color="#ffffff" /> Guardar Alterações
                            </button>
                            <button className="up-btn up-btn-secondary" onClick={handleCancel} disabled={uploading}>
                                <IconError size={18} color="#000000" /> Cancelar
                            </button>
                        </div>
                    </>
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

export default EditProfilePage;
