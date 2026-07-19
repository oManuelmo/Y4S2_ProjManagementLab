import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { IconEye, IconShield, IconSettings } from '../components/Icons';
import './PrivacyNoticePage.css';

const PrivacyNoticePage: React.FC = () => {
    return (
        <div className="privacy-wrapper">
            <Header currentPage="privacy" />
            <main className="privacy-main">
                <section className="privacy-card">
                    <h1 className="privacy-title">Informação Pública e Privacidade</h1>
                    <p className="privacy-intro">
                        Ao criar conta ou submeter candidatura de criador, os dados que partilha podem ser apresentados publicamente no WannaPet. Acreditamos na transparência e na segurança dos seus dados.
                    </p>

                    <div className="privacy-section">
                        <h2><IconEye size={20} color="#00a279" /> O que pode ficar público</h2>
                        <ul>
                            <li>Nome, contacto e localização (quando aplicável).</li>
                            <li>Descrição do criador e links (website, redes sociais, WhatsApp).</li>
                            <li>Informação das ninhadas e anúncios associados.</li>
                        </ul>
                    </div>

                    <div className="privacy-section">
                        <h2><IconShield size={20} color="#00a279" /> O que não partilhamos</h2>
                        <ul>
                            <li>Palavra-passe e credenciais de acesso.</li>
                            <li>Dados técnicos internos e informação de pagamento.</li>
                            <li>Conversas privadas entre adotantes e criadores.</li>
                        </ul>
                    </div>

                    <div className="privacy-section">
                        <h2><IconSettings size={20} color="#00a279" /> Controlar os seus dados</h2>
                        <p>
                            Pode editar ou remover informação no seu perfil a qualquer momento através das definições de conta. Se tiver dúvidas ou necessitar de assistência, entre em contacto com a equipa WannaPet.
                        </p>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
};

export default PrivacyNoticePage;