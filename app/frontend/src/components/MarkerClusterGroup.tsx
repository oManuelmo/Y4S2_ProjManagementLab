import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

type MarkerDef = {
    id: number | string;
    position: [number, number];
    icon?: L.Icon;
    popupHtml?: string;
};

interface Props {
    markers: MarkerDef[];
    options?: L.MarkerClusterGroupOptions;
    onMarkerClick?: (id: number | string) => void;
}

const MarkerClusterGroup: React.FC<Props> = ({ markers, options, onMarkerClick }) => {
    const map = useMap();

    useEffect(() => {
        // @ts-ignore - markerClusterGroup is added to L by the plugin
        const clusterGroup = (L as any).markerClusterGroup
            ? (L as any).markerClusterGroup(options)
            : (L as any).MarkerClusterGroup
                ? new (L as any).MarkerClusterGroup(options)
                : L.markerClusterGroup(options);

        map.addLayer(clusterGroup);

        const createdMarkers: L.Marker[] = [];

        markers.forEach((m) => {
            const markerOptions: L.MarkerOptions = {};
            if (m.icon) {
                markerOptions.icon = m.icon;
            }

            const marker = L.marker(m.position as L.LatLngExpression, markerOptions) as L.Marker & { __id?: any };
            if (m.popupHtml) marker.bindPopup(m.popupHtml);
            if (onMarkerClick) {
                marker.on('click', () => onMarkerClick(m.id));
            }
            clusterGroup.addLayer(marker);
            createdMarkers.push(marker);
        });

        return () => {
            // remove markers and cluster group
            createdMarkers.forEach((marker) => {
                try { clusterGroup.removeLayer(marker); } catch (e) { /* ignore */ }
            });
            try { map.removeLayer(clusterGroup); } catch (e) { /* ignore */ }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, JSON.stringify(markers), JSON.stringify(options)]);

    return null;
};

export default MarkerClusterGroup;
