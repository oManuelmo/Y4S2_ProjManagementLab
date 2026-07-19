import React from 'react';
import { IconStar, IconClipboard, IconHome, IconHeart, IconShield, IconCheck } from '../components/Icons';
import './CertifiedBadgeInfo.css';

const CertifiedBadgeInfo: React.FC = () => {
    return (
        <div className="certified-badge-container">
            <div className="badge-header">
                <div className="badge-icon"><IconStar size={48} color="#00a279" /></div>
                <h1>Certified Breeder Badge</h1>
                <p className="badge-subtitle">O selo de qualidade e confiança</p>
            </div>

            <div className="badge-content">
                <section className="info-section">
                    <h2>O que significa ser um criador certificado?</h2>
                    <p>
                        O selo "Certified Breeder" é concedido a criadores que atendem aos mais 
                        altos padrões de ética, qualidade e cuidado com os animais. Este selo 
                        garante que o criador segue práticas responsáveis e transparentes.
                    </p>
                </section>

                <section className="requirements-section">
                    <h2>Requisitos para certificação</h2>
                    <div className="requirements-grid">
                        <div className="requirement-card">
                            <div className="requirement-icon"><IconClipboard size={32} color="#00a279" /></div>
                            <h3>Documentação Completa</h3>
                            <p>Registros veterinários, pedigree e licenças atualizadas</p>
                        </div>
                        <div className="requirement-card">
                            <div className="requirement-icon"><IconHome size={32} color="#00a279" /></div>
                            <h3>Instalações Adequadas</h3>
                            <p>Ambiente limpo, espaçoso e adequado para os animais</p>
                        </div>
                        <div className="requirement-card">
                            <div className="requirement-icon"><IconHeart size={32} color="#00a279" /></div>
                            <h3>Cuidados Veterinários</h3>
                            <p>Acompanhamento médico regular e vacinação em dia</p>
                        </div>
                        <div className="requirement-card">
                            <div className="requirement-icon"><IconShield size={32} color="#00a279" /></div>
                            <h3>Transparência</h3>
                            <p>Informações claras sobre linhagem e condições</p>
                        </div>
                    </div>
                </section>

                <section className="benefits-section">
                    <h2>Benefícios do selo certificado</h2>
                    <ul className="benefits-list">
                        <li><IconCheck size={14} color="#059669" /> Maior visibilidade na plataforma</li>
                        <li><IconCheck size={14} color="#059669" /> Selo de confiança exibido no perfil</li>
                        <li><IconCheck size={14} color="#059669" /> Prioridade em buscas e recomendações</li>
                        <li><IconCheck size={14} color="#059669" /> Acesso a eventos exclusivos</li>
                        <li><IconCheck size={14} color="#059669" /> Suporte prioritário</li>
                    </ul>
                </section>

                <section className="score-section">
                    <h2>Sistema de pontuação</h2>
                    <div className="score-explanation">
                        <div className="score-bar">
                            <div className="score-fill" style={{ width: '100%' }}></div>
                        </div>
                        <p>A pontuação é calculada baseada em:</p>
                        <ul>
                            <li>Número de adoções bem-sucedidas (40%)</li>
                            <li>Avaliações de adotantes (30%)</li>
                            <li>Tempo de atividade na plataforma (20%)</li>
                            <li>Completude do perfil (10%)</li>
                        </ul>
                    </div>
                </section>

                <section className="trust-section">
                    <h2>Por que confiar em criadores certificados?</h2>
                    <div className="trust-stats">
                        <div className="stat">
                            <span className="stat-number">98%</span>
                            <span className="stat-label">de adoções bem-sucedidas</span>
                        </div>
                        <div className="stat">
                            <span className="stat-number">500+</span>
                            <span className="stat-label">criadores certificados</span>
                        </div>
                        <div className="stat">
                            <span className="stat-number">1000+</span>
                            <span className="stat-label">animais adotados</span>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default CertifiedBadgeInfo;