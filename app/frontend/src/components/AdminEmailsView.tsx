import React, { useEffect, useState } from "react";
import "./AdminEmailsView.css";

const API = "/api";

const defaultHtmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WannaPet - Notificação</title>
    <style>
        /* Reset styles */
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
        table { border-collapse: collapse !important; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; }
        
        /* Mobile styles */
        @media screen and (max-width: 600px) {
            .email-container { width: 100% !important; margin: auto !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f4; font-family: Arial, sans-serif;">
    <center style="width: 100%; background-color: #f4f4f4;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f4f4f4;">
            <tr>
                <td align="center">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" class="email-container" style="background-color: #ffffff; margin: auto;">
                        <!-- Header -->
                        <tr>
                            <td align="center" style="padding: 20px 0; background-color: #4CAF50;">
                                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">WannaPet</h1>
                            </td>
                        </tr>
                        
                        <!-- Hero Image (Optional) -->
                        <tr>
                            <td align="center" style="padding: 20px;">
                                <img src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Pets running" border="0" style="width: 100%; max-width: 560px; height: auto; border-radius: 8px; display: block;">
                            </td>
                        </tr>
                        
                        <!-- Main Body -->
                        <tr>
                            <td style="padding: 0 30px 20px 30px; color: #333333; line-height: 1.6; font-size: 16px;">
                                <h2 style="color: #333333; font-size: 22px; margin-top: 0;">Olá! Temos novidades para partilhar.</h2>
                                <p style="margin: 0 0 15px 0;">Esta é uma mensagem importante da equipa <strong>WannaPet</strong>.</p>
                                <p style="margin: 0 0 25px 0;">(Substitua este texto com o conteúdo da sua mensagem. Pode adicionar links, mais imagens ou o que for necessário para comunicar com a sua audiência.)</p>
                                
                                <!-- CTA Button -->
                                <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                                    <tr>
                                        <td align="center" style="border-radius: 6px; background-color: #4CAF50;">
                                            <a href="#" style="font-size: 16px; font-family: Arial, sans-serif; color: #ffffff; text-decoration: none; border-radius: 6px; padding: 14px 30px; border: 1px solid #4CAF50; display: inline-block; font-weight: bold;">Saber Mais</a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                        
                        <!-- Footer -->
                        <tr>
                            <td align="center" style="padding: 20px; background-color: #eeeeee; color: #777777; font-size: 12px; line-height: 1.5;">
                                <p style="margin: 0;">&copy; 2026 WannaPet. Todos os direitos reservados.</p>
                                <p style="margin: 10px 0;">Recebeu este e-mail porque está registado no nosso website.</p>
                                <p style="margin: 0;"><a href="#" style="color: #777777; text-decoration: underline;">Anular subscrição</a></p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </center>
</body>
</html>`;

interface User {
    id: number;
    name: string;
    email: string;
}

interface EmailHistory {
    id: number;
    subject: string;
    body: string;
    recipients: string[];
    is_html: boolean;
    scheduled_at: string | null;
    period: string;
    status: string;
    created_at: string;
}

const AdminEmailsView: React.FC = () => {
    const [activeTab, setActiveTab] = useState<"new" | "history">("new");
    const [users, setUsers] = useState<User[]>([]);
    const [history, setHistory] = useState<EmailHistory[]>([]);
    const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState(defaultHtmlTemplate);
    const [scheduledAt, setScheduledAt] = useState("");
    const [period, setPeriod] = useState("once");
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [showPreview, setShowPreview] = useState(false);

    useEffect(() => {
        if (activeTab === "new") fetchUsers();
        if (activeTab === "history") fetchHistory();
    }, [activeTab]);

    const fetchUsers = async () => {
        try {
            const res = await fetch(`${API}/admin/emails/users`);
            if (res.ok) {
                const data = await res.json();
                setUsers(data);
            }
        } catch (err) {
            console.error("Failed to fetch users for email list", err);
        }
    };

    const fetchHistory = async () => {
        try {
            const res = await fetch(`${API}/admin/emails/history`);
            if (res.ok) {
                const data = await res.json();
                setHistory(data);
            }
        } catch (err) {
            console.error("Failed to fetch email history", err);
        }
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedEmails(new Set(users.map(u => u.email)));
        } else {
            setSelectedEmails(new Set());
        }
    };

    const handleSelectUser = (email: string, checked: boolean) => {
        const newSet = new Set(selectedEmails);
        if (checked) newSet.add(email);
        else newSet.delete(email);
        setSelectedEmails(newSet);
    };

    const handleSend = async () => {
        if (selectedEmails.size === 0) {
            setToast({ message: "Selecione pelo menos um destinatário.", type: "error" });
            return;
        }
        if (!subject || !body) {
            setToast({ message: "Assunto e mensagem são obrigatórios.", type: "error" });
            return;
        }

        setLoading(true);
        try {
            const payload = {
                emails: Array.from(selectedEmails),
                subject,
                body,
                is_html: true,
                scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
                period
            };

            const res = await fetch(`${API}/admin/emails/schedule`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                const data = await res.json();
                setToast({ message: data.message || "E-mail agendado/enviado com sucesso!", type: "success" });
                setSubject("");
                setBody(defaultHtmlTemplate);
                setSelectedEmails(new Set());
                setScheduledAt("");
                setPeriod("once");
                if (activeTab === "history") fetchHistory();
            } else {
                setToast({ message: "Erro ao enviar e-mail.", type: "error" });
            }
        } catch (err) {
            setToast({ message: "Erro de conexão.", type: "error" });
        } finally {
            setLoading(false);
            setTimeout(() => setToast(null), 3000);
        }
    };

    return (
        <div className="admin-emails-view">
            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.message}
                </div>
            )}
            <div className="page-header" style={{ marginBottom: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                        <h2 style={{ margin: "0 0 4px 0", fontSize: "1.4rem" }}>Comunicações</h2>
                        <p style={{ margin: 0, fontSize: "0.85rem" }}>Envio de e-mails para utilizadores registados e histórico</p>
                    </div>
                    <div className="tabs">
                        <button 
                            className={`tab-btn ${activeTab === "new" ? "active" : ""}`}
                            onClick={() => setActiveTab("new")}
                        >
                            Nova Comunicação
                        </button>
                        <button 
                            className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
                            onClick={() => setActiveTab("history")}
                        >
                            Histórico
                        </button>
                    </div>
                </div>
            </div>

            {activeTab === "new" ? (
                <div className="emails-container">
                    <div className="emails-form">
                        <div className="form-group">
                            <label>Assunto</label>
                        <input
                            type="text"
                            placeholder="Ex: Novo cupão promocional"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <label style={{ margin: 0 }}>Mensagem (HTML compatível)</label>
                            <button
                                type="button"
                                className="tab-btn"
                                style={{ padding: "4px 8px", fontSize: "0.85rem", height: "auto" }}
                                onClick={() => setShowPreview(!showPreview)}
                            >
                                {showPreview ? "Editar" : "Pré-visualizar"}
                            </button>
                        </div>
                        {showPreview ? (
                            <iframe
                                className="email-preview-box"
                                title="Pré-visualização do e-mail"
                                style={{ border: "1px solid #4b5563", borderRadius: "8px", minHeight: "450px", backgroundColor: "#fff", width: "100%" }}
                                sandbox=""
                                srcDoc={body || "<p style='color: #6b7280; font-style: italic;'>Nenhum conteúdo para pré-visualizar.</p>"}
                            />
                        ) : (
                            <textarea
                                placeholder="Pode escrever código HTML aqui (ex: <h1>Olá!</h1>...)"
                                rows={20}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                            />
                        )}
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Data/Hora de Envio (Opcional)</label>
                            <input
                                type="datetime-local"
                                value={scheduledAt}
                                onChange={(e) => setScheduledAt(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label>Repetição</label>
                            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                                <option value="once">Uma vez</option>
                                <option value="daily">Diariamente</option>
                                <option value="weekly">Semanalmente</option>
                                <option value="monthly">Mensalmente</option>
                            </select>
                        </div>
                    </div>

                    <button
                        className="btn primary"
                        disabled={loading}
                        onClick={handleSend}
                    >
                        {loading ? "A processar..." : "Agendar / Enviar"}
                    </button>
                </div>

                <div className="emails-sidebar">
                    <div className="users-list-header">
                        <h3>Destinatários ({selectedEmails.size})</h3>
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={users.length > 0 && selectedEmails.size === users.length}
                                onChange={handleSelectAll}
                            />
                            Selecionar Todos
                        </label>
                    </div>
                    <div className="users-list">
                        {users.map(u => (
                            <label key={u.id} className="user-item">
                                <input
                                    type="checkbox"
                                    checked={selectedEmails.has(u.email)}
                                    onChange={(e) => handleSelectUser(u.email, e.target.checked)}
                                />
                                <div className="user-info">
                                    <span className="user-name">{u.name}</span>
                                    <span className="user-email">{u.email}</span>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>
            </div>
            ) : (
                <div className="emails-history-container">
                    {history.length === 0 ? (
                        <p style={{ textAlign: 'center', color: '#6b7280' }}>Não há histórico de emails.</p>
                    ) : (
                        <table className="applications-table">
                            <thead>
                                <tr>
                                    <th>Assunto</th>
                                    <th>Destinatários</th>
                                    <th>Repetição</th>
                                    <th>Agendado Para</th>
                                    <th>Status</th>
                                    <th>Criado Em</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map(item => (
                                    <tr key={item.id}>
                                        <td style={{ color: '#fff'}}>{item.subject}</td>
                                        <td style={{ color: '#fff'}}>{item.recipients.length} utilizador(es)</td>
                                        <td style={{ color: '#fff'}}>{item.period}</td>
                                        <td style={{ color: '#fff'}}>{item.scheduled_at ? new Date(item.scheduled_at).toLocaleString() : "Imediato"}</td>
                                        <td>
                                            <span className={`status-badge ${item.status === 'SENT' ? 'approved' : 'pending'}`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td style={{ color: '#fff'}}>{new Date(item.created_at).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
};

export default AdminEmailsView;
