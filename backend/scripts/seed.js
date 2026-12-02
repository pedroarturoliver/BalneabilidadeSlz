/**
 * Cadastra os pontos de monitoramento.
 *
 * ATENÇÃO: códigos e coordenadas abaixo são EXEMPLOS APROXIMADOS.
 * Substitua pelos códigos exatos usados nos laudos e pelas coordenadas
 * oficiais de cada ponto de coleta (geralmente informadas no próprio PDF).
 */
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { pointRepository } from '../src/repositories/pointRepository.js';

const points = [
  { code: 'P01', beach: "Ponta d'Areia", aliases: ["PONTA D'AREIA", 'PONTA DAREIA'], lat: -2.4965, lng: -44.3065 },
  { code: 'P02', beach: 'São Marcos', aliases: ['SAO MARCOS'], lat: -2.4875, lng: -44.2915 },
  { code: 'P03', beach: 'Calhau', aliases: ['CALHAU'], lat: -2.4855, lng: -44.2690 },
  { code: 'P04', beach: 'Caolho', aliases: ['CAOLHO'], lat: -2.4840, lng: -44.2560 },
  { code: 'P05', beach: "Olho d'Água", aliases: ["OLHO D'AGUA", 'OLHO DAGUA'], lat: -2.4810, lng: -44.2330 },
  { code: 'P06', beach: 'Araçagi', aliases: ['ARACAGI', 'ARACAGY'], lat: -2.4745, lng: -44.2010 },
];

await connectDatabase();

for (const p of points) {
  await pointRepository.upsertByCode({
    code: p.code,
    beach: p.beach,
    aliases: p.aliases,
    location: { type: 'Point', coordinates: [p.lng, p.lat] },
  });
}

console.log(`${points.length} pontos cadastrados/atualizados.`);
await disconnectDatabase();
