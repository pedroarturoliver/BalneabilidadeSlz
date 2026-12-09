/**
 * Cadastra os 22 pontos de monitoramento da SEMA.
 *
 * Fonte: tabela do Laudo nº 251/26 (monitoramento de 03/11/2026 a 30/11/2026),
 * colunas PONTOS, COORDENADAS, LOCALIZAÇÃO e REFERÊNCIA.
 * As coordenadas estão em graus/minutos/segundos (S e O), como no laudo.
 */
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { pointRepository } from '../src/repositories/pointRepository.js';

// [código, latitude S, longitude O, praia, município, referência]
const points = [
  ['P01', `02°30'01.08"`, `44°19'11.30"`, "Praia Ponta d'Areia", 'São Luís', "Ao lado do Espigão Ponta D' Areia"],
  ['P02', `02°29'51.40"`, `44°18'44.30"`, "Praia Ponta d'Areia", 'São Luís', 'Em frente à rampa de acesso à praia, lado direito do Praia Mar hotel'],
  ['P03', `02°29'39.50"`, `44°18'28.10"`, "Praia Ponta d'Areia", 'São Luís', 'Em frente ao Centro de Atendimento ao Banhista na Praça do Sol'],
  ['P04', `02°29'11.00"`, `44°18'07.20"`, 'Praia Ponta do Farol', 'São Luís', 'Em frente ao Farol e Forte de São Marcos'],
  ['P05', `02°29'12.10"`, `44°17'32.30"`, 'Praia de São Marcos', 'São Luís', 'Em frente à Praça do Pescador, próximo à Barraca do Chef'],
  ['P06', `02°29'12.50"`, `44°17'05.60"`, 'Praia de São Marcos', 'São Luís', 'Em frente ao Posto Guarda-Vidas - Bombeiros'],
  ['P07', `02°29'11.40"`, `44°16'32.20"`, 'Praia de São Marcos', 'São Luís', 'Em frente ao prédio verde com o Heliporto'],
  ['P08', `02°28'59.90"`, `44°16'01.90"`, 'Praia de São Marcos', 'São Luís', 'Em frente à Banca de Jornal da Praça de alimentação da Litorânea'],
  ['P09', `02°28'52.70"`, `44°15'40.30"`, 'Praia do Calhau', 'São Luís', 'Em frente à Estação Elevatória de Esgoto 2.2 (E.E.E 2.2) da CAEMA e Círculo Militar'],
  ['P10', `02°28'53.70"`, `44°15'12.60"`, 'Praia do Calhau', 'São Luís', 'Em frente à descida da Rua Altamira, proximidades da Pousada Vela Mar'],
  ['P11', `02°28'53.40"`, `44°14'19.60"`, 'Praia do Calhau', 'São Luís', 'Em frente à descida da Avenida Copacabana e Pousada Suíça'],
  ['P12', `02°28'46.20"`, `44°14'19.00"`, "Praia do Olho d'Água", 'São Luís', 'Em frente à descida da rua São Geraldo'],
  ['P13', `02°28'34.74"`, `44°13'25.87"`, "Praia do Olho d'Água", 'São Luís', 'À direita da Elevatória Iemanjá II'],
  ['P14', `02°28'30.00"`, `44°13'14.90"`, "Praia do Olho d'Água", 'São Luís', 'Em frente à casa com pirâmides no teto, antes da falésia'],
  ['P15', `02°28'13.40"`, `44°12'41.80"`, 'Praia do Meio', 'São José de Ribamar', 'Próximo ao Kacthus Bar e Restaurante'],
  ['P16', `02°28'05.20"`, `44°12'22.70"`, 'Praia do Meio', 'São José de Ribamar', 'Próximo ao Bar e Restaurante Capiau 2'],
  ['P17', `02°27'50.80"`, `44°11'55.00"`, 'Praia do Araçagy', 'São José de Ribamar', 'Em frente à rampa principal de acesso à praia'],
  ['P18', `02°27'47.90"`, `44°11'29.00"`, 'Praia do Araçagy', 'São José de Ribamar', 'Em frente ao Bar da Atalaia'],
  ['P19', `02°27'33.50"`, `44°10'32.20"`, 'Praia do Araçagy', 'Paço do Lumiar', 'Em frente ao Bar e Restaurante Rainha'],
  // No laudo, P20 tem exatamente as mesmas coordenadas do P19
  ['P20', `02°27'33.50"`, `44°10'32.20"`, 'Praia Olho de Porco', 'Paço do Lumiar', 'Em frente ao Las Vegas Bar e Restaurante'],
  ['P21', `02°27'22.70"`, `44°10'22.20"`, 'Praia Olho de Porco', 'Raposa', 'Última barraca antes da foz do igarapé do Mangue Seco/Olho de Porco'],
  ['P22', `02°27'00.40"`, `44°09'47.20"`, 'Praia do Mangue Seco', 'Raposa', 'Em frente à Biblioteca do Caranguejo, próximo às Barracas da Val e do Sr. Pedro'],
];

/** "02°30'01.08\"" (Sul/Oeste) → -2.500300 */
export function dmsToDecimal(dms) {
  const [, d, m, s] = /(\d+)°(\d+)'([\d.]+)"/.exec(dms).map(Number);
  return -Number((d + m / 60 + s / 3600).toFixed(6));
}

await connectDatabase();

for (const [code, lat, lng, beach, city, description] of points) {
  await pointRepository.upsertByCode({
    code,
    beach,
    city,
    description,
    aliases: [],
    location: { type: 'Point', coordinates: [dmsToDecimal(lng), dmsToDecimal(lat)] },
  });
}

console.log(`${points.length} pontos cadastrados/atualizados.`);
await disconnectDatabase();
