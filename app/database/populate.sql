BEGIN;

INSERT INTO address (street, city, postal_code, district) VALUES
    ('Rua das Flores 12', 'Lisboa', '1000-001', 'Lisboa'),
    ('Avenida Central 45', 'Porto', '4000-201', 'Porto'),
    ('Rua do Mar 8', 'Faro', '8000-120', 'Faro'),
    ('Largo da Serra 3', 'Braga', '4700-310', 'Braga'),
    ('Rua do Sol 27', 'Coimbra', '3000-450', 'Coimbra'),
    ('Travessa do Carmo 1', 'Lisboa', '1100-040', 'Lisboa'),
    ('Praca do Comercio 2', 'Lisboa', '1100-001', 'Lisboa'),
    ('Rua da Misericordia 5', 'Lisboa', '1200-163', 'Lisboa'),
    ('Avenida de Roma 10', 'Lisboa', '1000-123', 'Lisboa'),
    ('Rua de Sao Bento 12', 'Lisboa', '1200-400', 'Lisboa'),
    ('Rua de Arroios 8', 'Lisboa', '1000-500', 'Lisboa'),
    ('Rua do Alecrim 20', 'Lisboa', '1200-001', 'Lisboa'),
    ('Rua da Junqueira 33', 'Lisboa', '1300-350', 'Lisboa'),
    ('Largo do Intendente 7', 'Lisboa', '1100-285', 'Lisboa'),
    ('Rua do Loreto 4', 'Lisboa', '1200-246', 'Lisboa'),
    ('Rua das Flores 2', 'Porto', '4050-267', 'Porto'),
    ('Rua de Santa Catarina 15', 'Porto', '4000-447', 'Porto'),
    ('Largo dos Limos 6', 'Porto', '4050-000', 'Porto'),
    ('Praca da Ribeira 1', 'Porto', '4050-513', 'Porto'),
    ('Rua do Bonfim 9', 'Porto', '4300-123', 'Porto'),
    ('Avenida dos Aliados 8', 'Porto', '4000-067', 'Porto'),
    ('Travessa do Carvalho 11', 'Porto', '4050-200', 'Porto'),
    ('Rua do Infante 3', 'Porto', '4050-350', 'Porto'),
    ('Rua das Taipas 22', 'Porto', '4050-900', 'Porto'),
    ('Rua do Comercio 18', 'Porto', '4000-200', 'Porto'),
    ('Rua da Liberdade 5', 'Braga', '4700-123', 'Braga'),
    ('Praca do Município 2', 'Braga', '4700-200', 'Braga'),
    ('Rua do Souto 7', 'Braga', '4700-312', 'Braga'),
    ('Largo da Oliveira 1', 'Braga', '4700-321', 'Braga'),
    ('Rua de São João 9', 'Braga', '4700-400', 'Braga'),
    ('Avenida Central 20', 'Braga', '4700-999', 'Braga'),
    ('Rua de Faro 10', 'Faro', '8000-101', 'Faro'),
    ('Praca da Se 3', 'Faro', '8000-200', 'Faro'),
    ('Rua do Carmo 6', 'Faro', '8000-310', 'Faro'),
    ('Avenida 5 de Outubro 14', 'Faro', '8000-450', 'Faro'),
    ('Rua Nova 21', 'Faro', '8000-500', 'Faro'),
    ('Largo de Sao Francisco 2', 'Faro', '8000-600', 'Faro'),
    ('Rua Ferreira Borges 4', 'Coimbra', '3000-203', 'Coimbra'),
    ('Praca do Comercio 6', 'Coimbra', '3000-150', 'Coimbra'),
    ('Rua de Almedina 12', 'Coimbra', '3000-500', 'Coimbra'),
    ('Largo da Portagem 8', 'Coimbra', '3000-700', 'Coimbra'),
    ('Rua das Ameias 18', 'Coimbra', '3000-900', 'Coimbra'),
    ('Rua do Quebra Costas 2', 'Coimbra', '3000-250', 'Coimbra'),
    ('Rua do Mercado 1', 'Aveiro', '3800-001', 'Aveiro'),
    ('Praca do Peixe 9', 'Aveiro', '3810-200', 'Aveiro'),
    ('Rua da Ria 5', 'Aveiro', '3810-300', 'Aveiro'),
    ('Largo da Holanda 3', 'Aveiro', '3810-450', 'Aveiro'),
    ('Rua da Liberdade 7', 'Setúbal', '2900-200', 'Setúbal'),
    ('Praca do Bocage 4', 'Setúbal', '2900-300', 'Setúbal'),
    ('Rua de S. Francisco 11', 'Setúbal', '2900-450', 'Setúbal'),
    ('Rua Direita 2', 'Viseu', '3500-001', 'Viseu'),
    ('Largo da Sé 5', 'Viseu', '3500-250', 'Viseu'),
    ('Rua dos Fornos 9', 'Viseu', '3500-400', 'Viseu'),
    ('Avenida da República 110', 'Lisboa', '1050-191', 'Lisboa'),
    ('Rua de Cedofeita 240', 'Porto', '4050-174', 'Porto'),
    ('Caminho do Campo Alegre S/N', 'Coimbra', '3045-015', 'Coimbra'),
    ('Rua do Anjo 15', 'Braga', '4700-305', 'Braga'),
    ('Avenida Marginal 52', 'Cascais', '2750-642', 'Lisboa'),
    ('Travessa do Rio 19', 'Aveiro', '3800-112', 'Aveiro'),
    ('Rua do Pinhal 6', 'Viseu', '3500-001', 'Viseu'),
    ('Avenida Atlântica 90', 'Setúbal', '2900-120', 'Setúbal'),
    ('Rua da Estação 2', 'Leiria', '2400-100', 'Leiria');

