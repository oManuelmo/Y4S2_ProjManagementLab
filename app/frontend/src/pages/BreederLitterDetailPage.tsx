import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TiptapImage from '@tiptap/extension-image';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { isAuthenticated } from '../auth';
import './BreederLitterDetailPage.css';
import ToastContainer, { useToast } from '../components/Toast';

interface Pet {
    id: number;
    name: string;
    species: string;
    breed: string;
    status: string;
    photo: string | null;
}

const BreederLitterDetailPage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const [form, setForm] = useState({
        name: '',
        description: '',
        status: '',
        birth_date: ''
    });
    const [litter, setLitter] = useState<any>(null);
    const [images, setImages] = useState<Array<{id: number, path: string}>>([]);
    const [newImages, setNewImages] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [pets, setPets] = useState<Pet[]>([]);
    const [petSaving, setPetSaving] = useState<Record<number, boolean>>({});
    
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const imageInputRef = React.useRef<HTMLInputElement>(null);

    const { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse } = useToast();

    const editor = useEditor({
        extensions: [
            StarterKit.configure({ heading: { levels: [1, 2] } }),
            Link.configure({ openOnClick: false, validate: href => /^https?:\/\//.test(href) }),
            TiptapImage
        ],
        content: form.description,
        onUpdate: ({ editor }) => {
            setForm(prev => ({ ...prev, description: editor.getHTML() }));
        }
    });

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/auth');
            return;
        }
        if (id) {
            loadLitter();
        }
    }, [id, navigate]);

    useEffect(() => {
        return () => {
            previewUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, []);

    const loadLitter = async () => {
        try {
            setLoading(true);
            const resp = await fetch(`/api/litters/${id}`, { credentials: 'include' });
            if (!resp.ok) throw new Error('Litter not found');
            const data = await resp.json();
            setLitter(data);
            setForm({
                name: data.name,
                description: data.description || '',
                status: data.status || 'AVAILABLE',
                birth_date: data.birth_date ? data.birth_date.split('T')[0] : ''
            });
            
            // Set editor content
            if (editor && data.description) {
                editor.commands.setContent(data.description);
            }

            // Load images
            try {
                const imagesResp = await fetch(`/api/litters/${id}/images`, { credentials: 'include' });
                if (imagesResp.ok) {
                    const imagesData = await imagesResp.json();
                    setImages(imagesData);
                }
            } catch (err) {
                console.warn('Could not load litter images', err);
            }

            // Load pets
            try {
                const petsResp = await fetch(`/api/litters/${id}/pets`, { credentials: 'include' });
                if (petsResp.ok) {
                    const petsData = await petsResp.json();
                    setPets(petsData);
                }
            } catch (err) {
                console.warn('Could not load litter pets', err);
            }

        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar ninhada');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        
        setNewImages(files);
        previewUrls.forEach(url => URL.revokeObjectURL(url));
        const urls = files.map(file => URL.createObjectURL(file));
        setPreviewUrls(urls);
    };

    const removeLocalImage = (index: number) => {
        URL.revokeObjectURL(previewUrls[index]);
        setNewImages(newImages.filter((_, i) => i !== index));
        setPreviewUrls(previewUrls.filter((_, i) => i !== index));
    };

    const deleteImage = async (imageId: number) => {
        if (!await showConfirm('Apagar Imagem', 'Tem certeza que deseja apagar esta imagem?')) return;
        try {
            const resp = await fetch(`/api/litters/${id}/images/${imageId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (resp.ok) {
                setImages(images.filter(img => img.id !== imageId));
            } else {
                setError('Erro ao apagar imagem');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao apagar imagem');
        }
    };

    const uploadNewImages = async () => {
        if (newImages.length === 0) return;
        setUploading(true);
        try {
            const formData = new FormData();
            for (let i = 0; i < newImages.length; i++) {
                formData.append('files', newImages[i]);
            }
            const resp = await fetch(`/api/litters/${id}/upload-images`, {
                method: 'POST',
                credentials: 'include',
                body: formData
            });
            if (resp.ok) {
                setSuccess('Imagens carregadas com sucesso!');
                setNewImages([]);
                setPreviewUrls([]);
                const imagesResp = await fetch(`/api/litters/${id}/images`, { credentials: 'include' });
                if (imagesResp.ok) {
                    setImages(await imagesResp.json());
                }
                setTimeout(() => setSuccess(''), 2000);
            } else {
                setError('Erro ao carregar imagens');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar imagens');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            const resp = await fetch(`/api/litters/${id}`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: form.name,
                    description: form.description,
                    status: form.status,
                    birth_date: form.birth_date || undefined
                })
            });

            if (!resp.ok) throw new Error('Falha ao atualizar ninhada');
            setSuccess('Ninhada atualizada com sucesso!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao atualizar');
        } finally {
            setSaving(false);
        }
    };

    // Pet Editing
    const updatePetState = (petId: number, field: string, value: string | null) => {
        setPets(prev => prev.map(p => p.id === petId ? { ...p, [field]: value } : p));
    };

    const handlePetPhotoUpload = (petId: number, file?: File | null) => {
        if (!file) return;
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            setError('Apenas imagens JPG ou PNG são aceites para os filhotes.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const result = event.target?.result;
            if (typeof result === 'string') {
                updatePetState(petId, 'photo', result);
            }
        };
        reader.readAsDataURL(file);
    };

    const savePet = async (petId: number) => {
        const pet = pets.find(p => p.id === petId);
        if (!pet) return;
        
        setPetSaving(prev => ({ ...prev, [petId]: true }));
        try {
            const resp = await fetch(`/api/litters/${id}/pets/${petId}`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: pet.name,
                    status: pet.status,
                    photo: pet.photo
                })
            });
            if (!resp.ok) throw new Error('Erro ao salvar filhote');
            setSuccess(`Filhote ${pet.name} salvo com sucesso!`);
            setTimeout(() => setSuccess(''), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao salvar filhote');
        } finally {
            setPetSaving(prev => ({ ...prev, [petId]: false }));
        }
    };

    if (loading) {
        return (
            <div className="bld-wrapper">
                <Header currentPage="breeder-litter-detail" />
                <main className="bld-main"><p className="bld-loading">Carregando...</p></main>
                <Footer />
            </div>
        );
    }

    if (!litter) {
        return (
            <div className="bld-wrapper">
                <Header currentPage="breeder-litter-detail" />
                <main className="bld-main"><p className="bld-error">Ninhada não encontrada</p></main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="bld-wrapper">
            <Header currentPage="breeder-litter-detail" />
            <main className="bld-main">
                <div className="bld-page-header">
                    <h1 className="bld-page-title">Editar Ninhada: {litter.name}</h1>
                </div>

                {error && <p className="bld-error">{error}</p>}
                {success && <p className="bld-success">{success}</p>}
                
                {/* LITTER INFO FORM */}
                <form onSubmit={handleSubmit} className="bld-card">
                    <h2 className="bld-card-title">Informações Gerais</h2>
                    <div className="bld-form-group">
                        <label htmlFor="name">Nome da Ninhada</label>
                        <input id="name" type="text" name="name" className="bld-input" value={form.name} onChange={handleChange} required />
                    </div>
                    <div className="bld-form-group">
                        <label htmlFor="status">Status da Ninhada</label>
                        <select id="status" name="status" className="bld-select" value={form.status} onChange={handleChange} required>
                            <option value="AVAILABLE">Disponível</option>
                            <option value="RESERVED">Reservado</option>
                            <option value="ADOPTED">Adotado</option>
                        </select>
                    </div>
                    <div className="bld-form-group">
                        <label htmlFor="birth_date">Data de Nascimento</label>
                        <input id="birth_date" type="date" name="birth_date" className="bld-input" value={form.birth_date} onChange={handleChange} required />
                    </div>

                    <div className="bld-form-group">
                        <label>Descrição</label>
                        <div className="editor-wrapper">
                            <div className="editor-toolbar">
                                <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={editor?.isActive('bold') ? 'active' : ''}>B</button>
                                <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={editor?.isActive('italic') ? 'active' : ''}>I</button>
                                <div className="separator"></div>
                                <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} className={editor?.isActive('heading', { level: 1 }) ? 'active' : ''}>H1</button>
                                <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={editor?.isActive('heading', { level: 2 }) ? 'active' : ''}>H2</button>
                                <div className="separator"></div>
                                <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={editor?.isActive('bulletList') ? 'active' : ''}>• List</button>
                                <button type="button" onClick={() => editor?.chain().focus().clearNodes().run()}>Clear</button>
                            </div>
                            <EditorContent editor={editor} className="editor-content" />
                        </div>
                    </div>

                    <div className="bld-actions">
                        <button type="submit" className="bld-btn-primary" disabled={saving}>
                            {saving ? 'Salvando...' : 'Atualizar Ninhada'}
                        </button>
                        <button type="button" onClick={() => navigate('/breeder/me/litters')} className="bld-btn-secondary">
                            Voltar
                        </button>
                    </div>
                </form>

                {/* IMAGES CARD */}
                <div className="bld-card">
                    <h2 className="bld-card-title">Galeria de Imagens</h2>
                    
                    <div className="bld-form-group">
                        <label htmlFor="new_images">Adicionar Novas Imagens</label>
                        <input id="new_images" type="file" onChange={handleImageChange} multiple accept="image/*" className="bld-input" />
                        
                        {previewUrls.length > 0 && (
                            <div className="bld-images-grid">
                                {previewUrls.map((url, index) => (
                                    <div key={index} className="bld-image-item">
                                        <img src={url} alt={`Preview ${index}`} />
                                        <button type="button" onClick={() => removeLocalImage(index)} className="bld-image-remove">×</button>
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        {newImages.length > 0 && (
                            <button type="button" onClick={uploadNewImages} disabled={uploading} className="bld-btn-primary" style={{marginTop: '16px'}}>
                                {uploading ? 'Carregando...' : `Fazer Upload (${newImages.length})`}
                            </button>
                        )}
                    </div>

                    {images.length > 0 && (
                        <div className="bld-form-group" style={{marginTop: '24px'}}>
                            <label>Imagens Existentes</label>
                            <div className="bld-images-grid">
                                {images.map((img) => (
                                    <div key={img.id} className="bld-image-item">
                                        <img src={img.path} alt={`Image`} />
                                        <button type="button" onClick={() => deleteImage(img.id)} className="bld-image-remove">×</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* PUPPIES CARD */}
                <div className="bld-card">
                    <h2 className="bld-card-title">Cachorros ({pets.length})</h2>
                    <p style={{fontSize: '0.9rem', color: '#6b7280', marginBottom: '16px'}}>
                        Atualize os nomes, status e fotos individuais de cada filhote. Não se esqueça de clicar em "Salvar" após editar cada um.
                    </p>
                    
                    <div className="bld-puppy-grid">
                        {pets.map(pet => (
                            <div key={pet.id} className="bld-puppy-row">
                                <label className="bld-puppy-photo-wrap" title="Clique para alterar a foto">
                                    {pet.photo ? (
                                        <img src={pet.photo} alt={pet.name} />
                                    ) : (
                                        <span>+ Foto</span>
                                    )}
                                    <input 
                                        type="file" 
                                        accept="image/jpeg,image/png" 
                                        style={{display: 'none'}} 
                                        onChange={(e) => handlePetPhotoUpload(pet.id, e.target.files?.[0])}
                                    />
                                </label>
                                
                                <div className="bld-puppy-fields">
                                    <input 
                                        type="text" 
                                        value={pet.name} 
                                        onChange={(e) => updatePetState(pet.id, 'name', e.target.value)} 
                                        placeholder="Nome do filhote"
                                    />
                                    <select 
                                        value={pet.status} 
                                        onChange={(e) => updatePetState(pet.id, 'status', e.target.value)}
                                    >
                                        <option value="AVAILABLE">Disponível</option>
                                        <option value="RESERVED">Reservado</option>
                                        <option value="ADOPTED">Adotado</option>
                                    </select>
                                    <button 
                                        type="button" 
                                        className="bld-btn-primary" 
                                        style={{padding: '8px 16px', fontSize: '0.85rem'}}
                                        onClick={() => savePet(pet.id)}
                                        disabled={petSaving[pet.id]}
                                    >
                                        {petSaving[pet.id] ? 'Salvando...' : 'Salvar'}
                                    </button>
                                </div>
                            </div>
                        ))}
                        {pets.length === 0 && <p style={{color: '#9ca3af', fontSize: '0.9rem'}}>Nenhum filhote registado.</p>}
                    </div>
                </div>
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

export default BreederLitterDetailPage;
