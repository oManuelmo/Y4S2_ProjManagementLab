import React, { useEffect, useState } from "react";
import { getAuthData, isAuthenticated } from "../auth";
import "./CouponsView.css";

type CouponsViewProps = {
    user_id: number;
};

export interface Coupon {
    id: number;
    user_id: number;
    type: string;
    granted_date: string;
    code: string;
    used: boolean;
};

const CouponsView: React.FC<CouponsViewProps> = ({user_id}) => {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch(`/api/coupons/user/${user_id}`, {
            method: 'GET',
            credentials: 'include'
        }).then(response => response.json())
            .then(data => setCoupons(data))
            .catch(error => {
                setError('Falha ao carregar os cupões. Por favor, tente novamente mais tarde.');
                console.error('Error fetching coupons:', error);
            });
    }, [user_id]);

    if (!isAuthenticated) {
        return <div>Please log in to view coupons.</div>;
    }

    if (error) {
        return <div>{error}</div>;
    }

    if (coupons.length === 0) {
        return <div>No coupons available.</div>;
    }

    return (<>
        <div className="coupons-grid">
            {coupons.filter(c => c.used === false).map(coupon => (
                <div className="coupon-card" key={coupon.id}>
                    {getAuthData()!.id === user_id && (
                        <div className="coupon-code">Código: <strong>{coupon.code}</strong></div>
                    )}
                    <div className="coupon-content">{coupon.type}</div>
                    <div className="coupon-date">Recebido a: {coupon.granted_date}</div>
                    <div className="coupon-status unused">Disponível</div>
                </div>
            ))}
            {getAuthData()!.user_kind === 'admin' && coupons.filter(c => c.used === true).map(coupon => (
                <div className="coupon-card" key={coupon.id}>
                    <div className="coupon-content">{coupon.type}</div>
                    <div className="coupon-date">Recebido a: {coupon.granted_date}</div>
                    <div className="coupon-status used">Resgatado</div>
                </div>
            ))}
        </div>
    </>);
};

export default CouponsView;
