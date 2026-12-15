import chevronDown from '../assets/chevron-down.svg';
import '../styles/info.css';

const questions = [
  {
    title: 'O que é balneabilidade?',
    paragraphs: [
      'É a qualidade da água para atividades de contato direto, como banho e esportes aquáticos.',
    ],
  },
  {
    title: 'Como é avaliada a qualidade da água das praias?',
    paragraphs: [
      'A Secretaria de Meio Ambiente e Recursos Naturais do Maranhão (SEMA) realiza coletas semanais nas praias Ponta d’Areia, São Marcos, Calhau, Olho d’Água, Meio, Araçagy, Olho de Porco e Mangue Seco.',
      'Os técnicos coletam amostras de água do mar e as levam ao laboratório, onde são realizados procedimentos para estimar a quantidade de bactérias fecais na água.',
      'A balneabilidade é determinada pela quantidade de bactérias do grupo coliforme, Escherichia coli ou enterococos presentes na água.',
      'Se a quantidade de bactérias superar o limite em pelo menos duas das cinco últimas medições, a praia é declarada imprópria.',
      'A classificação das áreas como próprias ou impróprias para banho segue a Resolução CONAMA nº 274/2000.',
    ],
  },
  {
    title: 'Aspectos de saúde pública',
    paragraphs: [
      'Quando corpos d’água contaminados por esgoto doméstico chegam às praias, podem expor banhistas a bactérias, vírus e protozoários. Crianças, idosos e pessoas com baixa resistência são mais suscetíveis a doenças ou infecções após nadar em águas contaminadas.',
      'As doenças relacionadas ao banho geralmente são leves. A mais comum associada à água poluída por esgoto é a gastroenterite, que pode causar enjoo, vômitos, dores de estômago, diarreia, dor de cabeça e febre.',
      'Também podem ocorrer infecções de olhos, ouvidos, nariz e garganta. Em locais muito contaminados, banhistas podem ser expostos a doenças mais graves, como disenteria, hepatite A, cólera e febre tifoide.',
    ],
  },
];

export function FaqPage() {
  return (
    <main className="info-page" id="conteudo-principal" tabIndex={-1}>
      <div className="info-container">
        <h1 className="info-title">Perguntas frequentes</h1>
        <div className="faq-list">
          {questions.map(({ title, paragraphs }) => (
            <details className="faq-item" key={title} open>
              <summary className="faq-question">
                <h2>{title}</h2>
                <img className="faq-chevron" src={chevronDown} alt="" />
              </summary>
              <div className="faq-answer">
                {paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