INSERT INTO "user" (
    name, email, phone_number, password_hash, address_id, registered_date, photo, continente_id
) VALUES
    ('Ana Silva', 'ana.silva@example.com', '+351910000001', 'hash_ana_owner', (SELECT id FROM address WHERE street = 'Rua das Flores 12'), '2026-01-12', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', 'CNT-001'),
    ('Bruno Costa', 'bruno.costa@example.com', '+351910000002', 'hash_bruno_owner', (SELECT id FROM address WHERE street = 'Avenida Central 45'), '2026-01-20', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80', 'CNT-002'),
    ('Canil do Vale', 'canil.vale@example.com', '+351910000003', 'hash_vale_breeder', (SELECT id FROM address WHERE street = 'Rua do Mar 8'), '2025-11-03', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80', 'CNT-003'),
    ('Quinta Patas Felizes', 'patas.felizes@example.com', '+351910000004', 'hash_patas_breeder', (SELECT id FROM address WHERE street = 'Largo da Serra 3'), '2025-12-15', 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=400&q=80', 'CNT-004'),
    ('Carla Mendes', 'carla.mendes@example.com', '+351910000005', 'hash_carla_owner', (SELECT id FROM address WHERE street = 'Rua do Sol 27'), '2026-02-02', 'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=crop&w=400&q=80', 'CNT-005'),
    ('Canil do Prado', 'canil.prado@example.com', '+351910000008', 'hash_prado_breeder', (SELECT id FROM address WHERE street = 'Avenida da República 110'), '2026-01-05', 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=400&q=80', 'CNT-008'),
    ('Gatil do Castelo', 'gatil.castelo@example.com', '+351910000009', 'hash_castelo_breeder', (SELECT id FROM address WHERE street = 'Rua de Cedofeita 240'), '2026-01-10', 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=400&q=80', 'CNT-009'),
    ('Quinta dos Fiéis', 'quinta.fieis@example.com', '+351910000010', 'hash_fieis_breeder', (SELECT id FROM address WHERE street = 'Caminho do Campo Alegre S/N'), '2026-01-15', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=400&q=80', 'CNT-010'),
    ('Cachorrinhos do Minho', 'cachorrinhos.minho@example.com', '+351910000011', 'hash_minho_breeder', (SELECT id FROM address WHERE street = 'Rua do Anjo 15'), '2026-01-22', 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=400&q=80', 'CNT-011'),
    ('Gatil da Linha', 'gatil.linha@example.com', '+351910000012', 'hash_linha_breeder', (SELECT id FROM address WHERE street = 'Avenida Marginal 52'), '2026-02-01', 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=400&q=80', 'CNT-012'),
    ('Diogo Pereira', 'diogo.pereira@example.com', '+3519100000013', 'hash_diogo_owner', (SELECT id FROM address WHERE street = 'Travessa do Rio 19'), '2026-02-15', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80', 'CNT-013'),
    ('Eva Martins', 'eva.martins@example.com', '+3519100000014', 'hash_eva_owner', (SELECT id FROM address WHERE street = 'Rua do Pinhal 6'), '2026-02-18', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80', 'CNT-014'),
    ('Canil Serra Azul', 'serra.azul@example.com', '+351910000015', 'hash_serra_azul_breeder', (SELECT id FROM address WHERE street = 'Avenida Atlântica 90'), '2025-10-10', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80', 'CNT-015'),
    ('Gatil Encanto', 'gatil.encanto@example.com', '+351910000016', 'hash_gatil_encanto_breeder', (SELECT id FROM address WHERE street = 'Rua da Estação 2'), '2025-09-01', 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=400&q=80', 'CNT-016');

INSERT INTO "user" (name, email, phone_number, password_hash, admin) VALUES
    ('Joao Admin', 'joao@example.com', '+351910000006', 'hash_admin_joao', TRUE),
    ('Maria Admin', 'maria@example.com', '+351910000007', 'hash_admin_maria', TRUE);

INSERT INTO breeder (id, description, website)
SELECT u.id, v.description, v.website
FROM "user" u
JOIN (
    VALUES
        ('Canil do Vale', 'Criação familiar focada em socialização e saúde.', 'https://canildovale.pt'),
        ('Quinta Patas Felizes', 'Especializada em raças pequenas e acompanhamento pós-adoção.', 'https://patasfelizes.pt'),
        ('Canil do Prado', 'Dedicados à preservação e bem-estar de cães de grande porte.', 'https://canildoprado.pt'),
        ('Gatil do Castelo', 'Criação selecionada de felinos com acompanhamento genético rigoroso.', 'https://gatildocastelo.pt'),
        ('Quinta dos Fiéis', 'Amplo espaço rural focado em linhagens de pastoreio e companhia.', 'https://quintadosfieis.pt'),
        ('Cachorrinhos do Minho', 'Criador certificado focado no temperamento e na estrutura física.', 'https://cachorrinhosminho.pt'),
        ('Gatil da Linha', 'Especialistas em raças exóticas e ambiente totalmente familiar.', 'https://gatildalinha.pt'),
        ('Canil Serra Azul', 'Focada em bem-estar, treino inicial e acompanhamento.', 'https://serraazul.pt'),
        ('Gatil Encanto', 'Gatil com acompanhamento veterinário e socialização.', 'https://gatilencanto.pt')
) AS v(name, description, website) ON u.name = v.name;

INSERT INTO coupon (type) VALUES
    ('Consulta veterinária'),
    ('Ração 3kg'),
    ('Brinquedo');

INSERT INTO user_coupon (user_id, coupon_id, granted_date, code)
SELECT u.id, c.id, v.granted, v.code
FROM (VALUES
    ('Ana Silva',      'Consulta veterinária',  '2026-01-15'::date, '8763454290'),
    ('Ana Silva',      'Brinquedo',             '2026-02-10'::date, '87834349817'),
    ('Bruno Costa',    'Ração 3kg',             '2026-02-22'::date, '543t483728'),
    ('Carla Mendes',   'Brinquedo',             '2026-03-05'::date, '7436532871'),
    ('Canil do Vale',  'Consulta veterinária',  '2026-03-18'::date, '4812832193782'),
    ('Canil do Vale',  'Ração 3kg',             '2026-04-02'::date, '92374832754')
) AS v(user_name, coupon_type, granted, code)
JOIN "user" u ON u.name = v.user_name
JOIN coupon c ON c.type = v.coupon_type;

INSERT INTO certification (breeder_id, admin_id, application_date, score, status, rejection_reason, decision_date) VALUES
    (
        (SELECT id FROM "user" WHERE name = 'Canil do Vale'),
        (SELECT id FROM "user" WHERE name = 'Joao Admin'),
        '2025-11-10', 91, 'APPROVED', NULL, '2025-11-15'
    ),
    (
        (SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'),
        (SELECT id FROM "user" WHERE name = 'Maria Admin'),
        '2025-12-22', 87, 'APPROVED', NULL, '2026-01-10'
    ),
    (
        (SELECT id FROM "user" WHERE name = 'Canil Serra Azul'),
        (SELECT id FROM "user" WHERE name = 'Joao Admin'),
        '2025-10-15', 93, 'APPROVED', NULL, '2025-10-20'
    ),
    (
        (SELECT id FROM "user" WHERE name = 'Gatil Encanto'),
        (SELECT id FROM "user" WHERE name = 'Maria Admin'),
        '2025-09-10', NULL, 'APPLICANT', NULL, NULL
    );

INSERT INTO species (name) VALUES
    ('Cão'),
    ('Gato');

INSERT INTO race (name, species_id, color) VALUES
    ('Labrador Retriever', (SELECT id FROM species WHERE name = 'Cão'), 'Dourado'),
    ('Golden Retriever', (SELECT id FROM species WHERE name = 'Cão'), 'Dourado'),
    ('Persian', (SELECT id FROM species WHERE name = 'Gato'), 'Branco'),
    ('Maine Coon', (SELECT id FROM species WHERE name = 'Gato'), 'Cinza'),
    ('Bulldog Francês', (SELECT id FROM species WHERE name = 'Cão'), 'Preto e Branco'),
    ('Siamese', (SELECT id FROM species WHERE name = 'Gato'), 'Castanho');

INSERT INTO litter (
    breeder_id, name, species_id, race_id, birth_date, number_of_puppies, description, status, address_id
) VALUES
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Sol', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-05', 6, 'Cachorros ativos e sociáveis, habituados a ambiente familiar.', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Mar 8')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Lua', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-02-10', 4, 'Gatinhos dóceis, vacinados e com acompanhamento veterinário.', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo da Serra 3')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Estrela', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2025-12-18', 5, 'Ninhada com excelente linhagem e testes genéticos.', 'ADOPTED', (SELECT id FROM address WHERE street = 'Rua das Flores 12')),

-- Lisbon cluster 
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Lisboa 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-03-01', 5, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Travessa do Carmo 1')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Lisboa 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-03-05', 4, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca do Comercio 2')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Lisboa 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-02-20', 6, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua da Misericordia 5')),
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Lisboa 4', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-01-18', 3, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Avenida de Roma 10')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Lisboa 5', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-25', 5, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de Sao Bento 12')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Lisboa 6', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-02-02', 4, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de Arroios 8')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Lisboa 7', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-02-10', 2, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Alecrim 20')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Lisboa 8', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-03-10', 7, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua da Junqueira 33')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Lisboa 9', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-03-12', 4, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo do Intendente 7')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Lisboa 10', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-15', 6, 'Teste clustering Lisboa', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Loreto 4')),

-- Porto cluster 
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Porto 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-02-01', 5, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua das Flores 2')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Porto 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-02-05', 4, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de Santa Catarina 15')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Porto 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-01-20', 6, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo dos Limos 6')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Porto 4', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-18', 3, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca da Ribeira 1')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Porto 5', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-02-22', 5, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Bonfim 9')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Porto 6', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-02', 4, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Avenida dos Aliados 8')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Porto 7', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-03-08', 2, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Travessa do Carvalho 11')),
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Porto 8', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-03-10', 7, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Infante 3')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Porto 9', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-12', 4, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua das Taipas 22')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Porto 10', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-03-15', 6, 'Teste clustering Porto', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Comercio 18')),

