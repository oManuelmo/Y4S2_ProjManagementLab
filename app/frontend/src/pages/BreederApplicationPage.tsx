import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { IconWarning, IconCheck, IconAttach, IconClose } from '../components/Icons';
import './BreederApplicationPage.css';
import { isAuthenticated } from '../auth';

interface Recognition {
  title: string;
  description?: string;
  file?: File;
}

interface CreatedRecognition {
  id: number;
  title: string;
  description?: string;
}

interface ApplicationResponse {
  message: string;
  user_id: number;
  recognitions?: CreatedRecognition[];
}

interface ApplicationDetailResponse {
  description?: string | null;
  website?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  whatsapp?: string | null;
  street?: string | null;
  city?: string | null;
  postalCode?: string | null;
  district?: string | null;
  certification_status?: string | null;
  rejection_reason?: Record<string, string> | null;
}

const BreederApplicationPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    description: '',
    website: '',
    instagram: '',
    facebook: '',
    whatsapp: '',
    street: '',
    city: '',
    postalCode: '',
    district: ''
  });

  const [recognitions, setRecognitions] = useState<Recognition[]>([]);
  const [recognitionForm, setRecognitionForm] = useState({
    title: '',
    description: ''
  });
  const [recognitionFile, setRecognitionFile] = useState<File | null>(null);
  const [uploadingRecognition, setUploadingRecognition] = useState(false);
  const [acceptPublicInfo, setAcceptPublicInfo] = useState(false);

  const [message, setMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string | null>(null);
  const [editBlocked, setEditBlocked] = useState(false);
  const [rejectionReason, setRejectionReason] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    const loadApplication = async () => {
      if (!isAuthenticated()) return;

      try {
        const resp = await fetch('/api/breeders/me/application', { credentials: 'include' });
        if (!resp.ok) return;

        const data = (await resp.json()) as ApplicationDetailResponse;
        setIsEditing(true);
        setApplicationStatus(data.certification_status ?? null);
        // rejection_reason may come as a JSON string from the JSONB column
        let parsedReason = data.rejection_reason;
        if (typeof parsedReason === 'string') {
          try { parsedReason = JSON.parse(parsedReason); } catch { /* keep as-is */ }
        }
        setRejectionReason((parsedReason as Record<string, string>) ?? null);
        if (String(data.certification_status).toUpperCase() === 'REJECTED') {
          setEditBlocked(true);
          setMessage('A candidatura foi rejeitada e não pode ser editada.');
        }

        setFormData({
          description: data.description || '',
          website: data.website || '',
          instagram: data.instagram || '',
          facebook: data.facebook || '',
          whatsapp: data.whatsapp || '',
          street: data.street || '',
          city: data.city || '',
          postalCode: data.postalCode || '',
          district: data.district || ''
        });
      } catch (err) {
        console.warn('Could not load application', err);
      }
    };

    loadApplication();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRecognitionChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setRecognitionForm({
      ...recognitionForm,
      [e.target.name]: e.target.value
    });
  };

  const handleAddRecognition = () => {
    if (!recognitionForm.title.trim()) {
      setMessage('Por favor, preencha o título do reconhecimento');
      return;
    }
    
    const newRecognition: Recognition = {
      title: recognitionForm.title,
      description: recognitionForm.description,
      file: recognitionFile || undefined
    };
    
    setRecognitions([...recognitions, newRecognition]);
    setRecognitionForm({ title: '', description: '' });
    setRecognitionFile(null);
  };

  const handleRecognitionFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'application/msword', 'image/jpeg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        setMessage('Tipo de ficheiro não permitido. Utilize PDF, DOC, JPG ou PNG.');
        return;
      }
      setRecognitionFile(file);
    }
  };

  const handleRemoveRecognition = (index: number) => {
    setRecognitions(recognitions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated()) {
      setMessage('Por favor, faça login antes de submeter a candidatura.');
      return;
    }
    try {
      setUploadingRecognition(true);
      
      // Prepare recognitions without files for submission
      const recognitionsForSubmission = recognitions.map(rec => ({
        title: rec.title,
        description: rec.description
      }));

      const response = await fetch(isEditing ? '/api/breeders/me/application' : '/api/breeders/apply', {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          description: formData.description,
          website: formData.website,
          instagram: formData.instagram,
          facebook: formData.facebook,
          whatsapp: formData.whatsapp,
          street: formData.street,
          city: formData.city,
          postalCode: formData.postalCode,
          district: formData.district,
          recognitions: !isEditing && recognitionsForSubmission.length > 0 ? recognitionsForSubmission : undefined
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit application');
      }

      const applicationData: ApplicationResponse | null = isEditing ? null : await response.json();
      console.log('Application submitted successfully!');
      
      if (!isEditing && recognitions.length > 0 && applicationData) {
        const recognitionIds: Array<number | null> = new Array(recognitions.length).fill(null);

        if (applicationData.recognitions && applicationData.recognitions.length === recognitions.length) {
          for (let i = 0; i < recognitions.length; i++) {
            recognitionIds[i] = applicationData.recognitions[i].id;
          }
        } else {
          for (let i = 0; i < recognitions.length; i++) {
            try {
              const createRecognitionResponse = await fetch('/api/breeders/me/official-recognitions', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                  title: recognitions[i].title,
                  description: recognitions[i].description
                })
              });

              if (createRecognitionResponse.ok) {
                const createdRecognition: CreatedRecognition = await createRecognitionResponse.json();
                recognitionIds[i] = createdRecognition.id;
              }
            } catch (createError) {
              console.error('Error creating recognition before file upload:', createError);
            }
          }
        }

        for (let i = 0; i < recognitions.length; i++) {
          if (recognitions[i].file && recognitionIds[i]) {
            const recognitionId = recognitionIds[i] as number;
            const uploadData = new FormData();
            uploadData.append('file', recognitions[i].file as File);
            
            try {
              const uploadResponse = await fetch(`/api/breeders/me/official-recognitions/${recognitionId}/upload-file`, {
                method: 'POST',
                credentials: 'include',
                body: uploadData
              });
              
              if (!uploadResponse.ok) {
                console.warn(`Failed to upload file for recognition ${recognitionId}`);
              }
            } catch (uploadError) {
              console.error('Error uploading file:', uploadError);
            }
          }
        }
      }
      
      // Clear form on success
      setFormData({
        description: '',
        website: '',
        instagram: '',
        facebook: '',
        whatsapp: '',
        street: '',
        city: '',
        postalCode: '',
        district: ''
      });
      setAcceptPublicInfo(false);
      
      // Navigate to the main page with a success message
      navigate('/', { state: { successMessage: isEditing ? 'Candidatura atualizada com sucesso!' : 'Candidatura submetida com sucesso!' } });
    } catch (error) {
      console.error('Error submitting application:', error);
      setMessage(error instanceof Error ? error.message : 'Falha ao submeter candidatura. Por favor, tentar novamente.');
    } finally {
      setUploadingRecognition(false);
    }
  };

  return (
    <>
      <Header currentPage="apply-breeder" />
      <main className="breeder-application-page">
        <div className="breeder-application-shell">
          <aside className="breeder-application-hero">
            <div className="breeder-application-badge">Criador</div>
            <h1>{isEditing ? 'Editar candidatura de criador' : 'Candidatura de criador'}</h1>
            <p>
              Submeta os seus dados para se tornar um criador certificado WannaPet. O formulário foi desenhado para ser
              rápido de preencher e fácil de rever.
            </p>

            <div className="breeder-application-points">
              <div>
                <strong>1</strong>
                <span>Dados do criador e contactos</span>
              </div>
              <div>
                <strong>2</strong>
                <span>Morada e validação pública</span>
              </div>
              <div>
                <strong>3</strong>
                <span>Reconhecimentos opcionais</span>
              </div>
            </div>

            {applicationStatus && (
              <div className={`breeder-application-status ${applicationStatus === 'NEEDS_IMPROVEMENT' ? 'needs-improvement' : ''}`}>
                Estado atual: <strong>
                  {applicationStatus === 'NEEDS_IMPROVEMENT' ? 'A Melhorar' 
                   : applicationStatus === 'APPLICANT' ? 'Pendente'
                   : applicationStatus === 'IN_REVIEW' ? 'Em Revisão'
                   : applicationStatus === 'APPROVED' ? 'Aprovado'
                   : applicationStatus === 'REJECTED' ? 'Rejeitado'
                   : applicationStatus}
                </strong>
              </div>
            )}

            {applicationStatus === 'NEEDS_IMPROVEMENT' && rejectionReason && Object.keys(rejectionReason).length > 0 && (
              <div className="breeder-application-feedback">
                <h4><IconWarning size={18} color="#d97706" /> Feedback do Administrador</h4>
                <p>Corrija os seguintes pontos e resubmeta a sua candidatura:</p>
                <ul>
                  {Object.entries(rejectionReason).map(([field, comment]) => (
                    <li key={field}>
                      <strong>{field === 'description' ? 'Descrição' 
                        : field === 'website' ? 'Website'
                        : field === 'instagram' ? 'Instagram'
                        : field === 'facebook' ? 'Facebook'
                        : field === 'whatsapp' ? 'WhatsApp'
                        : field === 'street' ? 'Rua'
                        : field === 'city' ? 'Cidade'
                        : field === 'postalCode' ? 'Código Postal'
                        : field === 'district' ? 'Distrito'
                        : field === 'general' ? 'Geral'
                        : field}:</strong> {comment}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          <section className="breeder-application-card">
            <div className="breeder-application-card-header">
              <h2>{isEditing ? 'Editar Candidatura de Criador' : 'Formulário de Candidatura de Criador'}</h2>
              <p>Submeta as suas informações para se tornar um criador certificado WannaPet.</p>
            </div>

            {message && <div className={`breeder-application-message ${message.includes('sucesso') ? 'success' : 'error'}`}>{message}</div>}

            <form onSubmit={handleSubmit} className="breeder-application-form">
              <section className="breeder-application-section">
                <div className="breeder-application-section-title">
                  <h3>Detalhes de Criador</h3>
                  <span>Informações públicas e de contacto</span>
                </div>

                <div className="breeder-application-grid">
                  <div className="form-group">
                    <label htmlFor="website">Website URL (opcional)</label>
                    <input type="url" id="website" name="website" value={formData.website} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="instagram">Instagram (opcional)</label>
                    <input type="text" id="instagram" name="instagram" value={formData.instagram} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="facebook">Facebook (opcional)</label>
                    <input type="text" id="facebook" name="facebook" value={formData.facebook} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="whatsapp">WhatsApp (opcional)</label>
                    <input type="text" id="whatsapp" name="whatsapp" value={formData.whatsapp} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group breeder-application-full">
                    <label htmlFor="description">Experiência / Descrição de Criador</label>
                    <textarea id="description" name="description" rows={5} value={formData.description} onChange={handleChange} disabled={editBlocked}></textarea>
                  </div>
                </div>
              </section>

              <section className="breeder-application-section">
                <div className="breeder-application-section-title">
                  <h3>Morada</h3>
                  <span>Dados necessários para validação</span>
                </div>

                <div className="breeder-application-grid">
                  <div className="form-group">
                    <label htmlFor="street">Rua *</label>
                    <input type="text" id="street" name="street" required value={formData.street} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="city">Cidade *</label>
                    <input type="text" id="city" name="city" required value={formData.city} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="postalCode">Código Postal *</label>
                    <input type="text" id="postalCode" name="postalCode" required value={formData.postalCode} onChange={handleChange} disabled={editBlocked} />
                  </div>

                  <div className="form-group">
                    <label htmlFor="district">Distrito *</label>
                    <input type="text" id="district" name="district" required value={formData.district} onChange={handleChange} disabled={editBlocked} />
                  </div>
                </div>
              </section>

              <section className="breeder-application-section">
                <div className="breeder-application-section-title">
                  <h3>Reconhecimentos oficiais</h3>
                  <span>Opcional, mas recomendado</span>
                </div>
                <p className="breeder-application-section-copy">Adicione certificações, prémios ou outras distinções que possua.</p>

                <div className="breeder-application-recognition-box">
                  <div className="breeder-application-grid">
                    <div className="form-group">
                      <label htmlFor="recognitionTitle">Título do Reconhecimento</label>
                      <input 
                        type="text" 
                        id="recognitionTitle" 
                        name="title" 
                        value={recognitionForm.title} 
                        onChange={handleRecognitionChange}
                        placeholder="ex: Certificação FCI"
                      />
                    </div>

                    <div className="form-group breeder-application-full">
                      <label htmlFor="recognitionDescription">Descrição</label>
                      <textarea 
                        id="recognitionDescription" 
                        name="description" 
                        value={recognitionForm.description} 
                        onChange={handleRecognitionChange}
                        rows={3}
                        placeholder="ex: Organização que emitiu, data, detalhes"
                      ></textarea>
                    </div>

                    <div className="form-group breeder-application-full">
                      <label htmlFor="recognitionFile">Ficheiro (PDF, DOC, JPG, PNG)</label>
                      <input 
                        type="file" 
                        id="recognitionFile" 
                        className="breeder-application-file-input"
                        accept=".pdf,.doc,.jpg,.jpeg,.png"
                        onChange={handleRecognitionFileChange}
                      />
                      {recognitionFile && <p className="file-selected"><IconCheck size={14} /> {recognitionFile.name}</p>}
                    </div>
                  </div>

                  <button 
                    type="button" 
                    className="add-recognition-btn"
                    onClick={handleAddRecognition}
                  >
                    + Adicionar Reconhecimento
                  </button>
                </div>

                {recognitions.length > 0 && (
                  <div className="recognitions-list">
                    <h4>Reconhecimentos Adicionados</h4>
                    {recognitions.map((rec, index) => (
                      <div key={index} className="recognition-item">
                        <div className="recognition-content">
                          <strong>{rec.title}</strong>
                          {rec.description && <p>{rec.description}</p>}
                          {rec.file && <p className="file-indicator"><IconAttach size={16} /> {rec.file.name}</p>}
                        </div>
                        <button 
                          type="button" 
                          className="remove-btn"
                          onClick={() => handleRemoveRecognition(index)}
                        >
                          <IconClose size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="breeder-application-section breeder-application-consent">
                <div className="breeder-application-section-title">
                  <h3>Confirmação de informação pública</h3>
                  <span>Obrigatório antes de submeter</span>
                </div>
                <label className="consent-checkbox">
                  <input
                    type="checkbox"
                    checked={acceptPublicInfo}
                    onChange={(event) => setAcceptPublicInfo(event.target.checked)}
                    required
                    disabled={editBlocked}
                  />
                  <span>
                    Li e aceito a <a href="/privacy">política de privacidade</a>.
                  </span>
                </label>
              </section>

              <button
                type="submit"
                className="submit-button"
                disabled={uploadingRecognition || editBlocked || !acceptPublicInfo}
              >
                {uploadingRecognition ? 'A submeter...' : (applicationStatus === 'NEEDS_IMPROVEMENT' ? 'Resubmeter Candidatura' : (isEditing ? 'Guardar Alterações' : 'Submeter Candidatura'))}
              </button>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default BreederApplicationPage;
