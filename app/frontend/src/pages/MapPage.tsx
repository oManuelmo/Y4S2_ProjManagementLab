import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import Header from '../components/Header';
import Footer from '../components/Footer';
import MarkerClusterGroup from '../components/MarkerClusterGroup';
import './MapPage.css';
import { IconLocation } from '../components/Icons';
import { DEFAULT_LITTER_IMAGE_DATA_URL } from '../utils/defaultImages';
import { type Coordinates, getPortugalCenter } from '../utils/mapUtils';

interface Litter {
    id: number;
    name: string;
    species: string;
    breed: string;
    status?: string | null;
    age: string;
    number_of_puppies: number;
    description?: string | null;
    breeder_name: string;
    address_city: string;
    address_district: string;
    firstImage?: string;
    race_color?: string;
    gender?: string;
    size?: string;
    traits?: string[];
}

interface LitterImage {
    id: number;
    path: string;
    url?: string;
}

interface Race {
    id: number;
    name: string;
}

type CoordinatesByLocation = Record<string, Coordinates>;

interface MapMarker {
    id: number;
    position: [number, number];
    popupHtml: string;
    icon: L.DivIcon;
}

interface MapBoundsControllerProps {
    onBoundsSet?: () => void;
}

const escapeHtml = (value: string) =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