-- Braga cluster 
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Braga 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-02-14', 5, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua da Liberdade 5')),
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Braga 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-02-18', 4, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca do Município 2')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Braga 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-01-30', 6, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Souto 7')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Braga 4', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-22', 3, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo da Oliveira 1')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Braga 5', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-02-25', 5, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de São João 9')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Braga 6', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-05', 4, 'Teste clustering Braga', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Avenida Central 20')),

-- Faro cluster 
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Faro 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-02-02', 5, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de Faro 10')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Faro 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-02-06', 4, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca da Se 3')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Faro 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-01-28', 6, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Carmo 6')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Faro 4', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-20', 3, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Avenida 5 de Outubro 14')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Faro 5', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-02-26', 5, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua Nova 21')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Faro 6', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-06', 4, 'Teste clustering Faro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo de Sao Francisco 2')),

-- Coimbra cluster 
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Coimbra 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-02-11', 5, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua Ferreira Borges 4')),
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Coimbra 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-02-15', 4, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca do Comercio 6')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Coimbra 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-01-31', 6, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua de Almedina 12')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Coimbra 4', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-01-24', 3, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo da Portagem 8')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Coimbra 5', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-02-27', 5, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua das Ameias 18')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Coimbra 6', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-03-07', 4, 'Teste clustering Coimbra', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Quebra Costas 2')),

