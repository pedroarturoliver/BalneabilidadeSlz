import ufmaLogo from '../assets/ufma.png';
import '../styles/info.css';

const developers = [
  { name: 'Ariel Batista Costa da Silva', email: 'ariel.batista@discente.ufma.br' },
  { name: 'Eduarda Silva do Nascimento Macedo', email: 'eduarda.macedo@discente.ufma.br' },
  { name: 'Elias Silva da Rocha', email: 'rochaelias2004@gmail.com' },
  { name: 'Pedro Artur Oliveira Costa', email: 'minhaconta662002@outlook.com' },
];

export function ContactPage() {
  return (
    <main className="info-page" id="conteudo-principal" tabIndex={-1}>
      <div className="info-container">
        <h1 className="info-title">Fale conosco</h1>
        <section className="about-card" aria-labelledby="sobre-projeto">
          <h2 id="sobre-projeto">Sobre o BalneabilidadeSlz</h2>
          <p>
            O BalneabilidadeSlz é um sistema desenvolvido por estudantes de Ciência da Computação na
            Universidade Federal do Maranhão (UFMA) através da disciplina de Engenharia de
            Requisitos, o sistema reúne informações sobre a qualidade da água para banho e mostra no
            mapa os pontos monitorados nas praias de São Luís de acordo com os laudos publicados
            pela SEMA.
          </p>
        </section>
        <div className="contact-grid">
          <section className="contact-list" aria-labelledby="contatos">
            <h2 id="contatos">Contatos</h2>
            <div>
              <p>Desenvolvedores:</p>
              <ul className="developer-contacts">
                {developers.map(({ name, email }) => (
                  <li key={email}>
                    {name} - <a href={`mailto:${email}`}>{email}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p>
                <strong>Professor Orientando do Projeto:</strong>
              </p>
              <p>
                Carlos Eduardo Portela Serra de Castro -{' '}
                <em>
                  <a href="mailto:carlos.castro@ufma.br">carlos.castro@ufma.br</a>
                </em>
              </p>
            </div>
          </section>
          <section className="contact-credit" aria-labelledby="realizacao">
            <h2 id="realizacao">Realização:</h2>
            <img src={ufmaLogo} alt="Universidade Federal do Maranhão (UFMA)" />
          </section>
        </div>
      </div>
    </main>
  );
}
