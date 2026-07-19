import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import LittersPage from "./pages/LittersPage";
import MapPage from "./pages/MapPage";
import LitterDetailPage from "./pages/LitterDetailPage";
import BreederProfilePage from "./pages/BreederProfilePage";
import CertifiedBadgeInfo from "./pages/CertifiedBadgeInfo"; 
import MainPage from "./pages/MainPage";
import AdminDashboard from "./pages/AdminDashboard";
import BreederApplicationPage from "./pages/BreederApplicationPage";
import AuthPage from "./pages/AuthPage";
import UserProfilePage from "./pages/UserProfilePage";
import EditProfilePage from "./pages/EditProfilePage";
import FavoritesPage from "./pages/FavoritesPage";
import CriadoresCliente from "./pages/CriadoresCliente";
import BreederLittersPage from "./pages/BreederLittersPage";
import BreederLitterDetailPage from "./pages/BreederLitterDetailPage";
import BreederHistoryPage from "./pages/BreederHistoryPage";
import AnnounceLitterPage from "./pages/AnnounceLitterPage";
import OfficialRecognitionsPage from "./pages/OfficialRecognitionsPage";
import AdoptionsPage from "./pages/AdoptionsPage";
import BreederAdoptionRequestsPage from "./pages/BreederAdoptionRequestsPage";
import PrivacyNoticePage from "./pages/PrivacyNoticePage";
import CertificadosPage from "./pages/CertificadosPage";

const App: React.FC = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/litters" element={<LittersPage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/litter/:id" element={<LitterDetailPage />} />
                <Route path="/breeder/:id" element={<BreederProfilePage />} />
                <Route path="/main" element={<MainPage />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/apply-breeder" element={<BreederApplicationPage />} />
                <Route path="/criadores" element={<CriadoresCliente />} />
                <Route path="/certified-badge-info" element={<CertifiedBadgeInfo />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/profile/:id?" element={<UserProfilePage />} />
                <Route path="/profile/edit" element={<EditProfilePage />} />
                <Route path="/profile/recognitions" element={<OfficialRecognitionsPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/adoptions" element={<AdoptionsPage />} />
                <Route path="/breeder/me/litters" element={<BreederLittersPage />} />
                <Route path="/breeder/me/adoption-requests" element={<BreederAdoptionRequestsPage />} />
                <Route path="/breeder/litters/:id" element={<BreederLitterDetailPage />} />
                <Route path="/breeder/me/history" element={<BreederHistoryPage />} />
                <Route path="/breeder/me/certificados" element={<CertificadosPage />} />
                <Route path="/announce-litter" element={<AnnounceLitterPage />} />
                <Route path="/privacy" element={<PrivacyNoticePage />} />
            </Routes>
        </BrowserRouter>
    );
};

export default App;