-- Misc clusters 
    ((SELECT id FROM "user" WHERE name = 'Canil do Vale'), 'Ninhada Aveiro 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-03-01', 5, 'Teste clustering Aveiro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua do Mercado 1')),
    ((SELECT id FROM "user" WHERE name = 'Gatil do Castelo'), 'Ninhada Aveiro 2', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-03-03', 4, 'Teste clustering Aveiro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca do Peixe 9')),
    ((SELECT id FROM "user" WHERE name = 'Canil do Prado'), 'Ninhada Setubal 1', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-02-08', 6, 'Teste clustering Setúbal', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua da Liberdade 7')),
    ((SELECT id FROM "user" WHERE name = 'Quinta Patas Felizes'), 'Ninhada Setubal 2', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-02-12', 3, 'Teste clustering Setúbal', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Praca do Bocage 4')),
    ((SELECT id FROM "user" WHERE name = 'Quinta dos Fiéis'), 'Ninhada Viseu 1', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Maine Coon'), '2026-01-15', 5, 'Teste clustering Viseu', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua Direita 2')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Viseu 2', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Golden Retriever'), '2026-01-18', 4, 'Teste clustering Viseu', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Largo da Sé 5')),
    ((SELECT id FROM "user" WHERE name = 'Cachorrinhos do Minho'), 'Ninhada Aveiro 3', (SELECT id FROM species WHERE name = 'Cão'), (SELECT id FROM race WHERE name = 'Labrador Retriever'), '2026-03-05', 5, 'Teste clustering Aveiro', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua da Ria 5')),
    ((SELECT id FROM "user" WHERE name = 'Gatil da Linha'), 'Ninhada Viseu 3', (SELECT id FROM species WHERE name = 'Gato'), (SELECT id FROM race WHERE name = 'Persian'), '2026-03-09', 4, 'Teste clustering Viseu', 'AVAILABLE', (SELECT id FROM address WHERE street = 'Rua dos Fornos 9'));

INSERT INTO pet (litter_id, name, status, photo) VALUES
    ((SELECT id FROM litter WHERE name = 'Ninhada Sol'), 'Max', 'AVAILABLE', 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Sol'), 'Luna', 'AVAILABLE', 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Sol'), 'Bolt', 'ADOPTED', 'https://images.unsplash.com/photo-1525253086316-d0c936c814f8?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Lua'), 'Mia', 'AVAILABLE', 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Lua'), 'Simba', 'ADOPTED', 'https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Estrela'), 'Aurora', 'ADOPTED', 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Estrela'), 'Leo', 'ADOPTED', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Estrela'), 'Pipa', 'ADOPTED', 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Lisboa 1'), 'Tico', 'AVAILABLE', 'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Lisboa 1'), 'Nina', 'AVAILABLE', 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Coimbra 1'), 'Lilo', 'AVAILABLE', 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=80'),
    ((SELECT id FROM litter WHERE name = 'Ninhada Coimbra 1'), 'Bia', 'AVAILABLE', 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=600&q=80');

INSERT INTO file (path, ext, user_id, litter_id, breeder_id) VALUES
    ('https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80', '.jpg', (SELECT id FROM "user" WHERE name = 'Ana Silva'), NULL, NULL),
    ('https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, (SELECT id FROM litter WHERE name = 'Ninhada Sol'), NULL),
    ('https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, NULL, (SELECT id FROM "user" WHERE name = 'Canil do Vale')),
    ('https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, (SELECT id FROM litter WHERE name = 'Ninhada Lua'), NULL),
    ('https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=crop&w=600&q=80', '.jpg', (SELECT id FROM "user" WHERE name = 'Carla Mendes'), NULL, NULL),
    ('https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, (SELECT id FROM litter WHERE name = 'Ninhada Lisboa 1'), NULL),
    ('https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, (SELECT id FROM litter WHERE name = 'Ninhada Porto 1'), NULL),
    ('https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=600&q=80', '.jpg', NULL, (SELECT id FROM litter WHERE name = 'Ninhada Coimbra 1'), NULL),
    ('https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80', '.jpg', (SELECT id FROM "user" WHERE name = 'Diogo Pereira'), NULL, NULL),
    ('https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80', '.jpg', (SELECT id FROM "user" WHERE name = 'Eva Martins'), NULL, NULL);

INSERT INTO file (path, ext, litter_id)
SELECT
    CASE
        WHEN s.name = 'Cão'
            THEN 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=900&q=80'
        ELSE 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=900&q=80'
    END,
    '.jpg',
    l.id
FROM litter l
JOIN species s ON s.id = l.species_id;

INSERT INTO adoption (
    user_id, pet_id, status, completion
) VALUES
    ((SELECT id FROM "user" WHERE name = 'Ana Silva'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Aurora' AND l.name = 'Ninhada Estrela'), 'COMPLETED', '2026-03-01 14:30:00'),
    ((SELECT id FROM "user" WHERE name = 'Ana Silva'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Leo' AND l.name = 'Ninhada Estrela'), 'COMPLETED', '2026-03-01 14:30:00'),
    ((SELECT id FROM "user" WHERE name = 'Bruno Costa'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Mia' AND l.name = 'Ninhada Lua'), 'PENDING', NULL),
    ((SELECT id FROM "user" WHERE name = 'Carla Mendes'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Max' AND l.name = 'Ninhada Sol'), 'CANCELLED', NULL),
    ((SELECT id FROM "user" WHERE name = 'Diogo Pereira'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Tico' AND l.name = 'Ninhada Lisboa 1'), 'PENDING', NULL),
    ((SELECT id FROM "user" WHERE name = 'Eva Martins'), (SELECT p.id FROM pet p JOIN litter l ON l.id = p.litter_id WHERE p.name = 'Lilo' AND l.name = 'Ninhada Coimbra 1'), 'PENDING', NULL);

UPDATE litter SET number_adopted = 3 WHERE name = 'Ninhada Estrela';

-- Reset Sequences to prevent UniqueViolationErrors
SELECT setval('address_id_seq', (SELECT MAX(id) FROM address));
SELECT setval('user_id_seq', (SELECT MAX(id) FROM "user"));
SELECT setval('coupon_id_seq', (SELECT MAX(id) FROM coupon));
SELECT setval('user_coupon_id_seq', (SELECT MAX(id) FROM user_coupon));
SELECT setval('certification_id_seq', (SELECT MAX(id) FROM certification));
SELECT setval('species_id_seq', (SELECT MAX(id) FROM species));
SELECT setval('race_id_seq', (SELECT MAX(id) FROM race));
SELECT setval('litter_id_seq', (SELECT MAX(id) FROM litter));
SELECT setval('pet_id_seq', (SELECT MAX(id) FROM pet));
SELECT setval('file_id_seq', (SELECT MAX(id) FROM file));
SELECT setval('adoption_id_seq', (SELECT MAX(id) FROM adoption));

COMMIT;