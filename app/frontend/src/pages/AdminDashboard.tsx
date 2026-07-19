import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import WannaPetLogo from "../WannaPet.png";
import { getAuthData, clearAuthData } from "../auth";
import "./AdminDashboard.css";
import AdminEmailsView from "../components/AdminEmailsView";
import CouponsView from "../components/CouponsView";
import type { Coupon } from "../components/CouponsView";

// ─── Clean SVG Icons ─────────────────────────────────────
const Icon = ({ d, size = 18, color = "currentColor", strokeW = 1.8 }: { d: string; size?: number; color?: string; strokeW?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
    </svg>
);

const IconMulti = ({ paths, size = 18, color = "currentColor", strokeW = 1.8, viewBox = "0 0 24 24", fill = "none" }: { paths: string[]; size?: number; color?: string; strokeW?: number; viewBox?: string; fill?: string}) => (
    <svg width={size} height={size} viewBox={viewBox} fill={fill} stroke={color} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
);

// Sidebar & nav icons (Feather-style)
const Icons = {
    clipboard: <IconMulti paths={["M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2", "M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1z"]} />,
    users: <IconMulti paths={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"]} />,
    paw: <IconMulti paths={["M12 21c-1.5 0-3-1.5-3-3 0-2 3-5 3-5s3 3 3 5c0 1.5-1.5 3-3 3z", "M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M16 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M5 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M19 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"]} />,
    gift: <IconMulti paths={["M20 12v10H4V12", "M2 7h20v5H2z", "M12 22V7", "M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z", "M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"]} />,
    home: <IconMulti paths={["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"]} />,
    user: <IconMulti paths={["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"]} />,
    heart: <Icon d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />,
    pawprint: <IconMulti paths={["M12 21c-1.5 0-3-1.5-3-3 0-2 3-5 3-5s3 3 3 5c0 1.5-1.5 3-3 3z", "M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M16 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"]} />,
    logout: <IconMulti paths={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]} />,
    clock: <IconMulti paths={["M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z", "M12 6v6l4 2"]} />,
    search: <IconMulti paths={["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.35-4.35"]} />,
    edit: <IconMulti paths={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} />,
    check: <Icon d="M20 6L9 17l-5-5" />,
    x: <IconMulti paths={["M18 6L6 18", "M6 6l12 12"]} />,
    folder: <Icon d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
    inbox: <IconMulti paths={["M22 12h-6l-2 3H10l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"]} />,
    dollarSign: <IconMulti paths={["M12 1v22", "M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"]} />,
    barChart: <IconMulti paths={["M12 20V10", "M18 20V4", "M6 20v-4"]} />,
    tag: <IconMulti paths={["M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z", "M7 7h.01"]} />,
    trendingUp: <IconMulti paths={["M23 6l-9.5 9.5-5-5L1 18", "M17 6h6v6"]} />,
    shield: <Icon d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    pause: <IconMulti paths={["M6 4h4v16H6z", "M14 4h4v16h-4z"]} />,
    slash: <IconMulti paths={["M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z", "M4.93 4.93l14.14 14.14"]} />,
    chevronRight: <Icon d="M9 18l6-6-6-6" size={14} strokeW={2} />,
    grid: <IconMulti paths={["M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h7v7h-7z"]} />,
    // Category icons for benefits
    healthCross: <IconMulti paths={["M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z", "M12 8v8", "M8 12h8"]} size={16} />,
    discount: <IconMulti paths={["M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z", "M7 7h.01"]} size={16} />,
    bone: <IconMulti viewBox="0 0 122.88 122.87" fill="currentColor" paths={["M16.69,101.1l-0.22-0.02c-4.9-0.42-9.18-2.78-12.14-6.24c-2.97-3.48-4.63-8.07-4.27-12.97 c0-0.08,0.01-0.18,0.02-0.26c0.42-4.9,2.78-9.18,6.24-12.14c3.51-3,8.15-4.66,13.1-4.27l11.88,0.96 c11.62-11.62,23.23-23.24,34.85-34.86l-0.96-11.88c-0.38-4.96,1.27-9.6,4.27-13.1c3-3.5,7.33-5.87,12.27-6.25 c4.96-0.38,9.6,1.27,13.1,4.27c3.5,3,5.87,7.33,6.25,12.27l0.43,5.33l2.85-0.1l0-0.01h0.14c4.88-0.1,9.34,1.73,12.66,4.82 c3.36,3.14,5.53,7.55,5.7,12.51v0.09h0.01v0.14c0.12,4.88-1.73,9.34-4.82,12.66c-3.14,3.36-7.55,5.53-12.52,5.7l-15.46,0.58 C79.47,68.91,68.91,79.49,58.3,90.09l-0.58,15.46c-0.18,4.96-2.34,9.38-5.7,12.51c-3.36,3.13-7.92,4.98-12.88,4.81 c-4.96-0.18-9.38-2.34-12.51-5.7c-3.13-3.36-4.98-7.92-4.81-12.88l0.1-2.75L16.69,101.1L16.69,101.1L16.69,101.1z M36.61,68.09 L36.61,68.09l-2.53,2.53c-0.51,0.51-1.24,0.8-2.02,0.75l-13.05-1.05c-3.55-0.28-6.86,0.91-9.36,3.04c-2.5,2.14-4.19,5.23-4.47,8.77 c-0.28,3.53,0.9,6.85,3.03,9.36l0,0c2.12,2.47,5.18,4.15,8.68,4.46l7.88,0.63l0,0.01c1.37,0.1,2.42,1.27,2.37,2.65l-0.2,5.21 c-0.13,3.54,1.2,6.79,3.44,9.19c2.24,2.4,5.39,3.96,8.92,4.07c3.53,0.13,6.79-1.2,9.19-3.44c2.4-2.24,3.95-5.39,4.07-8.93 l0.62-16.29c-0.02-0.69,0.22-1.39,0.75-1.92l0.86-0.86C65.58,75.5,76.36,64.73,87.14,53.95l0.01,0.01 c0.44-0.44,1.05-0.72,1.73-0.75l16.47-0.62c3.53-0.13,6.7-1.67,8.92-4.07c2.21-2.36,3.51-5.54,3.44-9.01 c-0.01-0.09-0.01-0.19-0.01-0.28h0.01c-0.15-3.5-1.69-6.61-4.07-8.84c-2.36-2.19-5.54-3.51-9.01-3.44 c-0.09,0.01-0.19,0.01-0.28,0.01v-0.01l-5.02,0.2c-1.41,0.12-2.66-0.95-2.76-2.37l-0.63-7.78c-0.28-3.55-1.96-6.64-4.47-8.77 c-2.5-2.15-5.81-3.32-9.36-3.04c-3.55,0.28-6.64,1.96-8.77,4.47c-2.14,2.5-3.31,5.82-3.05,9.36l1.04,12.96 c0.09,0.76-0.15,1.54-0.74,2.11l0,0C59.28,45.42,47.95,56.76,36.61,68.09L36.61,68.09z"]}/>,
    toy: <IconMulti paths={["M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20", "M6 12h12", "M12 6v12",]}/>,
    megaphone: <IconMulti paths={["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"]} size={16} />,
    box: <IconMulti paths={["M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"]} size={16} />,
    settings: <IconMulti paths={["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"]} />,
    mail: <IconMulti paths={["M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z", "M22 6l-10 7L2 6"]} />,
};

const VIEW_LABELS: Record<ActiveView, string> = {
    overview: "Visão Geral",
    applications: "Candidaturas",
    breeders: "Criadores",
    litters: "Ninhadas",
    emails: "Emails",
    coupons: "Coupons",
    benefits: "Benefícios",
};

// Category icons as React nodes (SVG-based)
const CATEGORY_ICON_NODES: Record<string, React.ReactNode> = {
    health: Icons.healthCross,
    food: Icons.bone,
    toys: Icons.toy,
    marketing: Icons.megaphone,
};

// ─── Types ───────────────────────────────────────────────
interface DashboardStats {
    pending: number;
    in_review: number;
    needs_improvement: number;
    approved: number;
    rejected: number;
    total: number;
}

interface Application {
    id: number;
    breeder_id: number;
    admin_id: number;
    application_date: string | null;
    score: number | null;
    status: string | null;
    rejection_reason: Record<string, string> | null;
    decision_date: string | null;
    breeder_name: string;
    breeder_email: string | null;
    breeder_phone: string;
    breeder_photo: string | null;
    registered_date: string | null;
}

interface ApplicationDetail extends Application {
    description: string | null;
    website: string | null;
    address: {
        street: string;
        city: string;
        postal_code: string;
        district: string;
    } | null;
}

interface Breeder {
    id: number;
    description: string | null;
    website: string | null;
    name: string;
    email: string | null;
    phone_number: string;
    photo: string | null;
    registered_date: string | null;
    address: { street: string; city: string; postal_code: string; district: string } | null;
    certification_id: number;
    certification_status: string | null;
    certification_score: number | null;
    litter_count: number;
    completed_sales: number;
    total_animals: number;
    sales_percentage: number;
}

interface Litter {
    id: number;
    name: string;
    birth_date: string | null;
    number_of_puppies: number;
    number_adopted?: number;
    description: string;
    status: string | null;
    species_name: string;
    race_name: string;
    breeder_name: string;
}

interface BenefitAnalysis {
    total_cost: number;
    total_assignments: number;
    active_benefits_count: number;
    avg_cost_per_breeder: number;
    cost_by_category: { category: string; total_cost: number; count: number }[];
    cost_by_month: { month: string; total_cost: number; count: number }[];
}

interface BreederBenefitDetail {
    id: number;
    benefit_name: string;
    benefit_cost: number;
    benefit_category: string;
    granted_date: string;
    notes: string | null;
}

interface BreederBenefitSummary {
    breeder_id: number;
    breeder_name: string;
    certification_status: string | null;
    total_benefits_count: number;
    total_cost: number;
    benefits: BreederBenefitDetail[];
}

type FilterStatus = "ALL" | "APPLICANT" | "IN_REVIEW" | "NEEDS_IMPROVEMENT" | "APPROVED" | "REJECTED";
type ActiveView = "overview" | "applications" | "breeders" | "litters" | "emails" | "coupons" | "benefits";

interface OverviewData {
    total_breeders: number;
    active_litters: number;
    approved_certifications: number;
    pending_count: number;
    // Platform KPIs
    total_tutors: number;
    tutors_with_purchase: number;
    total_coupons_given: number;
    total_coupons_redeemed: number;
    completed_sales: number;
    total_animals: number;
    sales_percentage: number;
    pending_breeders: {
        cert_id: number;
        name: string;
        email: string;
        description: string | null;
        application_date: string | null;
        status: string;
    }[];
    recent_certifications: {
        cert_id: number;
        name: string;
        description: string | null;
        status: string;
        decision_date: string | null;
        score: number | null;
    }[];
    monthly_activity: {
        month: string;
        count: number;
    }[];
}

const STATUS_LABELS: Record<string, string> = {
    APPLICANT: "Pendente",
    IN_REVIEW: "Em Análise",
    NEEDS_IMPROVEMENT: "Em Correção",
    APPROVED: "Aprovado",
    REJECTED: "Rejeitado",
};

const STATUS_CSS: Record<string, string> = {
    APPLICANT: "applicant",
    IN_REVIEW: "in-review",
    NEEDS_IMPROVEMENT: "needs-improvement",
    APPROVED: "approved",
    REJECTED: "rejected",
};

// ─── Constants ───────────────────────────────────────────
// Use relative /api path so nginx proxies correctly in Docker
const API = "/api";

const REJECTION_FIELDS = [
    { key: "description", label: "Descrição" },
    { key: "website", label: "Website" },
    { key: "breeder_name", label: "Nome" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Número de Telefone" },
    { key: "address", label: "Morada" },
    { key: "other", label: "Outro/Geral" },
];



// ─── Helpers ─────────────────────────────────────────────
const formatDate = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-GB", { // TODO: Change for PT
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const initials = (name: string) =>
    name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

// ─── Component ───────────────────────────────────────────
const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const auth = getAuthData();
    const adminId = auth?.id;
    const adminName = auth?.name ?? "Admin";
    const adminMenuRef = useRef<HTMLDivElement | null>(null);
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);

    // ── Admin-only guard ─────────────────────────────────
    useEffect(() => {
        if (!auth || auth.user_kind !== "admin") {
            navigate("/auth", { replace: true });
        }
    }, [auth, navigate]);

    // If not admin, render nothing while redirecting
    if (!auth || auth.user_kind !== "admin") {
        return null;
    }

    // ── State ────────────────────────────────────────────
    const [activeView, setActiveView] = useState<ActiveView>("overview");
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [applications, setApplications] = useState<Application[]>([]);
    const [breeders, setBreeders] = useState<Breeder[]>([]);
    const [litters, setLitters] = useState<Litter[]>([]);
    const [filter, setFilter] = useState<FilterStatus>("ALL");
    const [loading, setLoading] = useState(true);
    const [selectedApp, setSelectedApp] = useState<ApplicationDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // Rejection modal
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [rejectionComments, setRejectionComments] = useState<Record<string, string>>({});

    // Approve modal
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [approveScore, setApproveScore] = useState<string>("");

    // Coupons Modal
    const [showCouponsModal, setShowCouponsModal] = useState(false);
    const [selectedBreederId, setSelectedBreederId] = useState<number | null>(null);
    // Needs Improvement modal
    const [showImprovementModal, setShowImprovementModal] = useState(false);
    const [improvementComments, setImprovementComments] = useState<Record<string, string>>({});

    // Suspend modal (APPROVED → APPLICANT)
    const [showSuspendModal, setShowSuspendModal] = useState(false);
    const [suspendReason, setSuspendReason] = useState<string>("");

    // Revoke modal (APPROVED → REJECTED)
    const [showRevokeModal, setShowRevokeModal] = useState(false);
    const [revokeComments, setRevokeComments] = useState<Record<string, string>>({});

    // Breeder actions (from breeders table)
    const [breederActionTarget, setBreederActionTarget] = useState<Breeder | null>(null);
    const [breederActionMenu, setBreederActionMenu] = useState<number | null>(null);

    // Toast
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

    // Benefits
    const [benefitsAnalysis, setBenefitsAnalysis] = useState<BenefitAnalysis | null>(null);
    const [breedersBenefits, setBreedersBenefits] = useState<BreederBenefitSummary[]>([]);
    const [expandedBreeder, setExpandedBreeder] = useState<number | null>(null);
    const [benefitsLoading, setBenefitsLoading] = useState(false);

    // Overview
    const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
    const [overviewLoading, setOverviewLoading] = useState(false);

    // ── Data Fetching ────────────────────────────────────
    const fetchStats = useCallback(async () => {
        try {
            const res = await fetch(`${API}/admin/dashboard/stats`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error("Failed to fetch stats", err);
        }
    }, []);

    const fetchApplications = useCallback(async () => {
        setLoading(true);
        try {
            const url =
                filter === "ALL"
                    ? `${API}/admin/applications`
                    : `${API}/admin/applications?status=${filter}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setApplications(data);
        } catch (err) {
            console.error("Failed to fetch applications", err);
        } finally {
            setLoading(false);
        }
    }, [filter]);

    const fetchBreeders = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/admin/breeders`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setBreeders(data);
        } catch (err) {
            console.error("Failed to fetch breeders", err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchLitters = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/admin/litters`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setLitters(data);
        } catch (err) {
            console.error("Failed to fetch litters", err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchBenefits = useCallback(async () => {
        setBenefitsLoading(true);
        try {
            const [analysisRes, breedersRes] = await Promise.all([
                fetch(`${API}/admin/benefits/analysis`),
                fetch(`${API}/admin/benefits/breeders`),
            ]);
            if (!analysisRes.ok) throw new Error(`HTTP ${analysisRes.status}`);
            if (!breedersRes.ok) throw new Error(`HTTP ${breedersRes.status}`);
            const analysisData = await analysisRes.json();
            const breedersData = await breedersRes.json();
            setBenefitsAnalysis(analysisData);
            setBreedersBenefits(breedersData);
        } catch (err) {
            console.error("Failed to fetch benefits", err);
        } finally {
            setBenefitsLoading(false);
        }
    }, []);

    // Close admin menu on outside click
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) {
                setAdminMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    const fetchOverview = useCallback(async () => {
        setOverviewLoading(true);
        try {
            const res = await fetch(`${API}/admin/overview`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setOverviewData(data);
        } catch (err) {
            console.error("Failed to fetch overview", err);
        } finally {
            setOverviewLoading(false);
        }
    }, []);

    useEffect(() => {
        if (activeView === "overview") fetchOverview();
        else if (activeView === "applications") fetchApplications();
        else if (activeView === "breeders") fetchBreeders();
        else if (activeView === "litters") fetchLitters();
        else if (activeView === "benefits") fetchBenefits();
    }, [activeView, fetchOverview, fetchApplications, fetchBreeders, fetchLitters, fetchBenefits]);

    // ── Detail Drawer ────────────────────────────────────
    const openDetail = async (appId: number) => {
        setDetailLoading(true);
        setSelectedApp(null);
        try {
            const res = await fetch(`${API}/admin/applications/${appId}`);
            const data: ApplicationDetail = await res.json();
            setSelectedApp(data);
        } catch (err) {
            console.error("Failed to fetch detail", err);
            showToast("Falha ao carregar detalhes de candidaturas", "error");
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetail = () => {
        setSelectedApp(null);
        setDetailLoading(false);
    };

    // ── Toast ────────────────────────────────────────────
    const showToast = (message: string, type: "success" | "error") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    };

    // ── Start Review (APPLICANT → IN_REVIEW) ─────────────
    const confirmStartReview = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/start-review`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ admin_id: adminId }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`${selectedApp.breeder_name} movido para análise`, "success");
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao iniciar análise", "error");
        }
    };

    // ── Approve (IN_REVIEW | NEEDS_IMPROVEMENT → APPROVED) ──
    const handleApprove = () => {
        setApproveScore("");
        setShowApproveModal(true);
    };

    const confirmApprove = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/approve`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    score: approveScore ? parseInt(approveScore) : null,
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`${selectedApp.breeder_name} aprovado com sucesso!`, "success");
            setShowApproveModal(false);
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao aprovar candidatura", "error");
        }
    };

    // ── Needs Improvement (IN_REVIEW | NEEDS_IMPROVEMENT → NEEDS_IMPROVEMENT) ──
    const handleNeedsImprovement = () => {
        setImprovementComments({});
        setShowImprovementModal(true);
    };

    const confirmNeedsImprovement = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        const nonEmpty = Object.fromEntries(
            Object.entries(improvementComments).filter(([, v]) => v.trim() !== "")
        );
        if (Object.keys(nonEmpty).length === 0) {
            showToast("Por favor, incluir pelo menos um comentário de melhoria", "error");
            return;
        }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/needs-improvement`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    rejection_reason: nonEmpty,
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`Feedback enviado a ${selectedApp.breeder_name}`, "success");
            setShowImprovementModal(false);
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao enviar feedback", "error");
        }
    };

    // ── Reject ───────────────────────────────────────────
    const handleReject = () => {
        setRejectionComments({});
        setShowRejectModal(true);
    };

    const confirmReject = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        const nonEmpty = Object.fromEntries(
            Object.entries(rejectionComments).filter(([, v]) => v.trim() !== "")
        );
        if (Object.keys(nonEmpty).length === 0) {
            showToast("Por favor, incluir pelo menos um comentário de justificativa de rejeição", "error");
            return;
        }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/reject`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    rejection_reason: nonEmpty,
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`${selectedApp.breeder_name} rejected`, "success");
            setShowRejectModal(false);
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao rejeitar candidatura", "error");
        }
    };

    // ── Suspend (APPROVED → APPLICANT) ───────────────────
    const handleSuspend = () => {
        setSuspendReason("");
        setShowSuspendModal(true);
    };

    const confirmSuspend = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/suspend`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    reason: suspendReason.trim() || null,
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`Badge de ${selectedApp.breeder_name} suspensa — movido para pendente`, "success");
            setShowSuspendModal(false);
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao suspender badge do criador", "error");
        }
    };

    // ── Revoke (APPROVED → REJECTED) ─────────────────────
    const handleRevoke = () => {
        setRevokeComments({});
        setShowRevokeModal(true);
    };

    const confirmRevoke = async () => {
        if (!selectedApp) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        const nonEmpty = Object.fromEntries(
            Object.entries(revokeComments).filter(([, v]) => v.trim() !== "")
        );
        if (Object.keys(nonEmpty).length === 0) {
            showToast("Por favor, incluir pelo menos um motivo para a revogação", "error");
            return;
        }
        try {
            const res = await fetch(`${API}/admin/applications/${selectedApp.id}/revoke`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    rejection_reason: nonEmpty,
                }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`Badge de ${selectedApp.breeder_name} revogada permanentemente`, "success");
            setShowRevokeModal(false);
            closeDetail();
            fetchApplications();
            fetchStats();
        } catch {
            showToast("Falha ao revogar badge do criador", "error");
        }
    };

    // ── Breeder Table Actions ────────────────────────────
    const breederSuspend = (b: Breeder) => {
        setBreederActionTarget(b);
        setBreederActionMenu(null);
        setSuspendReason("");
        setShowSuspendModal(true);
    };

    const breederRevoke = (b: Breeder) => {
        setBreederActionTarget(b);
        setBreederActionMenu(null);
        setRevokeComments({});
        setShowRevokeModal(true);
    };

    const confirmBreederSuspend = async () => {
        if (!breederActionTarget) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        try {
            const res = await fetch(`${API}/admin/applications/${breederActionTarget.certification_id}/suspend`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ admin_id: adminId, reason: suspendReason.trim() || null }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`Badge de ${breederActionTarget.name} suspensa`, "success");
            setShowSuspendModal(false);
            setBreederActionTarget(null);
            fetchBreeders();
            fetchStats();
        } catch {
            showToast("Falha ao suspender badge do criador", "error");
        }
    };

    const confirmBreederRevoke = async () => {
        if (!breederActionTarget) return;
        if (!adminId) { showToast("Sessão inválida — ID de admin em falta", "error"); return; }
        const nonEmpty = Object.fromEntries(
            Object.entries(revokeComments).filter(([, v]) => v.trim() !== "")
        );
        if (Object.keys(nonEmpty).length === 0) {
            showToast("Por favor, incluir pelo menos um motivo para a revogação", "error");
            return;
        }
        try {
            const res = await fetch(`${API}/admin/applications/${breederActionTarget.certification_id}/revoke`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ admin_id: adminId, rejection_reason: nonEmpty }),
            });
            if (!res.ok) throw new Error(await res.text());
            showToast(`Badge de ${breederActionTarget.name} revogada permanentemente`, "success");
            setShowRevokeModal(false);
            setBreederActionTarget(null);
            fetchBreeders();
            fetchStats();
        } catch {
            showToast("Falha ao revogar badge do criador", "error");
        }
    };

    // ── Sidebar Navigation ───────────────────────────────
    const switchView = (view: ActiveView) => {
        setActiveView(view);
        setLoading(true);
    };

    // Close breeder action dropdown on outside click
    useEffect(() => {
        if (breederActionMenu === null) return;
        const handler = () => setBreederActionMenu(null);
        document.addEventListener("click", handler);
        return () => document.removeEventListener("click", handler);
    }, [breederActionMenu]);

    // ── Time ago helper ─────────────────────────────────
    const timeAgo = (dateStr: string | null) => {
        if (!dateStr) return "";
        const diff = Date.now() - new Date(dateStr).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 60) return `há ${mins} min`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `há ${hours} hora${hours > 1 ? "s" : ""}`;
        const days = Math.floor(hours / 24);
        return `há ${days} dia${days > 1 ? "s" : ""}`;
    };

    // ── Render Helpers ───────────────────────────────────

    const renderOverviewView = () => {
        if (overviewLoading || !overviewData) {
            return (
                <div className="loading-state">
                    <div className="spinner" />
                    A carregar visão geral...
                </div>
            );
        }

        const ov = overviewData;
        const maxActivity = Math.max(...ov.monthly_activity.map((m) => m.count), 1);

        return (
            <>
                <div className="page-header">
                    <h2>Visão geral</h2>
                    <p className="page-subtitle">Bem-vindo ao painel de administração WannaPet.</p>
                </div>

                {/* Summary Cards */}
                <div className="stats-grid overview-stats">
                    <div className="stat-card overview-card">
                        <div className="stat-icon overview-icon breeders">{Icons.users}</div>
                        <div className="stat-value">{ov.total_breeders}</div>
                        <div className="stat-label">Criadores registados</div>
                    </div>
                    <div className="stat-card overview-card">
                        <div className="stat-icon overview-icon litters">{Icons.paw}</div>
                        <div className="stat-value">{ov.active_litters}</div>
                        <div className="stat-label">Ninhadas ativas</div>
                    </div>
                    <div className="stat-card overview-card">
                        <div className="stat-icon overview-icon certs">{Icons.shield}</div>
                        <div className="stat-value">{ov.approved_certifications}</div>
                        <div className="stat-label">Certificados emitidos</div>
                    </div>
                    <div className="stat-card overview-card">
                        <div className="stat-icon overview-icon pending">{Icons.clock}</div>
                        <div className="stat-value">{ov.pending_count}</div>
                        <div className="stat-label">Pendentes de aprovação</div>
                    </div>
                </div>

                {/* Two-column panels */}
                <div className="overview-panels">
                    {/* Pending Breeders */}
                    <div className="overview-panel">
                        <div className="overview-panel-header">
                            <h3>Criadores a aguardar aprovação</h3>
                            <span className="overview-badge pending">{ov.pending_breeders.length} pendentes</span>
                        </div>
                        <div className="overview-panel-body">
                            {ov.pending_breeders.length === 0 ? (
                                <div className="overview-empty">Sem candidaturas pendentes</div>
                            ) : (
                                ov.pending_breeders.map((b) => (
                                    <div key={b.cert_id} className="overview-list-item">
                                        <div className="overview-avatar" style={{ background: `hsl(${(b.name.charCodeAt(0) * 37) % 360}, 55%, 45%)` }}>
                                            {initials(b.name)}
                                        </div>
                                        <div className="overview-item-info">
                                            <div className="overview-item-name">{b.name}</div>
                                            <div className="overview-item-meta">{b.email}</div>
                                        </div>
                                        <div className="overview-item-right">
                                            <span className="overview-time">{timeAgo(b.application_date)}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {ov.pending_breeders.length > 0 && (
                            <button type="button" className="overview-panel-footer" onClick={() => switchView("applications")}>
                                Ver todas as candidaturas →
                            </button>
                        )}
                    </div>

                    {/* Recent Certifications */}
                    <div className="overview-panel">
                        <div className="overview-panel-header">
                            <h3>Certificados recentes</h3>
                        </div>
                        <div className="overview-panel-body">
                            {ov.recent_certifications.length === 0 ? (
                                <div className="overview-empty">Sem certificados recentes</div>
                            ) : (
                                ov.recent_certifications.map((c) => (
                                    <div key={c.cert_id} className="overview-list-item">
                                        <div className="overview-avatar" style={{ background: `hsl(${(c.name.charCodeAt(0) * 37) % 360}, 55%, 45%)` }}>
                                            {initials(c.name)}
                                        </div>
                                        <div className="overview-item-info">
                                            <div className="overview-item-name">{c.name}</div>
                                            <div className="overview-item-meta">{c.description?.slice(0, 40) || "—"}</div>
                                        </div>
                                        <div className="overview-item-right">
                                            <span className={`status-badge ${STATUS_CSS[c.status] || ""}`}>
                                                {STATUS_LABELS[c.status] || c.status}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        {ov.recent_certifications.length > 0 && (
                            <button type="button" className="overview-panel-footer" onClick={() => switchView("breeders")}>
                                Ver todos os criadores certificados →
                            </button>
                        )}
                    </div>
                </div>
                {/* ── Platform KPIs Section ───────────────────── */}
                <div className="kpi-section">
                    <div className="kpi-section-header">
                        <h3>{Icons.barChart} KPIs da Plataforma</h3>
                    </div>

                    <div className="kpi-grid">
                        {/* Tutors Row */}
                        <div className="kpi-card kpi-tutors">
                            <div className="kpi-card-icon tutors">{Icons.user}</div>
                            <div className="kpi-card-content">
                                <div className="kpi-card-value">{ov.total_tutors}</div>
                                <div className="kpi-card-label">Contas de Tutor</div>
                            </div>
                        </div>

                        <div className="kpi-card kpi-tutors-purchase">
                            <div className="kpi-card-icon purchases">{Icons.heart}</div>
                            <div className="kpi-card-content">
                                <div className="kpi-card-value">{ov.tutors_with_purchase}</div>
                                <div className="kpi-card-label">Tutores com compra</div>
                                <div className="kpi-card-sub">
                                    {ov.total_tutors > 0
                                        ? `${((ov.tutors_with_purchase / ov.total_tutors) * 100).toFixed(1)}% dos tutores`
                                        : "0%"}
                                </div>
                            </div>
                        </div>

                        <div className="kpi-card kpi-coupons">
                            <div className="kpi-card-icon coupons">{Icons.gift}</div>
                            <div className="kpi-card-content">
                                <div className="kpi-card-value">{ov.total_coupons_given}</div>
                                <div className="kpi-card-label">Cupões atribuídos</div>
                            </div>
                        </div>

                        <div className="kpi-card kpi-coupons-redeemed">
                            <div className="kpi-card-icon redeemed">{Icons.check}</div>
                            <div className="kpi-card-content">
                                <div className="kpi-card-value">{ov.total_coupons_redeemed}</div>
                                <div className="kpi-card-label">Cupões resgatados</div>
                                <div className="kpi-card-sub">
                                    {ov.total_coupons_given > 0
                                        ? `${((ov.total_coupons_redeemed / ov.total_coupons_given) * 100).toFixed(1)}% resgatados`
                                        : "0%"}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sales KPIs with ring chart */}
                    <div className="kpi-sales-row">
                        <div className="kpi-sales-cards">
                            <div className="kpi-card kpi-sales-completed">
                                <div className="kpi-card-icon sales">{Icons.dollarSign}</div>
                                <div className="kpi-card-content">
                                    <div className="kpi-card-value">{ov.completed_sales}</div>
                                    <div className="kpi-card-label">Vendas finalizadas</div>
                                </div>
                            </div>

                            <div className="kpi-card kpi-animals">
                                <div className="kpi-card-icon animals">{Icons.pawprint}</div>
                                <div className="kpi-card-content">
                                    <div className="kpi-card-value">{ov.total_animals}</div>
                                    <div className="kpi-card-label">Animais anunciados</div>
                                </div>
                            </div>
                        </div>

                        <div className="kpi-ring-card">
                            <div className="kpi-ring-wrapper">
                                <svg viewBox="0 0 120 120" className="kpi-ring-svg">
                                    <circle cx="60" cy="60" r="52" fill="none" stroke="var(--wp-gray-200)" strokeWidth="10" />
                                    <circle
                                        cx="60" cy="60" r="52"
                                        fill="none"
                                        stroke={ov.sales_percentage >= 75 ? "#16a34a" : ov.sales_percentage >= 40 ? "#d97706" : "#3182ce"}
                                        strokeWidth="10"
                                        strokeLinecap="round"
                                        strokeDasharray={`${(ov.sales_percentage / 100) * 2 * Math.PI * 52} ${2 * Math.PI * 52}`}
                                        transform="rotate(-90 60 60)"
                                        style={{ transition: "stroke-dasharray 1s cubic-bezier(0.22, 1, 0.36, 1)" }}
                                    />
                                </svg>
                                <div className="kpi-ring-label">
                                    <span className="kpi-ring-value" style={{
                                        color: ov.sales_percentage >= 75 ? "#16a34a" : ov.sales_percentage >= 40 ? "#d97706" : "#3182ce"
                                    }}>
                                        {ov.sales_percentage.toFixed(1)}%
                                    </span>
                                    <span className="kpi-ring-text">Taxa de vendas</span>
                                </div>
                            </div>
                            <div className="kpi-ring-detail">
                                <span>{ov.completed_sales} vendas</span>
                                <span className="kpi-ring-sep">/</span>
                                <span>{ov.total_animals} anunciados</span>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Activity Chart */}
                <div className="overview-activity-card">
                    <div className="overview-panel-header">
                        <h3>Atividade da plataforma</h3>
                    </div>
                    <div className="overview-activity-chart">
                        {ov.monthly_activity.length === 0 ? (
                            <div className="overview-empty">Sem dados de atividade</div>
                        ) : (
                            ov.monthly_activity.map((m) => (
                                <div key={m.month} className="overview-activity-col">
                                    <div className="overview-activity-bar-wrapper">
                                        <div
                                            className="overview-activity-bar"
                                            style={{ height: `${(m.count / maxActivity) * 100}%` }}
                                        >
                                            <span className="overview-activity-tooltip">{m.count}</span>
                                        </div>
                                    </div>
                                    <span className="overview-activity-label">
                                        {new Date(m.month + "-01").toLocaleDateString("pt-PT", { month: "short" })}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </>
        );
    };

    const renderApplicationsView = () => (
        <>
            <div className="page-header">
                <h2>Candidaturas de Criadores</h2>
                <p>Rever, aprovar ou rejeitar novos pedidos de certificação de criadores</p>
            </div>

            {/* Stats */}
            {stats && (
                <div className="stats-grid">
                    <div className="stat-card pending">
                        <div className="stat-icon">{Icons.clock}</div>
                        <div className="stat-value">{stats.pending}</div>
                        <div className="stat-label">Pendente</div>
                    </div>
                    <div className="stat-card in-review">
                        <div className="stat-icon">{Icons.search}</div>
                        <div className="stat-value">{stats.in_review}</div>
                        <div className="stat-label">Em Análise</div>
                    </div>
                    <div className="stat-card needs-improvement">
                        <div className="stat-icon">{Icons.edit}</div>
                        <div className="stat-value">{stats.needs_improvement}</div>
                        <div className="stat-label">A Melhorar</div>
                    </div>
                    <div className="stat-card approved">
                        <div className="stat-icon">{Icons.check}</div>
                        <div className="stat-value">{stats.approved}</div>
                        <div className="stat-label">Aprovado</div>
                    </div>
                    <div className="stat-card rejected">
                        <div className="stat-icon">{Icons.x}</div>
                        <div className="stat-value">{stats.rejected}</div>
                        <div className="stat-label">Rejeitado</div>
                    </div>
                    <div className="stat-card total">
                        <div className="stat-icon">{Icons.folder}</div>
                        <div className="stat-value">{stats.total}</div>
                        <div className="stat-label">Total</div>
                    </div>
                </div>
            )}

            {/* Filter Tabs */}
            <div className="filter-bar">
                {(["ALL", "APPLICANT", "IN_REVIEW", "NEEDS_IMPROVEMENT", "APPROVED", "REJECTED"] as FilterStatus[]).map((s) => (
                    <button
                        key={s}
                        id={`filter-${s.toLowerCase()}`}
                        className={`filter-tab ${filter === s ? "active" : ""}`}
                        onClick={() => setFilter(s)}
                    >
                        {s === "ALL" ? "Todos" : STATUS_LABELS[s]}
                        {stats && (
                            <span className="count">
                                {s === "ALL" ? stats.total
                                    : s === "APPLICANT" ? stats.pending
                                    : s === "IN_REVIEW" ? stats.in_review
                                    : s === "NEEDS_IMPROVEMENT" ? stats.needs_improvement
                                    : s === "APPROVED" ? stats.approved
                                    : stats.rejected}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="applications-table-wrapper">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner" />
                        A carregar candidaturas...
                    </div>
                ) : applications.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">{Icons.inbox}</div>
                        <h3>Nenhuma candidatura encontrada</h3>
                        <p>Não foram encontradas candidaturas correspondentes ao filtro selecionado.</p>
                    </div>
                ) : (
                    <table className="applications-table">
                        <thead>
                            <tr>
                                <th>Criador</th>
                                <th>Data de Candidatura</th>
                                <th>Estado</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {applications.map((app) => (
                                <tr key={app.id} onClick={() => openDetail(app.id)}>
                                    <td>
                                        <div className="breeder-cell">
                                            <div className="avatar">
                                                {initials(app.breeder_name)}
                                            </div>
                                            <div className="info">
                                                <div className="name">{app.breeder_name}</div>
                                                <div className="email">
                                                    {app.breeder_email || app.breeder_phone}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{formatDate(app.application_date)}</td>
                                    <td>
                                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                            <span
                                                className={`status-badge ${STATUS_CSS[app.status ?? ""] ?? ""}`}
                                            >
                                                <span className="status-dot" />
                                                {STATUS_LABELS[app.status ?? ""] ?? app.status}
                                            </span>
                                            {app.status === "NEEDS_IMPROVEMENT" && app.rejection_reason && app.rejection_reason._updated === "true" && (
                                                <span style={{ fontSize: "0.7rem", color: "#d69e2e", fontWeight: "bold" }}>
                                                    (Atualizado)
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <button
                                            className="view-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openDetail(app.id);
                                            }}
                                        >
                                            Ver
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );

    const renderBreedersView = () => (
        <>
            <div className="page-header">
                <h2>Criadores</h2>
                <p>Criadores aprovados na plataforma</p>
            </div>

            <div className="applications-table-wrapper">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner" />
                        A carregar criadores...
                    </div>
                ) : breeders.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">{Icons.users}</div>
                        <h3>Não foram encontrados criadores</h3>
                        <p>Ainda não existem criadores aprovados.</p>
                    </div>
                ) : (
                    <table className="applications-table">
                        <thead>
                            <tr>
                                <th>Criador</th>
                                <th>Website</th>
                                <th>Localização</th>
                                <th>Membro desde</th>
                                <th style={{ textAlign: 'center' }}>Ninhadas</th>
                                <th style={{ textAlign: 'center' }}>Animais Anunciados</th>
                                <th style={{ textAlign: 'center' }}>Vendas Finalizadas</th>
                                <th style={{ textAlign: 'center' }}>% Vendas</th>
                                <th style={{ textAlign: 'center' }}>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {breeders.map((b) => (
                                <tr key={b.id}>
                                    <td>
                                        <div className="breeder-cell">
                                            <div className="avatar">{initials(b.name)}</div>
                                            <div className="info">
                                                <div className="name">{b.name}</div>
                                                <div className="email">
                                                    {b.email || b.phone_number}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        {b.website ? (
                                            <a
                                                href={b.website}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{ color: "var(--wp-green-600)", textDecoration: "none", fontWeight: 500 }}
                                            >
                                                {new URL(b.website).hostname}
                                            </a>
                                        ) : (
                                            <span style={{ color: "var(--wp-text-muted)" }}>—</span>
                                        )}
                                    </td>
                                    <td>
                                        {b.address
                                            ? `${b.address.city}, ${b.address.district}`
                                            : "—"}
                                    </td>
                                    <td style={{ color: "var(--wp-text-secondary)" }}>
                                        {b.registered_date ? formatDate(b.registered_date) : "—"}
                                    </td>
                                    <td style={{ color: "var(--wp-text-primary)", textAlign: "center", fontWeight: 600 }}>
                                        {b.litter_count}
                                    </td>
                                    <td style={{ color: "var(--wp-text-primary)", textAlign: "center", fontWeight: 600 }}>
                                        {b.total_animals}
                                    </td>
                                    <td style={{ color: "var(--wp-text-primary)", textAlign: "center", fontWeight: 600 }}>
                                        {b.completed_sales}
                                    </td>
                                    <td style={{ textAlign: "center", fontWeight: 600 }}>
                                        <span style={{
                                            color: b.sales_percentage >= 75 ? "#16a34a" : b.sales_percentage >= 40 ? "#d97706" : "var(--wp-text-secondary)",
                                        }}>
                                            {b.sales_percentage.toFixed(1)}%
                                        </span>
                                    </td>
                                    <td>
                                        <div className="breeder-actions-inline">
                                            <button
                                                className="breeder-action-btn suspend"
                                                onClick={() => breederSuspend(b)}
                                                title="Suspender"
                                            >
                                                {Icons.pause}
                                            </button>
                                            <button
                                                className="breeder-action-btn revoke"
                                                onClick={() => breederRevoke(b)}
                                                title="Revogar"
                                            >
                                                {Icons.slash}
                                            </button>
                                            <button
                                                className="view-btn"
                                                onClick={() => {
                                                    setSelectedBreederId(b.id);
                                                    setShowCouponsModal(true);
                                                }}
                                            >
                                                Cupões
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );

    const renderLittersView = () => (
        <>
            <div className="page-header">
                <h2>Ninhadas</h2>
                <p>Todas as ninhadas registadas por criadores</p>
            </div>

            <div className="applications-table-wrapper">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner" />
                        A carregar ninhadas...
                    </div>
                ) : litters.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">{Icons.paw}</div>
                        <h3>Não foram encontradas ninhadas</h3>
                        <p>Ainda não foram registadas ninhadas.</p>
                    </div>
                ) : (
                    <table className="applications-table">
                        <thead>
                            <tr>
                                <th>Nome da Ninhada</th>
                                <th>Criador</th>
                                <th>Espécie/Raça</th>
                                <th>Nascimento</th>
                                <th>Nº Animais</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {litters.map((l) => (
                                <tr key={l.id}>
                                    <td>
                                        <div className="breeder-cell">
                                            <div
                                                className="avatar"
                                                style={{
                                                    background:
                                                        l.species_name === "Dog"
                                                            ? "linear-gradient(135deg, #f59e0b, #d97706)"
                                                            : "linear-gradient(135deg, #8b5cf6, #6d28d9)",
                                                }}
                                            >
                                                {l.species_name === "Dog" ? "D" : "C"}
                                            </div>
                                            <div className="info">
                                                <div className="name">{l.name}</div>
                                                <div className="email">{l.description.slice(0, 50)}…</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ color: "var(--wp-text-primary)", fontWeight: 500 }}>
                                        {l.breeder_name}
                                    </td>
                                    <td>
                                        <span style={{ color: "var(--wp-text-primary)", fontWeight: 500 }}>{l.race_name}</span>
                                        <div style={{ fontSize: "0.75rem", color: "var(--wp-text-muted)" }}>
                                            {l.species_name}
                                        </div>
                                    </td>
                                    <td style={{ color: "var(--wp-text-secondary)" }}>{formatDate(l.birth_date)}</td>
                                    <td style={{ color: "var(--wp-text-primary)", textAlign: "center", fontWeight: 600 }}>
                                        {l.number_of_puppies}
                                    </td>
                                    <td>
                                        <span
                                            className={`status-badge ${l.status === "AVAILABLE"
                                                    ? "approved"
                                                    : "rejected"
                                                }`}
                                        >
                                            <span className="status-dot" />
                                            {l.status === 'AVAILABLE' && 'Disponível'}
                                            {l.status === 'ADOPTED' && 'Adotado'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );

    const [couponError, setCouponError] = useState<string | null>(null);

    async function redeemCoupon(code: string): Promise<boolean> {
        return fetch(`${API}/coupons/use`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
            credentials: "include"
        }).then(async res => {
            if (res.ok) return true;
            const detail = (await res.json()).detail || "Failed to use coupon";
            setCouponError(detail);
            return false;
        }).catch(err => {
            setCouponError("Error using coupon");
            console.error("Error using coupon", err);
            return false;
        });
    }

    const [searchedCoupon, setSearchedCoupon] = useState<Coupon | null>(null);
    const [showUseCouponModal, setShowUseCouponModal] = useState(false);
    const [couponCodeInput, setCouponCodeInput] = useState("");
    const [couponLoading, setCouponLoading] = useState(false);


    function searchCoupon(code: string) {
        setCouponError(null);
        if (!couponCodeInput.trim()) {
            setCouponError("Por favor, inserir um código de cupão.");
            return;
        }
        setCouponLoading(true);
        fetch(`/api/coupons/get/${code}`, {
            method: "GET",
            credentials: "include"
        }).then(async res => {
            if (res.ok) {
                const coupon = await res.json();
                setSearchedCoupon(coupon);
            } else {
                const detail = (await res.json()).detail || "Failed to search for coupon";
                setCouponError(detail);
                return;
            }
        }).catch(err => {
            setCouponError("Error searching for coupon");
            console.error("Error searching for coupon", err);
            return;
        }).finally(() => {
            setCouponLoading(false);
        });
    }

    const confirmUseCoupon = async () => {
        if (!searchedCoupon) return;
        setCouponError(null);
        setCouponLoading(true);
        const ok = await redeemCoupon(searchedCoupon.code);
        setCouponLoading(false);
        setSearchedCoupon(null);
        if (ok) {
            showToast("Cupão aplicado com sucesso!", "success");
            setShowUseCouponModal(false);
            setCouponCodeInput("");
        } else {
            console.error("Failed to apply coupon:", couponError);
            setCouponError(couponError || "Falha ao aplicar cupão.");
        }
    };

    const CATEGORY_LABELS: Record<string, string> = {
        health: "Saúde",
        food: "Alimentação",
        toys: "Brinquedos",
        marketing: "Marketing",
    };

    const CATEGORY_COLORS: Record<string, string> = {
        health: "#10b981",
        food: "#f59e0b",
        toys: "#3b82f6",
        marketing: "#8b5cf6",
    };

    const renderBenefitsView = () => {
        if (benefitsLoading) {
            return (
                <div className="loading-state">
                    <div className="spinner" />
                    A carregar benefícios...
                </div>
            );
        }

        const analysis = benefitsAnalysis;
        const maxCategoryCost = analysis
            ? Math.max(...analysis.cost_by_category.map((c) => c.total_cost), 1)
            : 1;
        const maxMonthlyCost = analysis
            ? Math.max(...analysis.cost_by_month.map((m) => m.total_cost), 1)
            : 1;

        return (
            <>
                <div className="page-header">
                    <h2>Análise de Benefícios</h2>
                    <p>Custos e benefícios atribuídos a cada criador para otimização de despesas</p>
                </div>

                {/* Summary Cards */}
                {analysis && (
                    <div className="stats-grid benefits-stats">
                        <div className="stat-card benefits-total-cost">
                            <div className="stat-icon">{Icons.dollarSign}</div>
                            <div className="stat-value">{analysis.total_cost.toFixed(2)}€</div>
                            <div className="stat-label">Custo Total</div>
                        </div>
                        <div className="stat-card benefits-assignments">
                            <div className="stat-icon">{Icons.barChart}</div>
                            <div className="stat-value">{analysis.total_assignments}</div>
                            <div className="stat-label">Total Atribuições</div>
                        </div>
                        <div className="stat-card benefits-types">
                            <div className="stat-icon">{Icons.tag}</div>
                            <div className="stat-value">{analysis.active_benefits_count}</div>
                            <div className="stat-label">Tipos de Benefícios</div>
                        </div>
                        <div className="stat-card benefits-avg">
                            <div className="stat-icon">{Icons.trendingUp}</div>
                            <div className="stat-value">{analysis.avg_cost_per_breeder.toFixed(2)}€</div>
                            <div className="stat-label">Custo Médio / Criador</div>
                        </div>
                    </div>
                )}

                {/* Charts Row */}
                {analysis && (
                    <div className="benefits-charts-row">
                        {/* Cost by Category */}
                        <div className="benefits-chart-card">
                            <h3>Custo por Categoria</h3>
                            <div className="benefits-bar-chart">
                                {analysis.cost_by_category.map((cat) => (
                                    <div key={cat.category} className="benefits-bar-item">
                                        <div className="benefits-bar-label">
                                            <span className="benefits-bar-icon">
                                                {CATEGORY_ICON_NODES[cat.category] || Icons.box}
                                            </span>
                                            <span>{CATEGORY_LABELS[cat.category] || cat.category}</span>
                                        </div>
                                        <div className="benefits-bar-track">
                                            <div
                                                className="benefits-bar-fill"
                                                style={{
                                                    width: `${(cat.total_cost / maxCategoryCost) * 100}%`,
                                                    background: CATEGORY_COLORS[cat.category] || "#6366f1",
                                                }}
                                            />
                                        </div>
                                        <div className="benefits-bar-value">
                                            {cat.total_cost.toFixed(2)}€
                                            <span className="benefits-bar-count">({cat.count})</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Monthly Trend */}
                        <div className="benefits-chart-card">
                            <h3>Tendência Mensal</h3>
                            <div className="benefits-monthly-chart">
                                {analysis.cost_by_month.length === 0 ? (
                                    <div className="overview-empty" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Sem dados de tendência mensal</div>
                                ) : analysis.cost_by_month.map((m) => (
                                    <div key={m.month} className="benefits-month-col">
                                        <div className="benefits-month-bar-wrapper">
                                            <div
                                                className="benefits-month-bar"
                                                style={{
                                                    height: `${(m.total_cost / maxMonthlyCost) * 100}%`,
                                                }}
                                            >
                                                <span className="benefits-month-tooltip">
                                                    {m.total_cost.toFixed(2)}€
                                                </span>
                                            </div>
                                        </div>
                                        <div className="benefits-month-label">
                                            {m.month.slice(5)}/{m.month.slice(2, 4)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Per-Breeder Table */}
                <div className="benefits-breeder-section">
                    <h3>Benefícios por Criador</h3>
                    <div className="applications-table-wrapper">
                        {breedersBenefits.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">{Icons.inbox}</div>
                                <h3>Sem benefícios atribuídos</h3>
                                <p>Nenhum benefício foi atribuído a criadores.</p>
                            </div>
                        ) : (
                            <table className="applications-table benefits-table">
                                <thead>
                                    <tr>
                                        <th>Criador</th>
                                        <th>Certificação</th>
                                        <th>Nº Benefícios</th>
                                        <th>Custo Total</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {breedersBenefits.map((b) => (
                                        <React.Fragment key={b.breeder_id}>
                                            <tr
                                                className={expandedBreeder === b.breeder_id ? "expanded-row" : ""}
                                                onClick={() =>
                                                    setExpandedBreeder(
                                                        expandedBreeder === b.breeder_id ? null : b.breeder_id
                                                    )
                                                }
                                            >
                                                <td>
                                                    <div className="breeder-cell">
                                                        <div className="avatar">{initials(b.breeder_name)}</div>
                                                        <div className="info">
                                                            <div className="name">{b.breeder_name}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    {b.certification_status ? (
                                                        <span
                                                            className={`status-badge ${STATUS_CSS[b.certification_status] ?? ""}`}
                                                        >
                                                            <span className="status-dot" />
                                                            {STATUS_LABELS[b.certification_status] ?? b.certification_status}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: "rgba(255,255,255,0.3)" }}>—</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="benefits-count-badge">
                                                        {b.total_benefits_count}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="benefits-cost-value">
                                                        {b.total_cost.toFixed(2)}€
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className={`benefits-expand-btn ${
                                                            expandedBreeder === b.breeder_id ? "expanded" : ""
                                                        }`}
                                                    >
                                                        ▾
                                                    </button>
                                                </td>
                                            </tr>
                                            {expandedBreeder === b.breeder_id && (
                                                <tr className="benefits-detail-row">
                                                    <td colSpan={5}>
                                                        <div className="benefits-detail-grid">
                                                            {b.benefits.map((ben) => (
                                                                <div key={ben.id} className="benefits-detail-card">
                                                                    <div className="benefits-detail-icon">
                                                                        {CATEGORY_ICON_NODES[ben.benefit_category] || Icons.box}
                                                                    </div>
                                                                    <div className="benefits-detail-info">
                                                                        <div className="benefits-detail-name">
                                                                            {ben.benefit_name}
                                                                        </div>
                                                                        <div className="benefits-detail-meta">
                                                                            <span
                                                                                className="benefits-category-tag"
                                                                                style={{
                                                                                    background: `${CATEGORY_COLORS[ben.benefit_category] || "#6366f1"}22`,
                                                                                    color: CATEGORY_COLORS[ben.benefit_category] || "#6366f1",
                                                                                }}
                                                                            >
                                                                                {CATEGORY_LABELS[ben.benefit_category] || ben.benefit_category}
                                                                            </span>
                                                                            <span className="benefits-detail-date">
                                                                                {formatDate(ben.granted_date)}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="benefits-detail-cost">
                                                                        {ben.benefit_cost.toFixed(2)}€
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </>
        );
    };

    // ── Render ────────────────────────────────────────────
    return (
        <div className="admin-dashboard">
            {/* ── Sidebar ────────────────────────────── */}
            <aside className="admin-sidebar">
                <div className="sidebar-brand">
                    <img src={WannaPetLogo} alt="WannaPet" className="sidebar-brand-img" />
                    <div className="sidebar-brand-text">
                        <span className="sidebar-brand-label">PAINEL</span>
                        <span className="sidebar-brand-label">ADMIN</span>
                    </div>
                </div>
                <div className="sidebar-section">
                    <div
                        className={`sidebar-link ${activeView === "overview" ? "active" : ""}`}
                        onClick={() => switchView("overview")}
                    >
                        <span className="icon">{Icons.grid}</span> Visão Geral
                    </div>
                    <div
                        className={`sidebar-link ${activeView === "applications" ? "active" : ""}`}
                        onClick={() => switchView("applications")}
                    >
                        <span className="icon">{Icons.clipboard}</span> Candidaturas
                    </div>
                    <div
                        className={`sidebar-link ${activeView === "breeders" ? "active" : ""}`}
                        onClick={() => switchView("breeders")}
                    >
                        <span className="icon">{Icons.users}</span> Criadores
                    </div>
                    <div
                        className={`sidebar-link ${activeView === "litters" ? "active" : ""}`}
                        onClick={() => switchView("litters")}
                    >
                        <span className="icon">{Icons.paw}</span> Ninhadas
                    </div>
    
                    <div
                        className={`sidebar-link ${activeView === "emails" ? "active" : ""}`}
                        onClick={() => switchView("emails")}
                    >
                        <span className="icon">{Icons.mail}</span> Comunicações
                    </div>
                  
                    <div
                        className={`sidebar-link ${activeView === "benefits" ? "active" : ""}`}
                        onClick={() => switchView("benefits")}
                    >
                        <span className="icon">{Icons.gift}</span> Benefícios
                    </div>
                                        <div
                        className="sidebar-link"
                        onClick={() => setShowUseCouponModal(true)}
                    >
                        <span className="icon">{Icons.discount}</span> Resgatar Cupões
                    </div>
                </div>

                {/* Sidebar footer */}
                <div className="sidebar-footer">
                    <div className="sidebar-footer-divider" />
                    <a className="sidebar-link" href="/" style={{ marginTop: '0.25rem' }}>
                        <span className="icon">{Icons.home}</span> Voltar ao site
                    </a>
                </div>
            </aside>

            <div className="admin-content-wrapper">
                {/* ── Top Bar ──────────────────────────────── */}
                <div className="admin-topbar">
                <div className="topbar-breadcrumb">
                    <span className="breadcrumb-root">Admin</span>
                    {Icons.chevronRight}
                    <span className="breadcrumb-current">{VIEW_LABELS[activeView]}</span>
                </div>
                <div className="admin-user-wrapper" ref={adminMenuRef}>
                    <div
                        className={`admin-user ${adminMenuOpen ? "open" : ""}`}
                        onClick={() => setAdminMenuOpen((s) => !s)}
                    >
                        <span>{adminName}</span>
                        <div className="admin-avatar">{initials(adminName)}</div>
                        <span className={`admin-chevron ${adminMenuOpen ? "rotated" : ""}`}>▾</span>
                    </div>
                    {adminMenuOpen && (
                        <div className="admin-dropdown">
                            <div
                                className="admin-dropdown-item"
                                onClick={() => {
                                    const userId = auth?.id;
                                    navigate(userId ? `/profile/${userId}` : "/profile");
                                    setAdminMenuOpen(false);
                                }}
                            >
                                <span className="admin-dropdown-icon">{Icons.user}</span>
                                Perfil
                            </div>
                            <div
                                className="admin-dropdown-item"
                                onClick={() => {
                                    navigate("/favorites");
                                    setAdminMenuOpen(false);
                                }}
                            >
                                <span className="admin-dropdown-icon">{Icons.heart}</span>
                                Favoritos
                            </div>
                            <div
                                className="admin-dropdown-item"
                                onClick={() => {
                                    navigate("/adoptions");
                                    setAdminMenuOpen(false);
                                }}
                            >
                                <span className="admin-dropdown-icon">{Icons.pawprint}</span>
                                Animais Adotados
                            </div>
                            <div className="admin-dropdown-divider" />
                            <div
                                className="admin-dropdown-item logout"
                                onClick={() => {
                                    clearAuthData();
                                    navigate("/auth");
                                }}
                            >
                                <span className="admin-dropdown-icon">{Icons.logout}</span>
                                Sair
                            </div>
                        </div>
                    )}
                </div>
            </div>

                {/* ── Main ───────────────────────────────── */}
                <main className="admin-main">
                    {activeView === "overview" && renderOverviewView()}
                    {activeView === "applications" && renderApplicationsView()}
                    {activeView === "breeders" && renderBreedersView()}
                    {activeView === "litters" && renderLittersView()}                      
                    {activeView === "emails" && <AdminEmailsView />}       
                    {activeView === "benefits" && renderBenefitsView()}
                </main>
            </div>

            {/* ── Detail Drawer ──────────────────────────── */}
            {(selectedApp || detailLoading) && (
                <div className="detail-overlay" onClick={closeDetail}>
                    <div className="detail-panel" onClick={(e) => e.stopPropagation()}>
                        <div className="detail-header">
                            <h3>Detalhes de Candidatura</h3>
                            <button className="close-btn" onClick={closeDetail}>
                                ✕
                            </button>
                        </div>

                        {detailLoading && !selectedApp ? (
                            <div className="loading-state" style={{ flex: 1 }}>
                                <div className="spinner" />
                                A carregar...
                            </div>
                        ) : selectedApp ? (
                            <>
                                <div className="detail-body">
                                    {/* Status banner */}
                                    <div style={{ marginBottom: "1.5rem" }}>
                                        <span
                                            className={`status-badge ${STATUS_CSS[selectedApp.status ?? ""] ?? ""}`}
                                        >
                                            <span className="status-dot" />
                                            {STATUS_LABELS[selectedApp.status ?? ""] ?? selectedApp.status}
                                        </span>
                                    </div>

                                    {/* Breeder Info */}
                                    <div className="detail-section">
                                        <h4>Informação do Criador</h4>
                                        <div className="detail-field">
                                            <span className="label">Nome</span>
                                            <span className="value">{selectedApp.breeder_name}</span>
                                        </div>
                                        <div className="detail-field">
                                            <span className="label">Email</span>
                                            <span className="value">
                                                {selectedApp.breeder_email || "—"}
                                            </span>
                                        </div>
                                        <div className="detail-field">
                                            <span className="label">Telefone</span>
                                            <span className="value">{selectedApp.breeder_phone}</span>
                                        </div>
                                        <div className="detail-field">
                                            <span className="label">Registo</span>
                                            <span className="value">
                                                {formatDate(selectedApp.registered_date)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Breeder Details */}
                                    <div className="detail-section">
                                        <h4>Detalhes do Criador</h4>
                                        <div className="detail-field">
                                            <span className="label">Descrição</span>
                                            <span className="value">
                                                {selectedApp.description || "—"}
                                            </span>
                                        </div>
                                        <div className="detail-field">
                                            <span className="label">Website</span>
                                            <span className="value">
                                                {selectedApp.website ? (
                                                    <a
                                                        href={selectedApp.website}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        {selectedApp.website}
                                                    </a>
                                                ) : (
                                                    "—"
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Address */}
                                    {selectedApp.address && (
                                        <div className="detail-section">
                                            <h4>Morada</h4>
                                            <div className="detail-field">
                                                <span className="label">Rua</span>
                                                <span className="value">
                                                    {selectedApp.address.street}
                                                </span>
                                            </div>
                                            <div className="detail-field">
                                                <span className="label">Cidade</span>
                                                <span className="value">
                                                    {selectedApp.address.city}
                                                </span>
                                            </div>
                                            <div className="detail-field">
                                                <span className="label">Código Postal</span>
                                                <span className="value">
                                                    {selectedApp.address.postal_code}
                                                </span>
                                            </div>
                                            <div className="detail-field">
                                                <span className="label">Distrito</span>
                                                <span className="value">
                                                    {selectedApp.address.district}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Certification */}
                                    <div className="detail-section">
                                        <h4>Certification</h4>
                                        <div className="detail-field">
                                            <span className="label">Candidatura</span>
                                            <span className="value">
                                                {formatDate(selectedApp.application_date)}
                                            </span>
                                        </div>
                                        {selectedApp.score !== null && (
                                            <div className="detail-field">
                                                <span className="label">Pontuação</span>
                                                <span className="value">{selectedApp.score}</span>
                                            </div>
                                        )}
                                        {selectedApp.decision_date && (
                                            <div className="detail-field">
                                                <span className="label">Data de Decisão</span>
                                                <span className="value">
                                                    {formatDate(selectedApp.decision_date)}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Rejection Reasons */}
                                    {selectedApp.rejection_reason &&
                                        Object.keys(selectedApp.rejection_reason).length > 0 && (
                                            <div className="detail-section">
                                                <h4>{selectedApp.status === "NEEDS_IMPROVEMENT" ? "Feedback / A Melhorar" : "Comentários de Rejeição"}</h4>
                                                <div className="rejection-comments">
                                                    {Object.entries(selectedApp.rejection_reason)
                                                        .filter(([field]) => field !== "_updated")
                                                        .map(([field, comment]) => (
                                                            <div
                                                                key={field}
                                                                className="rejection-field-comment"
                                                            >
                                                                <span className="field-name">
                                                                    {field.replace(/_/g, " ")}
                                                                </span>
                                                                <span className="field-comment">
                                                                    {comment}
                                                                </span>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                </div>

                                {/* Action buttons — APPLICANT: only "Em Análise" */}
                                {selectedApp.status === "APPLICANT" && (
                                    <div className="detail-actions">
                                        <button className="btn btn-in-review" onClick={confirmStartReview}>
                                            Iniciar Análise
                                        </button>
                                    </div>
                                )}

                                {/* Action buttons — IN_REVIEW: approve, needs improvement, reject */}
                                {selectedApp.status === "IN_REVIEW" && (
                                    <div className="detail-actions">
                                        <button className="btn btn-approve" onClick={handleApprove}>
                                            ✓ Aprovar
                                        </button>
                                        <button className="btn btn-improvement" onClick={handleNeedsImprovement}>
                                            A Atualizar
                                        </button>
                                        <button className="btn btn-reject" onClick={handleReject}>
                                            ✕ Rejeitar
                                        </button>
                                    </div>
                                )}

                                {/* Action buttons — NEEDS_IMPROVEMENT: approve, needs improvement, reject */}
                                {selectedApp.status === "NEEDS_IMPROVEMENT" && (
                                    <div className="detail-actions">
                                        <button className="btn btn-approve" onClick={handleApprove}>
                                            ✓ Aprovar
                                        </button>
                                        <button className="btn btn-improvement" onClick={handleNeedsImprovement}>
                                            A Atualizar
                                        </button>
                                        <button className="btn btn-reject" onClick={handleReject}>
                                            ✕ Rejeitar
                                        </button>
                                    </div>
                                )}

                                {/* Action buttons — APPROVED: suspend or revoke */}
                                {selectedApp.status === "APPROVED" && (
                                    <div className="detail-actions">
                                        <button className="btn btn-suspend" onClick={handleSuspend}>
                                            Suspender
                                        </button>
                                        <button className="btn btn-revoke" onClick={handleRevoke}>
                                            Revogar
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : null}
                    </div>
                </div>
            )}

            {/* ── Approve Modal ──────────────────────────── */}
            {showApproveModal && selectedApp && (
                <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Aprovar Candidatura</h3>
                            <button
                                className="close-btn"
                                onClick={() => setShowApproveModal(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">
                                Estás prestes a aprovar{" "}
                                <strong>{selectedApp.breeder_name}</strong>.
                                Opcional: Pontuação de certificação.
                            </p>
                            <div className="score-input-group">
                                <label>Pontuação de Certificação (opcional)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="e.g. 85"
                                    value={approveScore}
                                    onChange={(e) => setApproveScore(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-cancel"
                                onClick={() => setShowApproveModal(false)}
                            >
                                Cancelar
                            </button>
                            <button className="btn-confirm-approve" onClick={confirmApprove}>
                                Confirmar Aprovação
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Reject Modal ───────────────────────────── */}
            {showRejectModal && selectedApp && (
                <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Rejeitar Candidatura</h3>
                            <button
                                className="close-btn"
                                onClick={() => setShowRejectModal(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">
                                Adicionar comentários de rejeição para o criador entender o que precisa ser melhorado.
                                Deixar em branco se estiver aceitável.
                                {/* TODO: Como assim "Deixar em branco se estiver aceitável."?? */}
                            </p>
                            {REJECTION_FIELDS.map((f) => (
                                <div key={f.key} className="rejection-field-input">
                                    <label>{f.label}</label>
                                    <textarea
                                        placeholder={`Comment about ${f.label.toLowerCase()}…`}
                                        value={rejectionComments[f.key] || ""}
                                        onChange={(e) =>
                                            setRejectionComments((prev) => ({
                                                ...prev,
                                                [f.key]: e.target.value,
                                            }))
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-cancel"
                                onClick={() => setShowRejectModal(false)}
                            >
                                Cancelar
                            </button>
                            <button
                                className="btn-confirm-reject"
                                disabled={Object.values(rejectionComments).every(
                                    (v) => v.trim() === ""
                                )}
                                onClick={confirmReject}
                            >
                                Confirmar Rejeição
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* ── Coupons Modal ──────────────────────────── */}
            {showCouponsModal && selectedBreederId && (
                <div className="modal-overlay" onClick={() => setShowCouponsModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Cupões do Criador</h3>
                            <button className="close-btn" onClick={() => setShowCouponsModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <CouponsView user_id={selectedBreederId} />
                        </div>
                    </div>
                </div>
            )}

            {showUseCouponModal && (
                <div className="modal-overlay" onClick={() => setShowUseCouponModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Usar Cupão</h3>
                            <button className="close-btn" onClick={() => setShowUseCouponModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">Insira o código do cupão para aplicar ao criador.</p>

                            <div className="score-input-group">
                                <label>Código do Cupão</label>
                                <input
                                    type="text"
                                    placeholder="e.g. WELCOME10"
                                    value={couponCodeInput}
                                    onChange={(e) => setCouponCodeInput(e.target.value)}
                                />
                            </div>
                            <button
                                style={{marginBottom: '1em'}}
                                className="btn-confirm-approve"
                                disabled={!couponCodeInput.trim()}
                                onClick={() => searchCoupon(couponCodeInput.trim())}
                            >
                                {couponLoading ? "A procurar…" : "Procurar"}
                            </button>

                            {searchedCoupon && (
                                <div className="coupon-card" key={searchedCoupon.id}>
                                    <div className="coupon-content">{searchedCoupon.type}</div>
                                    <div className="coupon-date">Recebido a: {searchedCoupon.granted_date}</div>
                                    <button
                                        style={{marginTop: '1em'}}
                                        className="btn-confirm-approve"
                                        disabled={couponLoading || couponCodeInput.trim() === ""}
                                        onClick={confirmUseCoupon}
                                    >
                                        {couponLoading ? "A processar…" : "Aplicar"}
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="modal-footer">
                            {couponError && (
                                <div style={{ color: "#f83e3e", marginTop: 8 }}>{couponError}</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Needs Improvement Modal ─────────────────── */}
            {showImprovementModal && selectedApp && (
                <div className="modal-overlay" onClick={() => setShowImprovementModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>A Atualizar</h3>
                            <button
                                className="close-btn"
                                onClick={() => setShowImprovementModal(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">
                                Indicar ao criador <strong>{selectedApp.breeder_name}</strong> o que
                                precisa ser melhorado na candidatura.
                                Incluir pelo menos um comentário.
                            </p>
                            {REJECTION_FIELDS.map((f) => (
                                <div key={f.key} className="rejection-field-input">
                                    <label>{f.label}</label>
                                    <textarea
                                        placeholder={`Feedback sobre ${f.label.toLowerCase()}…`}
                                        value={improvementComments[f.key] || ""}
                                        onChange={(e) =>
                                            setImprovementComments((prev) => ({
                                                ...prev,
                                                [f.key]: e.target.value,
                                            }))
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-cancel"
                                onClick={() => setShowImprovementModal(false)}
                            >
                                Cancelar
                            </button>
                            <button
                                className="btn-confirm-improvement"
                                disabled={Object.values(improvementComments).every(
                                    (v) => v.trim() === ""
                                )}
                                onClick={confirmNeedsImprovement}
                            >
                                Enviar Feedback
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Suspend Modal ─────────────────────────── */}
            {showSuspendModal && (selectedApp || breederActionTarget) && (
                <div className="modal-overlay" onClick={() => { setShowSuspendModal(false); setBreederActionTarget(null); }}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Suspender Badge de Criador</h3>
                            <button
                                className="close-btn"
                                onClick={() => { setShowSuspendModal(false); setBreederActionTarget(null); }}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">
                                Estás prestes a suspender a badge de{" "}
                                <strong>{breederActionTarget?.name || selectedApp?.breeder_name}</strong>.
                                O criador perderá os acessos como criador certificado,
                                mas a candidatura voltará ao estado <strong>pendente</strong> e
                                poderá ser aprovada novamente no futuro.
                            </p>
                            <div className="rejection-field-input">
                                <label>Motivo da Suspensão (opcional)</label>
                                <textarea
                                    placeholder="Descrever o motivo da suspensão…"
                                    value={suspendReason}
                                    onChange={(e) => setSuspendReason(e.target.value)}
                                    style={{ minHeight: "80px" }}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-cancel"
                                onClick={() => { setShowSuspendModal(false); setBreederActionTarget(null); }}
                            >
                                Cancelar
                            </button>
                            <button className="btn-confirm-suspend" onClick={breederActionTarget ? confirmBreederSuspend : confirmSuspend}>
                                Confirmar Suspensão
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Revoke Modal ──────────────────────────── */}
            {showRevokeModal && (selectedApp || breederActionTarget) && (
                <div className="modal-overlay" onClick={() => { setShowRevokeModal(false); setBreederActionTarget(null); }}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Revogar Badge de Criador</h3>
                            <button
                                className="close-btn"
                                onClick={() => { setShowRevokeModal(false); setBreederActionTarget(null); }}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="hint">
                                Estás prestes a <strong>revogar permanentemente</strong> a badge de{" "}
                                <strong>{breederActionTarget?.name || selectedApp?.breeder_name}</strong>.
                                O criador perderá os acessos como criador certificado
                                e <strong>não poderá ser aceite novamente</strong> no futuro.
                                Incluir pelo menos um motivo.
                            </p>
                            {REJECTION_FIELDS.map((f) => (
                                <div key={f.key} className="rejection-field-input">
                                    <label>{f.label}</label>
                                    <textarea
                                        placeholder={`Motivo sobre ${f.label.toLowerCase()}…`}
                                        value={revokeComments[f.key] || ""}
                                        onChange={(e) =>
                                            setRevokeComments((prev) => ({
                                                ...prev,
                                                [f.key]: e.target.value,
                                            }))
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-cancel"
                                onClick={() => { setShowRevokeModal(false); setBreederActionTarget(null); }}
                            >
                                Cancelar
                            </button>
                            <button
                                className="btn-confirm-revoke"
                                disabled={Object.values(revokeComments).every(
                                    (v) => v.trim() === ""
                                )}
                                onClick={breederActionTarget ? confirmBreederRevoke : confirmRevoke}
                            >
                                Confirmar Revogação
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Toast ──────────────────────────────────── */}
            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.type === "success" ? "✓" : "✕"} {toast.message}
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;

