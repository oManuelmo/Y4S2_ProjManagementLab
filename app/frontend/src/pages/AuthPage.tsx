import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { loginUser, registerUser, isAuthenticated, type LoginPayload, type RegisterPayload, clearAuthData } from '../auth';
import { IconPlus, IconAttach, IconClose, IconCheck, IconScroll } from '../components/Icons';
import './AuthPage.css';

interface BreederFormData {
  description: string;
  website: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  street: string;
  city: string;
  postalCode: string;
  district: string;
}

interface RegistrationRecognition {
  title: string;
  description: string;
  file?: File;
}

const EMPTY_BREEDER_FORM: BreederFormData = {
  description: '',
  website: '',
  instagram: '',
  facebook: '',
  whatsapp: '',
  street: '',
  city: '',
  postalCode: '',
  district: ''
};

const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [userType, setUserType] = useState<'client' | 'breeder'>('client');

  const [registerForm, setRegisterForm] = useState<RegisterPayload>({
    name: '',
    email: '',
    phone_number: '',
    password: ''
  });

  const [loginForm, setLoginForm] = useState<LoginPayload>({
    identifier: '',
    password: ''
  });

  const [breederForm, setBreederForm] = useState<BreederFormData>(EMPTY_BREEDER_FORM);

  // Certificate / recognition state
  const [recognitions, setRecognitions] = useState<RegistrationRecognition[]>([]);
  const [recTitle, setRecTitle] = useState('');
  const [recDescription, setRecDescription] = useState('');
  const [recFile, setRecFile] = useState<File | null>(null);

  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [acceptContinent, setAcceptContinent] = useState(false);
  const [acceptPublicInfo, setAcceptPublicInfo] = useState(false);

  // ── Breeder field handler ──────────────────────────────────────────────────
  const handleBreederChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setBreederForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // ── Recognition helpers ─────────────────────────────────────────────────────
  const handleAddRecognition = () => {
    if (!recTitle.trim()) return;
    setRecognitions(prev => [...prev, { title: recTitle, description: recDescription, file: recFile || undefined }]);
    setRecTitle('');
    setRecDescription('');
    setRecFile(null);
  };

  const handleRemoveRecognition = (idx: number) => {
    setRecognitions(prev => prev.filter((_, i) => i !== idx));
  };

  const handleRecFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowed = ['application/pdf', 'application/msword', 'image/jpeg', 'image/png'];
      if (!allowed.includes(file.type)) {
        setMessage('Tipo de ficheiro não permitido. Utilize PDF, DOC, JPG ou PNG.');
        setIsError(true);
        return;
      }
      setRecFile(file);
    }
  };

  // ── Submit application after account creation + auto-login ─────────────────
  const submitBreederApplication = async () => {
    // 1. Submit the application with recognitions metadata
    const recognitionsPayload = recognitions.map(r => ({ title: r.title, description: r.description }));

    const response = await fetch('/api/breeders/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        ...breederForm,
        recognitions: recognitionsPayload.length > 0 ? recognitionsPayload : undefined
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.warn('Breeder application failed:', errorData.detail ?? response.status);
      return;
    }

    // 2. Upload files for recognitions that have them
    const appData = await response.json().catch(() => null);
    if (appData?.recognitions && recognitions.length > 0) {
      for (let i = 0; i < recognitions.length; i++) {
        const rec = recognitions[i];
        const createdRec = appData.recognitions[i];
        if (rec.file && createdRec?.id) {
          const formData = new FormData();
          formData.append('file', rec.file);
          try {
            await fetch(`/api/breeders/me/official-recognitions/${createdRec.id}/upload-file`, {
              method: 'POST',
              credentials: 'include',
              body: formData
            });
          } catch (err) {
            console.warn('Failed to upload recognition file:', err);
          }
        }
      }
    }
  };

  // ── Register ───────────────────────────────────────────────────────────────
  const handleRegisterSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsError(false);
    setIsLoading(true);

    try {
      // 1. Create the account (always as a regular user / client)
      await registerUser(registerForm);

      if (userType === 'breeder') {
        // 2. Auto-login so the session cookie is available for the apply call
        const loginSuccess = await loginUser({
          identifier: registerForm.email,
          password: registerForm.password
        });

        if (!loginSuccess) {
          // Account created but auto-login failed; send to login tab
          setMessage('Conta criada! Faça login para completar a candidatura de criador.');
          setMode('login');
          setLoginForm((prev) => ({ ...prev, identifier: registerForm.email }));
          return;
        }

        // 3. Submit the breeder application (user is still a client until approved)
        await submitBreederApplication();

        // 4. Navigate home with a success notice
        navigate('/', {
          state: {
            successMessage:
              'Conta criada e candidatura de criador submetida! Será notificado quando for aprovado.'
          }
        });
      } else {
        // Regular client registration — just go to login tab
        setMessage('Conta criada com sucesso! Por favor, faça login.');
        setMode('login');
        setLoginForm((prev) => ({ ...prev, identifier: registerForm.email }));
      }
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'Falha ao criar conta');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLoginSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setIsError(false);
    setIsLoading(true);

    try {
      const loginSuccess = await loginUser(loginForm);
      if (!loginSuccess) throw new Error('Falha no login');
      navigate('/');
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'E-mail ou password incorretos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuthData();
    navigate('/auth');
  };

  // ── Already authenticated ──────────────────────────────────────────────────
  if (isAuthenticated()) {
    return (
      <>
        <main className="auth-main" style={{ minHeight: '100vh' }}>
          <section className="auth-container" style={{ maxWidth: '600px' }}>
            <div className="auth-header">
              <h1>WannaPet</h1>
            </div>
            <div className="auth-card" style={{ textAlign: 'center' }}>
              <h2 style={{ color: '#025e47', marginBottom: '1rem' }}>Sessão Iniciada</h2>
              <p style={{ marginBottom: '2rem' }}>Tem atualmente a sessão iniciada na WannaPet.</p>
              <button
                className="auth-submit-btn"
                onClick={() => navigate('/')}
                style={{ marginBottom: '1rem' }}
              >
                Ir para Página Inicial
              </button>
              <button
                className="auth-submit-btn"
                onClick={handleLogout}
                style={{ backgroundColor: '#dc3545' }}
              >
                Terminar Sessão
              </button>
            </div>
          </section>
        </main>
      </>
    );
  }

  // ── Page ───────────────────────────────────────────────────────────────────
  return (
    <main className="auth-main">
      <section className="auth-container">
        <div className="auth-header">
          <h1>WannaPet</h1>
          <p>{mode === 'login' ? 'Entrar' : 'Criar Conta'}</p>
        </div>

        <div className="auth-card">
          <div className="auth-tabs">
            <button
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => { setMode('login'); setMessage(''); }}
              type="button"
            >
              Entrar
            </button>
            <button
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => { setMode('register'); setMessage(''); }}
              type="button"
            >
              Registar
            </button>
          </div>

          {/* ── LOGIN ──────────────────────────────────────────────────────── */}
          {mode === 'login' ? (
            <form className="auth-form auth-form-full" onSubmit={handleLoginSubmit}>
              <label>
                Email *
                <input
                  type="email"
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm((prev) => ({ ...prev, identifier: e.target.value }))}
                  required
                />
              </label>
              <label>
                Password *
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
              </label>

              <button className="auth-submit-btn" type="submit" disabled={isLoading}>
                {isLoading ? 'A entrar...' : 'Entrar'}
              </button>

              {message && (
                <div className={`auth-message ${isError ? 'error-message' : ''}`}>{message}</div>
              )}
            </form>

          ) : (
          /* ── REGISTER ────────────────────────────────────────────────────── */
            <form className="auth-form" onSubmit={handleRegisterSubmit}>

              {/* Role selector */}
              <div className="auth-form-full auth-role-tabs">
                <button
                  className={`role-tab ${userType === 'client' ? 'active' : ''}`}
                  onClick={() => { setUserType('client'); setMessage(''); }}
                  type="button"
                >
                  Cliente
                </button>
                <button
                  className={`role-tab ${userType === 'breeder' ? 'active' : ''}`}
                  onClick={() => { setUserType('breeder'); setMessage(''); }}
                  type="button"
                >
                  Criador
                </button>
              </div>

              {/* ── Account fields (shared) ── */}
              <div className="auth-form-grid">
                <label>
                  Nome Completo *
                  <input
                    type="text"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  Email *
                  <input
                    type="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  Telefone *
                  <input
                    type="text"
                    value={registerForm.phone_number}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, phone_number: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  NIF *
                  <input type="text" required />
                </label>
                <label>
                  Password *
                  <input
                    type="password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  Confirmar Password *
                  <input type="password" required />
                </label>
              </div>

              {/* ── Breeder application fields ── */}
              {userType === 'breeder' && (
                <div className="auth-breeder-section">
                  <div className="auth-breeder-section-header">
                    <h3>Candidatura de Criador</h3>
                    <p>
                      A sua conta será criada como cliente enquanto a candidatura está a ser revista.
                      Após aprovação, o seu perfil de criador ficará ativo.
                    </p>
                  </div>

                  {/* Social / contact */}
                  <div className="auth-breeder-subsection-title">Contactos e Redes Sociais</div>
                  <div className="auth-form-grid">
                    <label>
                      Website (opcional)
                      <input
                        type="url"
                        name="website"
                        value={breederForm.website}
                        onChange={handleBreederChange}
                        placeholder="https://..."
                      />
                    </label>
                    <label>
                      Instagram (opcional)
                      <input
                        type="text"
                        name="instagram"
                        value={breederForm.instagram}
                        onChange={handleBreederChange}
                        placeholder="@username"
                      />
                    </label>
                    <label>
                      Facebook (opcional)
                      <input
                        type="text"
                        name="facebook"
                        value={breederForm.facebook}
                        onChange={handleBreederChange}
                        placeholder="facebook.com/..."
                      />
                    </label>
                    <label>
                      WhatsApp (opcional)
                      <input
                        type="text"
                        name="whatsapp"
                        value={breederForm.whatsapp}
                        onChange={handleBreederChange}
                        placeholder="+351 9xx xxx xxx"
                      />
                    </label>
                    <label className="auth-form-full">
                      Experiência / Descrição de Criador
                      <textarea
                        name="description"
                        rows={4}
                        value={breederForm.description}
                        onChange={handleBreederChange}
                        placeholder="Descreva a sua experiência como criador..."
                      />
                    </label>
                  </div>

                  {/* Address */}
                  <div className="auth-breeder-subsection-title">Morada</div>
                  <div className="auth-form-grid">
                    <label className="auth-form-full">
                      Rua *
                      <input
                        type="text"
                        name="street"
                        value={breederForm.street}
                        onChange={handleBreederChange}
                        required={userType === 'breeder'}
                      />
                    </label>
                    <label>
                      Cidade *
                      <input
                        type="text"
                        name="city"
                        value={breederForm.city}
                        onChange={handleBreederChange}
                        required={userType === 'breeder'}
                      />
                    </label>
                    <label>
                      Código Postal *
                      <input
                        type="text"
                        name="postalCode"
                        value={breederForm.postalCode}
                        onChange={handleBreederChange}
                        placeholder="0000-000"
                        required={userType === 'breeder'}
                      />
                    </label>
                    <label>
                      Distrito *
                      <input
                        type="text"
                        name="district"
                        value={breederForm.district}
                        onChange={handleBreederChange}
                        required={userType === 'breeder'}
                      />
                    </label>
                  </div>

                  {/* Certificates / Recognitions */}
                  <div className="auth-breeder-subsection-title">Certificados e Reconhecimentos (opcional)</div>
                  <div className="auth-cert-box">
                    <div className="auth-form-grid">
                      <label>
                        Título do Certificado
                        <input
                          type="text"
                          value={recTitle}
                          onChange={e => setRecTitle(e.target.value)}
                          placeholder="ex: Certificação FCI"
                        />
                      </label>
                      <label>
                        Descrição (opcional)
                        <input
                          type="text"
                          value={recDescription}
                          onChange={e => setRecDescription(e.target.value)}
                          placeholder="Organização, data..."
                        />
                      </label>
                      <label className="auth-form-full">
                        Ficheiro (PDF, DOC, JPG, PNG)
                        <input
                          type="file"
                          className="auth-file-input"
                          accept=".pdf,.doc,.jpg,.jpeg,.png"
                          onChange={handleRecFileChange}
                        />
                        {recFile && <span className="auth-file-selected"><IconCheck size={14} /> {recFile.name}</span>}
                      </label>
                    </div>
                    <button type="button" className="auth-add-cert-btn" onClick={handleAddRecognition} disabled={!recTitle.trim()}>
                      <IconPlus size={16} /> Adicionar Certificado
                    </button>

                    {recognitions.length > 0 && (
                      <div className="auth-cert-list">
                        {recognitions.map((rec, idx) => (
                          <div key={idx} className="auth-cert-item">
                            <div className="auth-cert-item-content">
                              <strong><IconScroll size={14} color="#00a279" /> {rec.title}</strong>
                              {rec.description && <span>{rec.description}</span>}
                              {rec.file && <span className="auth-cert-file"><IconAttach size={12} /> {rec.file.name}</span>}
                            </div>
                            <button type="button" className="auth-cert-remove" onClick={() => handleRemoveRecognition(idx)}>
                              <IconClose size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Continente discount */}
              <div className="auth-consent-section">
                <h3 style={{ color: '#025e47', marginBottom: '1rem', fontSize: '1rem' }}>
                  Descontos Especiais
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#555', marginBottom: '1rem', lineHeight: '1.4' }}>
                  Associe o seu Cartão Continente e beneficie de descontos exclusivos em produtos para o seu
                  animal de estimação!
                </p>
                <label className="auth-checkbox-label" style={{ marginBottom: 0 }}>
                  <input
                    type="checkbox"
                    checked={acceptContinent}
                    onChange={(e) => setAcceptContinent(e.target.checked)}
                  />
                  <span>Quero associar o meu Cartão Continente</span>
                </label>
              </div>

              {/* Legal consent */}
              <label className="auth-checkbox-label auth-form-full">
                <input
                  type="checkbox"
                  checked={acceptPublicInfo}
                  onChange={(e) => setAcceptPublicInfo(e.target.checked)}
                  required
                />
                <span>
                  A WannaPet é uma plataforma que pretende conectar a comunidade dos criadores portugueses e
                  potenciais donos que pretendem adquirir um animal de forma segura, apoiada pela Zu. No
                  entanto, a Zu e a WannaPet encontram-se isentas de qualquer tipo de responsabilidade legal
                  pelas trocas comerciais estabelecidas entre os indivíduos fora desta plataforma, mantendo em
                  mente a Legislação Portuguesa, Lei n.º 95/2017, Artigo 57 *
                </span>
              </label>

              <button
                className="auth-submit-btn"
                type="submit"
                disabled={isLoading || !acceptPublicInfo}
              >
                {isLoading
                  ? (userType === 'breeder' ? 'A criar e a candidatar...' : 'A criar...')
                  : (userType === 'breeder' ? 'Criar Conta e Candidatar' : 'Criar Conta')}
              </button>

              {message && (
                <div className={`auth-message ${isError ? 'error-message' : ''}`}>{message}</div>
              )}
            </form>
          )}
        </div>
      </section>
    </main>
  );
};

export default AuthPage;
