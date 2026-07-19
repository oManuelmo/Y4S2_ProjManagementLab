import React, { useState, useEffect } from 'react';
import { IconError, IconCheck } from '../components/Icons';
import { useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TiptapImage from '@tiptap/extension-image';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { isAuthenticated } from '../auth';
import './AnnounceLitterPage.css';

const AnnounceLitterPage: React.FC = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: '',
        species_id: '',
        race_id: '',
        birth_date: '',
        description: '',
        address_street: '',
        address_city: '',
        address_postal_code: '',
        address_district: ''
    });
    const [pets, setPets] = useState<Array<{ name: string; photo?: string }>>([{ name: '' }]);
    const [images, setImages] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [species, setSpecies] = useState<Array<any>>([]);
    const [races, setRaces] = useState<Array<any>>([]);
    const [speciesLoading, setSpeciesLoading] = useState(true);
    const imageInputRef = React.useRef<HTMLInputElement>(null);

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
        loadSpecies();
    }, [navigate]);

    useEffect(() => {
        return () => {
            previewUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, []);

    const loadSpecies = async () => {
        try {
            setSpeciesLoading(true);
            const resp = await fetch('/api/species', { credentials: 'include' });
            if (resp.ok) {
                const data = await resp.json();
                setSpecies(Array.isArray(data) ? data : []);
            } else {
                setError(`Erro ao carregar espécies: ${resp.status}`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar espécies');
        } finally {
            setSpeciesLoading(false);
        }
    };

    const loadRaces = async (speciesId: string) => {
        if (!speciesId) {
            setRaces([]);
            return;
        }
        try {
            const resp = await fetch(`/api/races?species_id=${speciesId}`, { credentials: 'include' });
            if (resp.ok) {
                const data = await resp.json();
                setRaces(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error('Failed to load races', err);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        if (name === 'species_id' && value) {
            loadRaces(value);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const newImages = [...images, ...files];
        setImages(newImages);

        previewUrls.forEach(url => URL.revokeObjectURL(url));
        const urls = newImages.map(file => URL.createObjectURL(file));
        setPreviewUrls(urls);
        e.target.value = '';
    };

    const compressImage = (file: File): Promise<File> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new window.Image();
                img.src = event.target?.result as string;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    const maxSize = 1200;

                    if (width > height) {
                        if (width > maxSize) {
                            height *= maxSize / width;
                            width = maxSize;
                        }
                    } else {
                        if (height > maxSize) {
                            width *= maxSize / height;
                            height = maxSize;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx?.drawImage(img, 0, 0, width, height);

                    canvas.toBlob((blob) => {
                        if (blob) {
                            resolve(new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() }));
                        } else {
                            resolve(file);
                        }
                    }, 'image/jpeg', 0.75);
                };
            };
        });
    };

    const removeImage = (index: number) => {
        URL.revokeObjectURL(previewUrls[index]);
        setImages(images.filter((_, i) => i !== index));
        setPreviewUrls(previewUrls.filter((_, i) => i !== index));
    };

    const updatePet = (index: number, field: 'name' | 'photo', value: string) => {
        setPets((prev) => prev.map((pet, i) => (i === index ? { ...pet, [field]: value } : pet)));
    };

    const handlePetPhotoChange = (index: number, file?: File | null) => {
        if (!file) {
            updatePet(index, 'photo', '');
            return;
        }

        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            setError('Apenas imagens JPG ou PNG são aceites para os filhotes.');
            return;
        }
        setError('');

        const reader = new FileReader();
        reader.onload = (event) => {
            const result = event.target?.result;
            if (typeof result === 'string') {
                updatePet(index, 'photo', result);
            }
        };
        reader.readAsDataURL(file);
    };

    const addPet = () => setPets((prev) => [...prev, { name: '' }]);
    const removePet = (index: number) => setPets((prev) => prev.filter((_, i) => i !== index));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        const trimmedPets = pets.map((pet) => ({
            name: pet.name.trim(),
            photo: pet.photo?.trim() || undefined
        })).filter((pet) => pet.name.length > 0);

        if (trimmedPets.length === 0) {
            setError('Adicione pelo menos um filhote com nome.');
            setLoading(false);
            return;
        }

        try {
            const litterResp = await fetch('/api/litters/', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: form.name,
                    species_id: parseInt(form.species_id),
                    race_id: parseInt(form.race_id),
                    birth_date: form.birth_date,
                    description: form.description,
                    address_street: form.address_street,
                    address_city: form.address_city,
                    address_postal_code: form.address_postal_code,
                    address_district: form.address_district,
                    pets: trimmedPets
                })
            });

            if (!litterResp.ok) throw new Error('Falha ao anunciar ninhada');

            const litterData = await litterResp.json();
            const litterId = litterData.id;

            if (images.length > 0) {
                const formData = new FormData();
                const compressedImages = await Promise.all(images.map(img => compressImage(img)));

                for (let i = 0; i < compressedImages.length; i++) {
                    formData.append('files', compressedImages[i]);
                }

                try {
                    await fetch(`/api/litters/${litterId}/upload-images`, {
                        method: 'POST',
                        credentials: 'include',
                        body: formData
                    });
                } catch (err) {
                    console.error('Error uploading images:', err);
                }
            }

            setSuccess('Ninhada anunciada com sucesso!');
            setTimeout(() => navigate('/breeder/me/litters'), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao anunciar');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="al-wrapper">
            <Header currentPage="announce-litter" />
            
            <main className="al-main">
                <h1 className="al-page-title">Anunciar Nova Ninhada</h1>
                
                {error && <div className="al-message al-error"><IconError size={16} /> {error}</div>}
                {success && <div className="al-message al-success"><IconCheck size={16} /> {success}</div>}
                
                <form onSubmit={handleSubmit}>
                    {/* General Info */}
                    <div className="al-card">
                        <h2 className="al-card-title">Informações Gerais</h2>
                        
                        <div className="al-form-group">
                            <label htmlFor="name">Nome da Ninhada</label>
                            <input id="name" type="text" name="name" className="al-input" value={form.name} onChange={handleChange} required />
                        </div>

                        <div className="al-form-row">
                            <div className="al-form-group">
                                <label htmlFor="species_id">Espécie</label>
                                <select id="species_id" name="species_id" className="al-select" value={form.species_id} onChange={handleChange} required disabled={speciesLoading || species.length === 0}>
                                    <option value="">{speciesLoading ? 'Carregando...' : 'Selecione uma espécie'}</option>
                                    {species.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>

                            <div className="al-form-group">
                                <label htmlFor="race_id">Raça</label>
                                <select id="race_id" name="race_id" className="al-select" value={form.race_id} onChange={handleChange} required>
                                    <option value="">Selecione uma raça</option>
                                    {races.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="al-form-group">
                            <label htmlFor="birth_date">
                                Data de Nascimento
                                <span className="al-info-icon" title="Caso não saiba exatamente a data de nascimento, coloque a expectativa">?</span>
                            </label>
                            <input id="birth_date" type="date" name="birth_date" className="al-input" value={form.birth_date} onChange={handleChange} required />
                        </div>
                        
                        <div className="al-form-group">
                            <label htmlFor="description">Descrição</label>
                            <div className="editor-wrapper">
                                <div className="editor-toolbar">
                                    <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={editor?.isActive('bold') ? 'active' : ''}><strong>B</strong></button>
                                    <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={editor?.isActive('italic') ? 'active' : ''}><em>I</em></button>
                                    <div className="separator"></div>
                                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} className={editor?.isActive('heading', { level: 1 }) ? 'active' : ''}>H1</button>
                                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={editor?.isActive('heading', { level: 2 }) ? 'active' : ''}>H2</button>
                                    <div className="separator"></div>
                                    <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={editor?.isActive('bulletList') ? 'active' : ''}>• List</button>
                                    <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={editor?.isActive('orderedList') ? 'active' : ''}>1. List</button>
                                    <div className="separator"></div>
                                    <button type="button" onClick={() => editor?.chain().focus().clearNodes().run()}>Limpar</button>
                                </div>
                                <EditorContent editor={editor} className="editor-content" />
                            </div>
                        </div>
                    </div>

                    {/* Location Info */}
                    <div className="al-card">
                        <h2 className="al-card-title">Localização da Ninhada</h2>
                        <div className="al-form-group">
                            <label htmlFor="address_street">Rua</label>
                            <input id="address_street" type="text" name="address_street" className="al-input" value={form.address_street} onChange={handleChange} placeholder="Ex: Rua das Flores, 12" required />
                        </div>
                        <div className="al-form-row">
                            <div className="al-form-group">
                                <label htmlFor="address_city">Cidade</label>
                                <input id="address_city" type="text" name="address_city" className="al-input" value={form.address_city} onChange={handleChange} placeholder="Ex: Lisboa" required />
                            </div>
                            <div className="al-form-group">
                                <label htmlFor="address_postal_code">Código Postal</label>
                                <input id="address_postal_code" type="text" name="address_postal_code" className="al-input" value={form.address_postal_code} onChange={handleChange} placeholder="Ex: 1000-001" required />
                            </div>
                        </div>
                        <div className="al-form-group">
                            <label htmlFor="address_district">Distrito</label>
                            <input id="address_district" type="text" name="address_district" className="al-input" value={form.address_district} onChange={handleChange} placeholder="Ex: Lisboa" required />
                        </div>
                    </div>

                    {/* Pets */}
                    <div className="al-card">
                        <h2 className="al-card-title">Filhotes Nascidos</h2>
                        <p style={{fontSize: '0.9rem', color: '#6b7280', marginBottom: '16px'}}>Adicione cada filhote individualmente.</p>
                        
                        <div className="al-pets-list">
                            {pets.map((pet, index) => (
                                <div key={index} className="al-pet-row">
                                    <input
                                        type="text"
                                        className="al-pet-input"
                                        placeholder={`Nome do filhote #${index + 1}`}
                                        value={pet.name}
                                        onChange={(e) => updatePet(index, 'name', e.target.value)}
                                        required
                                    />
                                    <input
                                        type="file"
                                        className="al-pet-file"
                                        accept="image/jpeg,image/png"
                                        onChange={(e) => handlePetPhotoChange(index, e.target.files?.[0])}
                                    />
                                    {pets.length > 1 && (
                                        <button type="button" className="al-btn-remove-pet" onClick={() => removePet(index)}>
                                            Remover
                                        </button>
                                    )}
                                </div>
                            ))}
                            <button type="button" className="al-btn-add-pet" onClick={addPet}>
                                + Adicionar filhote
                            </button>
                        </div>
                    </div>

                    {/* Images */}
                    <div className="al-card">
                        <h2 className="al-card-title">Galeria de Imagens</h2>
                        <div className="al-form-group">
                            <label htmlFor="images">Selecione Imagens da Ninhada</label>
                            <input id="images" type="file" name="images" className="al-input" onChange={handleImageChange} accept="image/*" multiple />
                            <small style={{marginTop: '8px', color: '#6b7280'}}>Formatos aceites: JPG, PNG, GIF</small>
                            
                            {previewUrls.length > 0 && (
                                <div className="al-image-preview-container">
                                    {previewUrls.map((url, index) => (
                                        <div key={index} className="al-image-preview">
                                            <img src={url} alt={`Preview ${index}`} />
                                            <button type="button" onClick={() => removeImage(index)} className="al-remove-image-btn">×</button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <button type="submit" className="al-btn-submit" disabled={loading}>
                        {loading ? 'Anunciando...' : 'Anunciar Ninhada'}
                    </button>
                </form>
            </main>
            
            <Footer />
        </div>
    );
};

export default AnnounceLitterPage;