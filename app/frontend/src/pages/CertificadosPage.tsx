import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { isAuthenticated } from "../auth";
import { useNavigate } from "react-router-dom";
import { IconPlus, IconScroll, IconCheck, IconClose, IconUpload, IconDownload, IconCalendar } from '../components/Icons';
import "./CertificadosPage.css";

export default function CertificadosPage() {
  const navigate = useNavigate();
  const [certificados, setCertificados] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [certTitle, setCertTitle] = useState('');
  const [certDescription, setCertDescription] = useState('');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/auth');
      return;
    }
    loadCertificados();
  }, [navigate]);

  const loadCertificados = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await fetch('/api/breeders/me/official-recognitions', { credentials: 'include' });
      if (!resp.ok) throw new Error('Falha ao carregar certificados');
      const data = await resp.json();
      setCertificados(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar certificados');
    } finally {
      setLoading(false);
    }
  };

  // ── Add certificate handlers ──────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowed = ['application/pdf', 'application/msword', 'image/jpeg', 'image/png'];
      if (!allowed.includes(file.type)) {
        setSubmitMessage({ text: 'Tipo de ficheiro não permitido. Utilize PDF, DOC, JPG ou PNG.', type: 'error' });
        return;
      }
      setCertFile(file);
    }
  };

  const handleSubmitCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim()) return;

    setSubmitting(true);
    setSubmitMessage(null);

    try {
      const resp = await fetch('/api/breeders/me/official-recognitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ title: certTitle, description: certDescription || undefined })
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.detail || 'Falha ao criar certificado');
      }

      const created = await resp.json();

      if (certFile && created.id) {
        const formData = new FormData();
        formData.append('file', certFile);
        const uploadResp = await fetch(`/api/breeders/me/official-recognitions/${created.id}/upload-file`, {
          method: 'POST',
          credentials: 'include',
          body: formData
        });
        if (!uploadResp.ok) {
          console.warn('File upload failed but certificate was created');
        }
      }

      setCertTitle('');
      setCertDescription('');
      setCertFile(null);
      setShowForm(false);
      setSubmitMessage({ text: 'Certificado adicionado com sucesso!', type: 'success' });
      setTimeout(() => setSubmitMessage(null), 4000);
      loadCertificados();
    } catch (err) {
      setSubmitMessage({ text: err instanceof Error ? err.message : 'Erro ao criar certificado', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-wrapper">
      <Header currentPage="certificados" />
      <main className="cp-main">

        {/* Title row with button */}
        <div className="cp-title-row">
          <h1 className="cp-page-title">Certificados</h1>
          {!showForm && (
            <button className="cp-add-btn" onClick={() => setShowForm(true)}>
              <IconPlus size={16} /> Adicionar
            </button>
          )}
        </div>

        {loading && <p className="cp-loading">Carregando...</p>}
        {error && <p className="cp-error">{error}</p>}

        {submitMessage && (
          <div className={`cp-submit-message ${submitMessage.type}`}>{submitMessage.text}</div>
        )}

        {/* ── Add Certificate Form ── */}
        {showForm && (
          <div className="cp-add-form-card">
            <div className="cp-add-form-header">
              <h2><IconScroll size={20} color="#025e47" /> Novo Certificado</h2>
              <button className="cp-add-form-close" onClick={() => { setShowForm(false); setSubmitMessage(null); }}>
                <IconClose size={18} />
              </button>
            </div>
            <form className="cp-add-form" onSubmit={handleSubmitCertificate}>
              <div className="cp-add-form-grid">
                <div className="cp-add-form-group">
                  <label htmlFor="cert-title">Título *</label>
                  <input
                    id="cert-title"
                    type="text"
                    value={certTitle}
                    onChange={e => setCertTitle(e.target.value)}
                    placeholder="ex: Certificação FCI, Prémio ZU..."
                    required
                    disabled={submitting}
                  />
                </div>
                <div className="cp-add-form-group">
                  <label htmlFor="cert-desc">Descrição (opcional)</label>
                  <input
                    id="cert-desc"
                    type="text"
                    value={certDescription}
                    onChange={e => setCertDescription(e.target.value)}
                    placeholder="Organização emissora, número, data..."
                    disabled={submitting}
                  />
                </div>
                <div className="cp-add-form-group cp-add-form-full">
                  <label htmlFor="cert-file">Ficheiro do certificado (PDF, DOC, JPG, PNG)</label>
                  <input
                    id="cert-file"
                    type="file"
                    className="cp-file-input"
                    accept=".pdf,.doc,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    disabled={submitting}
                  />
                  {certFile && <span className="cp-file-selected"><IconCheck size={14} color="#059669" /> {certFile.name}</span>}
                </div>
              </div>
              <div className="cp-add-form-actions">
                <button type="submit" className="cp-submit-btn" disabled={submitting || !certTitle.trim()}>
                  <IconUpload size={16} /> {submitting ? 'A submeter...' : 'Submeter Certificado'}
                </button>
                <button type="button" className="cp-cancel-btn" onClick={() => setShowForm(false)} disabled={submitting}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Empty state ── */}
        {!loading && certificados.length === 0 && !showForm && (
          <div className="cp-empty">
            <IconScroll size={40} color="#d1d5db" />
            <p>Nenhum certificado carregado ainda.</p>
            <p className="cp-empty-hint">Clique em "Adicionar" para submeter o seu primeiro certificado.</p>
          </div>
        )}

        {/* ── Certificate list ── */}
        {!loading && certificados.length > 0 && (
          <div className="cp-cert-list">
            {certificados.map((cert) => (
              <div key={cert.id} className="cp-cert-card">
                <div className="cp-cert-icon-col">
                  <IconScroll size={20} color="#00a279" />
                </div>
                <div className="cp-cert-body">
                  <div className="cp-cert-title">{cert.title}</div>
                  {cert.description && (
                    <p className="cp-cert-desc">{cert.description}</p>
                  )}
                  <div className="cp-cert-meta">
                    <span className="cp-cert-date">
                      <IconCalendar size={12} />
                      {new Date(cert.created_at || Date.now()).toLocaleDateString('pt-PT', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    {cert.file_id && (
                      <a
                        className="cp-cert-download"
                        href={`/api/breeders/official-recognitions/${cert.id}/download-file`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <IconDownload size={13} /> Ver ficheiro
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