const getMarkerIcon = (species: string) => {
    const isDog = species?.toLowerCase() === 'cão' || species?.toLowerCase() === 'cachorro';
    const color = isDog ? '#e67e22' : '#3498db';

    const dogPath = "M486.965,230.141c28.063-31.641,12.375-71.844,10.453-76.781s-5.25-2.859-6.984-0.25c-1.766,2.609-40.172,50.484-40.172,50.484H248.403c0,0-103.719-148.453-107.297-153.672s-6.328-5.797-8.797-5.797c-2.484,0-6.344,0.828-6.344,7.984c0,4.688,0,78.953,0,78.953s-101.25,58.375-115.844,66.328c-14.547,7.984-10.172,17.891-6.578,25.578c3.156,6.828,44,94.109,45.109,96.594c1.094,2.469,3.844,2.469,4.688,0.813c0.813-1.656,11.547-16.516,13.469-19.813c1.922-3.281,4.406-2.469,6.063-1.078c1.047,0.859,7.156,4.953,9.625,6.859c2.484,1.938,5.219,0,6.047-1.391c0.844-1.359,13.484-20.344,14.859-22.547s3.297-1.078,4.141-0.531c0.813,0.531,5.5,5.219,8.797,8.516c3.297,3.031,4.406,1.922,6.875-1.375c0.984-1.281,9.922-14.844,11.844-16.781c1.906-1.922,3.281-0.828,4.672,1.094c1.375,1.938,14.313,22.031,18.984,29.438c4.672,7.453,4.125,10.734,4.125,13.484s-13.766,151.625-13.766,151.625h93l15.688-104.031c0,0,95.203,0,101.813,0c6.594,0,20.906,2.203,35.219,16.25c14.313,14.016,26.125,87.219,26.125,87.219h91.078L486.965,230.141z";
    
    const catPath = "M10.165,12.211A.75.75,0,0,1,10.791,11h2.418a.75.75,0,0,1,.626,1.211l-1.209,1.5a.815.815,0,0,1-1.252,0ZM1.051,15.316a1,1,0,0,1,.633-1.265l.363-.121C2.019,13.623,2,13.314,2,13V2a1,1,0,0,1,1.515-.857L8.037,3.855A8.578,8.578,0,0,1,12,3a8.588,8.588,0,0,1,3.964.855l4.521-2.712A1,1,0,0,1,22,2V13c0,.314-.019.623-.047.93l.363.121a1,1,0,0,1-.632,1.9l-.119-.04a9.94,9.94,0,0,1-1.4,2.843l.541.541a1,1,0,0,1-1.414,1.414l-.442-.442a9.948,9.948,0,0,1-13.7,0l-.442.442a1,1,0,0,1-1.414-1.414l.541-.541a9.94,9.94,0,0,1-1.4-2.843C1.659,16.123,1.214,15.8,1.051,15.316Zm2.963-2.042,3.67-1.223a1,1,0,0,1,.632,1.9L4.334,15.276a7.964,7.964,0,0,0,.939,2.037l3.02-3.02a1,1,0,0,1,1.414,1.414L6.563,18.851a7.952,7.952,0,0,0,10.874,0l-3.144-3.144a1,1,0,0,1,1.414-1.414l3.02,3.02a7.964,7.964,0,0,0,.939-2.037l-3.982-1.327a1,1,0,0,1,.632-1.9l3.67,1.223c0-.091.014-.181.014-.274V3.766L16.515,5.857a1,1,0,0,1-1,.019A6.665,6.665,0,0,0,12,5a6.665,6.665,0,0,0-3.518.876,1,1,0,0,1-1-.019L4,3.766V13C4,13.093,4.011,13.183,4.014,13.274Z";

    const dogSvg = `<svg width="20" height="20" viewBox="0 0 500 500" fill="white" style="display: block; margin: auto;">
                      <path d="${dogPath}"/>
                    </svg>`;
    
    const catSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="white" style="display: block; margin: auto;">
                      <path d="${catPath}"/>
                    </svg>`;

    return L.divIcon({
        html: `<div style="background-color: ${color}; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">
                ${isDog ? dogSvg : catSvg}
               </div>`,
        className: 'custom-marker',
        iconSize: [34, 34],
        popupAnchor: [0, -17]
    });
};

const MapBoundsController: React.FC<MapBoundsControllerProps> = ({ onBoundsSet }) => {
    const map = useMap();
    const hasSetBounds = useRef(false);

    useEffect(() => {
        if (hasSetBounds.current) return;
        
        const portugalBounds = L.latLngBounds(
            [36.838, -9.526], // Southwest
            [42.154, -6.189]  // Northeast
        );
        
        map.fitBounds(portugalBounds, { 
            animate: true,
            padding: [20, 20]
        });
        
        hasSetBounds.current = true;
        onBoundsSet?.();
    }, [map, onBoundsSet]);

    return null;
};

interface MapMoveListenerProps {
    onBoundsChange: (bounds: L.LatLngBounds) => void;
}

const MapMoveListener: React.FC<MapMoveListenerProps> = ({
    onBoundsChange,
}) => {
    const map = useMap();

    useEffect(() => {
        const updateBounds = () => {
            onBoundsChange(map.getBounds());
        };

        map.on('moveend', updateBounds);

        // Set initial bounds
        updateBounds();

        return () => {
            map.off('moveend', updateBounds);
        };
    }, [map, onBoundsChange]);

    return null;
};

const MapPage: React.FC = () => {
    const navigate = useNavigate();
    const [litters, setLitters] = useState<Litter[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [districtFilter, setDistrictFilter] = useState('');
    const [cityFilter, setCityFilter] = useState('');
    const [breedFilter, setBreedFilter] = useState('');
    const [genderFilter, setGenderFilter] = useState('');
    const [colorFilter, setColorFilter] = useState('Todas');
    const ITEMS_PER_PAGE = 12;
    const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
    const [coordinatesByLocation, setCoordinatesByLocation] = useState<CoordinatesByLocation>({});
    const coordinatesCacheRef = useRef<CoordinatesByLocation>({});
    const [mapBounds, setMapBounds] = useState<L.LatLngBounds | null>(null);
    const [hasInitialBoundsSet, setHasInitialBoundsSet] = useState(false);
    
    const PORTUGAL_DISTRICTS = [
        "Aveiro", "Beja", "Braga", "Bragança", "Castelo Branco",
        "Coimbra", "Évora", "Faro", "Guarda", "Leiria",
        "Lisboa", "Portalegre", "Porto", "Santarém", "Setúbal",
        "Viana do Castelo", "Vila Real", "Viseu"
    ];

    const [races, setRaces] = useState<Race[]>([]);
    
    const [availableCities, setAvailableCities] = useState<Record<string, string[]>>({});
    const [loadingCities, setLoadingCities] = useState(false);

    const colors = [
        { name: 'Todas', hex: '' },
        { name: 'Dourado', hex: '#ffd700' },
        { name: 'Branco', hex: '#ffffff' },
        { name: 'Cinza', hex: '#808080' },
        { name: 'Preto', hex: '#000000' },
        { name: 'Castanho', hex: '#8B4513' },
        { name: 'Preto e Branco', hex: 'linear-gradient(90deg, black 50%, white 50%)' },
        { name: 'Tricolor', hex: '#d2691e' }
    ];

    useEffect(() => {
        const loadRaces = async () => {
            try {
                const response = await fetch('/api/races');
                if (!response.ok) return;
                const data = (await response.json()) as Race[];
                setRaces(Array.isArray(data) ? data : []);
            } catch (err) {
                console.warn('Failed to load races', err);
            }
        };

        loadRaces();
    }, []);

    // fetch "concelhos" using OpenStreetMap API
    useEffect(() => {
        if (!districtFilter) return;
        
        const CACHE_KEY = `portugal_cities_${districtFilter}`;
        const CACHE_EXPIRY = 30 * 24 * 60 * 60 * 1000; 
        
        const fetchCitiesForDistrict = async () => {
            if (availableCities[districtFilter]) return;
            
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                try {
                    const { data, timestamp } = JSON.parse(cached);
                    if (Date.now() - timestamp < CACHE_EXPIRY) {
                        setAvailableCities(prev => ({
                            ...prev,
                            [districtFilter]: data
                        }));
                        return;
                    }
                } catch (err) {
                    console.warn('Erro ao ler cache de cidades', err);
                }
            }
            
            setLoadingCities(true);
            
            try {
                const query = `
                    [out:json];
                    area["name"="${districtFilter}"]["admin_level"="4"]->.a;
                    relation(area.a)["admin_level"="8"];
                    out body;
                `;
                
                const response = await fetch('https://overpass-api.de/api/interpreter', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: `data=${encodeURIComponent(query)}`
                });
                
                if (!response.ok) {
                    throw new Error(`Erro ao buscar concelhos para ${districtFilter}`);
                }
                
                const data = await response.json();
                
                const cities = data.elements
                    .filter((element: any) => element.tags && element.tags.name)
                    .map((element: any) => element.tags.name)
                    .filter((name: string) => name && !name.includes('(') && !name.includes('Região'))
                    .sort((a: string, b: string) => a.localeCompare(b, 'pt'));
                
                // Fallback with some "concelhos"
                const fallbackCities: Record<string, string[]> = {
                    "Aveiro": ["Aveiro", "Ílhavo", "Águeda", "Albergaria-a-Velha", "Anadia", "Estarreja", "Mealhada", "Murtosa", "Oliveira do Bairro", "Ovar", "Sever do Vouga", "Vagos"],
                    "Beja": ["Beja", "Aljustrel", "Almodôvar", "Alvito", "Barrancos", "Castro Verde", "Cuba", "Ferreira do Alentejo", "Mértola", "Moura", "Ourique", "Serpa", "Vidigueira"],
                    "Braga": ["Braga", "Amares", "Barcelos", "Cabeceiras de Basto", "Celorico de Basto", "Esposende", "Fafe", "Guimarães", "Póvoa de Lanhoso", "Terras de Bouro", "Vieira do Minho", "Vila Nova de Famalicão", "Vila Verde", "Vizela"],
                    "Bragança": ["Bragança", "Alfândega da Fé", "Carrazeda de Ansiães", "Freixo de Espada à Cinta", "Macedo de Cavaleiros", "Miranda do Douro", "Mirandela", "Mogadouro", "Torre de Moncorvo", "Vila Flor", "Vimioso", "Vinhais"],
                    "Castelo Branco": ["Castelo Branco", "Belmonte", "Covilhã", "Fundão", "Idanha-a-Nova", "Oleiros", "Penamacor", "Proença-a-Nova", "Sertã", "Vila de Rei", "Vila Velha de Ródão"],
                    "Coimbra": ["Coimbra", "Arganil", "Cantanhede", "Condeixa-a-Nova", "Figueira da Foz", "Góis", "Lousã", "Mira", "Miranda do Corvo", "Montemor-o-Velho", "Oliveira do Hospital", "Pampilhosa da Serra", "Penacova", "Penela", "Soure", "Tábua", "Vila Nova de Poiares"],
                    "Évora": ["Évora", "Alandroal", "Arraiolos", "Borba", "Estremoz", "Montemor-o-Novo", "Mora", "Mourão", "Portel", "Redondo", "Reguengos de Monsaraz", "Vendas Novas", "Viana do Alentejo", "Vila Viçosa"],
                    "Faro": ["Faro", "Albufeira", "Alcoutim", "Aljezur", "Castro Marim", "Lagoa", "Lagos", "Loulé", "Monchique", "Olhão", "Portimão", "São Brás de Alportel", "Silves", "Tavira", "Vila do Bispo", "Vila Real de Santo António"],
                    "Guarda": ["Guarda", "Aguiar da Beira", "Almeida", "Celorico da Beira", "Figueira de Castelo Rodrigo", "Fornos de Algodres", "Gouveia", "Manteigas", "Mêda", "Pinhel", "Sabugal", "Seia", "Trancoso", "Vila Nova de Foz Côa"],
                    "Leiria": ["Leiria", "Alcobaça", "Alvaiázere", "Ansião", "Batalha", "Bombarral", "Caldas da Rainha", "Castanheira de Pera", "Figueiró dos Vinhos", "Marinha Grande", "Nazaré", "Óbidos", "Pedrógão Grande", "Peniche", "Pombal", "Porto de Mós"],
                    "Lisboa": ["Lisboa", "Alenquer", "Arruda dos Vinhos", "Azambuja", "Cadaval", "Cascais", "Lisbon", "Loures", "Lourinhã", "Mafra", "Odivelas", "Oeiras", "Sintra", "Sobral de Monte Agraço", "Torres Vedras", "Vila Franca de Xira"],
                    "Portalegre": ["Portalegre", "Alter do Chão", "Arronches", "Avis", "Campo Maior", "Castelo de Vide", "Crato", "Elvas", "Fronteira", "Gavião", "Marvão", "Monforte", "Nisa", "Ponte de Sor", "Sousel"],
                    "Porto": ["Porto", "Amarante", "Baião", "Felgueiras", "Gondomar", "Lousada", "Maia", "Marco de Canaveses", "Matosinhos", "Paços de Ferreira", "Paredes", "Penafiel", "Póvoa de Varzim", "Santo Tirso", "Trofa", "Valongo", "Vila do Conde", "Vila Nova de Gaia"],
                    "Santarém": ["Santarém", "Abrantes", "Alcanena", "Almeirim", "Alpiarça", "Benavente", "Cartaxo", "Chamusca", "Constância", "Coruche", "Entroncamento", "Ferreira do Zêzere", "Golegã", "Mação", "Ourém", "Rio Maior", "Salvaterra de Magos", "Tomar", "Torres Novas", "Vila Nova da Barquinha"],
                    "Setúbal": ["Setúbal", "Alcácer do Sal", "Alcochete", "Almada", "Barreiro", "Grândola", "Moita", "Montijo", "Palmela", "Santiago do Cacém", "Seixal", "Sesimbra", "Sines"],
                    "Viana do Castelo": ["Viana do Castelo", "Arcos de Valdevez", "Caminha", "Melgaço", "Monção", "Paredes de Coura", "Ponte da Barca", "Ponte de Lima", "Valença", "Vila Nova de Cerveira"],
                    "Vila Real": ["Vila Real", "Alijó", "Boticas", "Chaves", "Mesão Frio", "Mondim de Basto", "Montalegre", "Murça", "Peso da Régua", "Ribeira de Pena", "Sabrosa", "Santa Marta de Penaguião", "Valpaços", "Vila Pouca de Aguiar"],
                    "Viseu": ["Viseu", "Armamar", "Carregal do Sal", "Castro Daire", "Cinfães", "Lamego", "Mangualde", "Moimenta da Beira", "Mortágua", "Nelas", "Oliveira de Frades", "Penalva do Castelo", "Penedono", "Resende", "Santa Comba Dão", "São João da Pesqueira", "São Pedro do Sul", "Sátão", "Sernancelhe", "Tabuaço", "Tarouca", "Tondela", "Vila Nova de Paiva", "Vouzela"]
                };
                
                const finalCities = cities.length > 0 ? cities : (fallbackCities[districtFilter] || []);
                
                setAvailableCities(prev => ({
                    ...prev,
                    [districtFilter]: finalCities
                }));
                
                localStorage.setItem(CACHE_KEY, JSON.stringify({
                    data: finalCities,
                    timestamp: Date.now()
                }));
                
            } catch (error) {
                console.warn(`Erro ao buscar concelhos para ${districtFilter}`, error);
                const fallbackCities: Record<string, string[]> = {
                    "Lisboa": ["Lisboa", "Amadora", "Loures", "Oeiras", "Cascais", "Sintra", "Odivelas", "Vila Franca de Xira"],
                    "Porto": ["Porto", "Vila Nova de Gaia", "Matosinhos", "Maia", "Gondomar", "Valongo", "Paredes", "Penafiel"],
                    "Braga": ["Braga", "Guimarães", "Barcelos", "Vila Nova de Famalicão", "Fafe", "Esposende"],
                    "Faro": ["Faro", "Albufeira", "Loulé", "Portimão", "Lagos", "Olhão", "Tavira"],
                    "Coimbra": ["Coimbra", "Figueira da Foz", "Cantanhede", "Lousã", "Montemor-o-Velho"],
                    "Setúbal": ["Setúbal", "Almada", "Barreiro", "Seixal", "Moita", "Montijo", "Palmela"]
                };
                setAvailableCities(prev => ({
                    ...prev,
                    [districtFilter]: fallbackCities[districtFilter] || [districtFilter]
                }));
            } finally {
                setLoadingCities(false);
            }
        };
        
        fetchCitiesForDistrict();
    }, [districtFilter, availableCities]);

    useEffect(() => {
        const fetchLitters = async () => {
            try {
                const response = await fetch('/api/litters/');
                if (!response.ok) {
                    throw new Error('Erro ao buscar ninhadas');
                }

                const data = (await response.json()) as Litter[];

                const littersWithImages = await Promise.all(
                    data.map(async (litter) => {
                        try {
                            const imagesResp = await fetch(`/api/litters/${litter.id}/images`);
                            if (imagesResp.ok) {
                                const images = (await imagesResp.json()) as LitterImage[];
                                if (images.length > 0) {
                                    return { ...litter, firstImage: images[0].url || images[0].path };
                                }
                            }
                        } catch (loadError) {
                            console.warn(`Could not load images for litter ${litter.id}`, loadError);
                        }

                        return litter;
                    })
                );

                const mappedLitters = littersWithImages.map((litter, index) => ({
                    ...litter,
                    gender: index % 2 === 0 ? 'Macho' : 'Fêmea',
                    size: index % 3 === 0 ? 'Pequeno' : index % 2 === 0 ? 'Médio' : 'Grande',
                    traits: index % 2 === 0 ? ['Amigável', 'Energético'] : index % 3 === 0 ? ['Inteligente', 'Tímido'] : ['Dócil', 'Carinhoso'],
                }));

                setLitters(mappedLitters);
            } catch (fetchError) {
                setError(fetchError instanceof Error ? fetchError.message : 'Erro desconhecido');
            } finally {
                setLoading(false);
            }
        };

        fetchLitters();
    }, []);

    useEffect(() => {
        let cancelled = false;

        const geocodeLocations = async () => {
            const uniqueLocations = Array.from(
                new Set(
                    litters
                        .map((litter) => (litter.address_city || litter.address_district || '').trim())
                        .filter(Boolean)
                )
            );

            if (uniqueLocations.length === 0) {
                setCoordinatesByLocation({});
                return;
            }

            // filter out locations already geocoded
            const locationsToGeocode = uniqueLocations.filter(
                location => !coordinatesCacheRef.current[location]
            );

            if (locationsToGeocode.length === 0) {
                const cachedCoordinates: CoordinatesByLocation = {};
                uniqueLocations.forEach(location => {
                    if (coordinatesCacheRef.current[location]) {
                        cachedCoordinates[location] = coordinatesCacheRef.current[location];
                    }
                });
                setCoordinatesByLocation(cachedCoordinates);
                return;
            }

            const nextCoordinates: CoordinatesByLocation = {};

            await Promise.all(
                locationsToGeocode.map(async (location) => {
                    try {
                        const response = await fetch('/api/geocoding/locality', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ locality: location }),
                        });

                        if (!response.ok) {
                            return;
                        }

                        const data = await response.json();
                        if (data?.coordinates) {
                            nextCoordinates[location] = {
                                lat: data.coordinates.lat,
                                lng: data.coordinates.lng,
                            };
                        }
                    } catch (geocodeError) {
                        console.warn(`Could not geocode ${location}`, geocodeError);
                    }
                })
            );
            if (cancelled) {
                return;
            }

            coordinatesCacheRef.current = {
                ...coordinatesCacheRef.current,
                ...nextCoordinates,
            };
            const allCoordinates = { ...coordinatesCacheRef.current };
            setCoordinatesByLocation(allCoordinates);
        };

        if (litters.length > 0) {
            void geocodeLocations();
        }

        return () => {
            cancelled = true;
        };
    }, [litters]);

    const allBreeds = useMemo(
        () => (races.length > 0
            ? races.map((race) => race.name)
            : Array.from(new Set(litters.map((litter) => litter.breed?.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))),
        [litters, races]
    );

    const filteredLitters = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();

        return litters.filter((litter) => {
            if (districtFilter && litter.address_district !== districtFilter) return false;
            if (cityFilter && litter.address_city !== cityFilter) return false;
            if (breedFilter && litter.breed !== breedFilter) return false;
            if (genderFilter && litter.gender !== genderFilter) return false;
            if (colorFilter && colorFilter !== 'Todas' && litter.race_color !== colorFilter) return false;
            
            if (mapBounds) {
                const locationKey = (
                    litter.address_city ||
                    litter.address_district ||
                    ''
                ).trim();

                const coordinates = coordinatesByLocation[locationKey];

                if (coordinates) {
                    const isVisible = mapBounds.contains([
                        coordinates.lat,
                        coordinates.lng,
                    ]);

                    if (!isVisible) {
                        return false;
                    }
                }
            }

            if (!query) return true;

            return [
                litter.name,
                litter.breed,
                litter.species,
                litter.breeder_name,
                litter.address_city,
                litter.address_district,
                litter.description ?? '',
            ].some((value) => value.toLowerCase().includes(query));
        });
    }, [breedFilter, cityFilter, colorFilter, districtFilter, genderFilter, litters, searchTerm, mapBounds, coordinatesByLocation]);

    // reset pagination when filters change
    useEffect(() => {
        setVisibleCount(ITEMS_PER_PAGE);
    }, [searchTerm, districtFilter, cityFilter, breedFilter, genderFilter, colorFilter, mapBounds]);

    useEffect(() => {
        const handleScroll = () => {
            const scrollTop = window.scrollY;
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;

            if (scrollTop + windowHeight >= documentHeight - 300) {
                setVisibleCount((prev) => Math.min(prev + ITEMS_PER_PAGE, filteredLitters.length));
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [filteredLitters.length]);

    const visibleLitters = filteredLitters.slice(0, visibleCount);

    const mapMarkers = useMemo(() => {
        return filteredLitters
            .map((litter) => {
                const locationKey = (litter.address_city || litter.address_district || '').trim();
                const coordinates = coordinatesByLocation[locationKey];

                if (!coordinates) {
                    return null;
                }

                const locationLine = [litter.address_city, litter.address_district].filter(Boolean).join(' • ');
                const popupHtml = `
                    <div style="min-width:220px;font-family:sans-serif;">
                        <div style="display:flex;gap:10px;margin-bottom:8px;">
                            <img src="${litter.firstImage || DEFAULT_LITTER_IMAGE_DATA_URL}" style="width:50px;height:50px;border-radius:8px;object-fit:cover;" onerror="this.src='${DEFAULT_LITTER_IMAGE_DATA_URL}'" />
                            <div>
                                <strong style="color:#0a5f58;">${escapeHtml(litter.name)}</strong>
                                <div style="font-size:11px;color:#666;">${escapeHtml(litter.breed)}</div>
                            </div>
                        </div>
                        <div style="font-size:11px;margin-bottom:4px;">📍 ${escapeHtml(locationLine || locationKey)}</div>
                        <div style="font-size:11px;margin-bottom:4px;">👤 ${escapeHtml(litter.breeder_name)}</div>
                        <div style="font-size:11px;">🐾 ${litter.age} • 📦 ${litter.number_of_puppies} crias</div>
                        <button onclick="window.location.href='/litter/${litter.id}'" style="margin-top:8px;width:100%;padding:4px;background:#0a5f58;color:white;border:none;border-radius:4px;cursor:pointer;font-size:11px;">
                            Ver detalhes
                        </button>
                    </div>
                `;

                return {
                    id: litter.id,
                    position: [coordinates.lat, coordinates.lng],
                    popupHtml,
                    icon: getMarkerIcon(litter.species)
                };
            })
            .filter((marker): marker is MapMarker => marker !== null);
    }, [coordinatesByLocation, filteredLitters]);

    const filteredCount = filteredLitters.length;

    const clearFilters = () => {
        setSearchTerm('');
        setDistrictFilter('');
        setCityFilter('');
        setBreedFilter('');
        setGenderFilter('');
        setColorFilter('Todas');
    };

    const handleBoundsSet = () => {
        setHasInitialBoundsSet(true);
    };

    const availableCitiesForDistrict = useMemo(() => {
        if (districtFilter && availableCities[districtFilter]) {
            return availableCities[districtFilter];
        }
        return [];
    }, [districtFilter, availableCities]);

    return (
        <>
            <Header currentPage="map" />
            <main className="map-page">
                <div className="map-page-shell">
                    <div className="map-page-heading">
                        <h1>Mapa de Ninhadas</h1>
                        <p>Pesquise por localização e veja as ninhadas disponíveis no mapa.</p>
                    </div>

                    <div className="map-page-layout">
                        <aside className="map-filters-card">
                            <h2>Filtros de Localização</h2>

                            <label>
                                <span>Pesquisar</span>
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder="Nome, raça, criador..."
                                />
                            </label>

                            <label>
                                <span>Distrito</span>
                                <select 
                                    value={districtFilter} 
                                    onChange={(event) => {
                                        setDistrictFilter(event.target.value);
                                        setCityFilter('');
                                    }}
                                >
                                    <option value="">Todos os Distritos</option>
                                    {PORTUGAL_DISTRICTS.map((district) => (
                                        <option key={district} value={district}>{district}</option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                <span>Concelho</span>
                                <select 
                                    value={cityFilter} 
                                    onChange={(event) => setCityFilter(event.target.value)}
                                    disabled={!districtFilter}
                                >
                                    <option value="">Todos os Concelhos</option>
                                    {availableCitiesForDistrict.map((city) => (
                                        <option key={city} value={city}>{city}</option>
                                    ))}
                                </select>
                                {loadingCities && <small>A carregar concelhos...</small>}
                                {districtFilter && availableCitiesForDistrict.length === 0 && !loadingCities && (
                                    <small>Nenhum concelho encontrado</small>
                                )}
                            </label>

                            <label>
                                <span>Raça</span>
                                <select value={breedFilter} onChange={(event) => setBreedFilter(event.target.value)}>
                                    <option value="">Todas as Raças</option>
                                    {allBreeds.map((breed) => (
                                        <option key={breed} value={breed}>{breed}</option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                <span>Género</span>
                                <select value={genderFilter} onChange={(event) => setGenderFilter(event.target.value)}>
                                    <option value="">Todos</option>
                                    <option value="Macho">Macho</option>
                                    <option value="Fêmea">Fêmea</option>
                                </select>
                            </label>

                            <label>
                                <span>Cor</span>
                                <select value={colorFilter} onChange={(event) => setColorFilter(event.target.value)}>
                                    <option value="Todas">Todas</option>
                                    {colors.filter((color) => color.name !== 'Todas').map((color) => (
                                        <option key={color.name} value={color.name}>{color.name}</option>
                                    ))}
                                </select>
                            </label>

                            <button className="map-clear-button" onClick={clearFilters}>
                                Limpar Filtros
                            </button>

                            <div className="map-results-summary">Resultados: {filteredCount} ninhadas</div>
                        </aside>

                        <section className="map-content-column">
                            <div className="map-hero-card">
                                <div className="map-hero-badge">Portugal Continental</div>

                                <div className="map-shell">
                                    <MapContainer
                                        center={[getPortugalCenter().lat, getPortugalCenter().lng]}
                                        zoom={7}
                                        scrollWheelZoom
                                        className="map-canvas"
                                    >
                                        <TileLayer
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        <MapMoveListener onBoundsChange={setMapBounds} />
                                        {!hasInitialBoundsSet && (
                                            <MapBoundsController onBoundsSet={handleBoundsSet}/>
                                        )}
                                        <MarkerClusterGroup
                                            markers={mapMarkers}
                                            options={{ showCoverageOnHover: false, spiderfyOnMaxZoom: true }}
                                            createMarker={(marker) => L.marker(marker.position, { icon: marker.icon }).bindPopup(marker.popupHtml)}
                                        />
                                    </MapContainer>
                                </div>
                            </div>

                            <div className="map-list-card">
                                <h2>Ninhadas Encontradas</h2>

                                {loading ? (
                                    <p className="map-loading">A carregar ninhadas...</p>
                                ) : error ? (
                                    <p className="map-error">{error}</p>
                                ) : filteredLitters.length === 0 ? (
                                    <div className="map-empty-state">
                                        <p>Nenhuma ninhada encontrada com estes filtros.</p>
                                        <button onClick={clearFilters}>Repor filtros</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="map-results-list">
                                            {visibleLitters.map((litter) => {
                                                const locationLine = [litter.address_city, litter.address_district].filter(Boolean).join(' • ');

                                                return (
                                                    <article
                                                        key={litter.id}
                                                        className="map-result-item"
                                                        onClick={() => navigate(`/litter/${litter.id}`)}
                                                    >
                                                        <div className="map-result-image">
                                                            <img
                                                                loading="lazy"
                                                                src={litter.firstImage || DEFAULT_LITTER_IMAGE_DATA_URL}
                                                                alt={litter.name}
                                                                onError={(event) => {
                                                                    if (event.currentTarget.src !== DEFAULT_LITTER_IMAGE_DATA_URL) {
                                                                        event.currentTarget.src = DEFAULT_LITTER_IMAGE_DATA_URL;
                                                                    }
                                                                }}
                                                            />
                                                        </div>

                                                        <div className="map-result-body">
                                                            <h3>{litter.name} - {litter.breed}</h3>
                                                            <p className="map-result-location" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><IconLocation size={14} color="#00a279" /> {locationLine || 'Localização indisponível'}</p>
                                                            <p className="map-result-meta">
                                                                {litter.species} • {litter.age} • {litter.breeder_name}
                                                            </p>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                        {visibleCount < filteredLitters.length && !loading && !error && (
                                            <p className="map-loading" style={{ marginTop: '1rem' }}>
                                                A carregar mais ninhadas...
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
};

export default MapPage;